// The fight ledger and animation consume the very same sequence of turns.
(function(){
'use strict';
const names=['芽团','赤菇','火羽','铁卫','狮王'];
const stages=[
 {name:'晨风岭',loot:[1,2,3,4],foes:[[5,1],[10,2],[9,1],[13,2],[18,2]],
  target:[4,2,3,1],task:'战胜狮王 · 每 4 经验升一级',
  clue:'赤菇有 10 血。每刀 3 点要砍四次，每刀 5 点只要两次，能少挨两下。',
  tactic:'把 4 经验放到芽团身上。铁卫前累计拿到至少 8 经验，攻击就有 7 点。'},
 {name:'暮色坡',loot:[1,'heal',5,3],foes:[[6,1],[10,2],[15,3],[13,4],[14,3]],
  target:[5,3,'heal',1],task:'战胜狮王 · 鱼干回 5 血，最多 12',
  clue:'鱼干吃早了会溢出。等到铁卫倒下又太晚，它的每次反击都要扣掉 4 血。',
  tactic:'在前两场拿够 8 经验。火羽会让你只剩 3 血，正好吃鱼干。'},
 {name:'星火峰',loot:['heal',5,'rush',3],foes:[[6,1],[10,2],[15,5],[14,2],[21,3]],
  target:[5,'rush',3,'heal'],task:'战胜狮王 · 双击让下场首刀翻倍',
  clue:'火羽的反击比狮王更痛。它有 15 血，攻击 7 点也得砍三次。怎样把三刀变成两刀？',
  tactic:'带着 5 点攻击和双击去打火羽，首刀就能打掉 10 血。铁卫前升到 3 级，鱼干留到决战前。'}
];
const label=p=>p==='heal'?'鱼干':p==='rush'?'双击':'经验+'+p;
const level=xp=>1+Math.min(2,Math.floor(xp/4));
const attack=xp=>1+level(xp)*2;
function swap(plan,a,b){
 if(![a,b].every(k=>Number.isInteger(k)&&k>=0&&k<plan.length))throw Error('无效的奖励格');
 const next=plan.slice();
 [next[a],next[b]]=[next[b],next[a]];
 return next;
}
function run(i,plan){
 const stage=stages[i];
 if(!stage||!Array.isArray(plan)||plan.length!==4||!stage.loot.every(p=>plan.includes(p)))throw Error('奖励不符');
 let hp=12,xp=0,ms=0,bonus=false;
 const rows=[],frames=[];
 for(const [j,[life,damage]] of stage.foes.entries()){
  let foe=life;
  const prize=plan[j],power=attack(xp);
  const row={j,life,damage,prize,power,start:hp,xp,bonus,hits:0,counters:0,heal:0};
  const frame=(type,duration,value=0)=>{
   frames.push({j,hp,xp,type,ms,duration,foe,value});ms+=duration;
  };
  frame('walk',460);
  while(hp>0&&foe>0){
   const hit=bonus?2*power:power;
   bonus=false;
   row.hits++;
   foe=Math.max(0,foe-hit);
   frame('strike',250,hit);
   if(foe>0){
    row.counters++;
    hp=Math.max(0,hp-damage);
    frame('counter',270,damage);
   }
  }
  if(!hp)frame('fall',360);
  else if(j===4)frame('crown',540);
  else{
   if(prize==='heal'){row.heal=Math.min(5,12-hp);hp+=row.heal}
   else if(prize==='rush')bonus=true;
   else xp+=prize;
   frame('loot',480,prize==='heal'?row.heal:prize);
  }
  rows.push({...row,hp,after:xp,foe});
  if(!hp)break;
 }
 return {i,plan:plan.slice(),rows,frames,ms,hp,xp,won:hp>0,last:rows.at(-1)};
}
function result(r){
 return r.won?'击败狮王 · 余 '+r.hp+' 血':'止步'+names[r.last.j]+' · 敌余 '+r.last.foe+' 血';
}
const api={names,stages,swap,run,label,attack,level,result};
if(typeof module==='object'&&module.exports)module.exports=api;
else window.GrowthEngine=api;
})();