// Replay compares visible end-of-frame state only. A lucky strike may look
// correct while a different random stream still diverges on a later roll.
(function(root){
'use strict';
const names=['赤枫','白雪'],skills={H:'挥刀',S:'举盾',F:'吃鱼',L:'星斩'};
const cap=64;
const cases=[
 {title:'遗失的冰盾',moves:['0H','1S','0H','1H','0S','1H','0H'],broken:{1:''}},
 {title:'同一瞬间',moves:['1H','0F 1S','0H','1S 0H','1H','0S 1H','0H'],broken:{3:'0H 1S'}},
 {title:'星斩的秘密',moves:['0H','1H','0L4','1L','0F','1L','0L'],broken:{2:'0L1'}},
 {title:'月下终局',moves:['0H','0S 1H','1S','0L3','1L','0F','1L','0L'],broken:{1:'1H 0S',2:'',3:'0L6'}}
];
const words=s=>s?s.split(' '):[];
const label=k=>names[+k[0]]+' '+skills[k[1]];
const describe=s=>words(s).map(label).join(' → ')||'没有指令';
function run(moves){
 const hp=[cap,cap],shield=[0,0];let stream=0;
 return moves.map((line,index)=>{
   const events=[];
   for(const command of words(line)){
    const from=Number(command[0]),kind=command[1];
    const to=kind==='H'||kind==='L'?1-from:from;
    let value=0,block=0,critical=false;
    if(kind==='S'){value=8;shield[to]+=value}
    else if(kind==='F'){value=Math.min(6,cap-hp[to]);hp[to]+=value}
    else{
     if(kind==='L'){
      if(command[2])stream=+command[2];
      stream=(stream*7+7)%61;
      critical=stream>30;
     }
     const hit=kind==='H'?10:critical?16:8;
     block=Math.min(shield[to],hit);shield[to]-=block;
     value=Math.min(hp[to],hit-block);hp[to]-=value;
    }
    events.push({from,to,kind,value,block,critical});
   }
   return {index,line,events,hp:hp.slice(),shield:shield.slice()};
 });
}
const equal=(a,b)=>a.hp.every((v,i)=>b.hp[i]===v&&b.shield[i]===a.shield[i]);
function build(level,moves){
 const report=run(cases[level].moves),local=run(moves);
 const first=report.findIndex((s,i)=>!equal(s,local[i]));
 return {level,moves,report,local,first,won:first<0};
}
function start(level){
 if(!Number.isInteger(level)||!cases[level])throw Error('无效档案');
 const c=cases[level];return build(level,c.moves.map((line,i)=>c.broken[i]??line));
}
function editor(g){
 if(g.won)return null;
 const s=g.moves[g.first];
 if(!s)return {type:'insert',values:['0H','0S','0F','1H','1S','1F']};
 if(s.includes(' '))return {type:'order',values:[s,words(s).reverse().join(' ')]};
 if(/^[01]L[1-6]$/.test(s))return {type:'seed',values:[1,2,3,4,5,6].map(v=>s.slice(0,2)+v)};
 throw Error('不支持的修复类型');
}
function preview(g,value){
 if(!editor(g)?.values.includes(value))throw Error('无效修复');
 const moves=g.moves.slice();moves[g.first]=value;return build(g.level,moves);
}
function verify(g,value){
 const trial=preview(g,value);
 // A seed patch must survive every subsequent draw from that stream.
 const accepted=trial.won||trial.first>g.first&&editor(g).type!=='seed';
 return {trial,accepted};
}
function hint(g){
 const k=g.first,f=editor(g);
 if(!f)return '';
 if(f.type==='seed'){
   const seed=f.values.find(v=>verify(g,v).accepted);
   return '把星斩种子调到 '+seed[2]+'。这条随机序列能对上后面的每次星斩。';
 }
 if(f.type==='order')return '点击「交换顺序」，让举盾先执行，挡住同帧的挥刀。';
 return '补入「'+describe(g.report[k].line)+'」，把漏掉的护盾加回来。';
}
// Client traces use exact 1/120-second ticks. The same three recorded taps
// run on every device. A strike resets after 300 ms and lands at its 200 ms mark.
const rates=[30,60,120],impact=24,span=36;
const tapes=[
 {title:'消失的短按',rate:30,queue:false,clock:true,taps:[[8,16],[10,12],[12,18]]},
 {title:'跑快的冰盾',rate:120,queue:true,clock:false,taps:[[8,16],[12,16],[12,18]]},
 {title:'双重故障',rate:30,queue:false,clock:false,taps:[[10,12],[12,16],[14,16]]}
];
function trace(level,rate,hit,flags,tick=impact){
 const [down,up]=tapes[level].taps[hit],period=120/rate;
 const sample=Math.floor(tick/period)*period;
 const next=Math.ceil(down/period)*period;
 // Key polling sees [down, up), while the event queue keeps the down timestamp.
 const read=sample>=next&&(flags.queue||next<up);
 const start=flags.queue?down:next;
 // The faulty animation advances one 60 Hz step per rendered frame.
 const phase=!read?-1:flags.clock?sample-start:2*(sample-next)/period;
 const guard=phase>=8&&phase<20;
 const cause=!read?'queue':!guard?'clock':null;
 return {down,up,next,period,sample,phase,read,guard,cause,
   label:!read?(sample<next?'等待按键':'漏掉按键'):phase<8?'抬盾中':guard?'冰盾生效':'冰盾已消'};
}
function audit(level,flags){
 return rates.map(rate=>{
  const hits=tapes[level].taps.map((_,i)=>trace(level,rate,i,flags));
  return {rate,hits,first:hits.findIndex(h=>!h.guard)};
 });
}
function diagnose(level,flags,rate){
 const all=audit(level,flags);
 const device=all.find(row=>row.rate===rate);
 const issue=device.first===-1?all.find(row=>row.first!==-1):device;
 return issue?{rate:issue.rate,hit:issue.first,fix:issue.hits[issue.first].cause}:null;
}
function correct(level,flags,rate,hit,fix){
 const issue=diagnose(level,flags,rate);
 if(!issue||issue.rate!==rate||issue.hit!==hit||issue.fix!==fix)return null;
 return {...flags,[fix]:true};
}
const client={rates,tapes,impact,span,trace,audit,diagnose,correct};
const api={cases,names,skills,cap,words,label,describe,run,equal,start,editor,preview,verify,hint,client};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.BattleReplay=api;
})(globalThis);
