(function(){
'use strict';
const E=window.ImpactEngine,S=window.ImpactScene,$=id=>document.getElementById(id);
const storage='amao:impact:v1',reduce=matchMedia('(prefers-reduced-motion: reduce)');
const configs=E.defaults.map(c=>({...c})),labels=['A','B'];
const units={stop:' ms',force:'%',fx:' 粒',shake:'%'};
let level=0,step=0,selected=1,holding=null,shot=null,latest=null;
let start=0,ended=false,heard=false,manual=0,animation=0,replayFrame=0,pausedAt=null;
let sound=false,context=null,success=[];
try{
 const done=JSON.parse(sessionStorage.getItem(storage));
 success=E.levels.map((_,i)=>done?.[i]===true);
}catch{}
const msg=(head,tip)=>{$('head').textContent=head;$('tip').textContent=tip};
const cfg=()=>configs[selected],locked=()=>!!holding||!!(shot&&!ended);
const targetBand=()=>E.band(level,step,cfg().force);
const format=band=>band?band[0]+'–'+band[1]+'%':'请调高击退';
function tone(freq,duration,volume,type='triangle',delay=0){
 if(!sound||!context)return;
 const oscillator=context.createOscillator(),amp=context.createGain(),at=context.currentTime+delay;
 oscillator.type=type;oscillator.frequency.setValueAtTime(freq,at);
 oscillator.frequency.exponentialRampToValueAtTime(freq*.55,at+duration);
 amp.gain.setValueAtTime(volume,at);amp.gain.exponentialRampToValueAtTime(.0001,at+duration);
 oscillator.connect(amp).connect(context.destination);oscillator.start(at);oscillator.stop(at+duration);
}
$('sound').onclick=()=>{
 try{
  context??=new AudioContext();context.resume();sound=!sound;
  $('sound').textContent=sound?'音效开':'音效关';$('sound').setAttribute('aria-pressed',String(sound));
  tone(770,.09,.06);
 }catch{$('sound').textContent='无音效';$('sound').disabled=true}
};
function setPower(n){
 $('aim').value=String(n);$('power').textContent='蓄力 '+n+'%';
 $('aim').setAttribute('aria-valuetext',n+'%');
}
function settings(){
 const band=targetBand(),c=cfg();
 $('band').textContent=band?'金区 '+format(band):'够不着 · 调高击退';
 const meter=$('aim');
 for(const [i,side] of ['from','to'].entries()){
  const value=band?band[i]:0;
  meter.style.setProperty('--'+side,'calc('+value+'% + '+(8.5-.17*value)+'px)');
 }
 $('a').setAttribute('aria-pressed',String(!selected));
 $('b').setAttribute('aria-pressed',String(!!selected));
 for(const key of Object.keys(units)){
  const reduced=reduce.matches&&(key==='fx'||key==='shake');
  $(key).querySelector('b').textContent=reduced?'已关闭':c[key]+units[key];
  $(key).disabled=reduced||locked();
 }
 for(const id of ['a','b','reset','aim','hint'])$(id).disabled=locked();
 $('compare').disabled=locked()||!latest;
}
function goal(){
 const [lo,hi]=E.zone(level,step),l=E.levels[level];
 $('title').textContent='0'+(level+1)+' · '+l.name;
 $('goal').textContent='靶区 '+lo+'–'+hi;
 document.body.dataset.start=level?'按住挥锤到金色区间松手':'轻点挥锤试试第一靶';
 $('score').textContent='第 '+(step+1)+'/'+l.zones.length+' 靶';
}
function aimTip(){
 const band=targetBand();
 if(!band)return '点下方「击退」切到 125%，让小锤打得更远。';
 return level===0?'不用蓄力。果冻中心落进金靶就过关。':
  '按住挥锤，指针到金区时松手。也能拖动力度条再轻点。';
}
function ready(){
 const band=targetBand();
 msg(!band?'击退不足':level===0?'轻点挥锤，试试手感':level===2?'铁盔更重了':level===3?'连过两靶，第二靶更远':'把果冻送进远处的金靶',aimTip());
}
function finish(){
 if(!shot||ended)return;
 ended=true;latest=shot;
 $('hit').setAttribute('data-game-again','');
 document.querySelector('.advice').setAttribute('data-game-result','');
 const {miss,d,p}=shot,won=!miss;
 $('hit').disabled=false;$('next').hidden=!won;
 if(won){
  const done=step+1===E.levels[level].zones.length;
  $('next').textContent=done?level===E.levels.length-1?'收官 ▶':'下一关 ▶':'下一靶 ▶';
  if(done){
   success[level]=true;
   try{sessionStorage.setItem(storage,JSON.stringify(success))}catch{}
  }
  msg('正中靶心！击退 '+d,(p?'蓄力 '+p+'%。':'轻击。')+'点「对比回放」看同一锤换种手感。');
  tone(830,.1,.05);tone(1080,.12,.04,'triangle',.08);
 }else{
  msg('击退 '+d+' · '+(miss<0?'还差 '+(-miss):'超出 '+miss),
   '刚才蓄力 '+p+'%。'+(targetBand()?'试试 '+format(targetBand())+' 再挥一锤。':aimTip()));
 }
 settings();buttonText();
}
function buttonText(){
 $('hit').textContent=holding?'松手挥锤':locked()?'挥锤中':manual?'挥锤 '+manual+'%':ended?'再挥一锤':'按住蓄力 · 松开挥锤';
}
function paint(now){
 const charge=holding?E.power(now-holding.at,manual):manual;
 if(holding)setPower(charge);
 const time=shot?now-start:0;
 if(shot&&time>=E.contact&&!heard){
  heard=true;tone(178,.18,.12);tone(690,.06,.026,'square');
 }
 if(shot&&time>=shot.end)finish();
 S.draw($('stage'),{clock:now,level,step,charge,held:!!holding,hit:shot,time,reduce:reduce.matches});
}
function loop(now){
 animation=0;
 if(document.hidden||$('dialog').open)return;
 paint(now);
 if(!reduce.matches||locked())animation=requestAnimationFrame(loop);
}
function refresh(){
 cancelAnimationFrame(animation);
 loop(performance.now());
}
function clearShot(){
 holding=null;shot=null;ended=false;
 $('hit').removeAttribute('data-game-again');
 document.querySelector('.advice').removeAttribute('data-game-result');
 $('hit').classList.remove('held');$('hit').disabled=false;$('next').hidden=true;
 setPower(manual);settings();buttonText();
}
function enter(i,s=0){
 level=i;step=s;manual=0;latest=null;
 clearShot();goal();ready();refresh();
}
function prepare(id){
 if(locked()||$('dialog').open)return;
 clearShot();
 holding={at:performance.now(),id};
 $('hit').classList.add('held');buttonText();settings();refresh();
}
function cancel(){
 if(!holding)return;
 clearShot();ready();refresh();
}
function release(id){
 if(!holding||id!==holding.id)return;
 const now=performance.now();
 const p=E.power(now-holding.at,manual);
 holding=null;shot=E.shoot(level,step,p,cfg());start=now;heard=false;
 $('hit').classList.remove('held');$('hit').disabled=true;
 setPower(p);buttonText();settings();tone(315,.08,.033);refresh();
}
const hit=$('hit');
hit.onpointerdown=e=>{
 if(e.button!==0||!e.isPrimary||locked())return;
 hit.setPointerCapture(e.pointerId);
 prepare(e.pointerId);
};
hit.onpointerup=e=>release(e.pointerId);
hit.onpointercancel=hit.onlostpointercapture=e=>{if(holding?.id===e.pointerId)cancel()};
hit.oncontextmenu=e=>e.preventDefault();
hit.onclick=e=>{if(!e.detail&&!locked()){prepare('click');release('click')}};
window.addEventListener('keydown',e=>{
 if($('dialog').open||e.metaKey||e.ctrlKey||e.altKey)return;
 if(e.code==='KeyJ'||(e.code==='Space'&&(!e.target.closest('button,a,input')||e.target===hit))){
  e.preventDefault();if(!e.repeat)prepare('key');
 }
 if(e.key==='Escape')cancel();
});
window.addEventListener('keyup',e=>{if((e.code==='Space'||e.code==='KeyJ')&&holding?.id==='key'){e.preventDefault();release('key')}});
window.addEventListener('blur',cancel);
function syncPause(){
 if(document.hidden||$('dialog').open){
  cancel();
  if(pausedAt===null)pausedAt=performance.now();
  return;
 }
 if(pausedAt!==null&&shot&&!ended)start+=performance.now()-pausedAt;
 pausedAt=null;refresh();
}
document.addEventListener('visibilitychange',syncPause);
$('aim').oninput=()=>{
 manual=Number($('aim').value);setPower(manual);
 buttonText();refresh();
};
for(const key of Object.keys(units))$(key).onclick=()=>{
 const choices=E.options[key];
 cfg()[key]=choices[(choices.indexOf(cfg()[key])+1)%choices.length];update();
};
$('a').onclick=()=>{selected=0;update()};
$('b').onclick=()=>{selected=1;update()};
$('reset').onclick=()=>{
 configs[selected]={...E.defaults[selected]};manual=0;
 setPower(0);buttonText();update();
};
function update(){
 settings();refresh();
 msg('手感 '+labels[selected]+' · '+(targetBand()?'目标力度 '+format(targetBand()):'击退不足'),
 !targetBand()?aimTip():latest?'点「对比回放」用两套新设置重放上一锤。':'点下方数值可切换。只有击退会改变落点。');
}
function node(tag,value,id){
 const el=document.createElement(tag);
 if(value)el.textContent=value;if(id)el.id=id;return el;
}
function btn(id,text,action){const b=node('button',text,id);b.onclick=action;return b}
const dialog=$('dialog');
function open(title,...items){
 cancel();
 $('caption').textContent=title;$('sheet').replaceChildren(...items);
 dialog.showModal();dialog.scrollTop=0;syncPause();
}
dialog.onclose=()=>{cancelAnimationFrame(replayFrame);syncPause()};
function menu(){
 const count=success.filter(Boolean).length;
 open('金靶挑战 · '+count+' / 4',...E.levels.map((l,i)=>{
  const b=btn('level'+i,(success[i]?'✓ ':'')+'0'+(i+1)+' · '+l.name,()=>{dialog.close();enter(i)});
  if(i===level)b.className='active';return b;
 }));
}
$('levels').onclick=menu;
$('next').onclick=()=>{
 if(!ended||shot.miss)return;
 if(step+1<E.levels[level].zones.length)enter(level,step+1);
 else if(level+1<E.levels.length)enter(level+1);
 else menu();
};
$('help').onclick=()=>open('把果冻打进金靶',
 node('p','按住蓄力，指针到金区松手。也可以拖动力度条再轻点挥锤。靶区数字是果冻中心的飞行距离。'),
 node('p','点 A 或 B 切换手感，再点下方数值调整。顿帧让命中姿势停住，震动与火花只影响画面，击退能改变距离。'),
 node('p','打完一锤就能对比回放。用上一次的力度，换上现在的 A、B 两套参数。回放不会计入成绩。'),
 node('p','键盘按住 J 蓄力。也可用方向键调力度，切到挥锤后按回车出招。切换到其他关卡将清除本关回放。'+(reduce.matches?'已随系统关闭震动和火花。':'')));
$('hint').onclick=()=>{
 const band=targetBand()||E.band(level,step,125);
 const answer=node('p','把击退切到 '+(targetBand()?cfg().force:125)+'%，拖动力度条到 '+Math.floor((band[0]+band[1])/2)+'%，再轻点挥锤。','solution');
 answer.hidden=true;
 open('瞄准提示',node('p',!targetBand()?'现在用满力也够不到金靶。换更强的击退。':level===2?'铁盔加重了果冻，同样的力度会飞得更近。':'金条标记能打中的力度。按得越久，飞得越远。'),btn('answer','看答案',()=>{answer.hidden=false;$('answer').hidden=true;$('close').focus()}),answer);
};
$('compare').onclick=()=>{
 if(!latest)return;
 const hits=configs.map(c=>E.shoot(level,step,latest.p,c));
 const panels=hits.map((h,i)=>{
  const box=node('div'),cap=node('div'),desc=node('span',labels[i]+' · 顿帧 '+h.cfg.stop+' ms · 击退 '+h.cfg.force+'%'),phase=node('span'),canvas=node('canvas');
  box.className='replay';cap.className='row desc';phase.className='phase';canvas.width=360;canvas.height=132;canvas.setAttribute('aria-hidden','true');
  cap.append(desc,phase);box.append(cap,canvas);return {box,phase,canvas};
 });
 const limit=Math.max(...hits.map(h=>h.end)),cursor=node('input','','cursor'),footer=node('div');
 cursor.type='range';cursor.min=0;cursor.max=limit;cursor.value=0;cursor.setAttribute('aria-label','同一击回放时间');
 let t0=0,playing=false;
 const clock=node('span'),again=btn('again','慢放',()=>{
  if(playing){pause();return}
  play(+cursor.value>=limit?0:+cursor.value);
 });
 footer.className='row scrub';footer.append(again,clock);
 const frame=ms=>{
  cursor.value=ms;clock.textContent=Math.round(ms)+' / '+limit+' ms';
  hits.forEach((h,i)=>{
   const s=E.sample(h,ms,reduce.matches),{canvas,phase}=panels[i];
   phase.textContent=(s.progress===1?!h.miss?'命中':'偏离':s.stage)+' '+Math.round(s.x);
   S.draw(canvas,{hit:h,time:ms,clock:ms,level,step,reduce:reduce.matches});
  });
 };
 function pause(){
  playing=false;cancelAnimationFrame(replayFrame);again.textContent=+cursor.value>=limit?'再放一次':'继续慢放';
 }
 function tick(now){
  if(!dialog.open)return;
  const ms=E.clamp((now-t0)/2,0,limit);
  frame(ms);
  if(ms===limit)pause();else replayFrame=requestAnimationFrame(tick);
 }
 function play(at){playing=true;t0=performance.now()-at*2;again.textContent='暂停';tick(performance.now())}
 cursor.oninput=()=>{pause();frame(+cursor.value)};
 open('同一锤 · 蓄力 '+latest.p+'%',...panels.map(p=>p.box),cursor,footer);
 play(0);
};
reduce.addEventListener('change',()=>{settings();refresh()});
document.querySelector('main').hidden=false;
enter(0);
})();
