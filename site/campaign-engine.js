(function(root){
'use strict';
const node=typeof module==='object'&&module.exports;
const M=node?require('./merge-engine.js'):root.MergeEngine;
const T=node?require('./tick-engine.js'):root.TickEngine;
const R=node?require('./rescue-engine.js'):root.RescueEngine;
// West and East from the free-settlement case. The guild flag names the captain.
const book=M.levels[3],west=book.tasks[0].owner,east=book.tasks[1].owner;
const houses=book.homes.map(h=>h.id),captain=book.tasks[2].owner;
// Keep event numbers visually distinct from both players' new addresses.
const baseline=R.levels[1].base,retain=R.levels[3].window,snapshotCost=R.price;
const boss=72,limit=T.budget;
const keys=['hit','ally','write'];
function start(){
  return {stage:'map',registry:M.start(3),hp:boss,leader:0,mate:0,mask:0,ack:baseline,
    records:[],frames:[],route:'',winner:0,inbox:[],warning:''};
}
function person(s,id){return houses.includes(id)?M.residents(s.registry,houses.indexOf(id))[0]:null}
function number(s,p){return houses.find(id=>person(s,id)&&M.key(person(s,id))===M.key(p))}
function identity(s,id){return person(s,id).realm+' '+id+' 号'}
function address(s){return number(s,captain)}
function queue(s,mask=s.mask){
  const t=s.frames.length+1;
  // Like the standalone scheduling game, missing the damage job is fatal.
  // Here unresolved reports survive the fight and affect the reconnect path.
  const jobs=[{k:0,ms:6,due:t},{k:1,ms:4,due:Infinity},{k:2,ms:4,due:Infinity}];
  return T.inspect({level:0,t,queue:jobs},mask);
}
function backlog(s){return baseline+s.records.length-s.ack}
function reconnect(s){
  const latest=baseline+s.records.length,oldest=Math.max(baseline+1,latest-retain+1);
  const gap=backlog(s),first=s.ack+1;
  return {first,oldest,latest,gap,method:first>=oldest?'resume':'snapshot'};
}
function choices(s){
  switch(s.stage){
    case 'map':return houses.map(n=>'map'+n);
    case 'team':return houses.map(n=>'lead'+n);
    case 'fight':return [...keys.filter(k=>k!=='ally'||s.hp>24),'run'];
    case 'reconnect':return ['resume','snapshot'];
    case 'mail':return ['mail41','mail42','mail7'];
    case 'receipt':return ['retry','fresh'];
    default:return [];
  }
}
function fight(s){
  const {ms,late}=queue(s);
  if(ms>limit)return {...s,warning:'排了 '+ms+' ms，超过 10 ms。助攻和写战报只能留一个。'};
  if(late.length)return {...s,warning:'本帧必须先算队长的伤害。点亮「主攻」再运行。'};
  const frame=s.frames.length+1,records=s.records.slice();
  let hp=s.hp;
  const strike=(by,damage)=>{
    const hit=Math.min(hp,damage);hp-=hit;
    records.push({id:baseline+records.length+1,by,damage:hit,hp});
  };
  strike(s.leader,24);
  if(hp&&(s.mask&2))strike(s.mate,12);
  // One write pushes only the oldest continuous record to the client.
  const ack=s.ack+Number(!!(s.mask&4));
  const frames=[...s.frames,{frame,ms,mask:s.mask,ack,hp,pending:baseline+records.length-ack}];
  const shared={...s,hp,records,ack,frames,mask:0};
  if(hp)return shared;
  // The final settlement seal is also a numbered record. The player goes
  // offline before it can arrive. Keep the winner opaque until recovery.
  const kill=records.at(-1);
  records.push({id:baseline+records.length+1,by:kill.by,seal:true,hp:0});
  return {...shared,stage:'reconnect'};
}
function recover(s,id){
  const r=reconnect(s);
  if(r.method!==id){
    const warning=id==='resume'?'要从 '+r.first+' 号补起，但服务器只剩 '+r.oldest+' 号起的记录。缺口已经补不上了。':
      '完整快照要 '+snapshotCost+' 拍。缺的 '+r.gap+' 条都还在，试试更快的办法。';
    return {...s,warning};
  }
  const applied=id==='resume'?s.records.filter(x=>x.id>s.ack):[];
  let ack=s.ack,hp=s.records[ack-baseline-1]?.hp??boss,winner=0;
  if(id==='snapshot'){
    const seal=s.records.at(-1);ack=seal.id;hp=seal.hp;winner=seal.by;
  }else{
    for(const record of applied){
      if(record.id!==ack+1||record.id<r.oldest)throw Error('不连续的补报');
      ack=record.id;
      if(record.seal)winner=record.by;
      else hp-=record.damage;
    }
  }
  if(hp!==0||!winner||ack!==r.latest)throw Error('战斗记录还未恢复');
  return {...s,stage:'mail',route:id,duration:id==='resume'?applied.length:snapshotCost,offlineAt:s.ack,ack,winner};
}
function deliver(s,to,receipt){
  if(to!==s.winner)return {...s,warning:to===7?'两个原区都有 7 号。信箱只认新门牌。':'这是另一位队员的信箱。对照结算记录再选，奖品还在。'};
  const fight='云朵会首战';
  const old=s.inbox.find(m=>m.fight===fight);
  if(old&&receipt!==old.receipt)return {...s,warning:'这场胜利已经发过一份。新单会重复发奖，沿用原单查询。'};
  const inbox=old?s.inbox:[{fight,to,receipt}];
  return {...s,inbox,stage:old?'done':'receipt'};
}
function advance(prev,id){
  if(!choices(prev).includes(id))return prev;
  const s={...prev,warning:''};
  if(s.stage==='map'){
    const d=houses.indexOf(Number(id.slice(3)));
    const registry=M.attach(M.attach(s.registry,1,d),0,1-d);
    return {...s,registry,stage:'team'};
  }
  if(s.stage==='team'){
    const leader=Number(id.slice(4)),d=houses.indexOf(leader);
    const registry=M.attach(s.registry,2,d);
    const error=M.inspect(registry).notes[2];
    if(error)return {...s,warning:'会旗属于原'+M.key(captain)+' 号。你选了'+person(s,leader).realm+'的同号队员。'};
    return {...s,leader,mate:houses[1-d],registry,stage:'fight'};
  }
  if(s.stage==='fight'){
    if(id==='run')return fight(s);
    return {...s,mask:s.mask^(1<<keys.indexOf(id))};
  }
  if(s.stage==='reconnect')return recover(s,id);
  if(s.stage==='mail')return deliver(s,Number(id.slice(4)),'A07');
  return deliver(s,s.winner,id==='retry'?'A07':'B08');
}
function hint(s){
  let id,clue,answer;
  switch(s.stage){
    case 'map':
      id='map41';clue='同名同号可以分开安置。记住新旧门牌的对应关系，两种安排都能过。';answer='可以先让东港住 41 号，西湾会自动搬到 42 号。';break;
    case 'team':
      id='lead'+address(s);clue='会旗属于'+captain.realm+'的阿橘。对照原区查她的新门牌。';answer='选「'+identity(s,address(s))+'」当队长。';break;
    case 'fight':{
      const desired=s.hp>24&&(s.mask&2)?3:5;
      const change=keys.findIndex((_,i)=>((desired^s.mask)>>i)&1);
      id=change===-1?'run':keys[change];
      clue='主攻必做。助攻能抢时间，写战报能缩短掉线后的缺口。两项加起来不能超过 10 ms。';
      answer=id==='run'?'点「运行本帧」。':((s.mask>>change)&1?'取消':'选中')+'「'+['主攻','助攻','写战报'][change]+'」。';break;
    }
    case 'reconnect':
      id=reconnect(s).method;clue='检查已收到的下一号。服务器还有这条就能继续补，否则要重新拉取战况。';
      answer='点「'+(id==='resume'?'连续补报':'完整快照')+'」。';break;
    case 'mail':
      id='mail'+s.winner;clue='找打出最后一击的队员。合服后，旧号已经不能收信。';answer='投到「'+identity(s,s.winner)+'」。';break;
    case 'receipt':
      id='retry';clue='丢的是回执，奖品可能已经到账。复用原单号才能查到上次的结果。';answer='点「重试 A07」。';break;
    default:return null;
  }
  return {id,clue,answer};
}
function summary(s){
  if(s.stage!=='done')return null;
  return {east:number(s,east),winner:identity(s,s.winner),turns:s.frames.length,gap:s.records.length+baseline-s.offlineAt,
    route:s.route==='resume'?'补报':'快照',duration:s.duration,mails:s.inbox.length};
}
const api={start,choices,advance,number,identity,backlog,queue,reconnect,hint,summary,address,keys,baseline,retain,snapshotCost,boss,east,west,limit};
if(node)module.exports=api;else root.CampaignEngine=api;
})(globalThis);
