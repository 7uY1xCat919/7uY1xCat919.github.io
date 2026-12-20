(function(root){
'use strict';
const width=192,height=144,chunk=8,tile=16,stepMs=118,latency=480;
const start={x:52,y:72};
const stops=[
 {x:67,y:72,name:'蜂蜜风车',clue:'沿着土路向东，过桥后找到风车门前的金星。',reward:'拿到了第一罐蜂蜜。'},
 {x:88,y:62,name:'枫叶驿站',clue:'往东走，在弯道转向北。顺着红叶路过桥，给驿站送蜂蜜。',reward:'驿站收到了蜂蜜，送你一盏提灯。'},
 {x:104,y:76,name:'雪湾灯塔',clue:'先向东，再往南。沿弯曲的河岸找到通向东边的桥，带提灯进雪原。',reward:'雪湾的灯亮了，船队可以回家了！'}
];
const buildings=[{x:48,y:72},...stops];
const path=[[36,72],[74,72],[74,62],[91,62],[91,76],[121,76]];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const at=(p,q)=>p.x===q.x&&p.y===q.y;
const rand=(x,y,n=0)=>{
 let h=Math.imul(x,0x1f1f1f1f)^Math.imul(y,0x45d9f3b)^Math.imul(n,0x375df32f);
 h=Math.imul(h^(h>>>16),0x7feb352d);
 return (h^(h>>>15))>>>0;
};
const biome=(x,y)=>x<75+Math.round(Math.sin(y*.37))?0:x<95+Math.round(Math.cos(y*.41))?1:2;
const river=(x,y)=>[57,80,97].some((cx,i)=>{
 const delta=y-[72,62,76][i];
 return Math.abs(x-cx-(Math.abs(delta)<=2?0:Math.round(1.65*Math.sin(delta*.29))))<=1;
});
function road(x,y){
 for(let i=1;i<path.length;i++){
  const [a,b]=path[i-1],[c,d]=path[i];
  if(x>=Math.min(a,c)&&x<=Math.max(a,c)&&y>=Math.min(b,d)&&y<=Math.max(b,d))return true;
 }
 return false;
}
function kind(x,y){
 if(x<0||y<0||x>=width||y>=height)return 'edge';
 if(road(x,y))return river(x,y)?'bridge':'road';
 if(river(x,y))return 'water';
 if(buildings.some(p=>Math.abs(x-p.x)<=1&&y===p.y-1))return 'wall';
 if(road(x,y+1)&&x%7<4)return 'fence';
 if(buildings.some(p=>Math.abs(x-p.x)<=2&&Math.abs(y-p.y)<=2))return 'grass';
 if(y===71&&x===52)return 'grass';
 const r=rand(x,y,71)%100;
 if(r<18&&Math.abs(y-72)>1&&!road(x,y-1)&&!road(x,y-2))return 'tree';
 if(r<23&&!road(x,y-1)&&!road(x,y+1)&&!road(x-1,y)&&!road(x+1,y))return 'stone';
 return 'grass';
}
const walkable=(x,y)=>['road','bridge','grass'].includes(kind(x,y));
const dirs=[[1,0],[0,1],[-1,0],[0,-1]];
// The static collision recipe is cheap to query without allocating a map.
// Drawables and ground surfaces are materialised exclusively by the streamer.
function findRoute(origin,target){
 if(at(origin,target)||!walkable(target.x,target.y))return [];
 const id=p=>p.x+p.y*width,prev=new Map([[id(origin),null]]),todo=[origin];
 for(let i=0;i<todo.length;i++){
  const p=todo[i];
  for(const [dx,dy] of dirs){
   const q={x:p.x+dx,y:p.y+dy},key=id(q);
   if(prev.has(key)||!walkable(q.x,q.y))continue;
   prev.set(key,p);
   if(at(q,target)){
    const route=[];
    for(let it=q;it!==origin;it=prev.get(id(it)))route.push(it);
    return route.reverse();
   }
   todo.push(q);
  }
 }
 return [];
}
function makeChunk(cx,cy){
 const cells=[];
 for(let y=cy*chunk;y<(cy+1)*chunk;y++)for(let x=cx*chunk;x<(cx+1)*chunk;x++)
  cells.push({x,y,zone:biome(x,y),kind:kind(x,y),seed:rand(x,y,42)});
 return {cx,cy,cells};
}
// Guard bands cover objects whose feet lie outside the camera. Prediction
// reserves one extra chunk in every direction and releases the trailing ring.
function region(p,pad=0){
 const ids=[];
 const a=Math.floor((p.x-11)/chunk)-pad,b=Math.floor((p.x+11)/chunk)+pad;
 const c=Math.floor((p.y-6)/chunk)-pad,d=Math.floor((p.y+10)/chunk)+pad;
 for(let y=c;y<=d;y++)for(let x=a;x<=b;x++)ids.push(x+','+y);
 return ids;
}
function stream(p,prefetch=true,prepare=()=>{}){
 const live=new Map(),pending=new Map();
 const stats={made:0,freed:0,peak:0,pauses:0};
 let clock=0,blocked=false;
 function load(id){
  const [x,y]=id.split(',').map(Number);
  const block=makeChunk(x,y);
  prepare(block);
  live.set(id,block);
  stats.made++;stats.peak=Math.max(stats.peak,live.size);
 }
 function request(id){
  if(!live.has(id)&&!pending.has(id))pending.set(id,clock+latency);
 }
 function settle(q){
  const wanted=new Set(region(q,+prefetch));
  for(const id of live.keys())if(!wanted.has(id)){live.delete(id);stats.freed++}
  for(const id of pending.keys())if(!wanted.has(id))pending.delete(id);
  for(const id of wanted)request(id);
  blocked=false;
 }
 function advance(dt){
  clock+=dt;
  for(const [id,due] of pending)if(clock>=due){pending.delete(id);load(id)}
 }
 function ready(q){
  let miss=false;
  for(const id of region(q))if(!live.has(id)){request(id);miss=true}
  if(miss&&!blocked)stats.pauses++;
  blocked=miss;return !miss;
 }
 const mode=(q,on)=>{prefetch=on;settle(q)};
 // Both modes start warm for the initial screen. No off-screen blocks are
 // allocated until the request completes during normal play.
 for(const id of region(p,+prefetch))load(id);
 return {live,pending,stats,advance,settle,ready,mode};
}
function replay(steps,prefetch){
 const map=stream(steps[0],prefetch);
 let wait=0;
 for(const q of steps.slice(1)){
  map.advance(stepMs);
  if(!map.ready(q)){
   map.advance(latency);
   wait+=latency;
   if(!map.ready(q))throw Error('区块未就绪');
  }
  map.settle(q);
 }
 return {...map.stats,wait};
}
const api={width,height,chunk,tile,stepMs,latency,stops,start,buildings,dirs,at,rand,clamp,kind,walkable,river,biome,findRoute,makeChunk,region,stream,replay};
if(typeof module==='object'&&module.exports)module.exports=api;else root.WorldEngine=api;
})(globalThis);
