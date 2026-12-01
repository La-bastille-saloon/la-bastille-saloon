"use strict";
window.openDirectSale = function ({db,account,money,esc,onPaid}) {
  const $=id=>document.getElementById(id);
  const article=$("directSaleArticle"), qty=$("directSaleQty"), body=$("directSaleRows"), status=$("directSaleStatus");
  const add=$("directSaleAdd"), validate=$("directSaleValidate"), pay=$("directSalePay"), reset=$("directSaleReset");
  const empty=()=>({lines:[],saleId:null,signature:null,receipt:null});
  const collator=new Intl.Collator("fr",{sensitivity:"base"});
  let profileId=null, basket=empty(), catalog=[], busy=false, timer=null, revision=0, message="";
  const key=()=>"smithfield-direct-sale-v1:"+profileId;
  function persist(){if(profileId)try{localStorage.setItem(key(),JSON.stringify(basket));}catch(_){}}
  function stopTimer(){if(timer!==null)clearInterval(timer);timer=null;}
  function restore(){
    basket=empty();
    try{
      const data=JSON.parse(localStorage.getItem(key())||"null");
      if(data&&Array.isArray(data.lines)&&data.lines.every(row=>typeof row.id==="string"&&Number.isSafeInteger(row.quantity)&&row.quantity>0))basket={...empty(),...data};
    }catch(_){}
    if(basket.receipt&&Date.now()>=basket.receipt.expiresAt){basket=empty();persist();}
  }
  function clear(){stopTimer();basket=empty();message="";qty.value="1";article.value="";persist();render();}
  function startTimer(){
    stopTimer();
    if(!basket.receipt)return;
    const tick=()=>{
      if(Date.now()>=basket.receipt.expiresAt){clear();return;}
      renderStatus();
    };
    tick();if(basket.receipt)timer=setInterval(tick,1000);
  }
  function renderStatus(){
    status.textContent=basket.receipt?"Vente payée · note le montant à reverser. Effacement dans "+Math.max(0,Math.ceil((basket.receipt.expiresAt-Date.now())/1000))+" s.":message;
  }
  function totals(){
    let total=0,cost=0,valid=basket.lines.length>0;
    for(const line of basket.lines){
      const item=catalog.find(row=>row.id===line.id);
      if(!item||item.cost===null||!item.resource_id||line.quantity>item.stock)valid=false;
      total+=line.quantity*(item?.price??line.price??0);
      cost+=line.quantity*(item?.cost??line.cost??0);
    }
    return {total,returnCents:Math.round((cost+Number.EPSILON)*100),valid};
  }
  function render(){
    const previous=article.value;
    const locked=busy||!profileId||!!basket.receipt;
    article.replaceChildren(new Option("Choisir un article",""));
    for(const category of window.saloonMenuCategories){
      const group=document.createElement("optgroup");group.label=window.bastilleRecipeTypes[category]||category;
      for(const item of catalog.filter(row=>row.category===category).sort((a,b)=>collator.compare(a.name,b.name))){
        const option=new Option(item.name+" · "+money(item.price/100)+" ("+item.stock+" en stock)",item.id);
        option.disabled=!item.resource_id||item.cost===null||item.stock<1;
        group.append(option);
      }
      if(group.children.length)article.append(group);
    }
    article.value=previous;
    const quote=totals();
    body.innerHTML=basket.lines.length?basket.lines.map(line=>{
      const item=catalog.find(row=>row.id===line.id), name=basket.receipt?line.name:(item?.name??line.name??"Article retiré");
      const price=basket.receipt?line.price:(item?.price??line.price??0);
      return '<tr><td>'+esc(name)+'</td><td>'+line.quantity+'</td><td>'+money(price/100)+'</td><td>'+money(price*line.quantity/100)+'</td><td>'+(basket.receipt?'':'<button type="button" class="btn secondary" data-remove-sale="'+esc(line.id)+'" '+(locked?'disabled':'')+'>Retirer</button>')+'</td></tr>';
    }).join(""):'<tr><td colspan="5" class="empty">Aucun article ajouté.</td></tr>';
    $("directSaleTotal").textContent=money((basket.receipt?.total??quote.total)/100);
    $("directSaleReturn").textContent=money((basket.receipt?.returnCents??quote.returnCents)/100);
    article.disabled=qty.disabled=add.disabled=locked;
    validate.disabled=locked||!quote.valid;
    pay.disabled=locked||!basket.signature||!quote.valid;
    reset.disabled=busy||!profileId;
    renderStatus();
  }
  async function load(){
    if(!profileId||busy)return;
    const rev=++revision;
    try{
      await account.reload();
      const {data,error}=await db.rpc("get_direct_sale_catalog");
      if(rev!==revision)return;
      if(error)throw error;
      catalog=data??[];
      if(!basket.receipt&&basket.lines.length&&!totals().valid){basket.signature=null;message="Vérifie les articles : prix, coût ou stock indisponible.";persist();}
      render();
    }catch(error){if(rev===revision){message=error.message||"Impossible de charger la carte.";render();}}
  }
  function setProfile(profile){
    const id=profile?.id??null;
    if(id===profileId)return;
    revision++;stopTimer();profileId=id;catalog=[];basket=empty();busy=false;message="";
    $("directSaleOwner").textContent=profile?.display_name??"";
    if(id){restore();startTimer();}
    render();
  }
  add.addEventListener("click",()=>{
    if(busy||basket.receipt||!profileId)return;
    const item=catalog.find(row=>row.id===article.value),n=qty.valueAsNumber;
    if(!item||!Number.isSafeInteger(n)||n<1||item.cost===null||!item.resource_id){message="Choisis un article et une quantité entière.";renderStatus();return;}
    const current=basket.lines.find(row=>row.id===item.id);
    if((current?.quantity??0)+n>item.stock){message="Stock insuffisant pour "+item.name+".";renderStatus();return;}
    if(current)current.quantity+=n;else basket.lines.push({id:item.id,name:item.name,quantity:n,price:item.price,cost:item.cost});
    basket.signature=null;basket.saleId=null;message="";qty.value="1";article.value="";persist();render();
  });
  body.addEventListener("click",e=>{
    const button=e.target.closest("[data-remove-sale]");if(!button||busy||basket.receipt)return;
    basket.lines=basket.lines.filter(row=>row.id!==button.dataset.removeSale);basket.signature=null;basket.saleId=null;message="";persist();render();
  });
  validate.addEventListener("click",async()=>{
    if(busy||basket.receipt||!profileId||!basket.lines.length)return;
    const owner=profileId;busy=true;render();
    try{
      await account.reload();
      const {data,error}=await db.rpc("quote_direct_sale",{lines:basket.lines});
      if(owner!==profileId)return;
      if(error)throw error;
      basket.lines=data.rows;basket.signature=data.signature;basket.saleId=crypto.randomUUID();
      catalog=catalog.map(item=>{const row=data.rows.find(row=>row.id===item.id);return row?{...item,price:row.price,cost:row.cost}:item;});
      message="Panier validé. Clique sur Payé uniquement après avoir reçu l’argent.";persist();
    }catch(error){if(owner===profileId){basket.signature=null;message=error.message;persist();}}
    finally{if(owner===profileId){busy=false;render();}}
  });
  pay.addEventListener("click",async()=>{
    if(busy||basket.receipt||!basket.signature||!profileId)return;
    const owner=profileId;busy=true;render();
    try{
      await account.reload();
      const {data,error}=await db.rpc("pay_direct_sale",{lines:basket.lines,signature:basket.signature,sale_id:basket.saleId});
      if(owner!==profileId)return;
      if(error)throw error;
      basket.receipt={total:data.total,returnCents:data.returnCents,expiresAt:(Date.parse(data.paidAt)||Date.now())+60000};persist();
      startTimer();render();
      await onPaid();
    }catch(error){if(owner===profileId){message=error.message||"Impossible d’enregistrer la vente. Réessaie avec le même panier.";}}
    finally{if(owner===profileId){busy=false;render();if(!basket.receipt)load();}}
  });
  reset.addEventListener("click",()=>{if(!busy&&profileId)clear();});
  return {load,setProfile};
};
