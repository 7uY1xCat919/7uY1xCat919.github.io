// Each active station sees fresh players per turn. A player's first request either
// fails or succeeds once. Simulation inputs are reproducible for a given roster.
(function(root){
'use strict';
const names=['橘子港','风铃谷','薄荷山'];
const runs=[
 {name:'首班试车',turns:8,limit:2,map:['noise','good','good'],note:'三个区服都会迎来新玩家。先用小流量试跑，别被一次失败吓到。'},
 {name:'黄昏快线',turns:9,limit:6,map:['noise','fault','good'],note:'部分区服的登录可能出错。注意每站的连续样本，先保住受影响的玩家。'},
 {name:'午夜重载',turns:10,limit:14,map:['load','noise','fault'],note:'有的故障只在放量到 50% 后出现。先试跑，再逐级放量。'}
];
const fields=['up','rush','watch','back'];
const next=n=>({0:10,10:50,50:100})[n];
const roster=[ [0,1,2],[2,0,1],[1,2,0],[2,1,0],[1,0,2],[0,2,1] ];
function start(run,seed=0){
 if(!runs[run]||!Number.isInteger(run)||!Number.isInteger(seed)||seed<0||seed>=roster.length)throw Error('无效班表');
 return {run,seed,turn:0,errors:0,outcome:'',reason:'',log:[],stations:names.map((name,i)=>({
   name,model:runs[run].map[roster[seed][i]],rate:0,trial:false,samples:0,errors:0,last:[],hold:false,batch:0,lost:0
 }))};
}
const total=a=>a.reduce((v,n)=>v+n,0);
const alarm=s=>s.last.length===20&&total(s.last)>=3;
const done=s=>s.hold||(s.rate===100&&!alarm(s));
function available(g,i,act){
 if(g.outcome||!g.stations[i]||!fields.includes(act))return false;
 const s=g.stations[i];
 if(act==='watch')return g.stations.some(t=>t.rate>0);
 return !s.hold&&(act==='back'?s.rate>0:act==='rush'?s.rate<50:s.rate<100);
}
function sample(s,n){
 if(s.model==='noise')return n===4;
 if(s.model==='fault')return n%5===4;
 if(s.model==='load'&&s.rate>=50)return n%6===4;
 return false;
}
function step(g,i,act){
 if(!available(g,i,act))return g;
 const stations=g.stations.map(s=>({...s,last:s.last.slice()}));
 const s=stations[i],run=runs[g.run];
 let label='全线观察';
 if(act==='back'){
   s.hold=alarm(s);s.rate=0;
   label=s.hold?'确认故障，隔离回滚':'临时回滚';
   if(!s.hold){s.last=[];s.trial=false;}
 }else if(act!=='watch'){
   if(s.rate===0)s.trial=act==='up';
   s.rate=act==='rush'?100:next(s.rate);label='放量至 '+s.rate+'%';
 }
 for(const t of stations){
   t.batch=t.rate;t.lost=0;
   for(let n=0;n<t.batch;n++){
     const fail=Number(sample(t,++t.samples));
     t.errors+=fail;t.lost+=fail;t.last.push(fail);
   }
   t.last=t.last.slice(-20);
 }
 const turn=g.turn+1,errors=total(stations.map(t=>t.errors));
 let outcome='',reason='';
 const worst=stations.reduce((a,b)=>a.errors>=b.errors?a:b);
 if(errors>run.limit){
   outcome='fail';reason=worst.name+'累计失败 '+worst.errors+' 人。'+(worst.model==='load'?'这站在 50% 流量时才出错。先升到 50%，告警后立即回滚。':'别把新版本一次推给全站。先试跑两班，看到告警就回滚。');
 }else if(stations.every(done)){
   const unsafe=stations.find(t=>!t.hold&&(t.model==='fault'||t.model==='load'));
   outcome=unsafe?'fail':'win';
   reason=unsafe?unsafe.name+'仍在带故障运行。发现告警就回滚，再开通其他站。':'全量 '+stations.filter(t=>t.rate===100).length+' 站，隔离 '+stations.filter(t=>t.hold).length+' 站。试用 '+total(stations.map(t=>t.samples))+' 人，失败 '+errors+' 人。';
 }else if(turn>=run.turns){
   outcome='fail';reason=stations.filter(t=>!done(t)).map(t=>t.name).join('、')+' 尚未处理完。确认安全的站可直达全量。';
 }
 const row={i,act,name:act==='watch'?'':s.name,label,delta:errors-g.errors,stats:stations.map(t=>({lost:t.lost,batch:t.batch,hold:t.hold}))};
 return {...g,stations,turn,errors,outcome,reason,log:[...g.log,row]};
}
// Uses only measurements and the published timetable, never the hidden fault.
function suggest(g){
 if(g.outcome)return null;
 const a=g.stations;
 let i=a.findIndex(t=>!t.hold&&alarm(t));
 if(i>=0)return {i,act:'back',why:'这站最近 20 人中至少 3 人登录失败。继续派车，下一班仍会影响玩家。'};
 i=a.findIndex(t=>!done(t)&&t.rate>0);
 if(i<0)i=a.findIndex(t=>!done(t));
 const s=a[i];
 if(!s.rate)return {i,act:'up',why:'还没收集到这站的登录样本。先让 10 人试跑，留出止损空间。'};
 if(s.last.length<20&&total(s.last)>0)return {i,act:'watch',why:'一次失败也可能是偶发。先凑够 20 人，看故障有没有连续出现。'};
 if(g.run===2&&s.rate===10)return {i,act:'up',why:'午夜可能出现重载故障。先扩到一半，别让整站一起冒险。'};
 return {i,act:s.rate===50?'up':'rush',why:'这站暂时没有连续故障。可以扩大流量，给其他站留出处理时间。'};
}
const medal=g=>g.outcome==='win'&&g.stations.every(s=>s.trial);
const api={medal,suggest,runs,names,fields,start,next,total,alarm,done,available,step};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.Rail=api;
})(globalThis);
