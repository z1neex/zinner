/* Дополнительные функции VORTEX. Отдельный файл: базовое ядро не переписываем. */
(()=>{
'use strict';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)], rnd=n=>Math.floor(Math.random()*n);
const sb=window.supabase.createClient(VORTEX_CONFIG.SUPABASE_URL,VORTEX_CONFIG.SUPABASE_ANON_KEY);
const GMRef=GM;

/* Дополнительные игры */
GMRef.colors={i:'🎨',t:'Цвета',d:'Определи цвет надписи — 5 раундов',run(b,done){
 const cs=[['КРАСНЫЙ','#ef4444'],['СИНИЙ','#3b82f6'],['ЗЕЛЁНЫЙ','#22c55e'],['ЖЁЛТЫЙ','#eab308']];
 let r=0,ok=0,target=0;
 b.innerHTML='<p class=q id=clue></p><div class=grid id=opts></div><p class=mut id=round>Раунд 1/5</p>';
 const nx=()=>{const word=rnd(4);target=rnd(4);$('#clue',b).innerHTML='<span style="color:'+cs[target][1]+'">'+cs[word][0]+'</span>';$('#round',b).textContent='Раунд '+(r+1)+'/5';$('#opts',b).innerHTML=cs.map((x,i)=>'<button class="btn ghost" data-color="'+i+'">'+x[0]+'</button>').join('')};
 $('#opts',b).onclick=e=>{const x=e.target.closest('[data-color]');if(!x)return;if(+x.dataset.color===target)ok++;if(++r===5)done(ok*2,'Верно: '+ok+'/5');else nx()};nx();
}};
GMRef.words={i:'🔤',t:'Собери слово',d:'Расставь буквы правильно — 5 слов',run(b,done){
 const ws=['КОСМОС','ПЛАНЕТА','РАКЕТА','КОМЕТА','ЗВЕЗДА','ОРБИТА','ГАЛАКТИКА'];
 let r=0,ok=0,word='';
 b.innerHTML='<p id=jumble class=q></p><input id=word-answer maxlength=12 placeholder="Введи слово"><button class=btn id=word-send>Ответить</button><p class=mut id=word-round></p>';
 const nx=()=>{word=ws[rnd(ws.length)];let a=word.split('');for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}if(a.join('')===word)a.reverse();$('#jumble',b).textContent=a.join(' · ');$('#word-round',b).textContent='Раунд '+(r+1)+'/5';$('#word-answer',b).value=''};
 const send=()=>{const v=$('#word-answer',b).value.trim().toUpperCase().replace(/\s/g,'');if(!v)return;if(v===word)ok++;if(++r===5)done(ok*2,'Собрано: '+ok+'/5');else nx()};
 $('#word-send',b).onclick=send;$('#word-answer',b).onkeydown=e=>{if(e.key==='Enter')send()};nx();
}};
GMRef.oddone={i:'🧩',t:'Лишний предмет',d:'Найди лишнее — 5 раундов',run(b,done){
 const sets=[
 [['🍎','🍐','🍌','🚗'],3], [['🐶','🐱','🐰','🍕'],3],
 [['🚲','🚗','🚌','🍉'],3], [['🌞','⭐','🌙','🥪'],3],
 [['⚽','🏀','🎾','📚'],3], [['🍓','🍒','🍇','🧦'],3]
 ];
 let r=0,ok=0;
 b.innerHTML='<p class=q id=odd-q></p><div class=grid id=odd-grid></div><p class=mut id=odd-round></p>';
 const nx=()=>{const [items,answer]=sets[rnd(sets.length)];$('#odd-q',b).textContent='Выбери лишнее';$('#odd-round',b).textContent='Раунд '+(r+1)+'/5';$('#odd-grid',b).innerHTML=items.map((x,i)=>'<button class="btn ghost" style="font-size:30px" data-odd="'+i+'">'+x+'</button>').join('');$('#odd-grid',b).dataset.answer=answer};
 $('#odd-grid',b).onclick=e=>{const x=e.target.closest('[data-odd]');if(!x)return;if(+x.dataset.odd===+e.currentTarget.dataset.answer)ok++;if(++r===5)done(ok*2,'Верно: '+ok+'/5');else nx()};nx();
}};
GMRef.emoji={i:'🧠',t:'Запомни эмодзи',d:'Запомни последовательность из 4 символов',run(b,done){
 const pool=['🚀','🍀','🐼','⚽','🌙','🎈','🍕','💎','🐸','⭐'];let r=0,ok=0,seq=[];
 b.innerHTML='<p class=q id=emoji-seq></p><p class=mut id=emoji-info>Запомни порядок</p><input id=emoji-answer placeholder="Введи 4 эмодзи по порядку"><button class=btn id=emoji-send>Проверить</button><p class=mut id=emoji-round></p>';
 const nx=()=>{seq=Array.from({length:4},()=>pool[rnd(pool.length)]);$('#emoji-seq',b).textContent=seq.join('  ');$('#emoji-info',b).textContent='Запомни порядок';$('#emoji-answer',b).value='';$('#emoji-answer',b).disabled=true;$('#emoji-send',b).disabled=true;setTimeout(()=>{if(!b.isConnected)return;$('#emoji-seq',b).textContent='❔  ❔  ❔  ❔';$('#emoji-info',b).textContent='Введи символы в том же порядке';$('#emoji-answer',b).disabled=false;$('#emoji-send',b).disabled=false;$('#emoji-round',b).textContent='Раунд '+(r+1)+'/5'},1400)};
 const send=()=>{const v=$('#emoji-answer',b).value.replace(/\s/g,'');if(!v)return;if(v===seq.join(''))ok++;if(++r===5)done(ok*2,'Верно: '+ok+'/5');else nx()};
 $('#emoji-send',b).onclick=send;$('#emoji-answer',b).onkeydown=e=>{if(e.key==='Enter')send()};nx();
}};
GMRef.higher={i:'🔢',t:'Что больше?',d:'Выбери большее число — 5 раундов',run(b,done){
 let r=0,ok=0,a=0,c=0;
 b.innerHTML='<p class=q id=hi-q></p><div class=row id=hi-opts></div><p class=mut id=hi-round></p>';
 const nx=()=>{a=1+rnd(99);c=1+rnd(99);while(c===a)c=1+rnd(99);$('#hi-q',b).textContent='Какое число больше?';$('#hi-round',b).textContent='Раунд '+(r+1)+'/5';$('#hi-opts',b).innerHTML='<button class=btn data-hi="'+a+'">'+a+'</button><button class=btn data-hi="'+c+'">'+c+'</button>'};
 $('#hi-opts',b).onclick=e=>{const x=e.target.closest('[data-hi]');if(!x)return;if(+x.dataset.hi===Math.max(a,c))ok++;if(++r===5)done(ok*2,'Верно: '+ok+'/5');else nx()};nx();
}};
GMRef.trivia={i:'💡',t:'Факт или вымысел',d:'Определи, верно ли утверждение',run(b,done){
 const qs=[['У осьминога три сердца',true],['Солнце — это планета',false],['У паука восемь ног',true],['Луна светит собственным светом',false],['В году обычно 12 месяцев',true],['Пингвины умеют летать',false],['Вода замерзает при 0 °C при обычном давлении',true]];
 let r=0,ok=0,order=[];
 b.innerHTML='<p class=q id=trivia-q></p><div class=row><button class=btn data-truth="true">Правда</button><button class="btn ghost" data-truth="false">Вымысел</button></div><p class=mut id=trivia-round></p>';
 const nx=()=>{order=qs[rnd(qs.length)];$('#trivia-q',b).textContent=order[0];$('#trivia-round',b).textContent='Раунд '+(r+1)+'/5'};
 b.onclick=e=>{const x=e.target.closest('[data-truth]');if(!x)return;if((x.dataset.truth==='true')===order[1])ok++;if(++r===5)done(ok*2,'Верно: '+ok+'/5');else nx()};nx();
}};

/* Кликер: интервалы отправляются отдельной серверной проверке */
GMRef.clicker.run=function(b,done){
 let n=0,t=10,iv=null,last=null,intervals=[];
 b.innerHTML='<p>Осталось: <b id=t>10</b> с</p><button class="btn big" id=c>КЛИК!</button><p>Клики: <b id=n>0</b></p>';
 const btn=$('#c',b);
 btn.onclick=()=>{if(t<=0)return;const now=performance.now();if(last!==null)intervals.push(Math.round(now-last));last=now;n++;$('#n',b).textContent=n;
  if(!iv)iv=setInterval(()=>{t--;$('#t',b).textContent=t;if(t<=0){clearInterval(iv);btn.disabled=true;window.__vortexClickIntervals=intervals.slice();done(n,'Кликов: '+n)}},1000);
 };
};
const originalRpc=API.rpc.bind(API);
API.rpc=async(name,args)=>{
 if(name==='submit_score'&&args&&args.g==='clicker'){
  const intervals=window.__vortexClickIntervals||[];window.__vortexClickIntervals=null;
  if(intervals.length<5)throw new Error('Для награды нужно минимум 6 кликов за раунд.');
  const {data,error}=await sb.rpc('submit_clicker_result',{intervals});
  if(error)throw new Error(error.message);
  if(data===-1)throw new Error('Подозрительно одинаковые интервалы. Кликер заблокирован на 24 часа; остальные игры доступны.');
  return data;
 }
 return originalRpc(name,args);
};

/* Чаты игроков */
let users=[],selected=null,chatBusy=false;
const chatNav=()=>{
 const nav=$('#nav');if(!nav||nav.querySelector('[data-go=chats]'))return;
 const b=document.createElement('button');b.dataset.go='chats';b.innerHTML='💬<span>Чаты</span>';
 const profile=nav.querySelector('[data-go=profile]');nav.insertBefore(b,profile||null);
};
async function loadUsers(){const {data,error}=await sb.rpc('chat_users');if(error)throw error;users=data||[]}
async function showChats(){
 const view=$('#view');view.innerHTML='<h2>💬 Чаты игроков</h2><p class=mut>Загружаю список игроков...</p>';
 try{
  await loadUsers();
  if(!selected||!users.some(u=>u.id===selected))selected=users[0]?.id||null;
  drawChats();
 }catch(e){view.innerHTML='<h2>💬 Чаты</h2><p class=err>'+esc(e.message)+'</p>'}
}
async function drawChats(){
 const view=$('#view');const me=await sb.auth.getUser();const uid=me.data.user?.id;
 const user=users.find(u=>u.id===selected);
 view.innerHTML='<h2>💬 Чаты игроков</h2><div class=chat-users>'+users.map(u=>'<button class="btn sm '+(u.id===selected?'':'ghost')+'" data-chat-user="'+u.id+'">'+esc(u.avatar||'🙂')+' '+esc(u.nick)+'</button>').join('')+'</div><div class=chatbox id=chatbox>'+(user?'Загружаю переписку...':'<p class=mut>Пока нет других игроков.</p>')+'</div><form class=chat-send id=chat-send><input id=chat-text maxlength=500 placeholder="Напиши сообщение..." '+(!user?'disabled':'')+'><button class=btn type=submit '+(!user?'disabled':'')+'>Отправить</button></form>';
 if(!user)return;
 const {data,error}=await sb.from('chat_messages').select('id,sender_id,recipient_id,body,created_at').or('and(sender_id.eq.'+uid+',recipient_id.eq.'+selected+'),and(sender_id.eq.'+selected+',recipient_id.eq.'+uid+')').order('created_at',{ascending:true}).limit(100);
 if(error){$('#chatbox',view).textContent=error.message;return}
 const box=$('#chatbox',view),atBottom=box.scrollHeight-box.scrollTop-box.clientHeight<60;
 box.innerHTML=(data||[]).map(m=>'<div class="chat-msg '+(m.sender_id===uid?'mine':'')+'"><b>'+(m.sender_id===uid?'Ты':esc(user.nick))+'</b><div>'+esc(m.body)+'</div><small>'+new Date(m.created_at).toLocaleString('ru-RU',{hour:'2-digit',minute:'2-digit'})+'</small></div>').join('')||'<p class=mut>Пока нет сообщений. Напиши первым!</p>';
 if(atBottom)box.scrollTop=box.scrollHeight;
}
$('#nav').addEventListener('click',e=>{
 const b=e.target.closest('[data-go=chats]');if(!b)return;
 e.preventDefault();e.stopImmediatePropagation();$('#nav [data-go]').forEach(x=>x.classList.toggle('on',x===b));showChats();
},true);
$('#view').addEventListener('click',e=>{
 const b=e.target.closest('[data-chat-user]');if(!b)return;
 e.preventDefault();e.stopImmediatePropagation();selected=b.dataset.chatUser;drawChats();
},true);
$('#view').addEventListener('submit',async e=>{
 if(e.target.id!=='chat-send')return;
 e.preventDefault();e.stopImmediatePropagation();if(chatBusy||!selected)return;
 const input=$('#chat-text');const body=input.value.trim();if(!body)return;
 chatBusy=true;input.disabled=true;
 try{const {error}=await sb.rpc('send_chat_message',{to_user:selected,message:body});if(error)throw error;input.value='';await drawChats()}
 catch(err){alert(err.message)}
 finally{chatBusy=false;const x=$('#chat-text');if(x)x.disabled=false}
},true);
chatNav();
setInterval(()=>{if($('#nav [data-go=chats]')?.classList.contains('on')&&selected)drawChats()},5000);
})();