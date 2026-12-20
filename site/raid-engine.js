// Every slot is an arrival batch. Workers in the same batch read the same HP.
// Permutations keep these batch sizes fixed and rearrange labelled deliveries.
(function(root){
'use strict';
const hp=120,teams=['赤枫','青叶','星海'];
const cards=[
  ['串行扣血','三个区只报伤害。按到达顺序，用最新血量逐笔扣减。'],
  ['全服去重','同一场编号相同的招式只收一次，不区分来自哪个区。'],
  ['分区去重','用场次、区服、招式编号一起识别重发。'],
  ['拦截旧场','丢弃不属于本场首领的伤害。'],
  ['实扣计分','贡献只记真正扣掉的血量，溢出部分不计分。']
];
const hit=(zone,id,damage,old=false)=>({zone,id,damage,old});
const waves=[
  {name:'回跳的血条',goal:'四招共 120 点，为什么打完还剩血？',budget:1,
    batches:[2,2],packets:[hit(0,1,36),hit(1,1,24),hit(2,1,32),hit(0,2,28)]},
  {name:'谁抢了尾刀',goal:'赤枫没收到回执，重发了一招。谁才该拿到尾刀？',budget:1,
    batches:[1,1,1,1,1],packets:[hit(0,1,32),hit(1,1,24),hit(0,1,32),hit(2,1,32),hit(1,2,32)]},
  {name:'迟到的冰箭',goal:'上场的冰箭刚刚到，贡献榜又比血量多了几十分。',budget:2,
    batches:[1,1,1,1],packets:[hit(2,3,45,true),hit(1,1,31),hit(2,1,42),hit(0,1,85)]},
  {name:'极夜总攻',goal:'三服同时围攻。换任意到达顺序，谁打掉最后一点血，谁拿尾刀。',budget:4,
    batches:[2,2,2],packets:[hit(0,1,26),hit(1,1,35),hit(1,1,35),hit(2,2,55,true),hit(2,1,30),hit(0,2,61)]}
];
const count=mask=>cards.reduce((n,_,i)=>n+((mask>>i)&1),0);
function toggle(level,mask,i){
  let next=mask^(1<<i);
  if(i===1)next&=~4;
  if(i===2)next&=~2;
  return count(next)>waves[level].budget?mask:next;
}
function permutations(a){
  if(a.length===1)return [a];
  return a.flatMap((n,i)=>permutations(a.filter((_,j)=>j!==i)).map(rest=>[n,...rest]));
}
const orders=waves.map(w=>permutations(w.packets.map((_,i)=>i)));
const key=p=>[p.old,p.zone,p.id].join('-');
const empty=()=>({hp,points:[0,0,0],kills:[]});
// Independent ledger for an ordered stream. A repeated delivery of the same
// attack has the same payload. Per-shard action numbers start again at 1.
function ledger(stream){
  const seen=new Set(),state=empty();
  return stream.map(p=>{
    if(!p.old&&!seen.has(key(p))&&state.hp>0){
      seen.add(key(p));
      const loss=Math.min(state.hp,p.damage);
      state.points[p.zone]+=loss;state.hp-=loss;
      if(!state.hp)state.kills.push(p.zone);
    }
    return {...state,points:state.points.slice(),kills:state.kills.slice()};
  });
}
function play(level,mask,order=orders[level][0]){
  const w=waves[level],stream=order.map(i=>w.packets[i]),expected=ledger(stream);
  const seen=new Set(),frames=[empty()];
  let index=0,first=0;
  for(const [batch,size] of w.batches.entries()){
    const snapshot=frames.at(-1).hp;
    for(let i=0;i<size;i++){
      const p=stream[index],prev=frames.at(-1),read=mask&1?prev.hp:snapshot;
      const {zone,id,damage,old}=p,identity=mask&2?[old,id].join('-'):key(p);
      const f={hp:prev.hp,points:[...prev.points],kills:[...prev.kills],
        p,batch,read,before:prev.hp,expected:expected[index],credit:0,skip:''};
      if(old&&(mask&8))f.skip='已拦截上场的攻击';
      else if((mask&6)&&seen.has(identity))f.skip='已判为重复';
      else if(!read)f.skip='首领已倒下';
      else{
        seen.add(identity);
        f.hp=Math.max(0,read-damage);
        f.credit=mask&16?Math.min(damage,read):damage;
        f.points[zone]+=f.credit;
        if(!f.hp)f.kills.push(zone);
      }
      const e=f.expected;
      f.ok=f.hp===e.hp&&f.points.every((v,j)=>v===e.points[j])&&f.kills.join()===e.kills.join();
      index++;if(!first&&!f.ok)first=index;frames.push(f);
    }
  }
  return {frames,first,ok:!first};
}
function audit(level,mask){
  let passed=0,bad=null;
  for(const order of orders[level]){
    if(play(level,mask,order).ok)passed++;
    else if(!bad)bad=order;
  }
  return {passed,bad,total:orders[level].length};
}
const api={hp,teams,cards,waves,count,toggle,orders,play,audit};
if(typeof module==='object'&&module.exports)module.exports=api;
else root.Raid=api;
})(globalThis);
