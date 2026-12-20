(function(root){
'use strict';
// Combat is stepped independently of rendering. Each file is a pair of monsters.
const width=408,height=192,gate=108,hz=30,rest=11,rows=[72,112,152],reach=400;
const levels=[
 {title:'暮色入关',speed:[13,13,13],note:'点三路施法。怪物越过金线，城门就会受损。'},
 {title:'铁盔先锋',speed:[16,23,16],note:'中路冲得快。银盔小怪要打两次，留意脚下的红光。'},
 {title:'疾风轮转',speed:[20,20,20],note:'红旗那一路正在加速。看准金线，优先清最近的怪。'}
];
const count=22,total=count*6;
function start(level=0){
 const lanes=rows.map((_,r)=>Array.from({length:count},(_,i)=>({
   i,x:143+i*16,hp:level===1&&i%5===2||level===2&&(i+r*2)%4===1?2:1
 })));
 return {level,lanes,tick:0,life:3,defeated:0,passed:0,last:null,ready:0,queued:-1,result:'',shots:0};
}
const fast=s=>s.level===2?[1,0,2,1,2,0][Math.floor(s.tick/45)%6]:-1;
const speed=(s,r)=>levels[s.level].speed[r]+(fast(s)===r?12:0);
const front=(s,r)=>s.lanes[r][0]?.x??Infinity;
function nearest(s){
 let choice=-1,best=Infinity;
 for(let r=0;r<3;r++){
   const x=front(s,r),time=(x-gate)/speed(s,r);
   if(x<=reach&&time<best){choice=r;best=time}
 }
 return choice;
}
function finish(s){
 if(s.life<=0)s.result='lost';
 else if(s.passed+s.defeated===total)s.result='won';
 if(s.result)s.queued=-1;
}
function fire(s,r){
 if(s.result||!Number.isInteger(r)||r<0||r>2||front(s,r)>reach)return false;
 if(s.ready>s.tick){s.queued=r;return true}
 const lane=s.lanes[r],hits=[];
 for(let n=0;n<Math.min(4,lane.length)&&lane[n].x<=reach;n++){
  const m=lane[n];m.hp--;
  hits.push({x:Math.round(m.x),armor:m.hp>0});
  if(!m.hp)s.defeated+=2;
 }
 s.lanes[r]=lane.filter(m=>m.hp>0);
 s.ready=s.tick+rest;s.shots++;s.queued=-1;
 s.last={at:s.tick,r,hits};
 finish(s);
 return true;
}
function step(s){
 if(s.result)return;
 s.tick++;
 if(s.queued>=0&&s.tick>=s.ready){
  const r=s.queued;s.queued=-1;fire(s,r);if(s.result)return;
 }
 for(let r=0;r<3;r++){
  const lane=s.lanes[r],delta=speed(s,r)/hz;
  for(const m of lane)m.x-=delta;
  if(front(s,r)<=gate){lane.shift();s.life--;s.passed+=2;if(!s.life)break}
 }
 finish(s);
}
// A particle pool is intentionally local to each battle. No effect changes HP.
function effects(){
 const free=[],live=[],stats={made:0,reused:0};
 let seen=null,ticked=-1;
 function reset(){free.length=live.length=0;stats.made=stats.reused=0;seen=null;ticked=-1}
 function spawn(pool,x,y,vx,vy,life,color){
  let p;
  if(pool&&free.length){p=free.pop();stats.reused++}
  else{p={};stats.made++}
  p.x=x;p.y=y;p.vx=vx;p.vy=vy;p.life=life;p.color=color;
  live.push(p);
 }
 function update(s,opts){
  const {pool,lod}=opts;
  if(!pool)free.length=0;
  if(ticked!==s.tick){
   ticked=s.tick;
   for(let i=live.length-1;i>=0;i--){
    const p=live[i];
    p.x+=p.vx;p.y+=p.vy;p.vy+=.11;
    if(--p.life<=0){
     const tail=live.pop();if(i<live.length)live[i]=tail;
     if(pool&&free.length<300)free.push(p);
    }
   }
   if(s.tick%4===1)for(let r=0;r<3;r++)for(const m of s.lanes[r]){
    if(m.i%3===r&&(!lod||m.x<224))spawn(pool,m.x+3,rows[r]+13,.65,-.48,6,3);
   }
  }
  if(s.last&&s.last!==seen){
   seen=s.last;
   for(const hit of seen.hits)for(let i=0;i<(lod?(hit.x>212?2:5):12);i++){
    const angle=i*2.4;
    spawn(pool,hit.x,rows[seen.r]+(i%2?6:-6),Math.cos(angle)*2,Math.sin(angle)*1.9-1,10,i%3);
   }
  }
 }
 return {live,stats,reset,update};
}
const api={width,height,gate,hz,rest,rows,reach,levels,total,start,fast,speed,front,nearest,fire,step,effects};
if(typeof module==='object'&&module.exports)module.exports=api;else root.CrowdEngine=api;
})(globalThis);
