// A recovery batch is frozen at restart. The live scheduler owns later runs.
// Times are integer minutes in the tower zone. Local clocks use fixed offsets.
(function(root){
'use strict';
const cost=2;
const realms={'钟楼':0,'西港':-60,'东湾':60};
function pad(n){return String(n).padStart(2,'0')}
function time(at,offset=0){
  const t=at+offset,m=(t%1440+1440)%1440;
  return (t<0?'昨 ':t>=1440?'明 ':'')+pad(Math.floor(m/60))+':'+pad(m%60);
}
function chapter(title,story,now,data){
  const events=data.map(([name,delta,grace,region='钟楼',stamp='',latest=false],id)=>{
    const at=now+delta;
    return {name,region,id,grace,at,until:at+grace,stamp,latest,
      label:time(at,realms[region]),key:[region,name,at].join('/')};
  });
  return {title,story,now,events};
}
const chapters=[
  chapter('猫村早餐','鱼汤只保温 12 分钟。点选仍能赶上的餐次，让等在食堂的小猫都能吃上热汤。',500,[
    ['鱼汤',-16,12],['鱼汤',-12,12],['鱼汤',-8,12],['鱼汤',-4,12],['鱼汤',0,12],['鱼汤',4,12]
  ]),
  chapter('双城灯会','东湾快 1 小时，西港慢 1 小时。两地刚刚断电，先查交接簿，别让同一盏灯点两次。',2,[
    ['点灯',-4,10,'东湾'],['点灯',-10,10,'西港'],['点灯',-6,10,'东湾','done'],
    ['点灯',-12,10,'东湾'],['点灯',2,10,'西港'],['点灯',-4,10,'西港']
  ]),
  chapter('风筝集市','一张入场券也不能漏。风向牌会覆盖旧预报，只挂复机时已经到点的最新一张。',990,[
    ['风向',-9,18,'钟楼','',true],['入场券',-6,10],['风向',-5,18,'钟楼','',true],
    ['入场券',-8,8],['风向',-1,18,'钟楼','',true],['风向',3,18,'钟楼','',true]
  ]),
  chapter('龙舟夜航','夜航前的交接回执丢了。核对两港账本，补齐船票和灯火。每个港口只用最新风向。',1438,[
    ['风向',-3,12,'东湾','',true],['船票',-6,8,'西港'],['点灯',-7,7,'东湾'],
    ['风向',-5,12,'东湾','',true],['船票',-4,10,'东湾','lost'],['风向',-3,7,'西港','',true]
  ])
];
// Reconciliation is keyed by zone, activity and nominal occurrence.
// Newest due snapshot per zone supersedes older versions, even if already done.
function reason(ch,e){
  if(e.at>ch.now)return 'future';
  if(e.stamp)return 'done';
  if(e.until<ch.now)return 'expired';
  if(e.latest&&ch.events.some(o=>o.region===e.region&&o.name===e.name&&o.at>e.at&&o.at<=ch.now))return 'outdated';
  return '';
}
function order(ch){
  return ch.events.filter(e=>!reason(ch,e)).sort((a,b)=>a.until-b.until||a.id-b.id).map(e=>e.id);
}
function toggle(ch,q,id){
  if(!Number.isInteger(id)||!ch.events[id])return q;
  return q.includes(id)?q.filter(k=>k!==id):[...q,id];
}
const causes={
  future:'尚未到点，正常排班会准时执行。',
  done:'已经办过了。重敲会重复触发，交接簿里能查到。',
  expired:'复机时已过期，错过了最后开场时间。',
  outdated:'同一区有更新的风向。旧预报不再补挂。',
  late:'排得太晚了。把截止更早的场次移到前面。',
  duplicate:'这场已在本轮敲过了一次。',
  missing:'这场还没安排。检查是否有遗漏。'
};
function simulate(ch,q){
  const opened=new Set(),frames=[];
  function add(e,code,at){
    frames.push({id:e.id,code,at,count:opened.size});
    return {frames,won:false};
  }
  for(const id of q){
    const e=ch.events[id];
    if(!e)throw Error('未登记的场次');
    const at=ch.now+cost*opened.size;
    const code=reason(ch,e)||(opened.has(e.key)?'duplicate':at>e.until?'late':'');
    if(code)return add(e,code,at);
    opened.add(e.key);add(e,'',at);
  }
  const miss=order(ch).find(id=>!opened.has(ch.events[id].key));
  if(miss!==undefined)return add(ch.events[miss],'missing',ch.now+cost*opened.size);
  return {frames,won:true};
}
function explain(ch,e){
  const at=time(e.at),end=time(e.until),delta=realms[e.region];
  return (delta?e.region+' '+e.label+' 对应钟楼 '+at:'钟楼 '+at)+'，最晚 '+end+' 开场。';
}
function hint(ch,q){
  const remaining=order(ch).filter(id=>!q.includes(id));
  const test=simulate(ch,q);
  const failed=test.frames.find(f=>f.code&&f.code!=='missing');
  if(failed)return {id:failed.id,remove:true,why:causes[failed.code]};
  if(test.won)return null;
  if(!simulate(ch,[...q,...remaining]).won){
    return {id:q.at(-1),remove:true,why:'后面的场次将赶不上。先取下最后一张，把截止更早的排在前面。'};
  }
  return {id:remaining[0],remove:false,why:'还没安排的场次里，这一场最先截止。'};
}
const api={chapters,realms,cost,order,toggle,simulate,reason,time,explain,hint,causes};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ClockEngine=api;
})(globalThis);
