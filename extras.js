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
GMRef.oddone={i:'🧩',t:'Выбери лишнее',d:'Найди предмет, который не подходит к остальным — 5 раундов',run(b,done){
 const sets=[
 [['🍎','🍐','🍌','🚗'],3,'Три фрукта и один транспорт'],
 [['🐶','🐱','🐰','🍕'],3,'Три животных и одна еда'],
 [['🚲','🚗','🚌','🍉'],3,'Три вида транспорта и один фрукт'],
 [['🌞','⭐','🌙','🥪'],3,'Три небесных объекта и один бутерброд'],
 [['⚽','🏀','🎾','📚'],3,'Три спортивных мяча и одна книга'],
 [['🍓','🍒','🍇','🧦'],3,'Три ягоды и один предмет одежды'],
 [['🦁','🐯','🐻','✈️'],3,'Три животных и один транспорт'],
 [['🔨','🪚','🪛','🍦'],3,'Три инструмента и один десерт']
 ];
 let r=0,ok=0,used=[];
 b.innerHTML='<p class=q id=odd-q>Какой предмет здесь лишний?</p><p class=mut id=odd-hint></p><div class=odd-grid id=odd-grid></div><p class=mut id=odd-round></p>';
 const nx=()=>{
  let available=sets.map((_,i)=>i).filter(i=>!used.includes(i));
  if(!available.length)used=[];
  const pick=available.length?available[rnd(available.length)]:rnd(sets.length);used.push(pick);
  const [items,answer,hint]=sets[pick];
  $('#odd-hint',b).textContent=hint;
  $('#odd-round',b).textContent='Раунд '+(r+1)+'/5 · Верно: '+ok;
  $('#odd-grid',b).innerHTML=items.map((x,i)=>'<button class="odd-choice" type="button" data-odd="'+i+'" aria-label="Вариант '+(i+1)+'"><span class="odd-picture">'+x+'</span><span class="odd-number">'+(i+1)+'</span></button>').join('');
  $('#odd-grid',b).dataset.answer=answer;
 };
 $('#odd-grid',b).onclick=e=>{
  const x=e.target.closest('[data-odd]');if(!x||x.disabled)return;
  const correct=+x.dataset.odd===+e.currentTarget.dataset.answer;
  if(correct){ok++;x.classList.add('correct')}else{x.classList.add('wrong');const right=$('[data-odd="'+e.currentTarget.dataset.answer+'"]',e.currentTarget);if(right)right.classList.add('correct')}
  $('.odd-choice',e.currentTarget).forEach(btn=>btn.disabled=true);
  $('#odd-round',b).textContent=(correct?'Верно!':'Не совсем!')+' Раунд '+(r+1)+'/5 · Счёт: '+ok;
  setTimeout(()=>{if(!b.isConnected)return;if(++r===5)done(ok*2,'Верно: '+ok+'/5');else nx()},650);
 };
 nx();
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


/* Новые мини-игры VORTEX */
GMRef.numbertap={i:'🔟',t:'Числовой спринт',d:'Нажимай числа по порядку от 1 до 12',run(b,done){
 let next=1,start=performance.now();const nums=Array.from({length:12},(_,i)=>i+1).sort(()=>Math.random()-.5);
 b.innerHTML='<p class=q id=nt-status>Найди число 1</p><p class=mut>Нажимай числа по порядку как можно быстрее.</p><div class=num-grid id=nt-grid></div>';
 const grid=$('#nt-grid',b);grid.innerHTML=nums.map(n=>'<button data-num="'+n+'">'+n+'</button>').join('');
 grid.onclick=e=>{const x=e.target.closest('[data-num]');if(!x||x.classList.contains('done'))return;const n=+x.dataset.num;
 if(n!==next){x.animate([{transform:'translateX(-3px)'},{transform:'translateX(3px)'},{transform:'translateX(0)'}],{duration:160});return}
 x.classList.add('done');next++;if(next>12){const sec=(performance.now()-start)/1000;done(Math.max(1,1000-Math.round(sec*35)),'Время: '+sec.toFixed(1)+' с');return}
 $('#nt-status',b).textContent='Теперь найди число '+next;
 };
}};
GMRef.simon={i:'🟣',t:'Повтори сигнал',d:'Запомни последовательность цветов и повтори её',run(b,done){
 const colors=['🟣','🔵','🟢','🟠'];let round=0,seq=[],pos=0,showing=false,correct=0;
 b.innerHTML='<p class=q id=sm-title>Раунд 1 из 5</p><p class=mut id=sm-info>Смотри на сигналы и повторяй их по порядку.</p><div class=simon-grid id=sm-grid>'+colors.map((c,i)=>'<button data-c="'+i+'">'+c+'</button>').join('')+'</div>';
 const grid=$('#sm-grid',b),info=$('#sm-info',b),title=$('#sm-title',b);
 const play=()=>{round++;seq=Array.from({length:round+1},()=>rnd(4));pos=0;showing=true;title.textContent='Раунд '+round+' из 5';info.textContent='Запоминай последовательность...';
 let k=0;const flash=()=>{if(k>=seq.length){showing=false;info.textContent='Теперь повтори её!';return}const btn=$('[data-c="'+seq[k]+'"]',grid);btn.classList.add('lit');setTimeout(()=>{btn.classList.remove('lit');k++;setTimeout(flash,170)},360)};setTimeout(flash,350);
 };
 grid.onclick=e=>{const btn=e.target.closest('[data-c]');if(!btn||showing)return;const v=+btn.dataset.c;btn.classList.add('lit');setTimeout(()=>btn.classList.remove('lit'),140);
 if(v!==seq[pos]){done(correct*180,'Правильных раундов: '+correct+'/5');return}
 pos++;if(pos===seq.length){correct++;if(round===5){done(correct*180,'Все сигналы повторены!');return}info.textContent='Отлично! Следующий раунд...';showing=true;setTimeout(play,650)}
 };play();
}};
GMRef.quickmath={i:'🧮',t:'Математический рывок',d:'Реши 8 быстрых примеров на время',run(b,done){
 let round=0,ok=0,answer=0;
 b.innerHTML='<p class=mut id=qm-count>Пример 1 из 8</p><p class=q id=qm-q></p><input id=qm-a type=number inputmode=numeric placeholder="Твой ответ"><button class=btn id=qm-send>Ответить</button><p class=mut id=qm-feedback></p>';
 const inp=$('#qm-a',b),q=$('#qm-q',b);
 const next=()=>{const a=2+rnd(19),c=2+rnd(12),op=rnd(3);if(op===0){q.textContent=a+' + '+c;answer=a+c}else if(op===1){q.textContent=Math.max(a,c)+' − '+Math.min(a,c);answer=Math.abs(a-c)}else{q.textContent=a+' × '+c;answer=a*c}$('#qm-count',b).textContent='Пример '+(round+1)+' из 8';inp.value='';inp.focus()};
 const send=()=>{if(inp.value.trim()==='')return;if(+inp.value===answer)ok++;round++;if(round===8){done(ok*125,'Верно: '+ok+'/8');return}$('#qm-feedback',b).textContent='';next()};
 $('#qm-send',b).onclick=send;inp.onkeydown=e=>{if(e.key==='Enter')send()};next();
}};
GMRef.spacequiz={i:'🪐',t:'Космическая викторина',d:'Проверь знания о космосе — 6 вопросов',run(b,done){
 const qs=[
 ['Какая планета ближе всего к Солнцу?',['Меркурий','Марс','Земля'],0],
 ['Как называется наша галактика?',['Андромеда','Млечный Путь','Сомбреро'],1],
 ['У какой планеты самые заметные кольца?',['Венера','Сатурн','Меркурий'],1],
 ['Как называется естественный спутник Земли?',['Луна','Фобос','Европа'],0],
 ['Какая звезда находится ближе всего к Земле?',['Сириус','Полярная','Солнце'],2],
 ['Сколько планет в Солнечной системе?',['7','8','9'],1]
 ];
 let i=0,ok=0;
 b.innerHTML='<p class=mut id=sq-count>Вопрос 1 из 6</p><p class=q id=sq-q></p><div class=quiz-options id=sq-options></div>';
 const next=()=>{const q=qs[i];$('#sq-count',b).textContent='Вопрос '+(i+1)+' из 6';$('#sq-q',b).textContent=q[0];$('#sq-options',b).innerHTML=q[1].map((v,n)=>'<button class="btn ghost" data-answer="'+n+'">'+v+'</button>').join('')};
 $('#sq-options',b).onclick=e=>{const btn=e.target.closest('[data-answer]');if(!btn)return;if(+btn.dataset.answer===qs[i][2])ok++;i++;if(i===qs.length){done(ok*150,'Правильных ответов: '+ok+'/6');return}next()};
 next();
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

})();
