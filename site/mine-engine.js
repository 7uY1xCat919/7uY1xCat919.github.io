// The two order ledgers use separate fencing counters. A receipt never mints ore
// unless the order is still open, the generation is current and the lease is live.
(function(root){
'use strict';
const teams=['橘队','墨队'],ores=['蓝晶','紫晶'],lease=3,extension=2;
const levels=[
  {name:'点亮矿灯',limit:5,runs:[[4,0]],fuel:1,story:'给灯塔运一车蓝晶。橘队往返 4 分钟，矿证只有 3 分钟。'},
  {name:'雾中换班',limit:6,runs:[[6,2]],fuel:0,lost:true,story:'橘队已经失联。等旧矿证到期，派墨队接管蓝晶，再查每一份回执。'},
  {name:'双轨抢运',limit:4,runs:[[4,6],[5,2]],fuel:1,retry:true,story:'矿门只开 4 分钟。两路各要一车。紫晶站可能重复发送回执。'},
  {name:'风暴封井',limit:6,runs:[[5,3],[4,2]],fuel:1,lost:true,retry:true,story:'蓝晶线的橘队断联了。抓紧开采紫晶，再让空出的矿车接管蓝晶。'}
];
const code=(i,j)=>'send'+i+j;
function send(s,i,j){
  const job=s.jobs[i],duration=levels[s.level].runs[i][j];
  job.gen++;job.team=j;job.until=s.now+lease;
  const lost=!!(levels[s.level].lost&&i===0&&job.gen===1);
  s.carts.push({ore:i,team:j,gen:job.gen,at:s.now,eta:s.now+duration,lost});
}
function start(level){
  const stage=levels[level];
  const state={level,now:0,fuel:stage.fuel,jobs:stage.runs.map(()=>({team:null,gen:0,until:0,delivered:false})),
    carts:[],inbox:[],delayed:[],result:''};
  if(stage.lost){send(state,0,0);state.now=1}
  return state;
}
const busy=(s,j)=>s.carts.some(c=>c.team===j);
const current=(s,i)=>!s.jobs[i].delivered&&s.now<s.jobs[i].until;
const offline=(s,i)=>s.carts.some(c=>c.ore===i&&c.gen===s.jobs[i].gen&&c.lost);
function validate(s,r=s.inbox[0]){
  if(!r)return null;
  const j=s.jobs[r.ore];
  if(r.gen!==j.gen||r.team!==j.team)return 'old';
  if(j.delivered)return 'duplicate';
  if(!current(s,r.ore))return 'expired';
  return 'valid';
}
const reasons={
  duplicate:'这一单已经入库。重复回执不能再算一车。',
  old:'这张矿证已经被新证替代。旧队无权交付。',
  expired:'矿证已到期。即使矿车刚到站，也不能收货。',
  valid:'矿证号和队伍都对得上，仍在有效期内，还没收过货。',
  deadline:'矿门关闭前没能收齐矿石。先派耗时最长的车，记得给长途车续期。',
  refused:'有效回执被退回了。撤销这一步，核对矿证后再收货。'
};
function choices(s){
  if(s.result)return [];
  if(s.inbox.length)return ['accept','reject'];
  const ids=[];
  s.jobs.forEach((job,i)=>{
    if(job.delivered)return;
    if(current(s,i)){
      if(s.fuel&&!offline(s,i))ids.push('renew'+i);
      return;
    }
    levels[s.level].runs[i].forEach((n,j)=>{
      if(n&&!busy(s,j))ids.push(code(i,j));
    });
  });
  return [...ids,'wait'];
}
function advance(prev,id){
  if(!choices(prev).includes(id))throw Error('当前不能执行 '+id);
  const s=structuredClone(prev);
  if(s.inbox.length){
    const verdict=validate(s),r=s.inbox.shift();
    if(verdict==='valid'){
      if(id==='accept')s.jobs[r.ore].delivered=true;
      else s.result='refused';
    }else if(id==='accept')s.result=verdict;
  }else{
    if(id.startsWith('send'))send(s,Number(id[4]),Number(id[5]));
    if(id.startsWith('renew')){
      s.jobs[Number(id[5])].until+=extension;
      s.fuel--;
    }
    s.now++;
    for(const cart of s.carts.filter(c=>c.eta===s.now)){
      s.inbox.push(cart);
      if(cart.ore===1&&levels[s.level].retry)s.delayed.push({...cart,repeat:true,eta:s.now+1});
    }
    s.carts=s.carts.filter(c=>c.eta>s.now);
    s.inbox.push(...s.delayed.filter(r=>r.eta===s.now));
    s.delayed=s.delayed.filter(r=>r.eta>s.now);
  }
  if(!s.result&&!s.inbox.length){
    const complete=s.jobs.every(j=>j.delivered);
    if(complete&&!s.carts.length&&!s.delayed.length)s.result='win';
    else if(s.now>=levels[s.level].limit&&!complete)s.result='deadline';
  }
  return s;
}
function solve(s){
  // The first winning path in dispatch order. Gate choices have no time cost.
  if(s.result)return s.result==='win'?[]:null;
  for(const id of choices(s)){
    const tail=solve(advance(s,id));
    if(tail)return [id,...tail];
  }
  return null;
}
function assist(history){
  for(let i=history.length-1;i>=0;i--){
    const plan=solve(history[i]);
    if(plan)return {back:history.length-1-i,id:plan[0]};
  }
  return null;
}
function label(id){
  if(id.startsWith('send'))return teams[id[5]]+'采'+ores[id[4]];
  if(id.startsWith('renew'))return ores[id[5]]+'续期';
  return ({wait:'前进 1 分',accept:'确认入库',reject:'退回回执'})[id];
}
const api={levels,teams,ores,lease,extension,code,start,busy,current,offline,validate,reasons,choices,advance,solve,assist,label};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.MineEngine=api;
})(globalThis);
