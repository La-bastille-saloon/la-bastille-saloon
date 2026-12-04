"use strict";

window.bastilleBatchSize = 2;
window.bastilleAlcoholResale = "revente_alcool";

window.bastilleRecipeTypes = Object.freeze({
  entree:"Entrées", plat:"Plats", dessert:"Desserts", boisson:"Boissons",
  boisson_chaude:"Boissons chaudes", alcool:"Alcools", tabac:"Tabac", menu:"Menus", autre:"Autres"
});

window.saloonMenuCategories = Object.freeze([
  "menu", "entree", "plat", "dessert", "boisson", "boisson_chaude", "alcool", "tabac", "autre"
]);

const saloonMenuNameCollator = new Intl.Collator("fr", {sensitivity:"base"});
window.saloonMenuMatchesArticle = (entry, article) => entry.source_id
  ? entry.source_id === article.id
  : saloonMenuNameCollator.compare(entry.name.trim(), article.name.trim()) === 0;

function saloonMenuItem(item) {
  const {id, category, price, direct_price, source_id} = item ?? {};
  const name = typeof item?.name === "string" ? item.name.trim() : "";
  const validPrice = value => value === null || (Number.isSafeInteger(value) && value >= 0);
  if (typeof id !== "string" || !id || !name || name.length > 100 ||
      !window.saloonMenuCategories.includes(category) ||
      !validPrice(price) || !validPrice(direct_price) || (price === null && direct_price === null)) {
    throw new Error("Indique un article, une catégorie et au moins un prix valide.");
  }
  return {id, name, category, price, direct_price, ...(typeof source_id === "string" && source_id ? {source_id} : {})};
}

function saloonMenuCatalog(tables, recipeUnitCost) {
  const normalize = value => String(value??"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase();
  const isPureAlcohol = value => /\balcool[\s-]+pur\b/.test(normalize(value));
  const resources = new Map(tables.resources.filter(resource=>resource.active).map(resource=>[resource.id,resource]));
  const catalog = new Map();
  const add = (key,id,name,category,group,unit_cost=null) => {
    if (name && !isPureAlcohol(name) && !catalog.has(key)) catalog.set(key,{id,name,category,group,unit_cost});
  };
  for (const recipe of tables.recipes.filter(recipe=>recipe.active)) {
    const name = resources.get(recipe.product_resource_id)?.name ||
      String(recipe.name??"").replace(/^(?:__NON_PHARMACY__:|__NO_QUICK_STOCK__:)+/,"");
    const category = window.saloonMenuCategories.includes(recipe.recipe_type) ? recipe.recipe_type : "autre";
    const productId = recipe.product_resource_id;
    add(productId||recipe.id,"recipe:"+recipe.id,name,category,"Recettes",
      productId ? recipeUnitCost?.(productId) : null);
  }
  const supplierOffers = new Map();
  for (const supplier of tables.suppliers.filter(supplier=>supplier.active)) {
    const offers = supplierOffers.get(supplier.resource_id) ?? [];
    offers.push(supplier);
    supplierOffers.set(supplier.resource_id,offers);
  }
  const purchaseCost = offers => offers.reduce((lowest,{unit_price:price})=>{
    if (!Number.isFinite(price) || price < 0) return lowest;
    return lowest === null ? price : Math.min(lowest,price);
  },null);
  for (const resource of resources.values()) {
    const name = normalize(resource.name);
    const offers = supplierOffers.get(resource.id) ?? [];
    const distillery = offers.filter(supplier=>/\bdistillerie\b/.test(normalize(supplier.location)));
    if (distillery.length && (resource.category===window.bastilleAlcoholResale ||
        /\b(absinthe|biere|champagne|cognac|kirsch|rhum|vin|vodka|whisk(?:y|ey)|amaro|liqueur|eau-de-vie|gin|brandy|porto|tequila|cidre)\b/.test(name))) {
      add(resource.id,"resource:"+resource.id,resource.name,"alcool","Alcools de la Distillerie",purchaseCost(distillery));
    } else if (offers.some(supplier=>/\btabac\b/.test(normalize(supplier.location))) ||
        /\b(tabacs?|cigares?|cigarettes?|cigarillos?|pipes?|allumettes?)\b/.test(name)) {
      add(resource.id,"resource:"+resource.id,resource.name,"tabac","Tabac et pipes",purchaseCost(offers));
    }
  }
  return [...catalog.values()];
}

window.bastilleIngredientCost = function ingredientCost(id, ingredientsOf, priceOf, path = new Set()) {
  const ingredients = ingredientsOf(id);
  if (!ingredients) return priceOf(id);
  if (path.has(id)) return 0;
  path.add(id);
  const cost = ingredients.reduce((sum, [part, quantity]) =>
    sum + quantity * ingredientCost(part, ingredientsOf, priceOf, path), 0);
  path.delete(id);
  return cost / window.bastilleBatchSize;
};

window.openLocalRegister = function (remote) {
  const key = "la-bastille-register-v1";
  const schema = {
    cabinet_state: {id:1,cabinet_name:"Smithfield",place:"Valentine",cash_balance:0,menu_items:[]},
    navigation_preferences: {id:1,item_order:[],version:0},
    resources: {id:"", name:"", stock:0, unit_price:0, category:"", active:true},
    recipes: {id:"", name:"", product_resource_id:"", output_quantity:window.bastilleBatchSize, active:true, recipe_type:"autre"},
    recipe_ingredients: {recipe_id:"", ingredient_resource_id:"", quantity:0},
    fabrication_plans: {recipe_id:"", quantity:0},
    suppliers: {id:"", resource_id:null, unit_price:null, supplier_name:null, telegram:null, location:null, active:true},
    orders: {id:"", resource_id:"", supplier_id:"", resource_name:"", supplier_name:null, supplier_location:"", supplier_telegram:null, quantity:0, unit_price:0, total_price:0, delivery_fee:0, status:"", origin:null, created_at:"", delivery_date:null, delivery_time:null, delivered_at:null},
    pricing: {product_resource_id:"", pharmacy_price:null, recommended_price:0, cabinet_return:0},
    pharmacy: {product_resource_id:"", pharmacy_quantity:0},
    movements: {id:"", resource_id:null, quantity_delta:0, unit_price:null, cash_delta:0, movement_type:"", production_unit_cost:null, note:null, effective_date:"", created_at:"", cash_balance_after:0, actor_name:"", details:null},
    unpaid_debts: {id:"", last_name:"", first_name:"", telegram:"", amount:0, debt_date:"", debt_time:"", created_by:"", created_at:""},
    bureau_messages: {id:"", body:"", author_id:"", author_name:"", created_at:"", attachment_path:null, attachment_name:null, attachment_type:null, attachment_size:null},
    attachments: {id:"", data:""},
  };
  const blank = () => Object.fromEntries(Object.entries(schema).map(([name,row]) =>
    [name, typeof row.id === "number" ? [structuredClone(row)] : []]));
  const badBackup = () => new Error("Ce fichier n’est pas une sauvegarde Smithfield valide.");
  const numericNullable = new Set(["unit_price","production_unit_cost","pharmacy_price","attachment_size"]);
  const validate = backup => {
    if (backup?.application !== "la-bastille" || backup.version !== 1 || !backup.tables) throw badBackup();
    const tables = blank();
    for (const [name,shape] of Object.entries(schema)) {
      const rows = backup.tables[name];
      if (!Array.isArray(rows) || (typeof shape.id === "number" && (rows.length !== 1 || rows[0]?.id !== 1))) throw badBackup();
      const ids = new Set();
      tables[name] = rows.map(row => {
        if (!row || typeof row !== "object" || Array.isArray(row)) throw badBackup();
        if (typeof shape.id === "string" && (!row.id || ids.has(row.id))) throw badBackup();
        ids.add(row.id);
        const record = {};
        for (const [field,defaultValue] of Object.entries(shape)) {
          const value = row[field] === undefined ? defaultValue : row[field];
          if (field === "output_quantity") {
            record[field] = window.bastilleBatchSize;
          } else if (field === "recipe_type") {
            record[field] = Object.hasOwn(window.bastilleRecipeTypes,value) ? value : "autre";
          } else if (field === "details") {
            if (value !== null && (!Number.isFinite(value?.stock_before) || !Number.isFinite(value?.stock_after))) throw badBackup();
            record[field] = value && {stock_before:value.stock_before,stock_after:value.stock_after};
          } else if (name === "cabinet_state" && field === "menu_items") {
            if (!Array.isArray(value)) throw badBackup();
            try {
              record[field] = value.map(saloonMenuItem);
            } catch (_) {
              throw badBackup();
            }
            if (new Set(record[field].map(item => item.id)).size !== value.length) throw badBackup();
          } else if (Array.isArray(defaultValue)) {
            if (!Array.isArray(value) || value.some(item => typeof item !== "string")) throw badBackup();
            record[field] = value;
          } else {
            const type = defaultValue === null ? (numericNullable.has(field) ? "number" : "string") : typeof defaultValue;
            if (!(value === null && defaultValue === null) && (typeof value !== type || (type === "number" && !Number.isFinite(value)))) throw badBackup();
            record[field] = value;
          }
        }
        if (name === "cabinet_state" && typeof row.telegram_owner_name === "string") record.telegram_owner_name = row.telegram_owner_name;
        if (name === "cabinet_state" && typeof row.telegram === "string") record.telegram = row.telegram;
        if (name === "attachments" && !/^data:[\w.+/-]+;base64,[\w+/=]*$/.test(record.data)) throw badBackup();
        return record;
      });
    }
    return tables;
  };
  const backup = tables => ({application:"la-bastille",version:1,tables});
  const read = () => {
    const raw = localStorage.getItem(key);
    return raw === null ? blank() : validate(JSON.parse(raw));
  };
  const write = tables => {
    localStorage.setItem(key,JSON.stringify(backup(tables)));
  };
  const readRegister = async () => remote ? (await remote.read()).tables ?? blank() : read();
  let pendingWrite = Promise.resolve();
  function changeRegister(operation) {
    const next = pendingWrite.then(async () => {
      if (!remote) {
        const tables = read();
        normalizeCounter(tables);
        const result = await operation(tables);
        normalizeCounter(tables);
        write(tables);
        return result;
      }
      const snapshot = await remote.read();
      const tables = snapshot.tables ?? blank();
      normalizeCounter(tables);
      const result = await operation(tables);
      normalizeCounter(tables);
      await remote.save(snapshot.version, tables);
      return result;
    });
    pendingWrite = next.catch(() => {});
    return next;
  }
  const actor = tables => remote?.profile()?.display_name || tables.cabinet_state[0].telegram_owner_name || "Smithfield";
  const status = (data,error=null) => ({data,error});
  const now = () => new Date().toISOString();
  const uid = () => crypto.randomUUID?.() || [...crypto.getRandomValues(new Uint32Array(4))].map(n=>n.toString(16)).join("-");
  function from(name) {
    const filters = [];
    const sorts = [];
    let action = "read", payload, limit = Infinity, singular = false;
    const query = {
      select() { return query; },
      eq(field,value) { filters.push(row=>row[field]===value); return query; },
      order(field,{ascending=true}={}) { sorts.push((a,b)=>String(a[field]??"").localeCompare(String(b[field]??""))*(ascending?1:-1)); return query; },
      limit(count) { limit=count; return query; },
      single() { singular=true; return query; },
      maybeSingle() { singular=true; return query; },
      insert(value) { action="insert"; payload=value; return query; },
      update(value) { action="update"; payload=value; return query; },
      delete() { action="delete"; return query; },
      then(resolve,reject) {
        return Promise.resolve().then(async()=>{
          try {
            const execute = tables => {
              const rows=tables[name];
              if (!rows) throw new Error("Registre local inconnu.");
              let selected=rows.filter(row=>filters.every(matches=>matches(row)));
              if (action==="insert") {
                selected=[payload].flat().map(record=>({...schema[name],id:uid(),created_at:now(),...record}));
                rows.push(...selected);
              }
              if (action==="update") selected.forEach(row=>Object.assign(row,payload));
              if (action==="delete") tables[name]=rows.filter(row=>!selected.includes(row));
              selected.sort((a,b)=>sorts.reduce((result,sort)=>result||sort(a,b),0));
              return singular ? selected[0]??null : selected.slice(0,limit);
            };
            const data = action==="read" ? execute(await readRegister()) : await changeRegister(execute);
            return status(data);
          } catch (error) { return status(null,error); }
        }).then(resolve,reject);
      }
    };
    return query;
  }
  const find = (rows,id) => rows.find(row=>row.id===id);
  const put = (rows,field,id,values) => {
    const row=rows.find(item=>item[field]===id);
    if (row) Object.assign(row,values);
    else rows.push({[field]:id,...values});
  };
  // Le comptoir est une quantité mise en vente, incluse dans le stock réel.
  const stockQuantity = (t,id) => Math.max(0,Number(find(t.resources,id)?.stock)||0);
  const counterQuantity = (t,id) => Math.min(stockQuantity(t,id),Math.max(0,Number(t.pharmacy.find(row=>row.product_resource_id===id)?.pharmacy_quantity)||0));
  function normalizeCounter(t) {
    for (const row of t.pharmacy) row.pharmacy_quantity=counterQuantity(t,row.product_resource_id);
  }
  const ingredientsFor = (tables, recipeId) =>
    tables.recipe_ingredients.filter(row=>row.recipe_id===recipeId);
  const recipeForProduct = (tables, id) => tables.recipes.find(row=>row.product_resource_id===id && row.active);
  const ingredientCost = (tables, id) => window.bastilleIngredientCost(id, productId => {
    const preparation = recipeForProduct(tables,productId);
    return preparation && ingredientsFor(tables,preparation.id).map(row=>[row.ingredient_resource_id,row.quantity]);
  }, productId => find(tables.resources,productId)?.unit_price??0);

  function movement(t,{p_resource_id:id=null,p_quantity_delta:quantity=0,p_unit_price:price=null,p_cash_delta:cash=0,p_movement_type:type,p_note:note=null,p_effective_date:date=now().slice(0,10)}, adjustStock=true) {
    const resource=find(t.resources,id);
    if (id && !resource) throw new Error("Article introuvable.");
    if (adjustStock && resource && resource.stock+quantity<0) throw new Error("Stock insuffisant.");
    const trackStock=adjustStock && !!resource;
    const before=resource?.stock;
    if (trackStock) {
      const listed=counterQuantity(t,id);
      resource.stock+=quantity;
      if (quantity<0 && listed>0) put(t.pharmacy,"product_resource_id",id,{pharmacy_quantity:Math.max(0,listed+quantity)});
    }
    const saleOrWithdrawal=["VENTE","PHARMACIE_VENTE","RETRAIT_STOCK"].includes(type);
    const productionUnitCost=saleOrWithdrawal &&
      (resource?.category===window.bastilleAlcoholResale || recipeForProduct(t,id)) ? ingredientCost(t,id) : null;
    const cabinet=t.cabinet_state[0];
    cabinet.cash_balance=Math.round((cabinet.cash_balance+cash)*100)/100;
    t.movements.push({id:uid(),resource_id:id,quantity_delta:quantity,unit_price:price,cash_delta:cash,movement_type:type,note,effective_date:date,created_at:now(),cash_balance_after:cabinet.cash_balance,actor_name:actor(t),production_unit_cost:productionUnitCost,details:trackStock?{stock_before:before,stock_after:resource.stock}:null});
    return true;
  }
  function order(t,{p_resource_id:id,p_supplier_id:supplierId,p_quantity:quantity,p_delivery_fee:fee=0,p_delivery_date:date=null,p_delivery_time:time=null},status="en_cours") {
    const supplier=find(t.suppliers,supplierId);
    const resource=find(t.resources,id);
    if (!supplier?.active || !resource?.active || supplier.resource_id!==id || !(quantity>0)) throw new Error("Commande invalide.");
    const price=supplier.unit_price??resource.unit_price;
    const fromKitchen=status==="a_commander";
    if (fromKitchen) {
      // Avant le champ origin, seules Les Cuisines créaient des lignes « À commander ».
      const draft=t.orders.find(row=>row.status==="a_commander" &&
        (row.origin==="kitchen" || row.origin==null) && row.resource_id===id &&
        row.supplier_id===supplierId && row.unit_price===price);
      if (draft) {
        draft.origin="kitchen";
        draft.quantity+=quantity;
        draft.total_price=Math.round(draft.quantity*price*100)/100;
        return true;
      }
    }
    t.orders.unshift({id:uid(),resource_id:id,supplier_id:supplierId,resource_name:resource.name,supplier_name:supplier.supplier_name,supplier_location:supplier.location,supplier_telegram:supplier.telegram,quantity,unit_price:price,total_price:Math.round(quantity*price*100)/100,delivery_fee:fee,status,origin:fromKitchen?"kitchen":"dashboard",created_at:now(),delivery_date:date,delivery_time:time});
    return true;
  }
  function openOrder(t,id) {
    const row=find(t.orders,id);
    if (!row || row.status==="livre") throw new Error("Cette commande ne peut plus être modifiée.");
    return row;
  }
  const prices = t => {
    const menu=t.cabinet_state[0].menu_items??[];
    function pricingFor(productId,sourceId,name) {
      const pricing=t.pricing.find(row=>row.product_resource_id===productId);
      const entry=menu.find(row=>window.saloonMenuMatchesArticle(row,{id:sourceId,name}));
      if (!entry) return pricing;
      return {...pricing,pharmacy_price:entry.price==null?null:entry.price/100};
    }
    return t.recipes.filter(row=>row.active).map(recipe=>{
      const id=recipe.product_resource_id;
      const name=find(t.resources,id)?.name??recipe.name;
      return {product_resource_id:id,product_name:name,pharmacy_sellable:!recipe.name.startsWith("__NON_PHARMACY__:"),...pricingFor(id,"recipe:"+recipe.id,name),recipe_type:recipe.recipe_type};
    }).concat(t.resources.filter(row=>row.active && row.category===window.bastilleAlcoholResale).map(resource=>({
      ...pricingFor(resource.id,"resource:"+resource.id,resource.name),
      product_resource_id:resource.id,product_name:resource.name,pharmacy_sellable:true,recipe_type:"alcool",resale:true
    })));
  };
  function directSaleCatalog(t) {
    const catalog=saloonMenuCatalog(t,id=>ingredientCost(t,id));
    return (t.cabinet_state[0].menu_items??[]).filter(entry=>entry.direct_price!==null).map(entry=>{
      const choice=catalog.find(item=>window.saloonMenuMatchesArticle(entry,item));
      const resourceId=choice?.id.startsWith("recipe:") ? find(t.recipes,choice.id.slice(7))?.product_resource_id : choice?.id.startsWith("resource:") ? choice.id.slice(9) : null;
      const resource=find(t.resources,resourceId);
      const cost=choice?.unit_cost??(resource?.unit_price>0?resource.unit_price:null);
      return {id:entry.id,name:entry.name,category:entry.category,price:entry.direct_price,cost:Number.isFinite(cost)&&cost>=0?cost:null,resource_id:resource?.active?resourceId:null,stock:stockQuantity(t,resourceId)};
    });
  }
  function directSaleQuote(t,lines) {
    if(!Array.isArray(lines)||!lines.length||lines.length>100) throw new Error("Ajoute au moins un article à la vente.");
    const catalog=directSaleCatalog(t), byResource=new Map(), seen=new Set();
    const rows=lines.map(line=>{
      const item=catalog.find(row=>row.id===line.id);
      if(!item||!item.resource_id||item.cost===null) throw new Error("Article, stock ou coût indisponible sur la carte.");
      if(seen.has(line.id)||!Number.isSafeInteger(line.quantity)||line.quantity<1||line.quantity>100000) throw new Error("Quantité de vente invalide.");
      seen.add(line.id);
      byResource.set(item.resource_id,(byResource.get(item.resource_id)||0)+line.quantity);
      if(byResource.get(item.resource_id)>item.stock) throw new Error("Stock insuffisant : "+item.name+".");
      return {id:item.id,resource_id:item.resource_id,name:item.name,quantity:line.quantity,price:item.price,cost:item.cost};
    });
    const total=rows.reduce((sum,row)=>sum+row.quantity*row.price,0);
    const returnCents=Math.round((rows.reduce((sum,row)=>sum+row.quantity*row.cost,0)+Number.EPSILON)*100);
    return {rows,total,returnCents,signature:JSON.stringify(rows.map(row=>[row.id,row.resource_id,row.quantity,row.price,row.cost]))};
  }
  const queries = {
    get_saloon_menu:t=>t.cabinet_state[0].menu_items??[],
    get_direct_sale_catalog:directSaleCatalog,
    quote_direct_sale:(t,p)=>directSaleQuote(t,p.lines),
    get_saloon_menu_catalog:t=>saloonMenuCatalog(t,productId=>ingredientCost(t,productId)),
    get_fabrication_plans:t=>t.fabrication_plans,
    get_orders_v2:t=>t.orders,
    get_recipe_pricing:prices,
    get_movement_history_with_balance:t=>t.movements,
    get_pharmacy_inventory:t=>prices(t).map(row=>({...row,stock_quantity:stockQuantity(t,row.product_resource_id),pharmacy_quantity:counterQuantity(t,row.product_resource_id)})),
    get_bureau_messages:(t,p)=>t.bureau_messages.slice(-p.p_limit),
  };
  const mutations = {
    rename_supplier_product(t,{id, previous_name, name}) {
      const product = find(t.resources,id);
      if (!product?.active || !t.suppliers.some(supplier=>supplier.active && supplier.resource_id===id)) {
        throw new Error("Produit fournisseur introuvable.");
      }
      const normalize = value => String(value??"").trim().toLocaleUpperCase("fr-FR");
      const newName = normalize(name);
      const oldName = normalize(product.name);
      if (!newName || newName.length>100) throw new Error("Saisis un nom de 1 à 100 caractères.");
      if (normalize(previous_name)!==oldName) throw new Error("Le nom a changé. Actualise le registre puis réessaie.");
      if (t.resources.some(resource=>resource.id!==id && normalize(resource.name)===newName)) {
        throw new Error("Un autre produit porte déjà ce nom.");
      }

      const sourceIds = new Set(["resource:"+id]);
      for (const recipe of t.recipes.filter(recipe=>recipe.product_resource_id===id)) {
        const flags = recipe.name.match(/^(?:(?:__NON_PHARMACY__|__NO_QUICK_STOCK__):)*/)[0];
        recipe.name = flags+newName;
        sourceIds.add("recipe:"+recipe.id);
      }
      const uniqueOldName = !t.resources.some(resource=>resource.id!==id && normalize(resource.name)===oldName);
      for (const entry of t.cabinet_state[0].menu_items??[]) {
        if (entry.source_id ? sourceIds.has(entry.source_id) : uniqueOldName && normalize(entry.name)===oldName) {
          entry.name = newName;
        }
      }
      product.name = newName;
      return true;
    },
    save_saloon_menu_item(t,{item}) {
      const cabinet = t.cabinet_state[0];
      const entries = cabinet.menu_items ?? [];
      const previous = find(entries,item.id);
      if (item.id && !previous) throw new Error("Cet article a été retiré de la carte.");
      const choice = find(saloonMenuCatalog(t),item.source_id);
      const retained = previous && item.source_id==="saved:"+previous.id;
      if (!choice && !retained) throw new Error("Choisis un article de la liste.");
      if (choice && !(previous && window.saloonMenuMatchesArticle(previous,choice)) &&
          entries.some(entry=>window.saloonMenuMatchesArticle(entry,choice))) {
        throw new Error("Cet article figure déjà sur la carte.");
      }
      const saved = saloonMenuItem({
        ...item, id:item.id||uid(), name:choice?.name??previous.name,
        source_id:choice?.id??previous.source_id
      });
      cabinet.menu_items = entries.filter(entry => entry.id !== saved.id).concat(saved);
      return cabinet.menu_items;
    },
    delete_saloon_menu_item(t,{id}) {
      const cabinet = t.cabinet_state[0];
      cabinet.menu_items = (cabinet.menu_items ?? []).filter(entry => entry.id !== id);
      return cabinet.menu_items;
    },
    pay_direct_sale(t,p) {
      const member=remote?.profile();
      if(remote&&!member?.grade) throw new Error("Connexion nécessaire.");
      if(typeof p.sale_id!=="string"||!/^[-a-zA-Z0-9]{12,80}$/.test(p.sale_id)) throw new Error("Identifiant de vente invalide.");
      const tag=" [vente:"+String(member?.id??"local")+":"+p.sale_id+"]";
      const existing=t.movements.filter(row=>row.movement_type==="RETRAIT_STOCK"&&String(row.note||"").endsWith(tag));
      if(existing.length) {
        const rows=existing.map(row=>({name:find(t.resources,row.resource_id)?.name??"Article",quantity:-row.quantity_delta,price:Math.round(row.unit_price*100),cost:row.production_unit_cost}));
        return {total:rows.reduce((sum,row)=>sum+row.quantity*row.price,0),returnCents:Math.round((rows.reduce((sum,row)=>sum+row.quantity*row.cost,0)+Number.EPSILON)*100),alreadyPaid:true,paidAt:existing[0].created_at};
      }
      const quote=directSaleQuote(t,p.lines);
      if(quote.signature!==p.signature) throw new Error("Le tarif ou le coût a changé. Valide de nouveau le panier avant le paiement.");
      for(const row of quote.rows) {
        movement(t,{p_resource_id:row.resource_id,p_quantity_delta:-row.quantity,p_unit_price:row.price/100,p_cash_delta:0,p_movement_type:"RETRAIT_STOCK",p_note:"Vente directe payée · coût à reverser au saloon"+tag});
        t.movements[t.movements.length-1].production_unit_cost=row.cost;
      }
      return {total:quote.total,returnCents:quote.returnCents,paidAt:t.movements[t.movements.length-quote.rows.length].created_at};
    },
    apply_movement:movement,
    create_order_v2:order,
    update_order_delivery_fee(t,p) { openOrder(t,p.p_order_id).delivery_fee=p.p_delivery_fee; return true; },
    update_order_schedule(t,p) {
      Object.assign(openOrder(t,p.p_order_id),{delivery_date:p.p_delivery_date,delivery_time:p.p_delivery_time});
      return true;
    },
    start_order(t,p) { mutations.update_order_schedule(t,p); openOrder(t,p.p_order_id).status="en_cours"; return true; },
    deliver_order(t,p) {
      const row=openOrder(t,p.p_order_id);
      if (row.status!=="en_cours") throw new Error("Démarre la commande avant de la réceptionner.");
      const fee=p.p_delivery_fee;
      movement(t,{p_resource_id:row.resource_id,p_quantity_delta:row.quantity,p_unit_price:row.unit_price,p_cash_delta:-row.total_price,p_movement_type:"ACHAT",p_note:"Réception de commande"});
      if (fee) movement(t,{p_cash_delta:-fee,p_movement_type:"FRAIS_LIVRAISON",p_note:row.resource_name});
      Object.assign(row,{status:"livre",delivery_fee:fee,delivered_at:now()});
      return true;
    },
    delete_orders(t,{p_order_ids:ids}) {
      if (!Array.isArray(ids) || !ids.length) throw new Error("Sélectionne les commandes à effacer.");
      const selected=new Set(ids);
      for (const id of selected) openOrder(t,id);
      t.orders=t.orders.filter(row=>!selected.has(row.id));
      return selected.size;
    },
    delete_order(t,p) { mutations.delete_orders(t,{p_order_ids:[p.p_order_id]}); return true; },
    admin_set_recipe_pricing(t,p) {
      put(t.pricing,"product_resource_id",p.p_product_resource_id,{pharmacy_price:p.p_pharmacy_price,recommended_price:p.p_recommended_price,cabinet_return:p.p_cabinet_return});
      return true;
    },
    reset_fabrication_plan(t,p) { t.fabrication_plans=t.fabrication_plans.filter(row=>row.recipe_id!==p.p_recipe_id); return true; },
    cancel_fabrication_plan(t,p) {
      if (remote && !remote.admin(remote.profile())) throw new Error("Action réservée à la direction.");
      const current=t.fabrication_plans.find(row=>row.recipe_id===p.p_recipe_id);
      if (!current || current.quantity!==p.p_expected_quantity) {
        throw new Error("La planification a changé. Actualise le registre puis réessaie.");
      }
      return mutations.reset_fabrication_plan(t,p);
    },
    remove_supplier_place(t,p) {
      for (const supplier of t.suppliers) {
        if ((supplier.location||"").trim()===p.p_location) supplier.active=false;
      }
      return true;
    },
    remove_ingredient(t,p) {
      const resource=find(t.resources,p.p_resource_id);
      if (t.recipe_ingredients.some(row=>row.ingredient_resource_id===resource.id && find(t.recipes,row.recipe_id)?.active)) throw new Error("Cet ingrédient est utilisé dans une recette.");
      resource.active=false;
      t.suppliers.filter(row=>row.resource_id===resource.id).forEach(row=>row.active=false);
      return true;
    },
    save_recipe_ingredients(t,{p_recipe_id:id,p_ingredients:entries}) {
      const recipe=find(t.recipes,id);
      if (!recipe?.active || !Array.isArray(entries)) throw new Error("Recette introuvable.");
      const ids=new Set();
      const rows=entries.map(row=>{
        const resource=find(t.resources,row.ingredient_resource_id);
        if (!resource?.active || resource.category===window.bastilleAlcoholResale || !Number.isFinite(row.quantity) || row.quantity<=0 || ids.has(resource.id)) {
          throw new Error("Ingrédient ou quantité invalide.");
        }
        ids.add(resource.id);
        return {recipe_id:id,ingredient_resource_id:resource.id,quantity:row.quantity};
      });
      const path=new Set();
      const verified=new Set();
      function check(productId) {
        if (path.has(productId)) throw new Error("Une recette ne peut pas dépendre d’elle-même, même via une autre préparation.");
        const preparation=recipeForProduct(t,productId);
        if (!preparation || verified.has(productId)) return;
        path.add(productId);
        const ingredients=preparation.id===id ? rows : ingredientsFor(t,preparation.id);
        ingredients.forEach(row=>check(row.ingredient_resource_id));
        path.delete(productId);
        verified.add(productId);
      }
      check(recipe.product_resource_id);
      t.recipe_ingredients=t.recipe_ingredients.filter(row=>row.recipe_id!==id).concat(rows);
      return mutations.reset_fabrication_plan(t,{p_recipe_id:id});
    },
    save_recipe_sheet(t,{id,previous,next}) {
      const recipe=find(t.recipes,id);
      const product=recipe&&find(t.resources,recipe.product_resource_id);
      if (!recipe?.active || !product) throw new Error("Recette introuvable.");
      const nameKey=value=>String(value??"").trim().toLocaleUpperCase("fr-FR");
      const typeKey=value=>Object.hasOwn(window.bastilleRecipeTypes,value)?value:"autre";
      const sameIngredients=(a,b)=>Object.keys(a).length===Object.keys(b).length &&
        Object.entries(a).every(([key,quantity])=>quantity===b[key]);
      const currentIngredients=Object.fromEntries(ingredientsFor(t,id)
        .filter(row=>row.quantity>0).map(row=>[row.ingredient_resource_id,row.quantity]));
      const currentName=nameKey(product.name);
      const currentType=typeKey(recipe.recipe_type);
      const previousIngredients=Object.fromEntries(Object.entries(previous.ingredients).filter(([,n])=>n>0));
      if (currentName!==nameKey(previous.name) || currentType!==typeKey(previous.type) ||
          !sameIngredients(currentIngredients,previousIngredients)) {
        throw new Error("Cette recette a changé depuis son ouverture. Actualise le registre pour reprendre la dernière version.");
      }
      const name=nameKey(next.name);
      if (!name || !Object.hasOwn(window.bastilleRecipeTypes,next.type)) throw new Error("Indique un nom et un type de recette.");
      if (name!==currentName && t.resources.some(resource=>resource.id!==product.id && nameKey(resource.name)===name)) {
        throw new Error("Un autre produit porte déjà ce nom.");
      }
      const changedIngredients=!sameIngredients(currentIngredients,next.ingredients);
      if (changedIngredients) {
        mutations.save_recipe_ingredients(t,{p_recipe_id:id,p_ingredients:Object.entries(next.ingredients)
          .map(([ingredient_resource_id,quantity])=>({ingredient_resource_id,quantity}))});
      }
      if (name!==currentName) {
        product.name=name;
        const flags=recipe.name.match(/^(?:(?:__NON_PHARMACY__|__NO_QUICK_STOCK__):)*/)[0];
        recipe.name=flags+name;
      }
      if (next.type!==currentType) recipe.recipe_type=next.type;
      return changedIngredients||name!==currentName||next.type!==currentType;
    },
    archive_recipe(t,{p_recipe_id:id}) {
      const recipe=find(t.recipes,id);
      if (!recipe?.active) throw new Error("Recette introuvable.");
      mutations.remove_ingredient(t,{p_resource_id:recipe.product_resource_id});
      recipe.active=false;
      return mutations.reset_fabrication_plan(t,{p_recipe_id:id});
    },
    craft_recipe(t,p) {
      const recipe=find(t.recipes,p.p_recipe_id);
      if (!recipe?.active || !Number.isSafeInteger(p.p_quantity) || p.p_quantity<1) throw new Error("Indique un nombre entier de fournées.");
      const plan=t.fabrication_plans.find(row=>row.recipe_id===recipe.id);
      if (p.p_expected_plan_quantity!==undefined &&
          (plan?.quantity!==p.p_expected_plan_quantity || p.p_quantity!==p.p_expected_plan_quantity)) {
        throw new Error("La planification a changé. Actualise le registre puis réessaie.");
      }
      const ingredients=ingredientsFor(t,recipe.id);
      const size=window.bastilleBatchSize;
      const cost=ingredientCost(t,recipe.product_resource_id);
      const product=find(t.resources,recipe.product_resource_id);
      const note=product?.name||recipe.name;
      for (const ingredient of ingredients) {
        const price=ingredientCost(t,ingredient.ingredient_resource_id);
        movement(t,{p_resource_id:ingredient.ingredient_resource_id,p_quantity_delta:-ingredient.quantity*p.p_quantity,p_unit_price:price,p_movement_type:"CONSOMMATION_FAB",p_note:note});
      }
      movement(t,{p_resource_id:recipe.product_resource_id,p_quantity_delta:p.p_quantity*size,p_unit_price:cost,p_movement_type:"FABRICATION",p_note:note});
      if (plan) plan.quantity=Math.max(0,plan.quantity-p.p_quantity);
      return true;
    },
    queue_recipe_missing_with_suppliers(t,p) {
      const recipe=find(t.recipes,p.p_recipe_id);
      if (!recipe?.active || !Number.isSafeInteger(p.p_quantity) || p.p_quantity<1) throw new Error("Indique un nombre entier de fournées.");
      const activeRecipeIds=new Set(t.recipes.filter(item=>item.active).map(item=>item.id));
      const planned=new Map(t.fabrication_plans.filter(plan=>activeRecipeIds.has(plan.recipe_id))
        .map(plan=>[plan.recipe_id,plan.quantity]));
      planned.set(recipe.id,p.p_quantity);
      const needs=new Map();
      for (const row of t.recipe_ingredients) {
        const batches=planned.get(row.recipe_id);
        if (batches>0) needs.set(row.ingredient_resource_id,
          (needs.get(row.ingredient_resource_id)??0)+row.quantity*batches);
      }
      let added=0;
      for (const row of ingredientsFor(t,recipe.id)) {
        const id=row.ingredient_resource_id;
        if (recipeForProduct(t,id)) continue;
        const pending=t.orders.filter(item=>item.resource_id===id &&
          (item.status==="a_commander" || item.status==="en_cours")).reduce((sum,item)=>sum+item.quantity,0);
        const quantity=(needs.get(id)??0)-stockQuantity(t,id)-pending;
        if (quantity<=0) continue;
        order(t,{p_resource_id:id,p_supplier_id:p.p_supplier_choices[id],p_quantity:quantity},"a_commander");
        added++;
      }
      put(t.fabrication_plans,"recipe_id",recipe.id,{quantity:p.p_quantity});
      return added;
    },
    set_pharmacy_quantity(t,p) {
      const id=p.p_product_resource_id;
      const item=prices(t).find(row=>row.product_resource_id===id);
      if (!find(t.resources,id)?.active || !item || item.pharmacy_sellable===false) throw new Error("Article indisponible au comptoir.");
      if (p.p_expected_quantity!==counterQuantity(t,id)) throw new Error("Le comptoir a changé. Actualise-le avant de valider.");
      if (!Number.isSafeInteger(p.p_quantity) || p.p_quantity<0 || p.p_quantity>stockQuantity(t,id)) throw new Error("La quantité mise en vente doit être comprise entre zéro et le stock disponible.");
      put(t.pharmacy,"product_resource_id",id,{pharmacy_quantity:p.p_quantity});
      return true;
    },
    record_pharmacy_count(t,p) {
      const id=p.p_product_resource_id;
      const resource=find(t.resources,id);
      const item=prices(t).find(row=>row.product_resource_id===id);
      if (!resource?.active || !item || item.pharmacy_sellable===false) throw new Error("Article indisponible au comptoir.");
      const previous=counterQuantity(t,id);
      const current=p.p_current_quantity;
      if (!Number.isFinite(previous) || previous<0 || !Number.isSafeInteger(current) || current<0) throw new Error("Indique une quantité entière positive ou nulle.");
      if (p.p_expected_quantity!==previous) throw new Error("Le comptoir a changé depuis le dernier affichage. Actualise-le avant de valider.");
      if (current>previous) throw new Error("La quantité restante ne peut pas dépasser la quantité mise en vente. Utilise le réapprovisionnement à gauche.");
      const sold=previous-current;
      const price=item.pharmacy_price;
      if (sold && (!Number.isFinite(price) || price<=0)) {
        throw new Error("Renseigne le prix de vente au comptoir avant de valider la vente.");
      }
      const revenue=sold ? Math.round(sold*price*100)/100 : 0;
      if (sold) {
        movement(t,{p_resource_id:id,p_quantity_delta:-sold,p_cash_delta:revenue,p_unit_price:price,p_movement_type:"PHARMACIE_VENTE",p_note:resource.name||"Vente au comptoir"});
      }
      return {sold_quantity:sold,revenue};
    },
    post_bureau_message_v2(t,p) {
      t.bureau_messages.push({id:uid(),body:p.p_body,author_id:remote?.profile()?.id||"local",author_name:actor(t),created_at:now(),attachment_path:p.p_attachment_path,attachment_name:p.p_attachment_name,attachment_type:p.p_attachment_type,attachment_size:p.p_attachment_size});
      return true;
    },
    delete_bureau_message(t,p) {
      const message=find(t.bureau_messages,p.p_message_id);
      t.bureau_messages=t.bureau_messages.filter(row=>row.id!==p.p_message_id);
      t.attachments=t.attachments.filter(row=>row.id!==message?.attachment_path);
      return null;
    }
  };
  const mediaType = /^(image\/(png|jpeg|gif|webp)|video\/(mp4|webm)|audio\/(mpeg|ogg|wav))$/;
  return {
    from,
    async rpc(name,p={}) {
      try {
        if (Object.hasOwn(queries,name)) return status(queries[name](await readRegister(),p));
        if (!Object.hasOwn(mutations,name)) throw new Error("Action indisponible dans le registre.");
        return status(await changeRegister(tables => mutations[name](tables,p)));
      } catch (error) { return status(null,error); }
    },
    storage:{from:()=>({
      async upload(path,file) {
        try {
          const bytes=new Uint8Array(await file.arrayBuffer());
          let binary="";
          for(let i=0;i<bytes.length;i+=8192) binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
          const type=mediaType.test(file.type)?file.type:"application/octet-stream";
          await changeRegister(tables => tables.attachments.push({id:path,data:"data:"+type+";base64,"+btoa(binary)}));
          return status(true);
        } catch(error) { return status(null,error); }
      },
      async remove(paths) {
        await changeRegister(tables => {
          tables.attachments=tables.attachments.filter(row=>!paths.includes(row.id));
        });
      },
      async createSignedUrl(path) {
        const data=find((await readRegister()).attachments,path)?.data;
        if (!data) return status(null,new Error("Pièce jointe introuvable."));
        const [header,content]=data.split(",");
        const type=header.slice(5,-7);
        const bytes=Uint8Array.from(atob(content),char=>char.charCodeAt(0));
        return status({signedUrl:URL.createObjectURL(new Blob([bytes],{type:mediaType.test(type)?type:"application/octet-stream"}))});
      }
    })},
    exportBackup:async()=>backup(await readRegister()),
    localBackup:()=>backup(read()),
    emptyRegister:blank,
    previousBackup() {
      const saved=localStorage.getItem(key+"-avant-import");
      return saved ? backup(validate(JSON.parse(saved))) : null;
    },
    validateBackup:validate,
    async restore(tables) {
      await changeRegister(current => {
        localStorage.setItem(key+"-avant-import",JSON.stringify(backup(current)));
        Object.assign(current,tables);
      });
    },
    reset:()=>changeRegister(tables => Object.assign(tables,blank()))
  };
};
