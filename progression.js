/* VORTEX progression UI: XP, achievements, weekly quests, rankings, shop previews and sound */
(()=>{
'use strict';
const $=(s,r=document)=>r.querySelector(s), esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ACHIEVEMENTS=[
 ['first_game','🎮','Первый запуск','Сыграй в первую игру'],
 ['games_10','🔟','Разогрев','Сыграй 10 игр'],
 ['games_50','🎯','Игрок VORTEX','Сыграй 50 игр'],
 ['games_100','🏆','Ветеран','Сыграй 100 игр'],
 ['xp_100','✨','Первые шаги','Набери 100 XP'],
 ['xp_500','⚡','На скорости','Набери 500 XP'],
 ['xp_1000','🚀','На орбите','Набери 1 000 XP'],
 ['xp_2500','🌌','Легенда космоса','Набери 2 500 XP'],
 ['earned_100','💠','Первые V','Заработай 100 V'],
 ['earned_500','💰','Копилка','Заработай 500 V'],
 ['earned_1000','🤑','Богатая коллекция','Заработай 1 000 V'],
 ['records_3','🥇','Мастер рекордов','Установи рекорды в 3 играх'],
 ['all_games','👑','Универсал','Установи рекорды во всех играх'],
 ['collector_8','🛍️','Коллекционер','Собери 8 предметов'],
 ['collector_15','🎒','Большая коллекция','Собери 15 предметов'],
 ['streak_3','🔥','Три дня подряд','Получи ежедневную награду 3 дня подряд'],
 ['streak_7','🌟','Неделя в VORTEX','Получи ежедневную награду 7 дней подряд'],
 ['first_purchase','🧾','Первая покупка','Купи первый предмет'],
 ['first_daily','🎁','Ежедневный гость','Забери ежедневную награду']
];
const levelInfo=xp=>{
 let level=1,rest=Math.max(0,Number(xp)||0),need=100;
 while(rest>=need&&level<999){rest-=need;level++;need=100+(level-1)*50}
 return {level,current:rest,need,percent:Math.min(100,rest/need*100)};
};
const fmt=n=>Number(n||0).toLocaleString('ru-RU');
let rankPeriod='all',audio=null;
const soundOn=()=>localStorage.getItem('vx_sound')!=='off';
function beep(freq=620,duration=.08){
 if(!soundOn())return;
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
 try{audio=audio||new AC();if(audio.state==='suspended')audio.resume();const o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.value=freq;g.gain.setValueAtTime(.0001,audio.currentTime);g.gain.exponentialRampToValueAtTime(.08,audio.currentTime+.01);g.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+duration);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+duration+.02)}catch(e){}
}
function updateLevel(){
 if(!window.P)return;
 const el=$('#level-head');if(!el)return;
 const info=levelInfo(P.xp_total);
 $('#level-num').textContent='УР. '+info.level;
 $('#xp-label').textContent=fmt(info.current)+' / '+fmt(info.need)+' XP';
 $('#xp-fill').style.width=info.percent+'%';
 const key='vx_level_'+P.id,old=Number(localStorage.getItem(key)||info.level);
 if(old<info.level){localStorage.setItem(key,String(info.level));if(typeof toast==='function')toast('✨ Новый уровень: '+info.level+'!');beep(760,.12);setTimeout(()=>beep(980,.16),110)}
 else if(!localStorage.getItem(key))localStorage.setItem(key,String(info.level));
 const btn=$('#sound-toggle');if(btn){btn.textContent=soundOn()?'🔊':'🔇';btn.setAttribute('aria-label',soundOn()?'Выключить звук':'Включить звук')}
}
async function checkAchievements(){
 if(!window.P||!P.id||!API.achievements)return;
 try{
  const rows=await API.achievements(),ids=rows.map(x=>x.achievement_id),key='vx_ach_'+P.id;
  const old=JSON.parse(localStorage.getItem(key)||'null');
  if(old===null){localStorage.setItem(key,JSON.stringify(ids));return}
  const fresh=ids.filter(x=>!old.includes(x));localStorage.setItem(key,JSON.stringify(ids));
  if(fresh.length){const a=ACHIEVEMENTS.find(x=>x[0]===fresh[0]);if(a){toast('🏆 Достижение: '+a[2]);beep(820,.1);setTimeout(()=>beep(1100,.15),130)}}
 }catch(e){}
}
const baseHead=head;
head=function(pop){baseHead(pop);updateLevel();if(!window.__vxAchInit){window.__vxAchInit=true;checkAchievements()}};
const baseToast=toast;
toast=function(message,bad){baseToast(message,bad);if(!bad)beep(600,.07)};
const baseRefresh=refresh;
refresh=async function(noRender){await baseRefresh(noRender);updateLevel();await checkAchievements()};

const baseHome=PAGES.home;
PAGES.home=function(){
 const html=baseHome(),i=levelInfo(P.xp_total);
 const panel='<section class="xp-panel"><div class="xp-head"><div><span class="xp-kicker">✦ ТВОЙ ПРОГРЕСС</span><h3>Уровень '+i.level+'</h3></div><b>'+fmt(P.xp_total)+' XP</b></div><div class="xp-track"><i style="width:'+i.percent+'%"></i></div><div class="xp-foot"><span>'+fmt(i.current)+' XP</span><span>До уровня '+(i.level+1)+': '+fmt(i.need-i.current)+' XP</span></div></section>';
 return html.replace('<section class=daily-card',panel+'<section class=daily-card');
};

PAGES.rank=async function(){
 const raw=await API.rpc('leaderboard_period',{p_period:rankPeriod});\n const L=raw.filter(u=>rankPeriod==='all'||Number(u.rank_score)>0);
 const labels={today:'Сегодня',week:'Неделя',all:'Всё время'};
 const score=x=>rankPeriod==='all'?x.xp_total:x.rank_score;
 const rows=L.map((u,i)=>'<div class="row2 '+(u.nick===P.nick?'me':'')+'"><span class=pos>'+(['🥇','🥈','🥉'][i]||String(i+1))+'</span><div class="av sm '+esc(u.frame||'')+'">'+esc(u.avatar||'🙂')+'</div><div class=rank-name><b>'+esc(u.nick)+' '+esc(u.badge||'')+'</b><small>Уровень '+levelInfo(u.xp_total).level+'</small></div><span class=v>'+fmt(score(u))+' XP</span></div>').join('')||'<p class=mut>Пока нет результатов за этот период.</p>';
 return '<h2>🏆 Рейтинг</h2><p class=mut>Сравнивай результаты игроков за разные периоды.</p><div class="tabs rank-tabs">'+Object.entries(labels).map(([k,v])=>'<button class="btn sm '+(rankPeriod===k?'':'ghost')+'" data-act="rankPeriod" data-v="'+k+'">'+v+'</button>').join('')+'</div><div class=list>'+rows+'</div>';
};
ACT.rankPeriod=k=>{rankPeriod=k;render()};

PAGES.quests=async function(){
 const [daily,weekly,wp]=await Promise.all([API.progress(),API.tbl('weekly_quests'),API.weeklyProgress()]);
 const card=(q,x,weeklyMode)=>{x=x||{progress:0,claimed:false};const n=Math.min(x.progress||0,q.target),ready=n>=q.target&&!x.claimed;
 return '<div class="card quest-card"><div class=row2 style="border:0;padding:0;background:none"><b>'+esc(q.title)+'</b><span class=v>+'+q.reward+' V</span></div><div class=bar><i style="width:'+(n/q.target*100)+'%"></i></div><div class=quest-foot><span class=mut>'+n+' / '+q.target+'</span>'+(x.claimed?'<span>✓ Получено</span>':'<button class="btn sm" data-act="'+(weeklyMode?'claimWeekly':'claim')+'" data-v="'+q.id+'" '+(ready?'':'disabled')+'>Забрать</button>')+'</div></div>'};
 const utc=new Date(),day=(utc.getUTCDay()+6)%7;utc.setUTCDate(utc.getUTCDate()-day);
 return '<h2>📅 Задания</h2><p class=mut>Выполняй задания и получай V-Coins.</p><h3>☀️ Ежедневные</h3><div class=list>'+D.quests.filter(q=>q.active).map(q=>card(q,daily.find(x=>x.quest_id==q.id),false)).join('')+'</div><h3>🌙 Еженедельные</h3><p class=mut>Обновление каждый понедельник.</p><div class=list>'+weekly.filter(q=>q.active).map(q=>card(q,wp.find(x=>x.quest_id===q.id),true)).join('')+'</div>';
};
ACT.claimWeekly=async id=>{await run(()=>API.rpc('claim_weekly_quest',{p_quest:id}),'Награда за неделю получена!')};

const baseShop=PAGES.shop;
PAGES.shop=function(){
 const names={avatar:'Аватары',frame:'Рамки',badge:'Значки',theme:'Темы'};
 const icons={avatar:'🙂',frame:'🖼️',badge:'🏅',theme:'🎨'};
 const items=D.items.filter(x=>x.kind===shopKind);
 const preview=it=>it.kind==='avatar'?'<div class="av shop-preview">'+esc(it.value||'🙂')+'</div>':it.kind==='frame'?'<div class="av shop-preview '+esc(it.value||'')+'">🙂</div>':it.kind==='badge'?'<div class=badge-preview>'+esc(it.value||'—')+'</div>':'<div class="theme-preview" data-theme="'+esc(it.value)+'"></div>';
 return '<h2>🛒 Магазин VORTEX</h2><p class=mut>Покупай предметы за V-Coins и настраивай свой профиль.</p><div class="tabs">'+Object.keys(names).map(k=>'<button class="btn sm '+(shopKind===k?'':'ghost')+'" data-act=kind data-v="'+k+'">'+icons[k]+' '+names[k]+'</button>').join('')+'</div><div class=shop-summary><span>'+items.length+' предметов в категории</span><span>Твой баланс: <b>'+fmt(P.coins)+' V</b></span></div><div class=grid shop-grid>'+items.map(it=>{
 const own=P.owned.includes(it.id),eq=P[it.kind]===it.value;
 return '<div class="card item shop-item"><div class=pv>'+preview(it)+'</div><b>'+esc(it.name)+'</b><small class=mut>'+(own?(eq?'Уже используется':'Есть в коллекции'):'Предмет VORTEX')+'</small>'+(own?'<button class="btn sm '+(eq?'ghost':'')+'" data-act=equip data-v="'+it.id+'" '+(eq?'disabled':'')+'>'+(eq?'Надето ✓':'Надеть')+'</button>':'<button class="btn sm" data-act=buy data-v="'+it.id+'">💠 '+fmt(it.price)+' V · Купить</button>')+'</div>';
 }).join('')+'</div>';
};
const oldBuy=ACT.buy;
ACT.buy=id=>{
 const it=D.items.find(x=>x.id===id);if(!it)return;
 modal('<h2>Подтвердить покупку?</h2><p>'+esc(it.name)+'</p><p class=gain>'+fmt(it.price)+' V</p><p class=mut>После покупки предмет появится в твоей коллекции.</p><div class=row style="justify-content:center"><button class="btn" id=confirm-buy>Купить</button><button class="btn ghost" id=cancel-buy>Отмена</button></div>');
 $('#confirm-buy').onclick=async()=>{closeModal();await oldBuy(id)};
 $('#cancel-buy').onclick=closeModal;
};

const oldProfile=PAGES.profile;
PAGES.profile=async function(){
 const [rows]=await Promise.all([API.achievements()]);
 const unlocked=new Set(rows.map(x=>x.achievement_id)),i=levelInfo(P.xp_total);
 return '<div class=row2 style="padding:18px"><div class="av lg '+esc(P.frame||'')+'">'+esc(P.avatar||'🙂')+'</div><div><h2 style="margin:0">'+esc(P.nick)+' '+esc(P.badge||'')+'</h2><div class=mut>'+fmt(P.coins)+' V · '+P.owned.length+' предметов</div><div class=mut>Уровень '+i.level+' · '+fmt(P.xp_total)+' XP</div></div></div><section class=xp-panel><div class=xp-head><b>Прогресс уровня</b><span>'+fmt(i.current)+' / '+fmt(i.need)+' XP</span></div><div class=xp-track><i style="width:'+i.percent+'%"></i></div><div class=xp-foot><span>Уровень '+i.level+'</span><span>Следующий: '+(i.level+1)+'</span></div></section><h3>Статистика</h3><div class=stats><div class=stat><b>'+P.stats.played+'</b>игр</div><div class=stat><b>'+fmt(P.stats.earned)+'</b>заработано V</div><div class=stat><b>'+fmt(P.xp_total)+'</b>опыт XP</div></div><h3>Рекорды</h3><div class=grid>'+Object.keys(GM).map(k=>'<div class=card>'+GM[k].i+' '+GM[k].t+'<br><b class=v>'+(P.stats.best[k]||'—')+'</b></div>').join('')+'</div><h3>🏅 Достижения <span class=mut>('+unlocked.size+'/'+ACHIEVEMENTS.length+')</span></h3><div class=grid>'+ACHIEVEMENTS.map(a=>'<div class="ach-card '+(unlocked.has(a[0])?'unlocked':'locked')+'"><span>'+a[1]+'</span><b>'+a[2]+'</b><small>'+a[3]+'</small>'+(unlocked.has(a[0])?'<em>Получено ✓</em>':'<em>Не получено</em>')+'</div>').join('')+'</div><div class=row><button class="btn ghost" data-act=logout>Выйти</button></div>';
};

const soundButton=$('#sound-toggle');
if(soundButton)soundButton.onclick=()=>{localStorage.setItem('vx_sound',soundOn()?'off':'on');updateLevel();if(soundOn())beep(700,.1)};
window.addEventListener('load',()=>{updateLevel();});
})();
