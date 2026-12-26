(function(){
'use strict';
const R=window.Stream;
const $=id=>document.getElementById(id);
let state=R.start(0);
const labels={bandwidth:['省电','均衡','加速','冲刺'],prefetch:['当前','前方 1','前方 2'],capacity:['2 格','3 格','4 格']};
const optionValues={bandwidth:R.bandwidths,prefetch:R.prefetches,capacity:R.capacities};
const optionIds={bandwidth:'bandwidth-options',prefetch:'prefetch-options',capacity:'capacity-options'};
const sceneArt=$('scene-art');

function text(id,value){$(id).textContent=value}
function button(parent,content,attrs={}){
 const b=document.createElement('button');b.type='button';b.textContent=content;Object.entries(attrs).forEach(([k,v])=>b.setAttribute(k,v));parent.append(b);return b;
}
function makeOptions(){
 Object.entries(optionValues).forEach(([key,values])=>{
   const wrap=$(optionIds[key]);
   values.forEach((value,index)=>{
     const b=button(wrap,labels[key][index],{'data-setting':key,'data-value':value,'aria-pressed':'false'});
     const strong=document.createElement('b');strong.textContent=String(value);b.prepend(strong);b.addEventListener('click',()=>{state=R.choose(state,key,value);render()});
   });
 });
}
function renderRoute(){
 const route=$('route');route.replaceChildren();
 R.scenes.forEach((sc,i)=>{
  const li=document.createElement('li');li.className='route-card '+(i===state.scene?'current':i<state.scene?'done':'pending');
  const h=document.createElement('h3');h.textContent=sc.name;li.append(h);
  const p=document.createElement('p');p.textContent=sc.subtitle;li.append(p);
  const meta=document.createElement('span');meta.className='route-meta';meta.textContent=i<state.scene?'ARRIVED':i===state.scene?`${state.position}/${sc.chunks.length-1}`:'WAITING';li.append(meta);route.append(li);
 });
}
function renderChunks(){
 const sc=R.scene(state),wrap=$('chunks');wrap.replaceChildren();
 sc.chunks.forEach((name,i)=>{
  const el=document.createElement('div');el.className='chunk '+(R.isCached(state,i)?'loaded ':'')+(i===state.position?'current':'');
  const b=document.createElement('b');b.textContent=name;el.append(b);
  const small=document.createElement('small');small.textContent=R.isCached(state,i)?'缓存命中':'待加载';el.append(small);wrap.append(el);
 });
 text('cache-label',`缓存 ${state.cache.length} / ${state.capacity}`);
}
function renderEvent(){
 const el=$('event');el.className='event';
 if(!state.last){el.innerHTML='<b>等待发车</b><span>选好资源策略后，加载第一个路段。</span>';return}
 const ev=state.last;const b=document.createElement('b');b.textContent=ev.hit?'缓存命中':'发生卡顿';el.append(b);
 const span=document.createElement('span');span.textContent=ev.transition?`${ev.chunk} 已抵达，下一张场景会从 ${R.scenes[state.scene].chunks[0]} 开始。`:`${ev.sceneName} · ${ev.chunk} · 预取 ${ev.loaded.length} 块，剩余带宽 ${ev.remaining}。`;el.append(span);
 if(!ev.hit)el.classList.add('hitch');if(ev.transition)el.classList.add('transition');
}
function render(){
 const sc=R.scene(state);
 text('scene-label',`${sc.name} · ${state.scene+1} / ${R.scenes.length}`);
 text('turn-label',`${state.turn} / ${state.totalSteps}`);
 text('hitch-label',`${state.hitches} / ${R.maxHitches}`);
 $('hitch-label').style.color=state.hitches>R.maxHitches?'var(--red)':'var(--amber)';
 text('bandwidth-readout',`${state.bandwidth} 块 / 帧`);text('prefetch-readout',state.prefetch?`前方 ${state.prefetch} 块`:'只取当前');text('capacity-readout',`${state.capacity} 块`);
 document.querySelectorAll('[data-setting]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.value)===state[b.dataset.setting])));
 renderRoute();renderChunks();renderEvent();
 sceneArt.className='scene-art '+sc.id;sceneArt.dataset.scene=sc.id;sceneArt.setAttribute('aria-label',`${sc.name}的像素场景示意`);
 const done=!!state.outcome; $('advance').disabled=done; $('hint').disabled=done;
 const result=$('result');result.hidden=!done;
 if(done){
  const win=state.outcome==='win';result.className='result '+(win?'win':'fail');text('result-title',win?'流畅抵达':'卡顿回放');text('result-detail',state.reason);result.querySelector('.result-stamp').textContent=win?'✓':'!';
  $('retry').focus({preventScroll:true});
 }
}
function suggest(){
 if(state.outcome)return;
 let message='';
 if(state.bandwidth<3)message='先把带宽调到 3 或 4，远处资源才有机会提前进缓存。';
 else if(state.prefetch<2)message='风切林道和冰川观测站的资源更重，预取距离 2 会更稳。';
 else if(state.capacity<4)message='把缓存留到 4 格，切换场景时不容易挤掉下一块。';
 else message='当前组合很稳，继续加载并前进，观察每次是否命中。';
 const event=$('event');event.className='event transition';event.innerHTML=`<b>调度建议</b><span>${message}</span>`;
}
function restart(){state=R.start((state.seed+1)%4);render()}
function advance(){if(!state.outcome){state=R.step(state);render()}}
makeOptions();
$('advance').addEventListener('click',advance);$('retry').addEventListener('click',restart);$('restart').addEventListener('click',restart);$('hint').addEventListener('click',suggest);
const dialog=$('help-dialog');$('help').addEventListener('click',()=>dialog.showModal());$('close-help').addEventListener('click',()=>dialog.close());$('close-help-bottom').addEventListener('click',()=>dialog.close());
document.addEventListener('keydown',e=>{
 if(dialog.open){if(e.key==='Escape')dialog.close();return}
 if(e.target.matches('input,textarea,select'))return;
 const key=e.key.toLowerCase();
 if(key>='1'&&key<='4'){state=R.choose(state,'bandwidth',Number(key));render();return}
 if(key==='q'||key==='w'||key==='e'){state=R.choose(state,'prefetch',{q:0,w:1,e:2}[key]);render();return}
 if(key==='a'||key==='s'||key==='d'){state=R.choose(state,'capacity',{a:2,s:3,d:4}[key]);render();return}
 if(e.key==='ArrowRight'||e.key===' '){e.preventDefault();advance();return}
 if(key==='r'){restart()}
});
render();
})();
