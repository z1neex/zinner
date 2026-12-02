/* VORTEX SHOP — отдельный рендер магазина */
(()=>{
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const cats={avatar:{title:'Аватары',icon:'🙂'},frame:{title:'Рамки',icon:'🖼️'},badge:{title:'Значки',icon:'🏅'},theme:{title:'Оформление',icon:'🎨'}};
 function preview(it){
  if(it.kind==='avatar'){const value=String(it.value||'🙂');const pair={'combo:ram:banana':['🐏','🍌'],'combo:bunny:bee':['🐰','🐝'],'combo:mouse:bee':['🐭','🐝'],'combo:owl:antlers':['🦉','🦌'],'combo:duck:banana':['🦆','🍌']}[value];if(pair)return '<div class="shop-avatar"><span class="avatar-combo"><i>'+pair[0]+'</i><b>'+pair[1]+'</b></span></div>';return '<div class="shop-avatar">'+esc(value.startsWith('img:')?'🙂':value)+'</div>';}
  if(it.kind==='frame')return '<div class="shop-avatar '+esc(it.value||'')+'">🙂</div>';
  if(it.kind==='badge')return '<div class="shop-badge-preview">'+(it.value?esc(it.value):'—')+'</div>';
  return '<div class="shop-theme-preview" data-theme="'+esc(it.value||'violet')+'"></div>';
 }
 function render({items=[],player={},category='avatar'}={}){
  const list=Array.isArray(items)?items:[];
  const owned=Array.isArray(player.owned)?player.owned:[];
  const kinds=Object.keys(cats);
  const visible=list.filter(x=>x.kind===category).slice().sort((a,b)=>(Number(a.price)||0)-(Number(b.price)||0)||String(a.name||'').localeCompare(String(b.name||''),'ru'));
  const custom=category==='avatar'?'<article class="shop-card shop-custom-card"><div class="shop-preview"><div class="shop-custom-icon">📷</div></div><div class="shop-card-info"><h3>Своя аватарка</h3><p>Установи собственное фото в профиле. Покупка даёт одну загрузку.</p>'+(player.custom_avatar_unlocked&&!player.custom_avatar_used?'<span class="shop-state">Уже куплено · открой Профиль</span><button class="btn sm ghost" data-act="go" data-v="profile">Перейти в профиль</button>':player.custom_avatar_used?'<span class="shop-state">Можно купить замену</span><button class="btn sm" data-act="buyCustomAvatar">Купить · 1000 V</button>':'<button class="btn sm" data-act="buyCustomAvatar">Купить · 1000 V</button>')+'</div></article>':'';
  const cards=visible.map(it=>{
   const has=owned.includes(it.id),equipped=player[it.kind]===it.value;
   const action=has?'<button class="btn sm '+(equipped?'ghost':'')+'" data-act="equip" data-v="'+esc(it.id)+'" '+(equipped?'disabled':'')+'>'+(equipped?'Надето':'Надеть')+'</button>':'<button class="btn sm" data-act="buy" data-v="'+esc(it.id)+'">Купить · '+(Number(it.price)||0)+' V</button>';
   return '<article class="shop-card"><div class="shop-preview">'+preview(it)+'</div><div class="shop-card-info"><h3>'+esc(it.name||'Предмет')+'</h3><span class="shop-price">'+(Number(it.price)||0)+' V</span>'+(has?'<span class="shop-state">В коллекции</span>':'')+action+'</div></article>';
  }).join('');
  const tabs=kinds.map(k=>'<button class="shop-tab '+(k===category?'active':'')+'" data-act="kind" data-v="'+k+'" aria-pressed="'+(k===category)+'"><span>'+cats[k].icon+' '+cats[k].title+'</span><b>'+(list.filter(it=>it.kind===k).length+(k==='avatar'?1:0))+'</b></button>').join('');
  return '<section class="shop-page"><div class="shop-heading"><div><span class="shop-kicker">✦ КОЛЛЕКЦИЯ VORTEX</span><h2>🛒 Магазин</h2><p>Выбирай предметы, покупай за V и собирай свою коллекцию.</p></div><div class="shop-total"><b>'+(list.length+1)+'</b><span>предметов</span></div></div><div class="shop-tabs" role="tablist" aria-label="Категории магазина">'+tabs+'</div><div class="shop-category-heading"><h3>'+(cats[category]?.title||'Магазин')+'</h3><span>'+(visible.length+(category==='avatar'?1:0))+' предметов</span></div><div class="shop-grid">'+custom+cards+(!custom&&!cards?'<p class="shop-empty">В этой категории пока нет предметов.</p>':'')+'</div></section>';
 }
 window.VortexShop={render};
})();