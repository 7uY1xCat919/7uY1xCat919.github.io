(function(){
'use strict';
const E=window.WorldEngine,S=window.WorldScene,$=id=>document.getElementById(id);
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),canvas=$('world'),modal=$('dialog');
const controls={east:[1,0,'e'],west:[-1,0,'w'],north:[0,-1,'n'],south:[0,1,'s']};
const keys={ArrowLeft:'west',a:'west',ArrowRight:'east',d:'east',ArrowUp:'north',w:'north',ArrowDown:'south',s:'south'};
let p,stage,stream,track,last,face,step,route,held,tap,view,lastPaint=0,clock=0,follow,showGrid=false,pre=true,task;
const text=(id,v)=>{if($(id).textContent!==v)$(id).textContent=v};
const el=(name,str)=>{const node=document.createElement(name);node.textContent=str;return node};
const button=(id,name,fn)=>{const b=el('button',name);b.className='gold';b.id=id;b.onclick=fn;return b};
function explain(message){text('advice',message)}
function goal(){return E.stops[stage]}
function refresh(){
 text('zone',['青芽谷','红枫林','霜雪湾'][E.biome(p.x,p.y)]);
 text('progress','足迹 '+stage+' / 3');
 text('live',String(stream.live.size));text('freed',String(stream.stats.freed));text('pauses',String(stream.stats.pauses));
 text('guide',!goal()?'查看旅程':follow?'停止跟随':'跟随向导');
 $('waiting').hidden=!task;
 if(goal()){
  const dx=goal().x-p.x,dy=goal().y-p.y;
  const direction=(dy<0?'北':dy>0?'南':'')+(dx>0?'东':dx<0?'西':'');
  text('objective',goal().name+' · '+direction+'方 '+(Math.abs(dx)+Math.abs(dy))+' 格');
 }else text('objective','三站抵达 · 雪湾已亮灯');
}
function paint(){
 const t=step&&!reduced.matches?Math.min(step.elapsed/E.stepMs,1):0;
 const x=p.x+(step?step.x-p.x:0)*t,y=p.y+(step?step.y-p.y:0)*t;
 const frame=step&&!reduced.matches?Math.floor((clock/95)%4):0;
 view=S.draw(canvas,{x,y,facing:face,frame,time:reduced.matches?0:clock,stage,stream,
   trail:route.slice(0,18),grid:showGrid});
 refresh();
}
function reset(){
 $('quest').removeAttribute('data-game-result');
 document.body.dataset.start='点右边土路过桥去风车';
 stage=0;face='s';p=E.start;step=null;held='';tap='';route=[];follow=false;task=null;track=[p];
 stream=E.stream(p,pre,S.prepare);
 explain('点右边土路过桥，找到风车门前的金星。也可按方向键。');
 paint();
}
function halt(){
 held='';tap='';route=[];follow=false;
 if(task)stream.settle(p);
 task=null;
}
function popup(title,...nodes){
 held='';tap='';
 text('caption',title);
 $('sheet').replaceChildren(...nodes);
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;
}
function compare(finish=false){
 const a=E.replay(track,true),b=E.replay(track,false);
 const table=document.createElement('table');
 for(const [i,row] of [['同路重走','等图','模拟等待','最多驻留'],['开预取',a.pauses+' 次',a.wait+' ms',a.peak+' 块'],['关预取',b.pauses+' 次',b.wait+' ms',b.peak+' 块']].entries()){
  const tr=el('tr','');
  row.forEach(v=>tr.append(el(i?'td':'th',v)));table.append(tr);
 }
 const summary=el('p',finish?'三处地标的足迹收齐了。'+E.stops[2].reward:'重新按匀速走完最近 '+(track.length-1)+' 格。两种模式都从首屏就绪开始。');
 popup(finish?'三站抵达 · 灯塔亮起':'同路对比 · '+(track.length-1)+' 格',summary,table,
  el('b',b.wait>a.wait?'预取少等 '+(b.wait-a.wait)+' 毫秒，最多多留 '+(a.peak-b.peak)+' 块地图。':'再走远一点，穿过分块线后回来对比。'),
  el('p','当前实际生成 '+stream.stats.made+' 块，卸载 '+stream.stats.freed+' 块。视野裁剪后只画 '+view.visible+' 块地面，绘制 '+view.inView+' / '+view.total+' 件景物。'),
  el('small','地图在本机生成，每块 8 × 8 格。等图模拟每批 480 毫秒，不代表真实网速。对比按每格 '+E.stepMs+' 毫秒重走，忽略途中停顿。最多保留最近 512 步。'),
  button('continue',finish?'再走一趟':'回到地图',()=>{modal.close();if(finish)reset()}));
}
function arrive(){
 halt();face='s';stage++;paint();
 document.body.dataset.start=['','点东边土路再向北过桥','沿土路向东再向南过桥','点查看旅程对比预取效果'][stage];
 $('quest').toggleAttribute('data-game-result',!goal());
 const past=E.stops[stage-1];
 explain(goal()?goal().clue:'灯塔亮起！可以继续逛逛，或查看旅途对比。');
 if(!goal()){compare(true);return}
 popup('抵达 · '+past.name,el('b',past.reward),el('p','下一站是'+goal().name+'。'+goal().clue),
   el('small','本次已走 '+(track.length-1)+' 格，等图 '+stream.stats.pauses+' 次。试试切换预取，观察下一站的路。'),
   button('continue','继续出发 ▶',()=>modal.close()));
}
function to(q,auto){
 halt();
 const origin=step?{x:step.x,y:step.y}:p;
 route=E.findRoute(origin,q);
 follow=!!(auto&&route.length);
 explain(follow?'向导正在带路。点地面或按方向键可以接手。':route.length?'沿着光点前进。点别处可以改道。':E.at(origin,q)?'停在这里。':'这里过不去，试试路面、草地或桥。');
 paint();
}
function update(dt){
 if(modal.open||document.hidden)return;
 clock+=dt;stream.advance(dt);
 if(step){
  step.elapsed+=dt;
  if(step.elapsed<E.stepMs)return;
  p={x:step.x,y:step.y};step=null;track.push(p);
  if(track.length>513)track.shift();
  stream.settle(p);
  if(goal()&&E.at(p,goal())){arrive();return}
 }
 if(!task){
  if(held||tap){
   const [dx,dy,f]=controls[held||tap];tap='';face=f;
   if(!E.walkable(p.x+dx,p.y+dy)){explain('前面过不去。点一处空地，阿猫会找路绕开。');return}
   task={x:p.x+dx,y:p.y+dy};
  }else if(route.length)task=route.shift();
 }
 if(task&&stream.ready(task)){
  face=task.x>p.x?'e':task.x<p.x?'w':task.y>p.y?'s':'n';
  step={...task,elapsed:0};task=null;
 }
}
function loop(now){
 const dt=last===undefined?0:Math.min(64,now-last);last=now;
 if(!document.hidden&&!modal.open){
  update(dt);
  if(now-lastPaint>=(step&&!reduced.matches?14:45)){paint();lastPaint=now}
 }
 requestAnimationFrame(loop);
}
function manual(id){
 if(held===id)return;
 halt();held=id;tap=id;
 explain(goal()?'朝金箭头方向走，找到'+goal().name+'。':'此地自由探索中。');
}
for(const id in controls){
 const b=$(id);
 b.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  b.setPointerCapture(e.pointerId);manual(id);
 });
 for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,()=>{if(held===id)held=''});
 b.onclick=e=>{if(e.detail===0){manual(id);held=''}};
}
function direction(e){return keys[e.key]||keys[e.key.toLowerCase()]}
window.addEventListener('keydown',e=>{
 if(!stream||e.ctrlKey||e.altKey||e.metaKey||modal.open)return;
 const id=direction(e);
 if(id){e.preventDefault();if(!e.repeat)manual(id)}
 else if(e.key==='Escape')halt();
});
window.addEventListener('keyup',e=>{if(held===direction(e))held=''});
window.addEventListener('blur',()=>{held='';tap=''});
document.addEventListener('visibilitychange',()=>{held='';tap='';last=undefined});
canvas.addEventListener('click',e=>{
 const r=canvas.getBoundingClientRect();
 const q={x:Math.floor((view.left+(e.clientX-r.x)*canvas.width/r.width)/16),y:Math.floor((view.top+(e.clientY-r.y)*canvas.height/r.height)/16)};
 if(goal()&&Math.abs(q.x-goal().x)<=1&&q.y<=goal().y&&q.y>=goal().y-3)to(goal(),false);
 else to(q,false);
});
$('guide').onclick=()=>{
 if(!goal()){compare(true);return}
 if(follow){halt();explain('已停下。点地面或按方向键继续。');paint()}
 else to(goal(),true);
};
$('preload').onclick=()=>{
 pre=!pre;stream.mode(p,pre);
 $('preload').setAttribute('aria-pressed',String(pre));text('preload',pre?'预取 开':'预取 关');
 explain(pre?'提前准备周围一圈地图，过界时少等一会儿。':'只在需要时生成下一批地图，等图每批模拟 480 毫秒。');
 paint();
};
$('grid').onclick=()=>{
 showGrid=!showGrid;$('grid').setAttribute('aria-pressed',String(showGrid));
 explain(showGrid?'浅色线框出每块地图。观察上方的驻留和卸载数量。':'已收起分块线。');
 paint();
};
$('help').onclick=()=>popup('带阿猫去点灯',
 el('p','点地面自动寻路，或按住方向键、WASD 走。每站都要走到门前的金星。'),
 el('p','金箭头指向目标。水面只可走木桥。想看看路线，点「提示」或「跟随向导」。'),
 el('p','预取会在四周多备一圈地图，关闭后要等到视野需要下一批再生成。开分块线看地图边界，点「对比」重算同一路线。'),
 el('small','等图是模拟等待，不访问网络。重走保留当前预取和分块设置，刷新页面重新出发。'));
$('stats').onclick=()=>compare();
$('hint').onclick=()=>{
 if(!goal()){compare();return}
 const route=E.findRoute(p,goal()),first=route[0],dx=first.x-p.x,dy=first.y-p.y;
 const dir=dx>0?'东 →':dx<0?'西 ←':dy>0?'南 ↓':'北 ↑';
 let n=1;
 while(route[n]&&route[n].x===p.x+(n+1)*dx&&route[n].y===p.y+(n+1)*dy)n++;
 popup('路线提示 · '+goal().name,el('p',goal().clue),el('b','从这里先往'+dir+' 走 '+n+' 格。'),
 button('lead','请向导带到这一站',()=>{modal.close();to(goal(),true)}));
};
$('reset').onclick=()=>{
 if(!track.length||track.length===1){reset();return}
 popup('从谷口重走？',el('p','清空本次足迹和等图记录，保留预取与分块线设置。'),
 button('restart','确认重走',()=>{modal.close();reset()}));
};
S.ready().then(()=>{reset();document.querySelector('main').hidden=false;requestAnimationFrame(loop)}).catch(()=>{
 document.querySelector('noscript').insertAdjacentElement('afterend',el('p','地图素材加载失败，请重新打开此页。'));
});
})();
