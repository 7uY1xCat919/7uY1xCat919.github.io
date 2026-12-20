(function(){
'use strict';
const E=window.Balance,$=id=>document.getElementById(id);
const {stages,roles}=E,reduce=matchMedia('(prefers-reduced-motion: reduce)');
const key='amao:balance:v1';
let done=[];
try{const data=JSON.parse(sessionStorage.getItem(key));done=stages.map((_,i)=>data?.[i]===true)}catch{}
let level,s,plan,before,after,pair,index,original,tape,turn,timer;
const hero=i=>roles[i].name;
const names=k=>s.pairs[k].map(hero).join(' 对 ');
const txt=(id,v)=>{$(id).textContent=v};
const btn=(id,f)=>{$(id).onclick=f};
function say(title,message,bad=false){
 txt('head',title);txt('tip',message);$('advice').classList.toggle('bad',bad);
}
function dialog(title,content){
 pause();txt('caption',title);$('sheet').innerHTML=content;
 if(!$('dialog').open)$('dialog').showModal();
 $('dialog').scrollTop=0;
}
function pause(){
 clearInterval(timer);timer=null;
 txt('watch',turn&&turn===tape?.rounds.length?'▶ 重看':'▶ 观战');
}
function frame(strike=false){
 const {rounds,max,fighters,winner}=tape,row=rounds[turn-1],end=turn===rounds.length;
 const hp=row?row.hp:max;
 txt('left',hero(fighters[0])+' '+hp[0]+'/'+max[0]);
 txt('right',hp[1]+'/'+max[1]+' '+hero(fighters[1]));
 txt('round',end?hero(fighters[winner])+'胜':turn?'回合 '+turn:'对阵');
 $('action').hidden=!row;
 if(row){
  $('action').innerHTML=fighters.map((role,i)=>{
   const move=row.damage[i]?(row.skills[i]?roles[role].move:'普攻')+' '+row.damage[i]:'未出手';
   return '<span data-role="'+role+'">'+hero(role)+' '+move+'</span>';
  }).join('　／　');
 }
 for(const el of document.querySelectorAll('.played'))el.classList.remove('played');
 if(row&&turn<=7&&!original)for(const role of fighters)$('t'+role+'_'+turn).classList.add('played');
 txt('record','第 '+(index+1)+' 局 ▾');
 txt('step',end?'回开场':'下一拍');
 txt('version',original?'原版 ⇄':'改版 ⇄');
 $('version').setAttribute('aria-pressed',String(!original));
 window.drawBalance(tape,turn,strike&&!reduce.matches,!!after?.pass);
}
function load(keep=0){
 pause();
 tape=E.replay(level,original?s.base:plan,pair,index);turn=Math.min(keep,tape.rounds.length);
 frame();pause();
}
function advance(){
 turn=(turn+1)%(tape.rounds.length+1);
 frame(true);
 if(turn===tape.rounds.length)pause();
}
function play(){
 if(timer){pause();return}
 if(turn===tape.rounds.length){turn=0;frame()}
 txt('watch','Ⅱ 暂停');
 timer=setInterval(advance,reduce.matches?1050:800);
 advance();
}
btn('watch',play);
btn('step',()=>{pause();advance();pause()});
btn('version',()=>{original=!original;load(turn)});
reduce.addEventListener('change',()=>{pause();frame()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
function focusSample(k){
 pair=k;index=0;
 if(after){
  const flip=after.stats[k].wins.findIndex((win,i)=>win!==before.stats[k].wins[i]);
  if(flip>=0)index=flip;
 }
 load();
}
function scores(){
 $('advice').toggleAttribute('data-game-result',!!after);
 s.pairs.forEach((_,k)=>{
  const el=$('pair'+k),a=before.stats[k],b=after?.stats[k];
  el.setAttribute('aria-pressed',String(k===pair));
  el.className=b?b.ok?'good':'miss':'';
  const sign=b?b.ok?'✓':b.rate<s.range[0]?'↓':'↑':'';
  const score=a.rate+'% → '+(b?b.rate+'% '+sign:'？');
  el.innerHTML='<span>'+names(k)+'</span><b>'+score+'</b>';
  el.setAttribute('aria-description','左方胜率，原版 '+a.rate+'%，'+(b?'改版 '+b.rate+'%'+(b.ok?' 已达标':' 未达标'):'待试打'));
 });
 $('next').hidden=!after?.pass;$('run').hidden=!!after?.pass;
}
function board(){
 for(const i of [0,1,2]){
  if(!$('row'+i))continue;
  const [first,cd]=plan[i],fixed=!s.edit.includes(i);
  txt('cd'+i,cd+' 拍');
  for(let r=1;r<=7;r++){
   const tile=$('t'+i+'_'+r),chosen=r===first||r===first+cd;
   tile.disabled=fixed||r>2&&(r-first<2||r-first>5);
   tile.setAttribute('aria-pressed',String(chosen));
   const repeat=r>first+cd&&E.ready(plan[i],r);
   tile.classList.toggle('repeat',repeat);
   const cast=repeat?'自动重复':r<=2?'首招':'第二招';
   tile.setAttribute('aria-label',hero(i)+'第 '+r+' 回合，'+cast+(fixed?'，固定':''));
  }
 }
}
function place(i,r){
 const next=E.place(level,plan,i,r);
 if(next[i].every((v,k)=>plan[i][k]===v))return;
 plan=next;original=false;after=null;
 if(!s.pairs[pair].includes(i))pair=s.pairs.findIndex(p=>p.includes(i));
 board();scores();load();
 const [first,cd]=plan[i];
 say(hero(i)+' · '+roles[i].move+'每 '+cd+' 回合一次','第 '+first+'、'+(first+cd)+'、'+(first+2*cd)+' 回合出招。试打后看左方胜率。');
}
const firstBrief={...document.body.dataset};
function start(n){
 level=n;s=stages[n];plan=s.base.map(p=>p.slice());
 before=E.test(level,s.base);after=null;original=true;
 Object.assign(document.body.dataset,[
  firstBrief,
  {goal:'让铁卫对两名对手都势均力敌',start:'点铁卫一行调举盾时机再试打',win:'两组胜率均为45%至55%'},
  {goal:'让三个职业互相克制',start:'调三行的出招时间再试打',win:'各组左方胜率55%至70%'}
 ][level]);
 txt('title','0'+(level+1)+' · '+s.name);txt('target','左方胜率 '+s.range.join('–')+'%');
 txt('run','试打 '+s.pairs.length*100+' 局');
 txt('next',level===stages.length-1?'查看战绩':'下一关 ▶');
 $('pairs').innerHTML=s.pairs.map((_,i)=>'<button id="pair'+i+'"></button>').join('');
 s.pairs.forEach((_,k)=>btn('pair'+k,()=>{focusSample(k);scores()}));
 $('board').replaceChildren();
 for(const [i,role] of roles.entries()){
  if(!s.pairs.some(p=>p.includes(i)))continue;
  const row=document.createElement('div'),fixed=!s.edit.includes(i);
  row.className='line'+(fixed?' fixed':'');row.id='row'+i;row.dataset.role=i;
  row.innerHTML='<strong>'+role.name+'<small>'+(fixed?'固定':role.move)+'</small></strong>';
  for(let r=1;r<=7;r++){
   const cell=document.createElement('button');
   cell.textContent=r;cell.id='t'+i+'_'+r;cell.onclick=()=>place(i,r);row.append(cell);
  }
  const cd=document.createElement('output');cd.id='cd'+i;row.append(cd);$('board').append(row);
 }
 board();focusSample(level===1?1:0);scores();
 say(['先改刀客的第二招','找准铁卫举盾的时机','排出三组克制'][level],level?s.brief:'把第二次连斩往后挪，再点「试打 100 局」看胜率。');
}
function run(){
 after=E.test(level,plan);original=false;
 const fail=after.stats.findIndex(t=>!t.ok);
 focusSample(fail<0?0:fail);scores();
 if(fail<0){
  done[level]=true;
  try{sessionStorage.setItem(key,JSON.stringify(done))}catch{}
  const result=after.stats.map((t,i)=>(level===1?'对'+hero(s.pairs[i][1]):hero(s.pairs[i][0]))+t.rate+'胜').join(' · ');
  const gain=after.stats.reduce((n,t,i)=>n+t.wins.filter((v,k)=>v!==before.stats[i].wins[k]).length,0);
  const lesson=['连斩变慢，铁卫有机会反击。','错开星火，盾能多挡普攻。','三组都有优势，也都能翻盘。'][level];
  say('达标！'+result,lesson+gain+' 局胜负改变。');
  window.dispatchEvent(new CustomEvent('amao:design-pass',{detail:{stage:level+1,result}}));
 }else{
  const [a,b]=s.pairs[fail],score=after.stats[fail].rate,weak=score<s.range[0];
  let tip;
  if(level===0)tip=weak?'把第二次连斩提前，也可以试着避开盾击。':'把第二次连斩往后挪，给铁卫留个反击机会。';
  if(level===1)tip=plan[1][1]!==3?'先让铁卫跟上对手的节奏，三回合举一次盾。':'盾挡连斩有效，却挡不住星火。换个回合举盾。';
  if(level===2)tip=weak?'试试让'+hero(a)+'的'+roles[a].move+'撞上'+hero(b)+'的'+roles[b].move+'。':'试试延长'+hero(a)+'的冷却，或让'+hero(b)+'更早还击。';
  say(names(fail)+' · '+score+'% 偏'+(weak?'低':'高'),tip,true);
 }
 if(!reduce.matches)play();
 if(!$('next').hidden)$('next').focus({preventScroll:true});
}
btn('run',run);btn('reset',()=>start(level));
function levels(){
 dialog('已达标 '+done.filter(Boolean).length+' / '+stages.length,stages.map((v,i)=>
  '<button id="level'+i+'">'+(i+1)+' · '+v.name+(done[i]?' ✓':'')+'</button>').join(''));
 stages.forEach((_,i)=>btn('level'+i,()=>{$('dialog').close();start(i)}));
}
btn('levels',levels);
btn('next',()=>{if(level===stages.length-1)levels();else{start(level+1);$('board').querySelector('button:enabled').focus({preventScroll:true})}});
btn('help',()=>dialog('排招上擂台',
 '<p>每行选两格。<b>1 或 2</b> 移动首招，后续一起移动。<b>3 至 7</b> 调第二招，间隔 2 至 5 回合。下划线表示自动出招，灰格不可选。</p>'+
 '<details><summary>伤害和样本怎么算</summary>'+
 '<p class="report">每回合普攻 8–15 点。刀客连斩加 13，遇到星火再压低它 6 点。铁卫盾击加 4，同时格挡 12 点，遇到星火只能挡 4 点。星巫星火加 13。伤害最低 1 点。</p>'+
 '<p>双方先亮招，护盾与压制即刻生效。先手随机，先手击倒对方就能免掉反击。每组固定 50 对样本，各打两局并交换血量、伤害掷点和先手。血量为 82–118 点。数据均为本地虚构模拟。</p></details>'+
 '<p>点对阵切换擂台，点局号选样本。「原版 ⇄ 改版」可对照相同回合。「复盘」查看翻盘数和当前局。Tab 选按钮，回车或空格确认，Esc 关窗口。</p>'));
btn('hint',()=>{
 function reveal(i){
  dialog('提示 '+(i+1)+' / 3','<p>'+s.hints[i]+'</p>'+(i===2?'':'<button class="gold" id="answer">'+(i===0?'再给个线索':'看完整方案')+'</button>'));
  if(i<2)btn('answer',()=>reveal(i+1));
 }
 reveal(0);
});
btn('record',()=>{
 dialog(names(pair)+' · 选同一局','<label for="sample" id="label"></label><input type="range" min="1" max="100" id="sample" value="'+(index+1)+'"><p>试打后优先展示胜负改变的第一局。滑动可查全部 100 局。</p><button class="gold" id="pick">带回擂台</button>');
 const update=()=>txt('label','第 '+$('sample').value+' 局 · '+(original?'原版':'改版'));
 $('sample').oninput=update;update();
 btn('pick',()=>{index=Number($('sample').value)-1;$('dialog').close();load()});
});
btn('review',()=>{
 const stats=s.pairs.map((p,k)=>{
  const a=before.stats[k],b=after?.stats[k];
  if(!b)return '<p>'+names(k)+' · 原版 '+a.rate+' 胜 / 100 局</p>';
  const gain=b.wins.filter((w,i)=>w&&!a.wins[i]).length,loss=a.rate+gain-b.rate;
  return '<p class="report"><b>'+names(k)+'</b> · '+a.rate+' → '+b.rate+' 胜<br>左方翻盘 '+gain+' 局，被翻盘 '+loss+' 局。</p>';
 }).join('');
 let summary='';
 for(const [label,cfg] of [['原版',s.base],['改版',plan]]){
  const {winner,fighters,rounds,max}=E.replay(level,cfg,pair,index);
  summary+='<p><b>'+label+'</b> · '+hero(fighters[winner])+'胜 · '+rounds.length+' 回合，初始血量 '+max.join(' / ')+'</p>';
 }
 const log=tape.rounds.map(t=>{
  const hits=t.skills.map((x,i)=>(x?roles[tape.fighters[i]].move:'普攻')+(t.damage[i]?' '+t.damage[i]:' 未出手'));
  return '<p>第 '+t.r+' 回合　'+hits.join(' / ')+'<br>先手 '+hero(tape.fighters[t.first])+' · 剩余 '+t.hp.join(' / ')+'</p>';
 }).join('');
 dialog('同样本复盘',stats+'<p>每组各 100 局，均为本地模拟。</p><h3>'+names(pair)+' · 第 '+(index+1)+' 局</h3>'+summary+
 '<p class="report">'+(original?'原版':'改版')+'逐回合实伤 · 左 / 右</p>'+log);
});
start(0);document.querySelector('main').hidden=false;
})();
