// Слой данных: Supabase (если заполнен config.js) или локальный прототип в localStorage.
(()=>{
const C=window.VORTEX_CONFIG||{},LOCAL=!(C.SUPABASE_URL&&C.SUPABASE_ANON_KEY);
const today=()=>new Date().toISOString().slice(0,10),em=n=>n+'@vortex-game.app';
const tr=m=>/rate limit|too many/i.test(m)?'Слишком много попыток, подожди минуту':/Invalid login/i.test(m)?'Неверный ник или пароль':/already registered/i.test(m)?'Этот ник уже занят':/not confirmed/i.test(m)?'Отключи подтверждение email в Supabase (см. README)':m;
const fail=e=>{throw new Error(tr(e.message||String(e)))};
const IT=[{"id":"av_alien","kind":"avatar","name":"Пришелец","value":"👾","price":900},{"id":"av_astronaut","kind":"avatar","name":"Космонавт","value":"🧑‍🚀","price":1100},{"id":"av_dragon","kind":"avatar","name":"Дракон","value":"🐉","price":1500},{"id":"av_fox","kind":"avatar","name":"Лис","value":"🦊","price":700},{"id":"av_ninja","kind":"avatar","name":"Ниндзя","value":"🥷","price":950},{"id":"av_panda","kind":"avatar","name":"Панда","value":"🐼","price":650},{"id":"av_penguin","kind":"avatar","name":"Пингвин","value":"🐧","price":650},{"id":"av_phoenix","kind":"avatar","name":"Феникс","value":"🦅","price":1600},{"id":"av_shark","kind":"avatar","name":"Акула","value":"🦈","price":1200},{"id":"av_smile","kind":"avatar","name":"Классик","value":"🙂","price":500},{"id":"av_unicorn","kind":"avatar","name":"Единорог","value":"🦄","price":1400},{"id":"av_wolf","kind":"avatar","name":"Волк","value":"🐺","price":850},{"id":"bd_comet","kind":"badge","name":"Комета","value":"☄️","price":450},{"id":"bd_crown","kind":"badge","name":"Корона","value":"👑","price":1200},{"id":"bd_fire","kind":"badge","name":"Пламя","value":"🔥","price":700},{"id":"bd_gem","kind":"badge","name":"Кристалл","value":"💎","price":900},{"id":"bd_lightning","kind":"badge","name":"Молния","value":"⚡","price":650},{"id":"bd_meteor","kind":"badge","name":"Метеор","value":"🌠","price":800},{"id":"bd_none","kind":"badge","name":"Без значка","value":"","price":0},{"id":"bd_orbit","kind":"badge","name":"Орбита","value":"🪐","price":750},{"id":"bd_planet","kind":"badge","name":"Планета","value":"🪐","price":700},{"id":"bd_star","kind":"badge","name":"Звезда","value":"⭐","price":500},{"id":"bd_heart","kind":"badge","name":"Сердце","value":"💖","price":600},{"id":"bd_moon","kind":"badge","name":"Луна","value":"🌙","price":700},{"id":"bd_rocket","kind":"badge","name":"Ракета","value":"🚀","price":850},{"id":"bd_trophy","kind":"badge","name":"Трофей","value":"🏆","price":1000},{"id":"bd_ice","kind":"badge","name":"Лёд","value":"🧊","price":750},{"id":"bd_rainbow","kind":"badge","name":"Радуга","value":"🌈","price":1100},{"id":"bd_skull","kind":"badge","name":"Череп","value":"💀","price":900},{"id":"bd_sparkles","kind":"badge","name":"Искры","value":"✨","price":500},{"id":"bd_bolt","kind":"badge","name":"Супермолния","value":"🌩️","price":1200},{"id":"bd_orange","kind":"badge","name":"Апельсин","value":"🍊","price":350},{"id":"fr_fire","kind":"frame","name":"Огонь","value":"f-fire","price":2200},{"id":"fr_gold","kind":"frame","name":"Золото","value":"f-gold","price":1600},{"id":"fr_ice","kind":"frame","name":"Лёд","value":"f-ice","price":1400},{"id":"fr_neon","kind":"frame","name":"Неон","value":"f-neon","price":1100},{"id":"fr_none","kind":"frame","name":"Без рамки","value":"","price":0},{"id":"fr_pulse","kind":"frame","name":"Импульс","value":"f-pulse","price":2400},{"id":"fr_shadow","kind":"frame","name":"Тень","value":"f-shadow","price":1900},{"id":"fr_vortex","kind":"frame","name":"Вихрь","value":"f-vortex","price":2600},{"id":"fr_prism","kind":"frame","name":"Призма","value":"f-prism","price":2800},{"id":"fr_emerald","kind":"frame","name":"Изумруд","value":"f-emerald","price":2100},{"id":"fr_ruby","kind":"frame","name":"Рубин","value":"f-ruby","price":2300},{"id":"fr_aurora","kind":"frame","name":"Северное сияние","value":"f-aurora","price":3200},{"id":"fr_diamond","kind":"frame","name":"Алмаз","value":"f-diamond","price":3500},{"id":"fr_galaxy","kind":"frame","name":"Галактика","value":"f-galaxy","price":3300},{"id":"fr_solar","kind":"frame","name":"Солнечная","value":"f-solar","price":2500},{"id":"fr_void","kind":"frame","name":"Пустота","value":"f-void","price":3000},{"id":"th_cosmic","kind":"theme","name":"Космос","value":"cosmic","price":2400},{"id":"th_cyan","kind":"theme","name":"Циан","value":"cyan","price":800},{"id":"th_green","kind":"theme","name":"Зелёная","value":"green","price":850},{"id":"th_laser","kind":"theme","name":"Лазер","value":"laser","price":1900},{"id":"th_midnight","kind":"theme","name":"Полночь","value":"midnight","price":1400},{"id":"th_ocean","kind":"theme","name":"Океан","value":"ocean","price":1100},{"id":"th_pink","kind":"theme","name":"Розовая","value":"pink","price":900},{"id":"th_sunset","kind":"theme","name":"Закат","value":"sunset","price":1300},{"id":"th_violet","kind":"theme","name":"Фиолетовая","value":"violet","price":0}];
const GAMES=[['clicker','Кликер',.5,40],['reaction','Реакция',.15,45],['guess','Угадай число',.4,40],['memory','Память',.3,40],['math','Математика',.4,40],['seq','Последовательность',.4,40]].map(([id,title,rate,max_reward])=>({id,title,enabled:true,rate,max_reward}));
const QS=[[1,'Сыграй 3 игры','any',3,30],[2,'Сыграй в Кликер','clicker',1,15],[3,'Пройди игру на память','memory',1,20],[4,'Сыграй 2 раза в Математику','math',2,25]].map(([id,title,game,target,reward])=>({id,title,game,target,reward,active:true}));
let A;
if(LOCAL){
const L={g:(k,d)=>{try{const v=JSON.parse(localStorage.getItem('vx_'+k));return v==null?d:v}catch{return d}},s:(k,v)=>localStorage.setItem('vx_'+k,JSON.stringify(v))};
const pub=p=>{if(!p)return null;const{pw,...r}=p;return r},U=()=>L.g('users',{}),hp=p=>btoa(encodeURIComponent(p));
const cur=()=>{const u=U(),p=u[L.g('sess',null)];if(!p||p.banned)throw new Error('Доступ запрещён');return[u,p]};
const adm=()=>{const r=cur();if(!r[1].is_admin)throw new Error('Нет прав администратора');return r[0]};
const R={
submit_score({g,score}){const[u,p]=cur();const gm=L.g('games',GAMES).find(x=>x.id==g&&x.enabled);if(!gm)throw new Error('Игра отключена');
score=Math.max(0,Math.min(1000,score|0));const r=Math.min(Math.floor(score*gm.rate),gm.max_reward);
p.coins+=r;p.stats.played++;p.stats.earned+=r;p.stats.best[g]=Math.max(p.stats.best[g]||0,score);
const pr=L.g('prog',{});L.g('quests',QS).filter(q=>q.active&&(q.game=='any'||q.game==g)).forEach(q=>{const k=p.id+'|'+q.id+'|'+today();(pr[k]=pr[k]||{progress:0,claimed:false}).progress++});
L.s('prog',pr);L.s('users',u);return r},
buy_item({i}){const[u,p]=cur(),it=IT.find(x=>x.id==i);if(!it)throw new Error('Нет товара');if(p.owned.includes(i))throw new Error('Уже куплено');const price=Math.ceil(it.price*0.75);if(p.coins<price)throw new Error('Недостаточно V');p.coins-=price;p.owned.push(i);L.s('users',u)},
buy_custom_avatar(){throw new Error('Свой аватар выдаётся только администратором')},
equip_item({i}){const[u,p]=cur(),it=IT.find(x=>x.id==i);if(!it||!p.owned.includes(i))throw new Error('Не куплено');p[it.kind]=it.value;L.s('users',u)},
claim_quest({q}){const[u,p]=cur(),qt=L.g('quests',QS).find(x=>x.id==q&&x.active),pr=L.g('prog',{}),o=pr[p.id+'|'+q+'|'+today()];
if(!qt||!o||o.claimed||o.progress<qt.target)throw new Error('Задание не выполнено');o.claimed=true;p.coins+=qt.reward;L.s('prog',pr);L.s('users',u);return qt.reward},
admin_users(){return Object.values(adm()).map(pub)},
admin_ban({uid,b}){const u=adm();u[uid].banned=b;L.s('users',u)},
admin_give({uid,amt}){const u=adm();u[uid].coins=Math.max(0,u[uid].coins+(amt|0));L.s('users',u)},
admin_grant_custom_avatar({uid}){const u=adm();if(!u[uid])throw new Error('Аккаунт не найден');u[uid].custom_avatar_unlocked=true;u[uid].custom_avatar_used=false;L.s('users',u);return true},
admin_save_quest({qid,t,g,tg,rw,act}){adm();const qs=L.g('quests',QS),d={title:t,game:g,target:tg,reward:rw,active:act};
if(qid==null)qs.push({id:Math.max(0,...qs.map(x=>x.id))+1,...d});else Object.assign(qs.find(x=>x.id==qid),d);L.s('quests',qs)},
admin_del_quest({qid}){adm();L.s('quests',L.g('quests',QS).filter(x=>x.id!=qid))},
admin_save_game({gid,en,rt,mx}){adm();const gs=L.g('games',GAMES);Object.assign(gs.find(x=>x.id==gid),{enabled:en,rate:rt,max_reward:mx});L.s('games',gs)}};
A={
async signUp(n,p){const u=U();if(u[n])fail({message:'Этот ник уже занят'});
u[n]={id:n,nick:n,pw:hp(p),coins:100,avatar:'🙂',frame:'',badge:'',theme:'violet',owned:['av_smile','fr_none','bd_none','th_violet'],custom_avatar_unlocked:false,custom_avatar_used:false,stats:{played:0,earned:0,best:{}},is_admin:!Object.keys(u).length,banned:false,created_at:new Date().toISOString()};
L.s('users',u);L.s('sess',n)},
async signIn(n,p){const u=U()[n];if(!u||u.pw!==hp(p))fail({message:'Invalid login credentials'});L.s('sess',n)},
async signOut(){localStorage.removeItem('vx_sess')},
async hasSession(){return !!L.g('sess',null)},
async me(){return pub(U()[L.g('sess',null)])},
async tbl(t){return t=='items'?IT:L.g(t,t=='games'?GAMES:QS)},
async leaders(){return Object.values(U()).map(pub)},
async progress(){const p=L.g('sess',null);return Object.entries(L.g('prog',{})).filter(([k])=>k.startsWith(p+'|')&&k.endsWith('|'+today())).map(([k,v])=>({quest_id:+k.split('|')[1],...v}))},
async rpc(n,a){try{return R[n](a)}catch(e){fail(e)}},
async uploadCustomAvatar(file){const[u,p]=cur();if(!p.custom_avatar_unlocked)throw new Error('Сначала купи доступ в Магазине');const data=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(new Error('Не удалось прочитать файл'));r.readAsDataURL(file)});p.avatar='customdata:'+data;L.s('users',u);return true}};
}else{
const sb=window.supabase.createClient(C.SUPABASE_URL,C.SUPABASE_ANON_KEY);
A={
async signUp(n,p){const{data,error}=await sb.auth.signUp({email:em(n),password:p,options:{data:{nick:n}}});if(error)fail(error);if(!data.session){try{await A.signIn(n,p)}catch(e){fail({message:'Аккаунт создан, но вход не выполнен. В Supabase выключи Confirm email (Authentication → Sign In / Providers → Email)'})}}
  // Профиль создаёт серверный auth trigger; клиенту не нужен прямой INSERT/UPSERT.
},
async hasSession(){const{data:{session}}=await sb.auth.getSession();return !!session},
async signIn(n,p){const{error}=await sb.auth.signInWithPassword({email:em(n),password:p});if(error)fail(error)},
signOut:()=>sb.auth.signOut(),
async me(){const{data:{session},error:se}=await sb.auth.getSession();if(se)fail(se);if(!session)return null;const{error:ce}=await sb.rpc('clear_expired_ban');if(ce)fail(ce);const{data,error}=await sb.from('profiles').select('*').eq('id',session.user.id).maybeSingle();if(error)fail(error);return data||null},
async tbl(t){const{data,error}=await sb.from(t).select('*').order('id');if(error)fail(error);return data},
async leaders(){const{data,error}=await sb.rpc('leaderboard');if(error)fail(error);return data||[]},
async progress(){const{data,error}=await sb.from('quest_progress').select('quest_id,progress,claimed').eq('day',today());if(error)fail(error);return data},
async weeklyProgress(){const wk=new Date();wk.setUTCHours(0,0,0,0);const day=(wk.getUTCDay()+6)%7;wk.setUTCDate(wk.getUTCDate()-day);const key=wk.toISOString().slice(0,10);const{data,error}=await sb.from('weekly_quest_progress').select('quest_id,progress,claimed').eq('week_start',key);if(error)fail(error);return data||[]},
async achievements(){const{data,error}=await sb.from('user_achievements').select('achievement_id,unlocked_at').order('unlocked_at');if(error)fail(error);return data||[]},
async rpc(n,a){const{data:{user},error:ue}=await sb.auth.getUser();if(ue)fail(ue);if(user){const{data:pr,error:pe}=await sb.from('profiles').select('banned,ban_until,ban_reason').eq('id',user.id).maybeSingle();if(pe)fail(pe);if(pr&&pr.banned&&(!pr.ban_until||new Date(pr.ban_until)>new Date()))throw new Error('Аккаунт заблокирован'+(pr.ban_reason?': '+pr.ban_reason:''));}const{data,error}=await sb.rpc(n,a);if(error)fail(error);return data},
async adminUsers(){const{data,error}=await sb.rpc('admin_list_users');if(error)fail(error);return data||[]},
async adminGive(uid,amount){const{data,error}=await sb.rpc('admin_give_v',{p_user_id:uid,p_amount:amount});if(error)fail(error);return data},
async adminGrantCustomAvatar(uid){const{data,error}=await sb.rpc('admin_grant_custom_avatar',{p_user_id:uid});if(error)fail(error);return data},
async adminBan(uid,minutes,reason){const{error}=await sb.rpc('admin_ban_user',{p_user_id:uid,p_minutes:minutes,p_reason:reason});if(error)fail(error);return true},
async adminUnban(uid){const{error}=await sb.rpc('admin_unban_user',{p_user_id:uid});if(error)fail(error);return true},
async uploadCustomAvatar(file){const{data:{user},error:ue}=await sb.auth.getUser();if(ue||!user)throw new Error('Сессия истекла. Войди снова.');const path=user.id+'/avatar.webp';const{error:up}=await sb.storage.from('vortex-avatars').upload(path,file,{contentType:'image/webp',upsert:true,cacheControl:'3600'});if(up)fail(up);const{error}=await sb.rpc('activate_custom_avatar',{p_path:path});if(error)fail(error);return true}};
}
window.API=Object.assign({LOCAL},A);
})();
