(()=> {
'use strict';
const cfg=window.VORTEX_CONFIG||{};
if(!window.supabase||!cfg.SUPABASE_URL||!cfg.SUPABASE_ANON_KEY)return;
const sb=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
const $=s=>document.querySelector(s);
let me=null,approved=[],mine=[],busy=false;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const statusName={pending:'На проверке',approved:'Опубликована',rejected:'Отклонена'};
const style=document.createElement('style');
style.textContent=`
#ug-tools{display:flex;gap:7px;align-items:center;flex-wrap:wrap}
#ug-page-tools{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0 18px;padding:12px;border:1px solid rgba(139,92,246,.28);border-radius:14px;background:linear-gradient(120deg,rgba(37,22,67,.7),rgba(10,20,42,.78))}
#ug-page-tools .btn{white-space:nowrap}
@media(max-width:520px){#ug-page-tools{display:grid;grid-template-columns:1fr 1fr}#ug-page-tools .btn{width:100%;font-size:12px;padding:9px 7px}}
#ug-tools .btn{white-space:nowrap}
.ug-dialog{width:min(650px,calc(100vw - 24px));max-height:88vh;overflow:auto;border:1px solid #7040a8;border-radius:18px;background:#10091d;color:#f5edff;padding:20px;box-shadow:0 22px 80px #000b}
.ug-dialog::backdrop{background:#05020bdc;backdrop-filter:blur(5px)}
.ug-dialog h2{margin:0 0 12px}.ug-dialog .mut{color:#bba9d2;font-size:13px;line-height:1.45}
.ug-field{display:grid;gap:6px;margin:12px 0}.ug-field label{font-size:13px;color:#cbb9e8}
.ug-field input,.ug-field textarea{width:100%;box-sizing:border-box;padding:11px;border:1px solid #493064;border-radius:10px;background:#080511;color:white;font:inherit}
.ug-field textarea{min-height:100px;resize:vertical}.ug-field textarea.ug-code{min-height:250px;font:13px/1.5 ui-monospace,monospace}
.ug-actions{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:14px}
.ug-list{display:grid;gap:10px;margin-top:12px}.ug-item{background:#180f27;border:1px solid #39244f;border-radius:13px;padding:12px}
.ug-item-head{display:flex;align-items:center;gap:10px}.ug-emoji{font-size:28px}.ug-item-info{flex:1;min-width:0}.ug-item-info b{display:block;overflow-wrap:anywhere}
.ug-status{font-size:11px;padding:4px 8px;border-radius:20px;background:#554014;white-space:nowrap}.ug-status.approved{background:#15513b}.ug-status.rejected{background:#68283e}
.ug-card{display:flex;align-items:center;gap:12px;text-align:left;min-height:88px}.ug-card .ug-emoji{font-size:34px}.ug-card small{display:block;color:var(--muted,#aaa);margin-top:4px}
#ug-frame{width:100%;height:68vh;min-height:420px;border:0;border-radius:12px;background:white}
@media(max-width:600px){#ug-tools{width:100%;margin-top:8px}#ug-tools .btn{font-size:12px;padding:8px 10px}}
`;
document.head.append(style);
const tools=document.createElement('div');tools.id='ug-tools';tools.hidden=true;
tools.innerHTML='<button class="btn sm" id="ug-add">＋ Добавить игру</button><button class="btn sm ghost" id="ug-mine">Мои игры</button><button class="btn sm ghost" id="ug-admin" hidden>Модерация</button>';
const authDialog=document.createElement('dialog');authDialog.className='ug-dialog';authDialog.id='ug-submit';
authDialog.innerHTML=`<h2 id="ug-title">Добавить игру · 1 из 2</h2>
<form id="ug-details"><div class="ug-field"><label for="ug-name">Название</label><input id="ug-name" maxlength="50" minlength="2" required placeholder="Название игры"></div>
<div class="ug-field"><label for="ug-desc">Описание</label><textarea id="ug-desc" maxlength="300" minlength="5" required placeholder="Коротко опиши игру"></textarea></div>
<div class="ug-field"><label for="ug-category">Категория</label><input id="ug-category" maxlength="40" minlength="2" required placeholder="Аркады, головоломки..."></div>
<div class="ug-field"><label for="ug-emoji">Эмодзи-аватар</label><input id="ug-emoji" maxlength="8" required value="🎮"></div><p class="mut">Только эмодзи. Фотографии и загрузка картинок не поддерживаются.</p>
<div class="ug-actions"><button type="button" class="btn ghost" data-ug-close>Отмена</button><button class="btn">Далее →</button></div></form>
<form id="ug-source" hidden><div class="ug-field"><label for="ug-html">Полный HTML-код игры</label><textarea id="ug-html" class="ug-code" maxlength="150000" required placeholder="Вставь сюда HTML-код игры"></textarea></div>
<p class="mut">Игра запускается в отдельном изолированном окне. Она не получает доступ к аккаунту и сайту VORTEX; сетевые запросы заблокированы.</p>
<div class="ug-actions"><button type="button" class="btn ghost" id="ug-back">← Назад</button><button class="btn" id="ug-send">Отправить на проверку</button></div></form>`;
const listDialog=document.createElement('dialog');listDialog.className='ug-dialog';listDialog.id='ug-list-dialog';
listDialog.innerHTML='<h2 id="ug-list-title">Мои игры</h2><p id="ug-list-desc" class="mut"></p><div id="ug-list" class="ug-list"></div><div class="ug-actions"><button class="btn ghost" data-ug-close>Закрыть</button></div>';
const playDialog=document.createElement('dialog');playDialog.className='ug-dialog';playDialog.id='ug-play-dialog';
playDialog.innerHTML='<h2 id="ug-play-title">Игра</h2><iframe id="ug-frame" title="Пользовательская игра" sandbox="allow-scripts" referrerpolicy="no-referrer"></iframe><div class="ug-actions"><button class="btn ghost" data-ug-close>Закрыть</button></div>';
document.body.append(tools,authDialog,listDialog,playDialog);
const open=d=>{if(!d.open)d.showModal()},close=d=>{if(d.open)d.close()};
document.addEventListener('click',e=>{const b=e.target.closest('[data-ug-close]');if(b){close(b.closest('dialog'));}});
function notify(msg){if(typeof window.toast==='function')window.toast(msg);else alert(msg)}
function emojiOk(s){return /\p{Extended_Pictographic}/u.test(s)}
function addTools(){tools.hidden=true;}
async function syncIdentity(){
 try{const {data:{session}}=await sb.auth.getSession();me=session?await window.API.me():null;if(me?.banned)me=null;}
 catch(e){me=null;console.warn('User games identity:',e)}
 addTools();
}
async function refresh(){
 const {data,error}=await sb.from('user_game_submissions').select('id,user_id,title,description,category,emoji,html_code,status,review_note,created_at').eq('status','approved').order('created_at',{ascending:false});
 if(error)throw error;approved=data||[];
 mine=[];
 if(me){const r=await sb.from('user_game_submissions').select('*').eq('user_id',me.id).order('created_at',{ascending:false});if(r.error)throw r.error;mine=r.data||[]}
 renderCatalog();
}
function renderCatalog(){
 const view=$('#view');if(!view||view.querySelector('h2')?.textContent.trim()!=='🎮 Игры')return;
 let toolbar=view.querySelector('#ug-page-tools');
 if(!toolbar){
  toolbar=document.createElement('div');toolbar.id='ug-page-tools';
  const add=document.createElement('button');add.className='btn';add.type='button';add.textContent='＋ Добавить игру';
  add.addEventListener('click',openSubmit);
  const mineBtn=document.createElement('button');mineBtn.className='btn ghost';mineBtn.type='button';mineBtn.textContent='Мои игры';
  mineBtn.addEventListener('click',()=>showMine().catch(e=>notify(e.message)));
  const adminBtn=document.createElement('button');adminBtn.className='btn ghost';adminBtn.type='button';adminBtn.id='ug-page-admin';adminBtn.textContent='🛡️ Модерация';
  adminBtn.addEventListener('click',showAdmin);
  toolbar.append(add,mineBtn,adminBtn);
  const heading=view.querySelector('h2');heading.insertAdjacentElement('afterend',toolbar);
 }
 const adminButton=toolbar.querySelector('#ug-page-admin');if(adminButton)adminButton.hidden=!me?.is_admin;
 const old=view.querySelector('#ug-public-games');if(old)old.remove();
 if(!approved.length)return;
 const section=document.createElement('section');section.id='ug-public-games';section.innerHTML='<div class="section-head"><h3>🌟 Игры пользователей</h3><span class="game-tools">Одобрено VORTEX</span></div><div class="grid" id="ug-public-grid"></div>';
 const grid=section.querySelector('#ug-public-grid');
 approved.forEach(g=>grid.append(card(g)));
 view.append(section);
}
function card(g){
 const b=document.createElement('button');b.className='gcard ug-card';b.type='button';
 const emoji=document.createElement('span');emoji.className='ug-emoji';emoji.textContent=g.emoji||'🎮';
 const content=document.createElement('span');content.style.flex='1';
 const title=document.createElement('b');title.textContent=g.title;
 const desc=document.createElement('small');desc.textContent=(g.category||'Игра')+' · '+g.description;
 content.append(title,desc);b.append(emoji,content);b.addEventListener('click',()=>play(g));return b;
}
function play(g){
 $('#ug-play-title').textContent=(g.emoji||'🎮')+' '+g.title;
 const frame=$('#ug-frame');
 const policy="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; connect-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none'; frame-src 'none'";
 frame.srcdoc='<meta http-equiv="Content-Security-Policy" content="'+policy+'">'+g.html_code;
 open(playDialog);
}
function item(g,admin=false){
 const box=document.createElement('div');box.className='ug-item';
 const head=document.createElement('div');head.className='ug-item-head';
 const em=document.createElement('span');em.className='ug-emoji';em.textContent=g.emoji||'🎮';
 const info=document.createElement('div');info.className='ug-item-info';
 const name=document.createElement('b');name.textContent=g.title;
 const meta=document.createElement('small');meta.className='mut';meta.textContent=(g.category||'')+' · '+new Date(g.created_at).toLocaleString('ru-RU');
 info.append(name,meta);
 const status=document.createElement('span');status.className='ug-status '+g.status;status.textContent=statusName[g.status]||g.status;
 head.append(em,info,status);box.append(head);
 const desc=document.createElement('p');desc.className='mut';desc.textContent=g.description;box.append(desc);
 if(g.review_note){const note=document.createElement('p');note.className='mut';note.textContent='Комментарий: '+g.review_note;box.append(note)}
 const actions=document.createElement('div');actions.className='ug-actions';
 const p=document.createElement('button');p.className='btn ghost';p.textContent='▶ Играть';p.onclick=()=>play(g);actions.append(p);
 if(admin&&g.status==='pending'){
  const note=document.createElement('textarea');note.className='ug-field';note.placeholder='Комментарий автору (необязательно)';note.maxLength=300;box.append(note);
  const reject=document.createElement('button');reject.className='btn ghost';reject.textContent='Отклонить';reject.onclick=()=>review(g.id,'rejected',note.value);
  const accept=document.createElement('button');accept.className='btn';accept.textContent='Одобрить';accept.onclick=()=>review(g.id,'approved',note.value);
  actions.append(reject,accept);
 }
 box.append(actions);return box;
}
async function showMine(){
 await refresh();$('#ug-list-title').textContent='Мои игры';$('#ug-list-desc').textContent='Твои опубликованные, ожидающие проверки и отклонённые игры. Только ты и администраторы видите заявки до публикации.';
 const list=$('#ug-list');list.replaceChildren();mine.forEach(g=>list.append(item(g)));
 if(!mine.length)list.textContent='Ты пока не отправлял игры.';open(listDialog);
}
async function showAdmin(){
 if(!me?.is_admin)return;
 const {data,error}=await sb.from('user_game_submissions').select('*').order('created_at',{ascending:false});
 if(error){notify('Не удалось загрузить заявки: '+error.message);return}
 $('#ug-list-title').textContent='Модерация игр';$('#ug-list-desc').textContent='Проверяй HTML-код. Отклонённые заявки остаются доступны автору и администраторам.';
 const list=$('#ug-list');list.replaceChildren();(data||[]).forEach(g=>list.append(item(g,true)));
 if(!data?.length)list.textContent='Заявок пока нет.';open(listDialog);
}
async function review(id,status,note){
 const {error}=await sb.from('user_game_submissions').update({status,review_note:note.trim()}).eq('id',id);
 if(error){notify('Не удалось сохранить решение: '+error.message);return}
 notify(status==='approved'?'Игра опубликована!':'Заявка отклонена');await refresh();await showAdmin();
}
function openSubmit(){
 if(!me){notify('Сначала войди в аккаунт VORTEX');return}
 $('#ug-details').hidden=false;$('#ug-source').hidden=true;$('#ug-details').reset();$('#ug-emoji').value='🎮';$('#ug-html').value='';$('#ug-title').textContent='Добавить игру · 1 из 2';open(authDialog);
}
$('#ug-add').onclick=openSubmit;
$('#ug-mine').onclick=()=>showMine().catch(e=>notify(e.message));
$('#ug-admin').onclick=()=>showAdmin();
$('#ug-details').addEventListener('submit',e=>{e.preventDefault();$('#ug-details').hidden=true;$('#ug-source').hidden=false;$('#ug-title').textContent='Добавить игру · 2 из 2'});
$('#ug-back').onclick=()=>{$('#ug-source').hidden=true;$('#ug-details').hidden=false;$('#ug-title').textContent='Добавить игру · 1 из 2'};
$('#ug-source').addEventListener('submit',async e=>{
 e.preventDefault();if(busy)return;
 if(!me){notify('Сессия закончилась. Войди снова.');return}
 const emoji=$('#ug-emoji').value.trim()||'🎮',html=$('#ug-html').value.trim();
 if(!emojiOk(emoji)){notify('Укажи эмодзи для аватара игры');return}
 if(html.length<20){notify('Вставь полный HTML-код игры');return}
 busy=true;const button=$('#ug-send');button.disabled=true;button.textContent='Отправляем…';
 try{
  const {error}=await sb.from('user_game_submissions').insert({user_id:me.id,title:$('#ug-name').value.trim(),description:$('#ug-desc').value.trim(),category:$('#ug-category').value.trim(),emoji,html_code:html,status:'pending'});
  if(error)throw error;close(authDialog);notify('Игра отправлена на модерацию!');await refresh();
 }catch(err){notify('Не удалось отправить: '+(err.message||'ошибка'))}
 finally{busy=false;button.disabled=false;button.textContent='Отправить на проверку'}
});
const observer=new MutationObserver(()=>{if(!$('#app')?.hidden&&!tools.isConnected)addTools()});
if($('#app'))observer.observe($('#app'),{attributes:true,attributeFilter:['hidden']});
const viewObserver=new MutationObserver(()=>{if($('#view h2')?.textContent.trim()==='🎮 Игры'&&!$('#view #ug-page-tools'))renderCatalog()});if($('#view'))viewObserver.observe($('#view'),{childList:true});
sb.auth.onAuthStateChange((event)=>{if(event==='SIGNED_IN'||event==='SIGNED_OUT'||event==='TOKEN_REFRESHED'){setTimeout(()=>{syncIdentity().then(()=>refresh()).catch(e=>console.warn('User games refresh:',e))},0)}});
syncIdentity().then(()=>refresh().catch(e=>console.warn('User games unavailable:',e)));
})();