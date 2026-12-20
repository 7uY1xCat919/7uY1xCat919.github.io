(function(){
'use strict';
const $=id=>document.getElementById(id),scene=window.TownScene,A=window.Town;
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const dataId='amao:town:v1',entries=A.places.map(p=>p[0]);
let map,pos,facing='s',path=[],goal=null,near=null,guest=null,dir=null,local=-1;
let festival=false,night=false,started=false,scale,padX,padY,last=0,raf,walk=0,frame=0,afk=0;
const held=new Set(),visited=new Set();
const arrows={ArrowLeft:'w',ArrowRight:'e',ArrowUp:'n',ArrowDown:'s',a:'w',d:'e',w:'n',s:'s'};
const put=(id,msg)=>{if($(id).textContent!==msg)$(id).textContent=msg};
const site=id=>map.sites.find(s=>s.id===id);
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const modal=()=>document.querySelector('dialog[open]');
const all=()=>visited.size===entries.length;
const saved=()=>{
  try{
    const d=JSON.parse(sessionStorage.getItem(dataId));
    for(const id of d?.visited||[])if(entries.includes(id))visited.add(id);
    night=all()&&!!d?.night;
    return entries.includes(d?.id)?d.id:null;
  }catch{return null}
};
function save(id){
  try{sessionStorage.setItem(dataId,JSON.stringify({id,visited:[...visited],night}))}catch{}
}
function setLocation(point){
  pos=point;local=mission.nearby(map.tall,pos);near=map.sites.find(s=>dist(s.door,pos)<18)||null;
}
function refresh(){
  const target=goal||near;
  for(const s of map.sites){
    const b=$('go-'+s.id);
    b.toggleAttribute('data-visited',visited.has(s.id));
    b.setAttribute('aria-pressed',s===target);
    const stop=fair.sign(s.id);
    b.toggleAttribute('data-fair',!!stop);
    b.toggleAttribute('data-next',!!stop?.target);
    b.firstChild.textContent=stop?.title||s.name;
    b.setAttribute('aria-label',b.firstChild.textContent+(!stop&&visited.has(s.id)?'，已到访':'')+(s===near?'，进入':'，前往'));
  }
  put('count',visited.size+' / 5');
  if(fair.describe(target?.id,local,put))return;
  if(!target&&local!==-1){
    put('title',window.Voyage.names[local]);
    put('desc','月光号的首航 · 镇民委托');
    put('action','说说话');return;
  }
  put('title',target?(goal?'前往 ':'')+target.name:all()?(night?'灯会开始了！':'五处足迹已集齐'):'带阿猫去哪里？');
  put('desc',festival?'灯会亮了！点「足迹」切换白天。':target?target.about:all()?'在足迹里切换白天和灯会。':'点建筑带路，也可以点地面或用方向键走。');
  put('action',target?(goal?'直接进入':'进入游戏'):'选个去处');
}
function buildButtons(){
  if($('places').childElementCount)return;
  for(const [id,name,about] of A.places){
    const b=document.createElement('button'),sign=document.createElement('span');
    b.className='place';b.id='go-'+id;sign.textContent=name;b.append(sign);
    b.onclick=()=>{
      const s=site(id);
      if(near===s||goal===s)return approach(s);
      travel(s.door,s);
    };
    $('places').append(b);
    const c=document.createElement('canvas');c.width=c.height=96;c.setAttribute('aria-hidden','true');
    scene.thumb(c,entries.indexOf(id));
    const row=document.createElement('button'),desc=document.createElement('span'),help=document.createElement('small'),badge=document.createElement('b');
    row.dataset.room=id;desc.textContent=name;help.textContent=about;badge.id='badge-'+id;
    desc.append(help);row.append(c,desc,badge);row.onclick=()=>{$('book').close();visit(site(id))};
    $('rooms').append(row);
  }
}
function fit(){
  const w=$('view').clientWidth,h=$('view').clientHeight;
  if(!w||!h)return;
  const tall=w/h<1.04;
  if(!map||map.tall!==tall){
    const id=guest?.id||goal?.id||near?.id;
    map=A.layout(tall);
    if(guest)guest=site(guest.id);
    path=[];goal=null;held.clear();dir=null;
    setLocation(id?site(id).door:map.home);
  }
  scale=Math.min(w/(map.W+14),h/(map.H+21),3.45);
  padX=Math.max(0,Math.round((w/scale-map.W)/2));
  padY=Math.max(0,Math.round((h/scale-map.H)/2));
  $('land').style.width=Math.round(map.W*scale)+'px';
  $('land').style.height=Math.round(map.H*scale)+'px';
  for(const s of map.sites){
    const b=$('go-'+s.id),height=[99,107,99,98,96][s.i]*(tall?.92:1);
    b.style.width=(tall?86:96)*scale+'px';b.style.height=height*scale+'px';
    b.style.top=(s.y+1)*scale+'px';b.style.left=s.x*scale+'px';
  }
  mission.layout(tall,scale);scene.setup(map,night||fair.active(),padX,padY,mission.ship());refresh();paint();schedule();
}
function paint(){
  // Fade a foreground sign only when it would cover the avatar.
  for(const s of map.sites){
    const delta=s.y-pos[1];
    const hide=Math.abs(s.x-pos[0])<47&&delta>36&&delta<110;
    const b=$('go-'+s.id);
    if(b.classList.contains('behind')!==hide)b.classList.toggle('behind',hide);
  }
  scene.draw(pos,facing,frame,path,reduced.matches?0:performance.now(),!started,fair.active()?fair.index():null);
}
function cancel(){
  held.clear();dir=null;path=[];goal=null;frame=0;
}
function schedule(){
  if(!raf&&!modal()&&!document.hidden)raf=requestAnimationFrame(tick);
}
function travel(p,s=null){
  cancel();started=true;festival=false;
  path=map.route(pos,p,!!s);goal=s;
  if(!path.length||reduced.matches){
    setLocation(map.nearest(p));path=[];goal=null;facing='s';
  }
  refresh();paint();schedule();
}
function move(x,y){
  const [a,b]=pos;
  const clearX=map.open(a+x,b),clearY=map.open(a,b+y);
  if(clearX&&clearY&&map.open(a+x,b+y))return [a+x,b+y];
  if(x&&clearX)return [a+x,b];
  if(y&&clearY)return [a,b+y];
  return pos;
}
function tick(now){
  raf=0;
  if(document.hidden||modal()){last=0;return}
  const dt=last?Math.min(45,now-last):16;last=now;
  const prev=near,dest=goal,neighbour=local;
  if(held.size||path.length){
    const directions=Array.from(held,k=>arrows[k]);
    const dx=Number(directions.includes('e'))-Number(directions.includes('w'));
    const dy=Number(directions.includes('s'))-Number(directions.includes('n'));
    walk+=dt*(map.tall?.111:.155);
    while(walk>=2&&(held.size||path.length)){
      const p=path.length?path.shift():move(dx*2,dy*2);
      const x=p[0]-pos[0],y=p[1]-pos[1];
      if(x||y)facing=x?x>0?'e':'w':y>0?'s':'n';
      walk-=Math.hypot(x,y)||2;setLocation(p);
    }
    frame=reduced.matches?0:Math.floor(now/105)%4;
    if(!path.length&&!held.size){
      if(goal)facing='s';
      goal=null;frame=0;
    }
    if(prev!==near||dest!==goal||neighbour!==local)refresh();
    paint();afk=now;schedule();
  }else if(!reduced.matches){
    if(now-afk>(night||fair.active()||!started?65:170)){paint();afk=now}
    schedule();
  }else last=0;
}
function mapPoint(e){
  const box=$('scene').getBoundingClientRect();
  return [(e.clientX-box.left)*map.W/box.width,(e.clientY-box.top)*map.H/box.height];
}
$('scene').onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary||!map)return;
  $('scene').setPointerCapture(e.pointerId);
  travel(mapPoint(e));dir=e.pointerId;
};
$('scene').onpointermove=e=>{
  if(dir!==e.pointerId||!e.isPrimary)return;
  const p=mapPoint(e);
  if(dist(p,path.at(-1)||pos)<6)return;
  travel(p);dir=e.pointerId;
};
$('scene').onlostpointercapture=()=>{dir=null};
function pause(){
  held.clear();dir=null;frame=0;last=0;
  cancelAnimationFrame(raf);raf=0;
}
function resume(){if(!modal()&&map){paint();schedule()}}
window.addEventListener('blur',pause);
window.addEventListener('focus',resume);
document.addEventListener('visibilitychange',()=>document.hidden?pause():resume());
reduced.addEventListener('change',()=>{
  if(reduced.matches&&path.length)travel(path.at(-1),goal);
  resume();
});
document.addEventListener('keydown',e=>{
  if(!map||modal()||e.ctrlKey||e.altKey||e.metaKey)return;
  const key=e.key.length===1?e.key.toLowerCase():e.key;
  if(Object.hasOwn(arrows,key)){
    e.preventDefault();
    if(e.repeat||held.has(key))return;
    started=true;festival=false;path=[];goal=null;dir=null;
    if(!held.size){walk=2;last=0}
    held.add(key);$('scene').focus({preventScroll:true});
    tickKey();refresh();schedule();
  }else if(e.key==='Escape'){
    cancel();refresh();paint();
  }else if(e.key==='Enter'&&!e.repeat&&(near||goal||local!==-1)&&!e.target.closest('button,a')){
    e.preventDefault();$('action').click();
  }
});
function tickKey(){
  const d=Array.from(held,k=>arrows[k]);
  const x=Number(d.includes('e'))-Number(d.includes('w')),y=Number(d.includes('s'))-Number(d.includes('n'));
  setLocation(move(2*x,2*y));if(x||y)facing=x?x>0?'e':'w':y>0?'s':'n';
  walk=0;paint();
}
document.addEventListener('keyup',e=>{
  if(held.delete(e.key.length===1?e.key.toLowerCase():e.key)&&!held.size){frame=0;paint()}
});
function openBook(){
  pause();
  for(const id of entries){
    put('badge-'+id,visited.has(id)?'✓':'去玩');
    $('badge-'+id).classList.toggle('visited',visited.has(id));
  }
  $('lights').hidden=!all();put('lights',night?'切回白天':'点亮灯会');
  put('progress',all()?'五栋建筑都逛过啦！':'走进五栋建筑，点亮海岛灯会。已到访 '+visited.size+' / 5');
  $('book').showModal();$('book').scrollTop=0;
}
$('lights').onclick=()=>{festival=false;night=!night;save(near?.id);$('book').close();fit()};
$('album').onclick=openBook;
function approach(s){
  if(fair.sign(s.id))return fair.enter(s.id);
  visit(s);
}
$('action').onclick=()=>goal||near?approach(goal||near):local!==-1?mission.talk(local):fair.active()?fair.menu():openBook();
$('help').onclick=()=>{pause();$('guide').showModal()};
for(const id of ['book','guide'])$(id).onclose=resume;
// Only the five local games may be mounted. Unmounting ends their timers and audio.
const player=$('play');
let child=null,pushed=false;
function visit(s,record=true){
  if(child||!s)return;
  cancel();pause();started=true;festival=false;guest=s;mission.enter(s.id);setLocation(s.door);facing='s';
  paint();refresh();save(s.id);
  pushed=false;
  if(record)try{history.pushState({room:s.id},'','#play-'+s.id);pushed=true}catch{}
  child=document.createElement('iframe');child.name='amao-visit';child.title=s.name;
  $('rescue').hidden=false;
  const page=document.getElementById('pack-'+s.id);
  if(page)child.srcdoc=new TextDecoder().decode(Uint8Array.from(atob(page.textContent),ch=>ch.charCodeAt(0)));
  else child.src='./'+s.id+'.html';
  player.append(child);player.showModal();child.focus();
}
function closeRoom(){
  if(!child)return;
  child.remove();child=null;player.close();pushed=false;
  const id=guest.id;guest=null;fit();
  $('go-'+id).focus({preventScroll:true});resume();mission.exit(id);
}
function leave(){
  if(!child)return;
  const back=pushed&&history.state?.room===guest.id;
  closeRoom();
  if(back)history.back();
}
window.addEventListener('message',e=>{
  if(!child||e.source!==child.contentWindow)return;
  if(e.data==='town:leave')leave();
  else if(e.data?.type==='town:voyage')mission.signal(guest.id,e.data.proof);
  else if(e.data==='town:arrived'){
    $('rescue').hidden=true;
    const unlocked=all();visited.add(guest.id);
    if(!unlocked&&all()){night=true;festival=true}
    save(guest.id);refresh();
  }
});
window.addEventListener('popstate',e=>{
  if(!map)return;
  const id=e.state?.room;
  if(child)closeRoom();
  if(entries.includes(id)){$('journey').close();visit(site(id),false);pushed=true}
});
player.oncancel=e=>{e.preventDefault();leave()};
$('rescue').onclick=leave;
const mission=window.createVoyage({visit:id=>visit(site(id)),pause:()=>{cancel();pause();refresh()},resume,leave,fit});
const fair=window.createFair({
  pause:()=>{cancel();pause();refresh()},
  resume,
  update:()=>{started=true;festival=false;fit()},
  arrive:id=>{
    const dest=site(id);
    cancel();setLocation(dest.door);facing='s';save(id);paint();refresh();
  },
  walk:id=>{
    const dest=site(id);
    travel(dest.door,dest);
    $('action').focus({preventScroll:true});
  }
});
Promise.all([scene.ready(),mission.ready]).then(()=>{
  $('quest').hidden=false;
  const id=saved();
  $('fallback').hidden=true;$('album').hidden=$('help').hidden=false;
  document.querySelector('main').hidden=false;buildButtons();fit();
  if(id){started=true;setLocation(site(id).door);refresh();paint()}
  new ResizeObserver(fit).observe($('view'));
  $('lantern').hidden=false;
  if(entries.includes(history.state?.room)){visit(site(history.state.room),false);pushed=true}
  else if(location.hash==='#lantern'||document.body.hasAttribute('data-lantern'))fair.menu();
}).catch(e=>{
  $('fallback').hidden=false;put('loading','小镇地图未能加载，请检查文件是否完整。');console.error(e);
});
})();
