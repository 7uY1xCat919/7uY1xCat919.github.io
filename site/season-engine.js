// All times are seconds relative to 22:00. A report includes the authoritative
// finish time and the time it reached the collector. Neither uses wall time.
(function(root){
'use strict';
const players=[
  {name:'阿橘',id:17},{name:'雪团',id:9},{name:'豆豆',id:26},{name:'小栗',id:12}
];
const amounts=[100,60,30],medals=['金','银','铜'];
const report=(id,who,points,end,arrival)=>({id,who,points,end,arrival});
const nights=[
  {title:'同分的冠军',base:[92,91,86,81],reports:[
    report('A1',1,9,-4,-3),report('A2',0,8,-6,2)
  ],mail:['ok','ok','ok']},
  {title:'压哨的逆转',base:[97,94,83,80],reports:[
    report('B1',1,5,-5,-1),report('B2',3,25,0,1),
    report('B3',2,18,-4,5),report('B3',2,18,-4,8)
  ],mail:['missing','ok','ok']},
  {title:'失踪的奖箱',base:[95,84,91,89],reports:[
    report('C1',3,11,-6,-4),report('C2',2,9,-6,2),
    report('C3',0,7,1,3),report('C4',1,18,-2,11)
  ],mail:['ack','missing','ok']},
  {title:'最后十秒',base:[91,83,93,94],reports:[
    report('D1',1,7,-8,-6),report('D2',0,11,-3,-1),
    report('D3',2,14,0,1),report('D4',3,8,-4,3),
    report('D1',1,7,-8,4),report('D5',1,12,-3,10),
    report('D6',2,16,-1,12)
  ],mail:['missing','ok','ack']}
];
const clock=t=>t<0?'21:59:'+String(60+t).padStart(2,'0'):'22:00:'+String(t).padStart(2,'0');
function reason(w,i){
  const r=w.reports[i];
  if(r.end>=0)return '这场比赛到 '+clock(r.end)+' 才结束，已不属于本季。';
  if(r.arrival>10)return '战报在 '+clock(r.arrival)+' 才送到，超过了 10 秒的收单期。';
  if(w.reports.slice(0,i).some(a=>a.id===r.id))return '同一场 '+r.id+' 已经送过一次，重发不能再加分。';
  return '';
}
function init(level=0){
  return {level,phase:'report',picks:[],waited:false,chosen:[],frozen:null,
    deliveries:[],faults:[],looked:false,log:[],waste:0,error:null};
}
function totals(level,picks){
  const w=nights[level],rows=w.base.map((score,who)=>({who,score,last:-60}));
  picks.forEach((include,i)=>{
    if(!include)return;
    const r=w.reports[i],a=rows[r.who];a.score+=r.points;a.last=Math.max(a.last,r.end);
  });
  return rows;
}
const compare=(a,b)=>b.score-a.score||a.last-b.last||players[a.who].id-players[b.who].id;
function expected(level){
  const w=nights[level];
  return totals(level,w.reports.map((_,i)=>!reason(w,i))).sort(compare);
}
function standings(s){
  if(s.frozen)return s.frozen;
  const priority=who=>s.chosen.includes(who)?s.chosen.indexOf(who):4+who;
  return totals(s.level,s.picks).sort((a,b)=>b.score-a.score||priority(a.who)-priority(b.who));
}
// Resolve successive positions, including a three-way tie. An already
// selected player never competes for the next slot.
function tie(s){
  const rows=standings(s).filter(a=>!s.chosen.includes(a.who));
  const first=rows.find((a,i)=>a.score===rows[i+1]?.score);
  return first?rows.filter(a=>a.score===first.score):[];
}
function resume(s){
  const w=nights[s.level],r=w.reports[s.picks.length];
  s.phase=!s.waited&&r?.arrival>=0?'wait':r?'report':tie(s).length?'tie':'lock';
}
function label(s,rank){
  return 'S'+(s.level+1)+'-'+players[s.frozen[rank].who].id;
}
function fail(s,title,why,rewind){
  s.phase='error';s.error={title,why,rewind};
}
function frozenError(s){
  const w=nights[s.level];
  for(let i=0;i<w.reports.length;i++){
    const r=w.reports[i],why=reason(w,i);
    if(s.picks[i]!==!why)return {
      title:r.id+' · '+players[r.who].name+(why?' 多记了 ':' 漏记了 ')+r.points+' 分',
      why:why||'完赛 '+clock(r.end)+'，送达 '+clock(r.arrival)+'，两项都满足本季规则。',
      rewind:'report:'+i
    };
  }
  const target=expected(s.level);
  for(let i=0;i<target.length;i++){
    const a=target[i],b=s.frozen[i];
    if(a.who===b.who)continue;
    const who=players[a.who],other=players[b.who];
    return {title:'第 '+(i+1)+' 名应是'+who.name,
      why:a.last===b.last?'两人在同一秒达到 '+a.score+' 分，按选手编号从小到大排。'+who.id+' 小于 '+other.id+'。':
        who.name+'在 '+clock(a.last)+' 达到 '+a.score+' 分，比'+other.name+'的 '+clock(b.last)+' 早。',
      rewind:'tie'};
  }
  return null;
}
function deliver(s,rank,id){
  if(s.deliveries.some(d=>d.id===id))return false;
  s.deliveries.push({id,who:s.frozen[rank].who,amount:amounts[rank]});
  return true;
}
function balance(s,who){
  return s.deliveries.filter(d=>d.who===who).reduce((n,d)=>n+d.amount,0);
}
function settle(s){
  for(const [i,a] of s.frozen.entries()){
    const got=balance(s,a.who),owed=amounts[i]||0;
    if(got!==owed){
      fail(s,players[a.who].name+(got>owed?' 收到了两份奖励':' 没有收到奖励'),
        got>owed?'新旧单号分别入账，共 '+got+' 枚。用原单号重试，背包可以认出同一笔奖励。':
        '只补了回执。背包里还没有这笔 '+owed+' 枚的奖励。','mail:'+i);
      return;
    }
  }
  s.phase='win';
}
function seal(s){
  s.frozen=standings(s).map(a=>({...a}));
  const error=frozenError(s);
  if(error){s.phase='error';s.error=error;return}
  sendBatch(s,nights[s.level].mail);
}
function sendBatch(s,mail){
  mail.forEach((status,i)=>{
    if(status!=='missing')deliver(s,i,label(s,i));
    if(status!=='ok')s.faults.push(i);
  });
  if(s.faults.length)s.phase='mail';else settle(s);
}
function actions(s){
  switch(s.phase){
    case 'report':return ['include','reject'];
    case 'wait':return ['close','collect'];
    case 'tie':return tie(s).map(a=>'pick:'+a.who);
    case 'lock':return ['seal'];
    case 'mail':return [...(s.looked?[]:['lookup']),'ack','retry','new'];
    default:return [];
  }
}
function step(before,action){
  if(!actions(before).includes(action))return before;
  const s={...before};
  if(before.phase==='report'){
    s.picks=[...s.picks,action==='include'];resume(s);
  }else if(before.phase==='wait'){
    if(action==='close'){
      s.frozen=standings(s);
      const w=nights[s.level],r=w.reports.find((a,i)=>a.arrival>=0&&!reason(w,i));
      fail(s,'封榜太早了',players[r.who].name+'在 '+clock(r.end)+' 完赛的 '+r.id+' 要到 '+clock(r.arrival)+' 才送达。收单窗口还没关闭。','wait');
    }else{s.waited=true;resume(s)}
  }else if(before.phase==='tie'){
    s.chosen=[...s.chosen,Number(action.slice(5))];resume(s);
  }else if(before.phase==='lock'){
    s.deliveries=[];s.faults=[];seal(s);
  }else if(before.phase==='mail'){
    if(action==='lookup'){s.looked=true;return s}
    const i=s.faults[0],id=label(s,i);
    s.deliveries=[...s.deliveries];
    const existed=s.deliveries.some(d=>d.id===id);
    // A replacement creates a second request. A timed-out original may
    // still arrive. For a retry both attempts carry the same stable ID.
    if(action==='new'){deliver(s,i,id+'-B');deliver(s,i,id)}
    if(action==='retry'){
      if(!deliver(s,i,id))s.waste++;
      deliver(s,i,id);
    }
    s.log=[...s.log,{rank:i,action,existed}];
    s.faults=s.faults.slice(1);s.looked=false;
    if(!s.faults.length)settle(s);
  }
  return s;
}
function marker(s){
  return s.phase==='report'?'report:'+s.picks.length:s.phase==='mail'?'mail:'+s.faults[0]:s.phase;
}
function replay(level,history){
  let s=init(level);
  for(const a of history){const n=step(s,a);if(n===s)return null;s=n}
  return s;
}
// Each of the three recipients can succeed, lose its acknowledgement, or
// lack a wallet entry. Run the same dispatch and recovery logic on a clean
// copy of the locked standings. These trials never touch the player's wallet.
const cases=[];
for(const a of ['ok','ack','missing'])for(const b of ['ok','ack','missing'])
  for(const c of ['ok','ack','missing'])cases.push([a,b,c]);
function exercise(win,policy){
  if(win.phase!=='win'||!['ack','new','retry','inspect'].includes(policy))return null;
  let pass=0,over=0,under=0,checks=0,resends=0;
  const trials=cases.map(mail=>{
    let test={...init(win.level),frozen:win.frozen};
    sendBatch(test,mail);
    while(test.phase==='mail'){
      const a=test.frozen[test.faults[0]];
      let move=policy;
      if(policy==='inspect'){
        checks++;
        test=step(test,'lookup');
        move=balance(test,a.who)?'ack':'retry';
      }
      if(move!=='ack')resends++;
      test=step(test,move);
    }
    const paid=test.frozen.slice(0,3).map(a=>balance(test,a.who));
    paid.forEach((n,i)=>{
      if(n>amounts[i])over+=n-amounts[i];
      else if(n<amounts[i])under+=amounts[i]-n;
    });
    const ok=test.phase==='win';
    if(ok)pass++;
    return {mail,paid,ok};
  });
  return {pass,over,under,checks,resends,trials};
}
const api={exercise,players,nights,amounts,medals,clock,init,standings,tie,actions,step,marker,replay,balance,label,expected};
if(typeof module==='object'&&module.exports)module.exports=api;
else root.Season=api;
})(globalThis);
