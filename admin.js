// Вся проверка прав — на сервере (функции admin_* в supabase.sql). Этот код только интерфейс.
const $=(s,r=document)=>r.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let tab='users';
function toast(m,bad){const t=$('#toast');t.textContent=m;t.className='show'+(bad?' bad':'');clearTimeout(toast.t);toast.t=setTimeout(()=>t.className='',2400)}
const T={
async users(){const us=await API.adminUsers();return `<div class=tbl><table><tr><th>Ник</th><th>Баланс</th><th>Статус</th><th>Выдать V</th><th>Срок бана</th><th>Причина</th><th>Действия</th><th>Особые права</th></tr>${us.map(u=>{const active=!!u.banned&&(!u.ban_until||new Date(u.ban_until)>new Date());const status=u.is_admin?'⚙️ Администратор':active?'🚫 '+(u.ban_until?'до '+new Date(u.ban_until).toLocaleString('ru-RU'):'навсегда'):'✅ Активен';return `<tr data-id="${u.id}"><td>${esc(u.nick)}</td><td>${u.coins} V</td><td>${status}${active&&u.ban_reason?'<div class=mut>'+esc(u.ban_reason)+'</div>':''}</td><td><input type=number min=1 max=100000 value=50 class=amt> <button class="btn sm" data-a=give>Выдать</button></td><td><input class=mins type=number min=1 max=525600 placeholder="Мин. (пусто = навсегда)" ${u.is_admin||active?'disabled':''}></td><td><input class=reason maxlength=300 placeholder="Причина" ${u.is_admin||active?'disabled':''}></td><td><button class="btn sm danger" data-a=ban ${u.is_admin||active?'disabled':''}>Бан</button> <button class="btn sm ghost" data-a=unban ${u.is_admin||!u.banned?'disabled':''}>Разбан</button></td><td><button class="btn sm ghost" data-a=avatar>Выдать свой аватар</button></td></tr>`}).join('')}</table></div><p class=mut small>Свой аватар выдаётся бесплатно и навсегда через кнопку в таблице. Выданные V меняют только баланс и не добавляются к заработанным V в рейтинге. Срок бана указывается в минутах; пустое поле означает постоянный бан.</p>`},async quests(){const[qs,gs]=await Promise.all([API.tbl('quests'),API.tbl('games')]);
const row=q=>`<tr data-id="${q.id}"><td><input class=t value="${esc(q.title)}"></td><td><select class=g>${['any',...gs.map(g=>g.id)].map(g=>`<option ${g==q.game?'selected':''}>${g}</option>`).join('')}</select></td>
<td><input class=tg type=number value=${q.target}></td><td><input class=rw type=number value=${q.reward}></td><td><input class=act type=checkbox ${q.active?'checked':''}></td>
<td><button class="btn sm" data-a=sq>Сохранить</button> ${q.id=='new'?'':'<button class="btn sm danger" data-a=dq>Удалить</button>'}</td></tr>`;
return `<div class=tbl><table><tr><th>Название</th><th>Игра</th><th>Цель</th><th>Награда V</th><th>Активно</th><th></th></tr>${qs.map(row).join('')}${row({id:'new',title:'',game:'any',target:1,reward:20,active:true})}</table></div><p class=mut small>Нижняя строка — новое задание.</p>`},
async games(){const gs=await API.tbl('games');return `<div class=tbl><table><tr><th>Игра</th><th>Включена</th><th>Коэфф. V за очко</th><th>Макс. награда V</th><th></th></tr>${gs.map(g=>`<tr data-id="${g.id}"><td>${esc(g.title)}</td><td><input class=en type=checkbox ${g.enabled?'checked':''}></td><td><input class=rt type=number step=.05 value=${g.rate}></td><td><input class=mx type=number value=${g.max_reward}></td><td><button class="btn sm" data-a=sg>Сохранить</button></td></tr>`).join('')}</table></div>`}};
async function render(){document.querySelectorAll('[data-a=tab]').forEach(b=>b.classList.toggle('ghost',b.dataset.t!=tab));
try{$('#v').innerHTML=await T[tab]()}catch(e){$('#v').innerHTML=`<p class=err>${esc(e.message)}</p>`}}
document.onclick=async e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,tr=b.closest('tr'),q=k=>$('.'+k,tr);
try{if(a=='tab'){tab=b.dataset.t;return render()}
if(a=='give'){const amt=+$('.amt',tr).value;await API.adminGive(tr.dataset.id,amt)}
if(a=='avatar')await API.adminGrantCustomAvatar(tr.dataset.id);
if(a=='ban'){const raw=$('.mins',tr).value.trim(),mins=raw===''?null:Number(raw),reason=$('.reason',tr).value.trim();if(raw!==''&&(!Number.isInteger(mins)||mins<1||mins>525600))throw new Error('Срок: от 1 до 525600 минут');if(reason.length<2)throw new Error('Укажи причину бана');await API.adminBan(tr.dataset.id,mins,reason)}
if(a=='unban')await API.adminUnban(tr.dataset.id);
if(a=='sq')await API.rpc('admin_save_quest',{qid:tr.dataset.id=='new'?null:+tr.dataset.id,t:q('t').value,g:q('g').value,tg:+q('tg').value,rw:+q('rw').value,act:q('act').checked});
if(a=='dq'){if(!confirm('Удалить задание?'))return;await API.rpc('admin_del_quest',{qid:+tr.dataset.id})}
if(a=='sg')await API.rpc('admin_save_game',{gid:tr.dataset.id,en:q('en').checked,rt:+q('rt').value,mx:+q('mx').value});
toast('Готово');render()}catch(x){toast(x.message,true)}};
(async()=>{const p=await API.me().catch(()=>null);
if(!p||!p.is_admin){$('.wrap').innerHTML='<h2>Нет доступа</h2><p class=mut>Войди в аккаунт администратора на главной странице.</p><a class="btn" href="index.html" style="text-decoration:none;display:inline-block;margin-top:12px">На главную</a>';return}
document.body.dataset.theme=p.theme||'violet';render()})();
