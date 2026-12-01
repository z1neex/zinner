/* VORTEX Multiplayer */
(()=>{
'use strict';
const $=(s,r=document)=>r.querySelector(s), esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sb=window.supabase.createClient(VORTEX_CONFIG.SUPABASE_URL,VORTEX_CONFIG.SUPABASE_ANON_KEY);
const oldPlay=playGame, pid=(()=>{try{return crypto.randomUUID()}catch{return 'p'+Date.now()+Math.random()}})();
const names={tennis:{i:'🎾',t:'Теннис',d:'Против бота или живого игрока'},football:{i:'⚽',t:'Настольный футбол',d:'Управляй планками и забивай голы'}};
const card=id=>'<button class="gcard" data-act="play" data-v="'+id+'"><span class="gi">'+names[id].i+'</span><b>'+names[id].t+'</b><small>'+names[id].d+'</small><em>Мультиплеер</em></button>';
PAGES.games=()=>'<h2>🎮 Игры</h2><section class="mp-section"><div class="mp-heading"><div><h3>🌐 Мультиплеер</h3><p>Играй с ботом или другими игроками VORTEX</p></div><span class="mp-live">ONLINE</span></div><div class="grid">'+card('tennis')+card('football')+'</div></section><div class="section-head"><h3>Обычные игры</h3><span class="game-tools">Все остальные игры</span></div><div class="grid">'+D.games.filter(g=>GM[g.id]&&g.enabled).map(g=>'<button class="gcard" data-act="play" data-v="'+g.id+'"><span class="gi">'+GM[g.id].i+'</span><b>'+GM[g.id].t+'</b><small>'+GM[g.id].d+'</small><em>до '+g.max_reward+' V</em></button>').join('')+'</div>';
playGame=function(id){if(id==='tennis')return tennisLobby();if(id==='football')return footballLobby();return oldPlay(id)};
function tennisLobby(){
 const b=modal('<h2>🎾 Теннис</h2><p class="mut">Выбери режим игры</p><div class="mp-lobby"><button class="btn" id="mp-bot">🤖 Начать с ботом</button><button class="btn ghost" id="mp-find">🌐 Найти игрока</button><p class="mut" id="mp-status">Если подключится соперник, матч начнётся автоматически.</p></div>');
 $('#mp-bot',b).onclick=()=>tennisArena('bot',0,null);
 $('#mp-find',b).onclick=()=>findOpponent(b);
}
async function findOpponent(box){
 const status=$('#mp-status',box),bot=$('#mp-bot',box),find=$('#mp-find',box);
 bot.disabled=find.disabled=true;status.textContent='Ищем соперника… Не закрывай окно.';
 let q,closed=false;
 const cleanup=async()=>{closed=true;try{if(q)await sb.removeChannel(q)}catch{}};
 const timer=setTimeout(async()=>{if(closed)return;await cleanup();status.textContent='Пока никого нет. Попробуй ещё раз или сыграй с ботом.';bot.disabled=find.disabled=false},90000);
 q=sb.channel('vortex-matchmaking-tennis',{config:{presence:{key:pid}}});
 q.on('presence',{event:'sync'},async()=>{
  if(closed)return;
  const all=Object.values(q.presenceState()).flat().sort((a,b)=>(a.joined||0)-(b.joined||0)),pair=all.slice(0,2);
  if(pair.length<2||!pair.some(x=>x.id===pid))return;
  clearTimeout(timer);await cleanup();const ids=pair.map(x=>x.id).sort();startOnline(ids[0]===pid?0:1,ids);
 });
 q.subscribe(async state=>{
  if(state==='SUBSCRIBED')await q.track({id:pid,nick:P.nick,joined:Date.now()});
  if(state==='CHANNEL_ERROR'||state==='TIMED_OUT'){clearTimeout(timer);await cleanup();status.textContent='Не удалось подключиться. Проверь интернет.';bot.disabled=find.disabled=false}
 });
}
async function startOnline(role,ids){
 const topic='vortex-tennis-'+ids.join('-'),ch=sb.channel(topic,{config:{broadcast:{self:false}}});
 ch.subscribe(state=>{if(state==='SUBSCRIBED')tennisArena('online',role,ch)});
}
function tennisArena(mode,role,channel){
 const b=modal('<div class="mp-game-head"><div><h2>🎾 Теннис</h2><p class="mut" id="tennis-status">'+(mode==='bot'?'Ты против бота':'Онлайн-матч')+'</p></div><div class="mp-score"><span id="score-a">0</span><i>:</i><span id="score-b">0</span></div></div><div class="tennis-court" id="tennis-court"><div class="mp-net"></div><div class="mp-paddle mp-top" id="paddle-top"></div><div class="mp-ball" id="tennis-ball"></div><div class="mp-paddle mp-bottom" id="paddle-bottom"></div></div><p class="mut mp-hint">Двигай платформу пальцем или мышью по полю.</p><div class="row" style="justify-content:center"><button class="btn ghost" id="tennis-exit">Выйти</button></div>');
 $('#tennis-exit',b).onclick=()=>{if(channel)sb.removeChannel(channel);closeModal()};
 const court=$('#tennis-court',b),top=$('#paddle-top',b),bottom=$('#paddle-bottom',b),ball=$('#tennis-ball',b);
 let myX=50,oppX=50,bx=50,by=50,vx=(Math.random()>.5?1:-1)*.48,vy=.62,score=[0,0],last=0,alive=true;
 const me=role===1?'top':'bottom';
 const move=e=>{if(!alive)return;const r=court.getBoundingClientRect();myX=Math.max(9,Math.min(91,(e.clientX-r.left)/r.width*100));};
 court.addEventListener('pointermove',move);court.addEventListener('pointerdown',move);
 function stop(){alive=false;if(channel)sb.removeChannel(channel);$('#tennis-status',b).textContent=score[0]===5?'Матч окончен':'Игра завершена'}
 function point(w){score[w]++;$('#score-a',b).textContent=score[0];$('#score-b',b).textContent=score[1];bx=50;by=50;vx=(Math.random()>.5?1:-1)*.45;vy=w===0?.62:-.62;if(score[w]>=5)stop()}
 function loop(now){
  if(!alive||!b.isConnected)return;if(!last)last=now;const dt=Math.min(2,(now-last)/16.67);last=now;
  if(mode==='bot')oppX+=Math.max(-.8,Math.min(.8,(bx-oppX)*.025*dt));
  if(mode==='bot'||role===0){
   bx+=vx*dt;by+=vy*dt;if(bx<3||bx>97)vx*=-1;
   if(by<8&&vy<0&&Math.abs(bx-oppX)<18){vy=Math.abs(vy);by=9}
   if(by>92&&vy>0&&Math.abs(bx-myX)<15){vy=-Math.abs(vy);by=91}
   if(by<0)point(0);if(by>100)point(1);
   if(mode==='online'&&channel)channel.send({type:'broadcast',event:'state',payload:{bx,by,vx,vy,score:score,oppX:myX}});
  }else if(channel){channel.send({type:'broadcast',event:'paddle',payload:{x:myX}})}
  bottom.style.left=(me==='bottom'?myX:oppX)+'%';top.style.left=(me==='top'?myX:oppX)+'%';ball.style.left=bx+'%';ball.style.top=by+'%';requestAnimationFrame(loop);
 }
 if(channel){
  channel.on('broadcast',{event:'state'},({payload})=>{if(role===1){bx=payload.bx;by=100-payload.by;vx=payload.vx;vy=-payload.vy;score=payload.score.slice().reverse();oppX=payload.oppX;$('#score-a',b).textContent=score[0];$('#score-b',b).textContent=score[1]}});
  channel.on('broadcast',{event:'paddle'},({payload})=>{if(role===0)oppX=payload.x});
 }
 requestAnimationFrame(loop);
}
function footballLobby(){
 const b=modal('<h2>⚽ Настольный футбол</h2><p class="mut">Управляй планками, двигай футболистов и забивай голы.</p><div class="row" style="justify-content:center"><button class="btn" id="fb-start">Начать с ботом</button></div>');
 $('#fb-start',b).onclick=startFootball;
}
function startFootball(){
 const b=modal('<div class="mp-game-head"><div><h2>⚽ Футбол</h2><p class="mut" id="fb-status">Ты снизу, бот сверху · до 3 голов</p></div><div class="mp-score"><span id="fb-a">0</span><i>:</i><span id="fb-b">0</span></div></div><div class="football-field" id="fb-field"><div class="fb-goal fb-goal-top"></div><div class="fb-goal fb-goal-bottom"></div><div class="fb-line"></div><div class="fb-ball" id="fb-ball">⚽</div><div class="fb-rod fb-r1"><span>🧍 🧍 🧍</span></div><div class="fb-rod fb-r2"><span>🧍 🧍 🧍</span></div><div class="fb-rod fb-r3"><span>🧍 🧍 🧍</span></div><div class="fb-rod fb-r4"><span>🧍 🧍 🧍</span></div></div><p class="mut mp-hint">Води пальцем или мышью по полю влево-вправо, чтобы двигать своих игроков. Бот специально играет не идеально.</p><div class="row" style="justify-content:center"><button class="btn ghost" id="fb-exit">Выйти</button></div>');
 $('#fb-exit',b).onclick=closeModal;
 const field=$('#fb-field',b),ball=$('#fb-ball',b),rods=$$('.fb-rod',b);
 let x=50,y=50,vx=(Math.random()>.5?1:-1)*.48,vy=.55,score=[0,0],playerX=50,botX=50,alive=true,last=0;
 const clamp=(v,a,z)=>Math.max(a,Math.min(z,v));
 const move=e=>{if(!alive)return;const r=field.getBoundingClientRect();playerX=clamp((e.clientX-r.left)/r.width*100,12,88)};
 field.addEventListener('pointerdown',e=>{field.setPointerCapture?.(e.pointerId);move(e)});
 field.addEventListener('pointermove',e=>{if(e.buttons||e.pointerType==='touch')move(e)});
 function reset(direction){x=50;y=50;vx=(Math.random()>.5?1:-1)*(.42+Math.random()*.12);vy=direction*.52}
 function goal(w){score[w]++;$('#fb-a',b).textContent=score[0];$('#fb-b',b).textContent=score[1];if(score[w]>=3){alive=false;$('#fb-status',b).textContent=w===0?'Ты победил! 🎉':'Бот победил. Попробуй ещё раз!';return}reset(w===0?1:-1)}
 function loop(now){if(!alive||!b.isConnected)return;if(!last)last=now;const dt=Math.min(2,(now-last)/16.67);last=now;
 botX+=clamp((x-botX)*.022*dt,-.65*dt,.65*dt);x+=vx*dt;y+=vy*dt;
 if(x<4){x=4;vx=Math.abs(vx)}else if(x>96){x=96;vx=-Math.abs(vx)}
 if(y<=31&&vy<0){if(Math.abs(x-botX)<22){y=32;vy=Math.abs(vy);vx=clamp(vx+(x-botX)*.025,-.9,.9)}else{goal(0)}}
 if(y>=69&&vy>0){if(Math.abs(x-playerX)<23){y=68;vy=-Math.abs(vy);vx=clamp(vx+(x-playerX)*.035,-.95,.95)}else{goal(1)}}
 const centers=[botX,botX,playerX,playerX];rods.forEach((r,i)=>r.style.left=centers[i]+'%');ball.style.left=x+'%';ball.style.top=y+'%';requestAnimationFrame(loop)}
 requestAnimationFrame(loop);
}

window.VORTEX_MULTIPLAYER=true;
})();