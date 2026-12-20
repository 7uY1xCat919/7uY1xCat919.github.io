// A 7x3 spatial subscription grid. Animal centres and the player use the same
// coordinates as the map. The server knows all positions; only client-visible
// identities are stored between frames. Draft packets never mutate the client.
(function(root){
'use strict';
const size=56,cols=7,rows=3;
const cell=(x,y)=>Math.floor(y/size)*cols+Math.floor(x/size);
const cellName=i=>String.fromCharCode(65+i%cols)+(1+Math.floor(i/cols));
const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
const names=['小饼','点点','桃桃','豆包','花卷','毛球','雪球','小满','栗子','阿布','果冻','橘子','年糕','可可'];
// Each tuple is a continuous path, starting position followed by delta per beat.
const routes=[
 {name:'松林初雪',radius:74,goal:4,trail:[[166,86]],
  actors:[[38,89],[84,28],[86,135],[140,28],[139,136],[197,40],[197,134],[244,92],[252,32],[308,130],[351,35]]},
 {name:'越过冰河',radius:69,goal:11,trail:[[132,82],[184,85],[229,80]],
  actors:[[32,28],[90,81,-12,0],[127,29,5,-2],[145,136,5,1],[196,41,-1,-3],[201,126,3,4],[253,76,4,4],[268,139,1,1],[322,40],[349,90],[368,140]]},
 {name:'极光巡逻',radius:75,goal:17,trail:[[99,88],[160,72],[204,91],[262,83]],
  actors:[[25,27],[38,90,-4,1],[81,30,-4,2],[79,137,7,0],[125,72,1,-2],[157,105,0,0],[158,32,17,0],[199,140,-6,1],[234,69,0,0],[257,26,-6,1],[251,125,14,0],[307,47,0,-6],[321,125,2,0],[372,89]]}
];
function world(level,index){
 const r=routes[level],[x,y]=r.trail[index],player={x,y,tile:cell(x,y)};
 const animals=r.actors.map(([a,b,dx=0,dy=0],id)=>{
  const p={id,x:a+dx*index,y:b+dy*index};
  return {...p,tile:cell(p.x,p.y),near:dist(p,player)<=r.radius};
 });
 return {player,animals};
}
function box(tile,zoom){
 return Array.from({length:21},(_,i)=>Number(Math.abs(i%cols-tile%cols)<=zoom&&Math.abs(Math.floor(i/cols)-Math.floor(tile/cols))<=zoom));
}
function start(level){
 if(!Number.isInteger(level)||!routes[level])throw Error('无效线路');
 return {level,index:0,mask:box(world(level,0).player.tile,0),zoom:0,history:[],leave:false,changes:0,won:false};
}
function view(g){
 const {player,animals}=world(g.level,g.index);
 const tiles=g.mask.map((mode,i)=>{
  const group=animals.filter(a=>a.tile===i);
  const needed=group.filter(a=>a.near).length;
  return {i,mode,group,needed,mixed:needed>0&&group.length>needed};
 });
 const previous=g.index?world(g.level,g.index-1).animals.filter(a=>a.near):[];
 const departing=previous.filter(p=>!animals[p.id].near);
 const ghosts=g.leave?[]:departing;
 const sent=animals.filter(a=>g.mask[a.tile]===1||g.mask[a.tile]===2&&a.near);
 const missing=animals.filter(a=>a.near&&!g.mask[a.tile]);
 const wasted=sent.filter(a=>!a.near);
 const required=animals.filter(a=>a.near);
 const updates=sent.filter(a=>previous.some(p=>p.id===a.id));
 const entering=sent.length-updates.length;
 const leaving=departing.length-ghosts.length;
 const packets=sent.length+leaving;
 const budget=required.length+departing.length;
 const ready=!missing.length&&!wasted.length&&!ghosts.length;
 return {player,animals,tiles,previous,departing,ghosts,sent,missing,wasted,required,entering,
  updates:updates.length,leaving,packets,budget,ready};
}
function move(g,act){
 if(g.won)return g;
 const v=view(g),next={...g,changes:g.changes+1};
 if(Number.isInteger(act)&&v.tiles[act]){
  const t=v.tiles[act];next.mask=g.mask.slice();
  next.mask[act]=!t.mode?1:t.mode===1&&t.mixed?2:0;
 }else if(act==='expand'||act==='shrink'){
  next.zoom=Math.max(0,Math.min(2,g.zoom+(act==='expand'?1:-1)));
  if(next.zoom===g.zoom)return g;
  next.mask=box(v.player.tile,next.zoom);
 }else if(act==='leave'&&v.ghosts.length)next.leave=true;
 else if(act==='send'&&v.ready){
  const record={enter:v.entering,update:v.updates,exit:v.leaving,packets:v.packets};
  const won=g.index===routes[g.level].trail.length-1;
  return {...g,history:g.history.concat(record),won,index:g.index+Number(!won),leave:won&&g.leave};
 }else return g;
 return next;
}
// Prefer a bulk zoom if it strictly reduces the remaining manual edits.
function edits(mask,tiles){
 return tiles.reduce((n,t)=>{
   const mode=mask[t.i];
   if(!t.needed)return n+Number(Boolean(t.group.length&&mode===1));
   if(!mode)return n+(t.mixed?2:1);
   return n+Number(t.mixed&&mode===1);
 },0);
}
function hint(g){
 if(g.won)return null;
 const v=view(g);
 if(v.ready)return {act:'send',reason:'圈内伙伴都有消息，旧位置已清理，也没有多发。'};
 if(v.ghosts.length)return {act:'leave',reason:'紫色残影是上一帧还在视野内的伙伴。要让客户端知道它们离开了。'};
 const count=edits(g.mask,v.tiles);
 for(const act of ['expand','shrink']){
  const next=move(g,act);
  if(next!==g&&1+edits(next.mask,v.tiles)<count)return {act,reason:'用以阿猫为中心的方框重新选格，可以少点几次。'};
 }
 if(v.missing.length)return {act:v.missing[0].tile,reason:'黄圈内有红色叹号。这个伙伴进了视野，但所在格还没有订阅。'};
 const i=v.wasted[0].tile;
 return {act:i,reason:v.tiles[i].mixed?'同一格里有近有远。再点一次混合格，按距离过滤掉圈外伙伴。':'这个蓝格只发了远处的伙伴。关掉它可以节省带宽。'};
}
const api={routes,names,cell,cellName,dist,start,world,view,move,hint};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.Snow=api;
})(globalThis);
