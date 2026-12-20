(function(root){
'use strict';
// One week of fish trading. Transfers between residents never leave circulation.
const weeks=[
 {name:'鱼堆成山',cash:72,stock:[6,7,6,7,8,6,7],events:[0,0,0,0,0,0,0],target:41,cap:144,
  task:'卖出至少 41 条鱼 · 周末最多 144 币',
  clue:'猫猫没钱买鱼。开头先发赏金，等需求接近到货量再停。发得太多，周末就得回收。'},
 {name:'庆典红包',cash:144,stock:[6,6,7,6,7,6,6],events:[12,12,12,12,0,0,0],target:39,power:4,
  task:'卖满 39 条 · 每晚 20 币能买至少 4 条鱼',
  clue:'前四天每天多发 12 币，抢购会抬高明日牌价。先卖烟花回收猫币，让每晚牌价都不超过 5。'},
 {name:'风暴断航',cash:120,stock:[7,8,3,4,9,10,6],events:[0,12,24,12,-24,-24,-12],target:45,power:4,min:96,cap:144,boats:2,
  task:'卖满 45 条 · 每晚鱼价 ≤5 · 周末 96~144 币',
  clue:'周三、周四缺鱼，周五开始修港收币。冷藏船能补当天的鱼，也能留到周末冲销量。先看哪天的需求超出到货最多。'}
];
const orders=[
 {name:'发赏金',note:'投放 24 币',cash:24,short:'发'},
 {name:'照常',note:'不干预',cash:0,short:'常'},
 {name:'卖烟花',note:'回收 24 币',cash:-24,short:'收'},
 {name:'派船',note:'补 3 条鱼',cash:0,short:'船'}
];
const days=['一','二','三','四','五','六','日'];
function start(level){
 const week=weeks[level];
 if(!week||!Number.isInteger(level))throw Error('无此关卡');
 return {level,cash:week.cash,price:5,boats:week.boats||0,sold:0,peak:0,book:[]};
}
function morning(s){
 const week=weeks[s.level],day=s.book.length;
 if(day===7)return null;
 const event=Math.max(-s.cash,week.events[day]);
 return {day,event,arrivals:week.stock[day],cash:s.cash+event};
}
function available(s,order){
 const m=morning(s);
 return !!m&&Number.isInteger(order)&&!!orders[order]&&m.cash+orders[order].cash>=0&&(order!==3||s.boats>0);
}
function quote(s,order){
 if(!available(s,order))throw Error('今天无法执行此操作');
 const {day,event,arrivals}=morning(s),delta=orders[order].cash;
 const supply=arrivals+(order===3?3:0),cash=s.cash+event+delta;
 const budget=Math.floor(cash/4),price=s.price,demand=Math.floor(budget/price);
 const sold=Math.min(demand,supply),amount=sold*price;
 const close=Math.max(2,Math.min(9,price+(demand>supply?1:supply-demand>=2?-1:0)));
 return {day,event,arrivals,order,open:s.cash,delta,cash,budget,supply,demand,sold,amount,price,close,power:Math.floor(20/close)};
}
function settle(s,order){
 const r=quote(s,order);
 return {level:s.level,cash:r.cash,price:r.close,boats:s.boats-Number(order===3),
  sold:s.sold+r.sold,peak:Math.max(s.peak,r.close),book:[...s.book,r]};
}
function problems(s){
 const w=weeks[s.level],bad=s.book.find(r=>r.power<w.power),out=[];
 if(bad)out.push('周'+days[bad.day]+'晚鱼价涨到 '+bad.close+'，20 币只够 '+bad.power+' 条');
 if(s.sold<w.target)out.push('少卖 '+(w.target-s.sold)+' 条鱼');
 if(s.cash>w.cap)out.push('多留 '+(s.cash-w.cap)+' 币');
 if(s.cash<w.min)out.push('还差 '+(w.min-s.cash)+' 币');
 return out;
}
const win=s=>s.book.length===7&&!problems(s).length;
function replay(level,route){
 return route.reduce(settle,start(level));
}
// A forecast holds the weather and event calendar fixed. Unplanned days use order 1.
function forecast(s,order=1){
 if(s.book.length<7)s=settle(s,order);
 while(s.book.length<7)s=settle(s,1);
 return s;
}
// Find a winning continuation, preferring fewer interventions when sales tie.
function hint(s){
 const w=weeks[s.level];
 let best,undo=0;
 function search(x,cost){
  if(w.power&&x.peak>5)return;
  if(x.book.length===7){
   if(win(x)&&(!best||x.sold>best.sold||x.sold===best.sold&&cost<best.cost))best={sold:x.sold,cost,book:x.book};
   return;
  }
  for(const a of [1,0,2,3])if(available(x,a))search(settle(x,a),cost+Number(a!==1));
 }
 while(true){
  search(replay(s.level,s.book.slice(0,s.book.length-undo).map(r=>r.order)),0);
  if(best)break;
  if(++undo>s.book.length)throw Error('本周无解');
 }
 return {clue:w.clue,undo,route:best.book.map(r=>r.order),sold:best.sold};
}
const api={weeks,orders,days,start,morning,available,quote,settle,replay,forecast,problems,win,hint};
if(typeof module==='object'&&module.exports)module.exports=api;
else root.Economy=api;
})(globalThis);
