(function(){
'use strict';
const T=window.TickEngine,$=id=>document.getElementById(id),dialog=$('dialog'),sheet=$('sheet');
const storage='amao.tick.medals.v1';
let history,packed,s,mask,victories=[];
try{const old=JSON.parse(sessionStorage.getItem(storage));victories=T.levels.map((_,i)=>old?.[i]===true)}catch{}
function el(tag,text='',cls=''){
 const b=document.createElement(tag);b.textContent=text;b.className=cls;return b;
}
function action(id,name,on){
 const b=el('button',name);b.id=id;b.onclick=on;return b;
}
function stage(){return T.levels[s.level]}
function init(i){
 s=T.start(i);history=[s];packed=[];mask=0;draw();
}
function rollback(n=1){
 if(n>=history.length)return;
 history.length-=n;packed.length-=n-1;mask=packed.pop();s=history.at(-1);draw();
}
function execute(){
 if(s.result==='win'){
  if(s.level===T.levels.length-1)levels();
  else init(s.level+1);
  return;
 }
 if(s.result){rollback();return}
 s=T.run(s,mask);history.push(s);packed.push(mask);
 if(!s.result)mask=0;
 if(s.result==='win'){
  victories[s.level]=true;
  try{sessionStorage.setItem(storage,JSON.stringify(victories))}catch{}
 }
 draw(true);
}
const cardLabel=j=>T.names[j.k]+' '+j.ms+' ms';
const bars=Array.from({length:T.budget},()=>el('i'));$('meter').replaceChildren(...bars);
function advice(title,detail,bad=false){
 $('head').textContent=title;$('tip').textContent=detail;
 $('advice').classList.toggle('bad',bad);
}
function preview(){
 const win=s.result==='win';
 const src=win?history.at(-2):s,info=T.inspect(src,mask);
 const {ms,discount,late,left}=info;
 $('load').textContent=ms+' / '+T.budget+' ms';
 $('budget').classList.toggle('over',ms>T.budget);
 $('carry').textContent='积压 '+s.queue.filter(j=>j.born<s.t).length+' 项';
 const chunks=T.names.flatMap((_,k)=>{
  const total=info.picked.filter(job=>job.k===k).reduce((n,j)=>n+j.ms,0);
  return Array(total-(k===2?discount:0)).fill(k);
 });
 bars.forEach((b,i)=>{b.classList.toggle('on',i<ms);b.dataset.k=chunks[i]??''});
 Array.from($('jobs').querySelectorAll('button')).forEach((b,i)=>b.setAttribute('aria-pressed',String(!!(mask&(1<<i)))));
 const benefit=discount?'合写省 2 ms · ':'';
 if(win){
  const peak=Math.max(...history.slice(0,-1).map((v,i)=>T.inspect(v,packed[i]).ms));
  advice('守住了！所有任务按时完成','最忙的一帧用了 '+peak+' ms。点「看预报」可回看每一帧的安排。');
 }else if(ms>T.budget){
  advice(s.result?'战场卡住了！':'超出 '+(ms-T.budget)+' ms',benefit+'执行要用 '+ms+' ms，整帧会错过时限。'+(s.result?'回退后再调整。':'取消一项能延后的任务。'),true);
 }else if(!s.result&&!T.solve(s)){
  const first=s.t-T.assist(history).back;
  advice('队列已经排不下了','从第 '+first+' 帧开始改排才来得及。点「提示」可以直接退回。',true);
 }else if(!mask&&!s.result){
  advice('点选本帧要做的任务',s.t===1?stage().note:'先处理「本帧」到期的任务。没选的会自动延后。');
 }else if(late.length){
  const missing=late.map(j=>T.names[j.k]).join('、');
  const cost=late[0].k===0?'攻击没算上，巨兽没掉血。':late[0].k===1?'城外怪物停止行动。':'战报丢了，无法复盘。';
  advice(missing+(s.result?'已逾期':'要在本帧完成'),s.result?cost+'回退后补选。':benefit+'还剩 '+(T.budget-ms)+' ms。未选的到期任务会让防线失守。',true);
 }else{
  const total=left.reduce((sum,j)=>j.ms+sum,0);
  advice(benefit+'还剩 '+(T.budget-ms)+' ms',left.length?'运行后，'+left.length+' 项共 '+total+' ms 的工作将移到下一帧。':'这帧可以清空队列。点「运行本帧」结算。');
 }
 window.TickScene.set(s,ms);
}
function draw(animate=false){
 const win=s.result==='win',br=stage(),len=br.waves.length;
 $('title').textContent='0'+(s.level+1)+' · '+br.name;
 $('clock').textContent='第 '+s.t+'/'+len+' 帧';
 $('hp').textContent='巨兽 '+(win?0:Math.ceil(100*(len-s.t+1)/len))+'%';
 $('brief').textContent=win?'已击退熔岩巨兽':br.batch?'两份战报一起做，省 2 ms。':'千人团战，每帧只有 10 ms。';
 $('jobs').classList.toggle('done',win);
 if(win){
  $('jobs').replaceChildren(...packed.map((m,i)=>el('b',T.inspect(history[i],m).ms+' ms ✓')));
 }else{
  $('jobs').replaceChildren(...s.queue.map((j,i)=>{
   const b=action('job'+i,'',()=>{mask^=1<<i;preview()});
   b.dataset.k=j.k;b.disabled=!!s.result;
   const age=j.born<s.t,due=j.due===s.t?'本帧':'第'+j.due+'帧';
   const by=(age?'积压 · ':'')+due+(age?'':'到期');
   b.append(el('span',String(i+1),'number'),el('b',cardLabel(j)),el('small',by));
   b.classList.toggle('old',age);
   b.setAttribute('aria-description','来自第'+j.born+'帧，'+due+'到期');
   return b;
  }));
 }
 $('undo').disabled=history.length<2;
 $('run').textContent=win?(s.level===T.levels.length-1?'查看战绩':'下一关'):s.result?'回退一帧':'运行本帧';
 $('hint').hidden=win;
 preview();
 if(animate&&!s.result)window.TickScene.fire();
}
function popup(title,...nodes){
 $('caption').textContent=title;
 sheet.replaceChildren(...nodes.map(n=>typeof n==='string'?el('p',n):n));
 dialog.showModal();dialog.scrollTop=0;
}
function levels(){
 popup('城门战绩 · '+victories.filter(Boolean).length+' / '+T.levels.length,...T.levels.map((l,i)=>action('level'+i,
  (victories[i]?'✓ ':'')+'0'+(i+1)+' · '+l.name+'　'+l.waves.length+' 帧',
  ()=>{dialog.close();init(i)})));
}
function hint(){
 const {back,mask:goal}=T.assist(history);
 const base=history.at(-back-1),need=T.inspect(base,goal);
 const clue=back?'先退回第 '+base.t+' 帧。剩余的工作无法按时完成，换个排程试试。':
    s.t===1?stage().note:s.level===3&&s.t===3?'战报可以合写。找出其中最早到期的两份。':
    '先选到期项，再对照预报，给下一帧腾出时间。';
 const answer=el('p');answer.hidden=true;answer.id='answer';
 const chosen=base.queue.flatMap((j,i)=>goal&(1<<i)?[i+1]:[]);
 answer.textContent='第 '+base.t+' 帧只选第 '+chosen.join('、')+' 项，共 '+need.ms+' ms。再点「运行本帧」。';
 const button=action('showAnswer','看答案',()=>{answer.hidden=false;button.hidden=true;$('close').focus()});
 const nodes=[clue,button,answer];
 if(back)nodes.push(action('restore','退回第 '+base.t+' 帧',()=>{dialog.close();rollback(back)}));
 popup('值班提示',...nodes);
}
$('forecast').onclick=()=>{
 popup('排程记录与预报',...stage().waves.map((_,i)=>{
  const arr=T.arrivals(s.level,i+1);
  const recorded=i<packed.length;
  const row=el('section','','wave'+(s.t===i+1?' current':''));
  row.append(el('b','第 '+(i+1)+' 帧'+(recorded?(history[i+1].result&&history[i+1].result!=='win'?' · 失守':' · 完成'):s.t===i+1?' · 当前':'')),
   el('p','新增　'+arr.map(cardLabel).join('，')));
  if(recorded){
   const {picked,ms}=T.inspect(history[i],packed[i]);
   row.append(el('p','排程　'+(picked.map(j=>T.names[j.k]+(j.born===i+1?'':'（第'+j.born+'帧）')).join('、')||'空')+' · '+ms+' ms'));
  }
  return row;
 }));
};
$('help').onclick=()=>popup('守住城门',
 '千人团战正在攻城，你来安排战斗服的每一帧。本次模拟每帧有 10 毫秒（ms），等你点「运行本帧」才会推进。',
 '点亮要执行的任务，再点一次取消。伤害当帧就要算。远怪是远处怪物的行动，可以等一帧。战报最多等两帧。最后一帧必须全部做完。',
 '没选的任务会积压，限时不变。超出预算或漏掉到期项就会失守。用「撤销」退回上一帧，查看预报可提前规划。',
 '数字键 1 至 6 对应任务。按 N 运行本帧，按 Z 撤销。');
$('hint').onclick=hint;
$('levels').onclick=levels;
$('undo').onclick=()=>rollback();
$('run').onclick=execute;
$('reset').onclick=()=>init(s.level);
document.addEventListener('keydown',e=>{
 if(dialog.open||e.metaKey||e.altKey||e.ctrlKey||e.repeat)return;
 const key=e.key.toLowerCase();
 if(/^[1-6]$/.test(key))$('job'+(Number(key)-1))?.click();
 if(key==='z')$('undo').click();
 if(key==='n'&&!s.result)$('run').click();
});
document.querySelector('main').hidden=false;init(0);
})();
