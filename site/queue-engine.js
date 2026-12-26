// Offline message-queue watch simulation. Every message has a stable business key.
// A duplicate can be acknowledged without doing work once that key is recorded.
(function(root){
'use strict';
const workers=[1,2,3,4,5,6];
const strategies=[
  {id:'instant',name:'立即重试',short:'快',delay:()=>1,tip:'失败后下一拍再试'},
  {id:'steady',name:'间隔重试',short:'稳',delay:attempt=>attempt===1?1:2,tip:'第二次重试多等一拍'},
  {id:'backoff',name:'指数退避',short:'退',delay:attempt=>attempt+1,tip:'越失败，等待越久'}
];
const thresholds=[2,3,4];
const stages=[
  {
    name:'午夜堆积',safety:4,deadBudget:2,ticks:7,
    brief:'凌晨第一波消息到了。先把积压压到安全线，再给慢消息留一次重试。',
    plan:[{workers:3,strategy:'instant',threshold:2},{workers:4,strategy:'instant',threshold:2},{workers:3,strategy:'instant',threshold:2},{workers:4,strategy:'instant',threshold:2},{workers:3,strategy:'instant',threshold:2},{workers:4,strategy:'instant',threshold:2},{workers:4,strategy:'instant',threshold:2}],
    waves:[
      [['ok','order-a'],['flaky','profile-1'],['ok','order-b'],['duplicate','order-a']],
      [['ok','order-c'],['poison','invoice-1'],['ok','order-d'],['flaky','profile-2']],
      [['ok','order-e'],['duplicate','order-c'],['ok','order-f']],
      [['poison','invoice-2'],['ok','order-g'],['flaky','profile-3'],['ok','order-h']],
      [['ok','order-i'],['ok','order-j'],['duplicate','order-e']],
      [['ok','order-k'],['flaky','profile-4']],
      []
    ]
  },
  {
    name:'重试风暴',safety:5,deadBudget:3,ticks:8,
    brief:'失败回执变多。别让重试把新消息挤出工作台，死信阈值要留给真正的毒消息。',
    plan:[{workers:4,strategy:'steady',threshold:3},{workers:6,strategy:'instant',threshold:2},{workers:6,strategy:'instant',threshold:2},{workers:5,strategy:'instant',threshold:2},{workers:6,strategy:'instant',threshold:2},{workers:6,strategy:'instant',threshold:2},{workers:6,strategy:'instant',threshold:2},{workers:6,strategy:'instant',threshold:2}],
    waves:[
      [['ok','cart-1'],['flaky','cart-2'],['ok','cart-3'],['duplicate','cart-1'],['ok','cart-4']],
      [['poison','invoice-3'],['flaky','cart-5'],['ok','cart-6'],['ok','cart-7'],['duplicate','cart-3'],['ok','cart-8']],
      [['ok','cart-9'],['flaky','cart-10'],['ok','cart-11'],['poison','invoice-4'],['duplicate','cart-4']],
      [['ok','cart-12'],['ok','cart-13'],['flaky','cart-14'],['duplicate','cart-6'],['ok','cart-15'],['ok','cart-16']],
      [['ok','cart-17'],['flaky','cart-18'],['duplicate','cart-9'],['ok','cart-19'],['ok','cart-20']],
      [['poison','invoice-5'],['ok','cart-21'],['flaky','cart-22'],['ok','cart-23'],['duplicate','cart-12']],
      [['ok','cart-24'],['flaky','cart-25'],['duplicate','cart-17'],['ok','cart-26']],
      []
    ]
  },
  {
    name:'死信凌晨',safety:4,deadBudget:3,ticks:9,
    brief:'凌晨尾盘同时有毒消息、重复消息和短时回执丢失。最后两拍要把可恢复的都送完。',
    plan:[{workers:4,strategy:'steady',threshold:3},{workers:6,strategy:'instant',threshold:3},{workers:6,strategy:'instant',threshold:2},{workers:5,strategy:'instant',threshold:2},{workers:6,strategy:'instant',threshold:2},{workers:6,strategy:'instant',threshold:2},{workers:6,strategy:'instant',threshold:2},{workers:6,strategy:'instant',threshold:2},{workers:6,strategy:'instant',threshold:2}],
    waves:[
      [['ok','ship-1'],['flaky','ship-2'],['ok','ship-3'],['duplicate','ship-1'],['ok','ship-4']],
      [['ok','ship-5'],['poison','invoice-6'],['flaky','ship-6'],['ok','ship-7'],['duplicate','ship-3'],['ok','ship-8']],
      [['ok','ship-9'],['flaky','ship-10'],['poison','invoice-7'],['ok','ship-11'],['duplicate','ship-4'],['ok','ship-12']],
      [['ok','ship-13'],['flaky','ship-14'],['duplicate','ship-5'],['ok','ship-15'],['ok','ship-16']],
      [['ok','ship-17'],['poison','invoice-8'],['flaky','ship-18'],['duplicate','ship-9'],['ok','ship-19']],
      [['ok','ship-20'],['flaky','ship-21'],['ok','ship-22'],['duplicate','ship-13'],['ok','ship-23']],
      [['ok','ship-24'],['flaky','ship-25'],['duplicate','ship-17'],['ok','ship-26']],
      [['ok','ship-27'],['duplicate','ship-20'],['flaky','ship-28']],
      []
    ]
  }
];
const clone=o=>JSON.parse(JSON.stringify(o));
const pending=m=>m.status==='ready'||m.status==='retry';
function settings(value){
  const workersValue=Number(value?.workers); const worker=workers.includes(workersValue)?workersValue:2;
  const strategy=strategies.some(v=>v.id===value?.strategy)?value.strategy:'steady';
  const thresholdValue=Number(value?.threshold); const threshold=thresholds.includes(thresholdValue)?thresholdValue:3;
  return {workers:worker,strategy,threshold};
}
function makeMessage(level,tick,index,desc){
  const [kind,key]=desc;
  return {id:'q'+level+'-'+tick+'-'+index,key,kind,attempts:0,status:'ready',nextTick:tick+1,born:tick+1};
}
function start(level=0){
  const stage=stages[level]||stages[0];
  return {level:stages.indexOf(stage),tick:0,queue:[],processed:[],acked:0,deduped:0,retries:0,dead:0,peak:0,result:'',events:[],lastBatch:[],settings:{workers:2,strategy:'steady',threshold:3}};
}
function arrivals(level,tick){
  const wave=stages[level].waves[tick]||[];
  return wave.map((desc,i)=>makeMessage(level,tick,i,desc));
}
function strategyById(id){return strategies.find(s=>s.id===id)||strategies[1]}
function statusCounts(queue){
  return queue.reduce((out,m)=>{out[m.status]=(out[m.status]||0)+1;return out},{ready:0,retry:0,acked:0,dead:0});
}
function resultFor(state,stage,nextTick){
  if(nextTick<stage.ticks)return '';
  const backlog=state.queue.filter(pending).length;
  if(state.dead>stage.deadBudget)return 'dead';
  if(backlog>stage.safety)return 'late';
  return 'win';
}
function advance(state,choice={}){
  if(state.result) return state;
  const stage=stages[state.level];
  if(state.tick>=stage.ticks)return state;
  const config=settings(choice);
  const tick=state.tick;
  const queue=state.queue.map(clone);
  const incoming=arrivals(state.level,tick);
  queue.push(...incoming);
  const ready=queue.filter(m=>m.status==='ready'||(m.status==='retry'&&m.nextTick<=tick+1))
    .sort((a,b)=>a.nextTick-b.nextTick||a.born-b.born||a.id.localeCompare(b.id));
  const selected=ready.slice(0,config.workers);
  const batch=[];let processed=[...state.processed],acked=state.acked,deduped=state.deduped,retries=state.retries,dead=state.dead;
  for(const msg of selected){
    msg.attempts++;
    if(processed.includes(msg.key)){
      msg.status='acked';deduped++;batch.push({id:msg.id,key:msg.key,type:'duplicate'});continue;
    }
    const failed=msg.kind==='poison'||(msg.kind==='flaky'&&msg.attempts===1);
    if(!failed){
      msg.status='acked';processed.push(msg.key);acked++;batch.push({id:msg.id,key:msg.key,type:'acked'});continue;
    }
    retries++;
    if(msg.attempts>=config.threshold){
      msg.status='dead';dead++;batch.push({id:msg.id,key:msg.key,type:'dead'});
    }else{
      msg.status='retry';msg.nextTick=tick+1+strategyById(config.strategy).delay(msg.attempts);batch.push({id:msg.id,key:msg.key,type:'retry'});
    }
  }
  const nextTick=tick+1;
  const counts=statusCounts(queue),backlog=queue.filter(pending).length;
  const next={level:state.level,tick:nextTick,queue,processed,acked,deduped,retries,dead,peak:Math.max(state.peak,backlog),result:'',events:state.events.concat([{tick:nextTick,incoming:incoming.length,processed:selected.length,batch,backlog,dead}]),lastBatch:batch,settings:config};
  next.result=resultFor(next,stage,nextTick);
  next.counts=counts;
  return next;
}
function preview(state,choice=state.settings){
  const stage=stages[state.level],config=settings(choice),incoming=arrivals(state.level,state.tick);
  const pendingCount=state.queue.filter(pending).length;
  const due=state.queue.filter(m=>m.status==='retry'&&m.nextTick<=state.tick+1).length;
  return {stage,config,incoming,pending:pendingCount,due,afterIncoming:pendingCount+incoming.length,need:Math.max(0,pendingCount+incoming.length-config.workers),safe:stage.safety};
}
function solve(state){
  if(state.result)return state.result==='win'?[]:null;
  const stage=stages[state.level];
  const preferred=stage.plan[state.tick]||{workers:4,strategy:'instant',threshold:2};
  return [preferred];
}
function resetWith(level){return start(level)}
const api={workers,strategies,thresholds,stages,start,resetWith,arrivals,pending,settings,statusCounts,preview,advance,solve};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.QueueEngine=api;
})(globalThis);

