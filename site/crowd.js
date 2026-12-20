(function(){
'use strict';
const E=window.CrowdEngine,by=id=>document.getElementById(id);
const board=by('battle'),paint=window.CrowdScene.prepare(board),fx=E.effects();
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),keys=['pool','lod','cull'];
const modes={pool:false,lod:false,cull:false},names=['上路','中路','下路'];
const memory='amao:crowd:wins:1';
let s,phase='ready',slow=false,prev=0,buffer=0,frame=0,wins=[];
try{const saved=JSON.parse(sessionStorage.getItem(memory));if(Array.isArray(saved))wins=saved.filter(i=>E.levels[i])}catch{}
function text(id,value){if(by(id).textContent!==value)by(id).textContent=value}
function tag(name,value,cl=''){const n=document.createElement(name);n.textContent=value;if(cl)n.className=cl;return n}
function button(id,title,handler){const b=tag('button',title);b.id=id;b.onclick=handler;return b}
function setModes(){
 for(const k of keys)by(k).setAttribute('aria-pressed',String(modes[k]));
 by('slow').setAttribute('aria-pressed',String(slow));
 text('slow',slow?'慢速 ✓':'慢速');
}
function controls(){
 const name=E.levels[s.level];
 text('title','0'+(s.level+1)+' · '+name.title);
 text('kills','击退 '+s.defeated+'/'+E.total);
 text('life','城门 '+s.life+'/3');
 const won=phase==='won',ended=!!s.result;
 by('message').toggleAttribute('data-game-result',ended);
 if(ended){
  text('head',won?'守住霞光桥！':'城门失守');
  text('note',won?'施法 '+s.shots+' 次。点同场对照，看渲染开关能省下多少工作。':'别等冲到金线才施法。试试慢速，优先打亮起红边的路。');
  text('run',won?(s.level===2?'查看战绩':'下一波 ▶'):'再战一次');
 }else if(phase==='paused'){
  text('head','已暂停');text('note','点继续，或选一路出招。');text('run','继续 ▶');
 }else if(phase==='ready'){
  text('head','点上、中、下路，挥杖守门');text('note',s.level?name.note:'轮流点三路。怪潮结束时城门还有耐久就赢。');text('run','开始守城 ▶');
 }else{
  text('head',E.nearest(s)<0?'等待援军入场':'雷击穿过最前面四排');text('note',s.level?name.note:'轮流点击三路。蓄力时可以预选下一击。');text('run','暂停');
 }
 for(let r=0;r<3;r++){
  const b=by('lane'+r),x=E.front(s,r);
  b.classList.toggle('danger',x<133);b.classList.toggle('queued',s.queued===r);
  b.disabled=ended||x>E.reach;
 }
 const scale=Math.min(1,Math.max(0,1-(s.ready-s.tick)/E.rest));
 by('charge').style.transform='scaleX('+scale+')';
}
function render(){
 const stats=paint(s,fx,modes,reduced.matches);
 text('alloc','新建 '+fx.stats.made);
 text('reuse','复用 '+fx.stats.reused);
 text('draws','怪物提交 '+stats.submitted);
 controls();
}
function draw(){
 fx.update(s,modes);
 if(s.result){
  phase=s.result;
  if(phase==='won'&&!wins.includes(s.level)){
   wins.push(s.level);try{sessionStorage.setItem(memory,JSON.stringify(wins))}catch{}
  }
 }
 render();
}
function stop(){
 cancelAnimationFrame(frame);frame=0;
 if(phase==='active')phase='paused';
}
function load(i){
 stop();phase='ready';s=E.start(i);fx.reset();buffer=0;
 document.body.dataset.start=['先点上路再轮流点三路','先点中路再给银盔补一击','先打亮红旗的那一路'][i];
 draw();
}
function loop(now){
 if(phase!=='active')return;
 buffer+=Math.max(0,Math.min(100,now-prev))*(slow?.5:1);
 prev=now;
 let changed=false;
 while(buffer>=1000/E.hz&&!s.result){
  E.step(s);buffer-=1000/E.hz;fx.update(s,modes);changed=true;
 }
 if(changed)draw();
 if(phase==='active')frame=requestAnimationFrame(loop);
}
function start(){
 if(phase==='active'||s.result||by('dialog').open)return;
 phase='active';prev=performance.now();frame=requestAnimationFrame(loop);
}
function shoot(r){
 if(by('dialog').open||s.result||!E.fire(s,r))return;
 start();draw();
}
function pause(){
 if(phase==='active'){stop();controls()}
}
function popup(title,...items){
 pause();by('sheet').replaceChildren(...items);
 text('caption',title);by('dialog').showModal();by('dialog').scrollTop=0;
}
function pick(){
 popup('守城记录 · '+wins.length+' / 3',...E.levels.map((l,i)=>button('level'+i,(wins.includes(i)?'✓ ':'')+'0'+(i+1)+' · '+l.title,()=>{by('dialog').close();load(i)})));
}
function run(){
 if(phase==='won'){if(s.level===2)pick();else load(s.level+1)}
 else if(phase==='lost')load(s.level);
 else if(phase==='active')pause();
 else{start();controls()}
}
function help(){
 popup('霞光桥 · 守住三路',
  tag('p','点桥面或三路按钮直接开战。按 1、2、3 选路，P 暂停或继续。每波 132 只小怪。','clue'),
  tag('p','一次雷击能打到同一路最前面的四排。银盔挡一次。绿条充满就能再打，提前点会记住最后一次选择。'),
  tag('p','每有一排越过金线，城门耐久减一。红边是危险信号。清掉屏内怪物后，要等后方的怪物入场。'),
  tag('p','对象池会复用消失的粒子。特效分级减少远处火花和尘土。屏外裁剪跳过完全离开画面的怪物和粒子。'),
  tag('p','新建和复用统计本波累计粒子数，怪物提交指本帧发出的怪物绘制次数。三项开关都不改变战斗结果。关闭弹窗后可继续守城。'));
}
function hint(){
 const r=E.nearest(s);
 const answer=s.result?'点重开。第一击选'+names[E.nearest(E.start(s.level))]+'。':
    r<0?'这一刻没有怪物能打到。等增援进场再出招。':
    '下一击点「'+names[r]+'」。'+(s.lanes[r][0].hp>1?'前排有银盔，记得补第二击。':'这一路的前排最快到达金线。');
 popup('守城提示',tag('p',E.levels[s.level].note),tag('p',answer,'clue'),
  tag('p','抵不过来时，打开慢速。充能和行军会一起变慢。'));
}
// Re-run the same 90 simulation ticks, inputs and 2D draw operations on two
// independent canvases. This measures counts, never an estimated FPS.
function sample(on){
 const opts={pool:on,lod:on,cull:on},state=E.start(s.level),particles=E.effects();
 const canvas=tag('canvas','');canvas.width=E.width;canvas.height=E.height;
 const show=window.CrowdScene.prepare(canvas);
 let mobs=0,sparks=0;
 for(let i=0;i<90;i++){
  if(i%12===0)E.fire(state,(i/12)%3);
  particles.update(state,opts);
  const result=show(state,particles,opts,reduced.matches);
  mobs+=result.submitted;sparks+=result.particles;
  E.step(state);
 }
 return [particles.stats.made,particles.stats.reused,mobs,sparks,state.defeated];
}
function compare(){
 pause();
 const a=sample(false),b=sample(true),table=tag('table','');
 const labels=['新建粒子','复用粒子','怪物提交','粒子绘制','击退数量'];
 function row(values,heading){
  const tr=tag('tr','');values.forEach((v,i)=>{
   const cell=tag((!i||heading)?'th':'td',v);if(heading||!i)cell.scope=heading?'col':'row';tr.append(cell)
  });table.append(tr);
 }
 row(['实测次数','全关','全开'],true);
 labels.forEach((value,i)=>row([value,a[i],b[i]]));
 popup('同场对照',tag('p','本关开场 3 秒，固定轮流出招。两次各绘制 90 帧，当前战斗保持暂停。'),
  table,tag('p','回收的粒子可再次使用。远处少放火花，屏外怪物照旧行军，入场后再画。','clue'),
  tag('p','这里统计实际执行次数。设备帧率还受其他因素影响。'),
  button('apply','启用三项优化',()=>{for(const k of keys)modes[k]=true;setModes();render();by('dialog').close()}));
}
by('run').onclick=run;by('hint').onclick=hint;by('help').onclick=help;by('levels').onclick=pick;
by('reset').onclick=()=>load(s.level);by('compare').onclick=compare;
by('slow').onclick=()=>{slow=!slow;setModes()};
for(const k of keys)by(k).onclick=()=>{modes[k]=!modes[k];setModes();render()};
for(let i=0;i<3;i++)by('lane'+i).onclick=()=>shoot(i);
board.onclick=e=>{
 const rect=board.getBoundingClientRect(),y=(e.clientY-rect.top)*E.height/rect.height;
 if(y>=49&&y<=176)shoot(Math.max(0,Math.min(2,Math.floor((y-52)/40))));
};
window.addEventListener('keydown',e=>{
 if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||by('dialog').open)return;
 if(['1','2','3'].includes(e.key))shoot(Number(e.key)-1);
 else if(e.key.toLowerCase()==='p')run();
});
window.addEventListener('blur',pause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
document.querySelector('main').hidden=false;
load(0);
})();
