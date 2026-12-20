(function(root){
'use strict';
const names=['阿橘','小雪'],cut=1000;
const bid=(who,amount,sent,at,key)=>({who,amount,sent,at,key});
const lots=[
 {name:'迟到的高价',item:'星河鱼',note:'发得早也可能迟到。到达时间必须小于 1000 毫秒。',opening:50,
  bids:[bid(0,72,880,1010,'A'),bid(1,65,910,960,'B')]},
 {name:'同价争夺',item:'月影冠',note:'同价只认先到的一单。新出价要高于当前价。',opening:55,
  bids:[bid(1,86,850,992,'A'),bid(0,86,903,985,'B')]},
 {name:'回执去哪了',item:'珊瑚心',note:'同一单号只能记一次。拦下重发，再给落败者解冻。',opening:40,
  bids:[bid(0,60,804,860,'A'),bid(1,76,863,955,'B'),bid(0,60,897,929,'A')]},
 {name:'最后一毫秒',item:'夜光杯',note:'自己加价只补差额。每只猫各带了 100 金。',opening:60,
  bids:[bid(1,84,850,990,'A'),bid(0,75,870,960,'B'),bid(0,96,989,999,'C')]}
];
function start(level){
 return {level,phase:'read',picked:-1,records:[],held:[0,0],coins:[100,100],seller:0,winner:-1};
}
const pending=s=>lots[s.level].bids.map((_,i)=>i).filter(i=>!s.records.some(r=>r.i===i));
function next(s){
 const bids=lots[s.level].bids;
 return pending(s).sort((a,b)=>bids[a].at-bids[b].at||a-b)[0];
}
const price=s=>Math.max(lots[s.level].opening,...s.held);
function inspect(s){
 const l=lots[s.level],b=l.bids[s.picked],delta=b.amount-s.held[b.who];
 if(b.at>=cut)return {deny:'收件已到 '+b.at+' 毫秒，错过截止线。'};
 if(s.records.some(r=>l.bids[r.i].key===b.key))return {deny:'同一张 '+b.key+' 单已经登记，重发不再扣钱。'};
 if(b.amount<=price(s))return {deny:'出价没有超过 '+price(s)+' 金。相同价格由先到者领先。'};
 if(delta>s.coins[b.who])return {deny:'手里的钱不够补齐这次出价。'};
 return {delta};
}
function actions(s){
 if(s.phase==='read')return pending(s).map(i=>'bid'+i);
 if(s.phase==='decide')return ['hold','reject'];
 if(s.phase==='close')return ['pay0','pay1'];
 if(s.phase==='refund')return ['back0','back1'];
 return [];
}
function solution(s){
 if(s.phase==='read')return 'bid'+next(s);
 if(s.phase==='decide')return inspect(s).deny?'reject':'hold';
 if(s.phase==='close')return 'pay'+s.held.indexOf(Math.max(...s.held));
 if(s.phase==='refund')return 'back'+s.held.findIndex(x=>x>0);
 return null;
}
// Incorrect choices leave all balances intact. The UI can explain a rejection
// while retaining the previous legal state for retry and undo.
function act(s,id){
 if(!actions(s).includes(id))throw Error('无效的操作');
 const l=lots[s.level],ok=id===solution(s);
 const n={...s,held:s.held.slice(),coins:s.coins.slice(),records:s.records.slice()};
 if(s.phase==='read'){
  const i=Number(id.slice(3));
  if(!ok)return {error:'还有更早到达的单子，先找最小的到达时间。'};
  n.picked=i;n.phase='decide';
 }else if(s.phase==='decide'){
  const b=l.bids[s.picked],{deny,delta}=inspect(s);
  if(!ok)return {error:deny||'这笔报价及时、有效，退单会漏掉一次加价。'};
  if(!deny){
   n.held[b.who]+=delta;n.coins[b.who]-=delta;
  }
  n.records.push({i:s.picked,delta:deny?0:delta,deny:deny||''});
  n.phase=pending(n).length?'read':'close';n.picked=-1;
 }else if(s.phase==='close'){
  if(!ok)return {error:'落槌要看最高的有效出价。对照两位买家的冻结款。'};
  n.winner=Number(id.slice(3));n.seller=n.held[n.winner];n.held[n.winner]=0;
  n.phase=n.held.some(Boolean)?'refund':'win';
 }else if(s.phase==='refund'){
  if(!ok)return {error:'这笔钱已经付给卖家。只退还还在冻结的落败款。'};
  const i=Number(id.slice(4));
  n.coins[i]+=n.held[i];n.held[i]=0;n.phase='win';
 }
 return {state:n};
}
function hint(s){
 const key=solution(s);
 if(s.phase==='read'){
  const b=lots[s.level].bids[next(s)];
  return ['比较还没处理的单子。只看服务器的到达时间，先处理最早的那张。','点第 '+(next(s)+1)+' 张，'+names[b.who]+'的 '+b.key+' 单，'+b.at+' 毫秒到达。'];
 }
 if(s.phase==='decide'){
  const {deny,delta}=inspect(s);
  return ['先查是否迟到或重发，再看有没有超过当前价。已经冻结的部分不用再扣。',deny?'点「退单」。'+deny:'点「冻结 '+delta+' 金」。这张单有效。'];
 }
 if(s.phase==='close')return ['冻结最多的猫持有最高有效报价。','给'+names[Number(key.slice(3))]+'落槌。'];
 if(s.phase==='refund')return ['卖家已收款，落败的买家还有钱被冻结。','点'+names[Number(key.slice(4))]+'的解冻按钮。'];
 return [];
}
const api={names,lots,start,cut,next,price,act,actions,hint,solution,inspect};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.Auction=api;
})(globalThis);
