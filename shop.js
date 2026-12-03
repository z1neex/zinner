/* VORTEX SHOP — отдельный рендер магазина */
(()=>{
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const cats={avatar:{title:'Аватары',icon:'🙂'},frame:{title:'Рамки',icon:'🖼️'},badge:{title:'Значки',icon:'🏅'},theme:{title:'Оформление',icon:'🎨'}};
 function preview(it){
  if(it.kind==='avatar'){
   const value=String(it.value||'🙂');
   const key=value.startsWith('img:')?value.slice(4):'';
   const src=key?(window.VORTEX_AVATAR_IMAGES||{})[key]:'';
   return '<div class="shop-avatar">'+(src?'<img src="'+esc(src)+'" alt="'+esc(it.name||'Аватар')+'" loading="lazy" onerror="this.onerror=null;this.parentElement.textContent=\'🙂\'">':esc(value))+'</div>';
  }
  if(it.kind==='frame')return '<div class="shop-avatar '+esc(it.value||'')+'">🙂</div>';
  if(it.kind==='badge')return '<div class="shop-badge-preview">'+(it.value?esc(it.value):'—')+'</div>';
  return '<div class="shop-theme-preview" data-theme="'+esc(it.value||'violet')+'"></div>';
 }
 function render({items=[],player={},category='avatar'}={}){
  const list=Array.isArray(items)?items:[];
  const owned=Array.isArray(player.owned)?player.owned:[];
  const kinds=Object.keys(cats);
  const visible=list.filter(x=>x.kind===category).slice().sort((a,b)=>(Number(a.price)||0)-(Number(b.price)||0)||String(a.name||'').localeCompare(String(b.name||''),'ru'));
  const custom=category==='avatar'?'<article class="shop-card shop-custom-card"><div class="shop-preview"><div class="shop-custom-icon">📷</div></div><div class="shop-card-info"><h3>Свой аватар</h3><p>Загрузи своё фото и меняй его сколько угодно раз — доступ навсегда.</p>'+(player.custom_avatar_unlocked?'<span class="shop-state">Куплено навсегда · без ограничений</span><button class="btn sm ghost" data-act="go" data-v="profile">Настроить аватар</button>':'<button class="btn sm" data-act="buyCustomAvatar">Купить · 5000 V</button>')+'</div></article>':'';
  const cards=visible.map(it=>{
   const has=owned.includes(it.id),equipped=player[it.kind]===it.value,oldPrice=Number(it.price)||0,salePrice=Math.ceil(oldPrice*0.75);
   const action=has?'<button class="btn sm '+(equipped?'ghost':'')+'" data-act="equip" data-v="'+esc(it.id)+'" '+(equipped?'disabled':'')+'>'+(equipped?'Надето':'Надеть')+'</button>':'<button class="btn sm" data-act="buy" data-v="'+esc(it.id)+'">Купить · '+salePrice+' V</button>';
   return '<article class="shop-card"><div class="shop-preview">'+preview(it)+'</div><div class="shop-card-info"><h3>'+esc(it.name||'Предмет')+'</h3><div class="shop-sale-row"><span class="shop-old-price">'+oldPrice+' V</span><span class="shop-sale-tag">−25%</span></div><span class="shop-price">'+salePrice+' V</span>'+(has?'<span class="shop-state">В коллекции</span>':'')+action+'</div></article>';
  }).join('');
  const tabs=kinds.map(k=>'<button class="shop-tab '+(k===category?'active':'')+'" data-act="kind" data-v="'+k+'" aria-pressed="'+(k===category)+'"><span>'+cats[k].icon+' '+cats[k].title+'</span><b>'+(list.filter(it=>it.kind===k).length+(k==='avatar'?1:0))+'</b></button>').join('');
  return '<section class="shop-page"><div class="shop-heading"><div><span class="shop-kicker">✦ КОЛЛЕКЦИЯ VORTEX</span><h2>🛒 Магазин</h2><p>Выбирай предметы, покупай за V и собирай свою коллекцию.</p><div class="sale-banner">🔥 СКИДКА 25% НА ВСЕ ПРЕДМЕТЫ</div></div><div class="shop-total"><b>'+(list.length+1)+'</b><span>предметов</span></div></div><div class="shop-tabs" role="tablist" aria-label="Категории магазина">'+tabs+'</div><div class="shop-category-heading"><h3>'+(cats[category]?.title||'Магазин')+'</h3><span>'+(visible.length+(category==='avatar'?1:0))+' предметов</span></div><div class="shop-grid">'+custom+cards+(!custom&&!cards?'<p class="shop-empty">В этой категории пока нет предметов.</p>':'')+'</div></section>';
 }
 window.VortexShop={render};
})();