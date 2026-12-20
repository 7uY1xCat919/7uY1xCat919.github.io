// Each number is one batch of concurrent requests for the same cache key.
// Cache fills land after the batch, never halfway through the misses.
(function(root) {
'use strict';
const foods=['饭团','拉面','布丁'], limit=3;
const menus=[
  {name:'午市开张',goal:'冷台的同款订单可以合成一锅。',start:[0,2,1],waves:[[6,2,1],[2,3,5],[4,7,3]]},
  {name:'甜品预订',goal:'下一轮有两道热门菜，趁空台时先预热一道。',start:[0,2,0],waves:[[0,4,0],[6,2,6],[2,5,4],[7,3,1]]},
  {name:'同时到期',goal:'两张餐台快一起过期了，先给一道菜延长一轮。',start:[1,1,0],waves:[[2,3,2],[7,6,4],[2,3,4],[4,5,7]]},
  {name:'深夜大排档',goal:'预热、错峰和合单都用上，守住七波夜宵。',start:[1,1,0],waves:[[3,2,0],[6,6,0],[4,2,2],[7,6,2],[0,0,4],[7,0,7],[6,7,7]]}
];
const initial=id=>({id,turn:0,ttl:menus[id].start.slice()});
function action(state,i) {
  const count=menus[state.id].waves[state.turn]?.[i];
  if(count===undefined)return '';
  if(state.ttl[i])return state.ttl[i]===1?'错峰':'';
  return count===0?'预热':count>1?'合单':'';
}
function choices(state) {
  return [-1,...foods.map((_,i)=>i).filter(i=>action(state,i))];
}
function cook(state,pick=-1) {
  const {id,turn,ttl}=state,menu=menus[id],orders=menu.waves[turn];
  if(!orders||!choices(state).includes(pick))throw Error('没有这样的操作');
  const method=pick<0?'':action(state,pick);
  const pots=orders.map((n,i)=>ttl[i]?0:i===pick?1:n);
  const total=ns=>ns.reduce((sum,n)=>sum+n,0);
  const load=total(pots),raw=total(orders),hot=total(orders.map((n,i)=>ttl[i]?n:0));
  const lost=load>limit,won=!lost&&turn===menu.waves.length-1;
  // Overflow aborts the wave. No partial write is committed.
  const next=lost?null:{id,turn:turn+1,ttl:ttl.map((left,i)=>
    left?left-1+Number(i===pick):pots[i]?2:0)};
  return {state,pick,method,orders,pots,load,raw,hot,lost,won,next};
}
// Route hints minimize interventions first, then peak-independent total work.
const memo=new Map();
function best(state) {
  const key=[state.id,state.turn,...state.ttl].join('/');
  if(memo.has(key))return memo.get(key);
  let answer=null;
  for(const pick of choices(state)){
    const result=cook(state,pick);
    if(result.lost)continue;
    const tail=result.won?{cost:0,steps:[]}:best(result.next);
    if(!tail)continue;
    const cost=tail.cost+result.load+(pick<0?0:100);
    if(!answer||cost<answer.cost)answer={cost,steps:[pick,...tail.steps]};
  }
  memo.set(key,answer);
  return answer;
}
root.Pantry={foods,limit,menus,initial,action,choices,cook,best};
})(globalThis);
