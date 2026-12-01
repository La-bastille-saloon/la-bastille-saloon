"use strict";

window.openSaloonMenu = function ({db, canEdit, money, costDetail, esc, toast}) {
  const byId = id => document.getElementById(id);
  const form = byId("saloonMenuForm");
  const article = byId("saloonMenuName");
  const category = byId("saloonMenuCategory");
  const price = byId("saloonMenuPrice");
  const unitCostHint = byId("saloonMenuUnitCost");
  const directPrice = byId("saloonMenuDirectPrice");
  const save = byId("saloonMenuSave");
  const cancel = byId("saloonMenuCancel");
  const publicStatus = byId("saloonMenuStatus");
  const managementStatus = byId("saloonMenuManagementStatus");
  const sections = byId("saloonMenuSections");
  const management = byId("saloonMenuManagementEntries");
  const categories = window.saloonMenuCategories;
  const labels = window.bastilleRecipeTypes;
  const matchesArticle = window.saloonMenuMatchesArticle;
  const collator = new Intl.Collator("fr", {sensitivity:"base"});
  let entries = [];
  let catalog = [];
  let editingId = null;
  let revision = 0;
  let busy = false;

  category.replaceChildren(...categories.map(key => new Option(labels[key],key)));
  const formatPrice = cents => cents === null ? "—" : money(cents / 100);
  const cents = input => input.value === "" ? null : Math.round(input.valueAsNumber * 100);

  function renderUnitCost(choice) {
    unitCostHint.hidden = !article.value;
    unitCostHint.textContent = "";
    if (!article.value) return;
    const resale = choice && choice.group !== "Recettes";
    if (Number.isFinite(choice?.unit_cost)) {
      const label = resale ? "Prix d’achat fournisseur par unité" : "Coût de fabrication par unité";
      unitCostHint.textContent = `${label} : ${money(choice.unit_cost)}${costDetail(choice.unit_cost)}`;
    } else {
      unitCostHint.textContent = resale
        ? "Prix fournisseur non renseigné."
        : "Coût de fabrication indisponible.";
    }
  }

  function renderArticles(selection=article.value) {
    const edited = entries.find(item=>item.id===editingId);
    const editedChoice = edited && catalog.find(item=>matchesArticle(edited,item));
    const choices = catalog.filter(item=>item===editedChoice || !entries.some(entry=>matchesArticle(entry,item)));
    if (edited && !editedChoice) {
      choices.push({id:"saved:"+edited.id,name:edited.name,category:edited.category});
    }
    const placeholder = new Option(choices.length ? "Choisir un article" : "Aucun article disponible","",true,true);
    placeholder.disabled = true;
    article.replaceChildren(placeholder);
    for (const key of categories) {
      const items = choices.filter(item=>item.category===key);
      if (!items.length) continue;
      const options = document.createElement("optgroup");
      options.label = labels[key];
      options.append(...items.sort((a,b)=>collator.compare(a.name,b.name))
        .map(item=>new Option(item.name,item.id)));
      article.append(options);
    }
    if (choices.some(item=>item.id===selection)) article.value = selection;
    renderUnitCost(catalog.find(item=>item.id===article.value));
  }

  function resetForm() {
    editingId = null;
    form.reset();
    save.textContent = "Ajouter à la carte";
    cancel.hidden = true;
    renderArticles("");
  }

  function render() {
    const groups = categories.map(key => ({
      key,
      items:entries.filter(item=>item.category===key).sort((a,b)=>collator.compare(a.name,b.name))
    })).filter(group=>group.items.length);

    publicStatus.textContent = groups.length ? "" : "La carte est en préparation.";
    managementStatus.textContent = groups.length ? "" : "Aucun article sur la carte.";
    const panels = [
      {id:"bar", title:"Boissons", keys:["alcool","boisson","boisson_chaude"]},
      {id:"menus", title:"Menus", keys:["menu"]},
      {id:"entrees", title:"Entrées", keys:["entree"]},
      {id:"plats", title:"Plats", keys:["plat"]},
      {id:"desserts", title:"Desserts", keys:["dessert"]},
      {id:"tabac", title:"Tabac et autres", keys:["tabac","autre"]}
    ];
    const renderPanel = ({id,title,keys}) => {
      const currentGroups = keys.map(key=>groups.find(group=>group.key===key)).filter(Boolean);
      if (!currentGroups.length) return "";
      return `
        <section class="saloon-menu-panel saloon-menu-panel--${id}" aria-labelledby="saloon-menu-${id}">
          <h3 id="saloon-menu-${id}">${title}</h3>
          <div class="saloon-menu-rate-labels" aria-hidden="true">
            <span>À la carte</span><span>Vente directe</span>
          </div>
          ${currentGroups.map(({key,items}) => `
            <div class="saloon-menu-category">
              ${keys.length>1 ? `<h4>${id==="bar"&&key==="boisson"?"Boissons fraîches":labels[key]}</h4>` : ""}
              <ul class="saloon-menu-items" role="list">
                ${items.map(item => `
                  <li class="saloon-menu-item">
                    <span class="saloon-menu-item-name">${esc(item.name)}</span>
                    <span class="saloon-menu-rate"><span class="saloon-menu-reader-label">À la carte </span>${formatPrice(item.price)}</span>
                    <span class="saloon-menu-rate"><span class="saloon-menu-reader-label">Vente directe </span>${formatPrice(item.direct_price)}</span>
                  </li>
                `).join("")}
              </ul>
            </div>
          `).join("")}
        </section>
      `;
    };
    sections.innerHTML = groups.length ? panels.map(panel => renderPanel(panel) + (panel.id==="menus" ? `
      <figure class="saloon-menu-portrait">
        <img src="assets/bastille-facade-illustree.webp" alt="La façade en bois du Smithfield à Valentine" width="2160" height="720" loading="lazy" decoding="async">
      </figure>
    ` : "")).join("") : "";

    management.innerHTML = canEdit() && groups.length ? `
      <table class="saloon-menu-editor-table">
        <thead><tr><th scope="col">Article</th><th scope="col">À la carte</th><th scope="col">Vente directe</th><th scope="col">Actions</th></tr></thead>
        ${groups.map(({key,items}) => `
          <tbody>
            <tr class="saloon-menu-editor-category"><th colspan="4" scope="rowgroup">${labels[key]}</th></tr>
            ${items.map(item => `
          <tr>
            <th scope="row">${esc(item.name)}</th>
            <td>${formatPrice(item.price)}</td><td>${formatPrice(item.direct_price)}</td>
            <td><div class="saloon-menu-row-actions">
              <button type="button" class="btn secondary" data-menu-edit="${esc(item.id)}" aria-label="Modifier ${esc(item.name)}">Modifier</button>
              <button type="button" class="btn danger" data-menu-delete="${esc(item.id)}" aria-label="Retirer ${esc(item.name)}">Retirer</button>
            </div></td>
          </tr>`).join("")}
          </tbody>
        `).join("")}
      </table>
    ` : "";
  }

  async function load() {
    if (busy) return;
    const current = ++revision;
    if (!entries.length) publicStatus.textContent = managementStatus.textContent = "Chargement de la carte…";
    const [{data,error}, choices] = await Promise.all([
      db.rpc("get_saloon_menu"),
      canEdit() ? db.rpc("get_saloon_menu_catalog") : {data:[]}
    ]);
    if (current !== revision) return;
    if (error) {
      publicStatus.textContent = managementStatus.textContent = "Impossible de charger la carte.";
      return;
    }
    entries = data;
    catalog = choices.data??[];
    renderArticles();
    render();
    if (choices.error) managementStatus.textContent = "Impossible de charger la liste des articles.";
  }

  async function change(action, args, success) {
    if (!canEdit() || busy) return;
    const current = ++revision;
    busy = true;
    for (const control of form.elements) control.disabled = true;
    try {
      const {data,error} = await db.rpc(action,args);
      if (current !== revision) return;
      if (error) {
        managementStatus.textContent = error.message;
        return;
      }
      entries = data;
      if (action === "save_saloon_menu_item" || editingId === args.id) resetForm();
      else renderArticles();
      render();
      toast(success);
    } finally {
      busy = false;
      for (const control of form.elements) control.disabled = false;
    }
  }

  article.addEventListener("change",()=>{
    const choice = catalog.find(item=>item.id===article.value);
    if (choice) category.value = choice.category;
    renderUnitCost(choice);
  });

  form.addEventListener("submit",event=>{
    event.preventDefault();
    if (!canEdit() || busy) return;
    const item = {id:editingId,source_id:article.value,category:category.value,price:cents(price),direct_price:cents(directPrice)};
    if (!item.source_id || (item.price === null && item.direct_price === null)) {
      managementStatus.textContent = "Choisis un article et indique au moins un prix.";
      return;
    }
    change("save_saloon_menu_item",{item},editingId ? "Article modifié." : "Article ajouté à la carte.");
  });

  cancel.addEventListener("click",resetForm);
  management.addEventListener("click",event=>{
    const button = event.target.closest("button[data-menu-edit],button[data-menu-delete]");
    if (!canEdit() || busy || !button) return;
    const item = entries.find(entry=>entry.id===(button.dataset.menuEdit??button.dataset.menuDelete));
    if (!item) return;
    if (button.dataset.menuDelete) {
      if (window.confirm(`Retirer « ${item.name} » de la carte ?`)) {
        change("delete_saloon_menu_item",{id:item.id},"Article retiré de la carte.");
      }
      return;
    }
    editingId = item.id;
    const choice = catalog.find(entry=>matchesArticle(item,entry));
    renderArticles(choice?.id??"saved:"+item.id);
    category.value = item.category;
    price.value = item.price === null ? "" : (item.price / 100).toFixed(2);
    directPrice.value = item.direct_price === null ? "" : (item.direct_price / 100).toFixed(2);
    save.textContent = "Enregistrer la modification";
    cancel.hidden = false;
    article.focus();
  });

  return {load,clear() {
    revision++;
    entries = [];
    catalog = [];
    resetForm();
    render();
  }};
};
