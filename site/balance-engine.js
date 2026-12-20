(function(){
'use strict';
// Plans are [first turn, interval]. The turn clock and random rolls don't
// depend on how many skills were fired, even if a patch ends a fight early.
const roles=[
 {name:'刀客',move:'连斩',bonus:13},
 {name:'铁卫',move:'盾击',bonus:4},
 {name:'星巫',move:'星火',bonus:13}
];
const stages=[
 {name:'放慢连斩',base:[[1,2],[2,3],[1,3]],edit:[0],pairs:[[0,1]],range:[45,55],
  brief:'刀客赢得太多。拉开两次连斩的间隔，给铁卫留个机会。',
  hints:['刀客每两回合就能多打 13 点，铁卫却要三回合才能再举盾。','保留第 1 回合的连斩，把第二招往后挪一格。','刀客点 1 和 4，冷却 3 回合。点「试打 100 局」。']},
 {name:'错峰举盾',base:[[1,3],[1,3],[1,3]],edit:[1],pairs:[[1,0],[1,2]],range:[45,55],
  brief:'铁卫能挡连斩，却怕星火穿盾。两场都要接近五五开。',
  hints:['星火能穿盾。去看铁卫对星巫的第 1 回合，盾只挡 4 点。','保持三回合一次，把盾留给普攻。代价是也会错开连斩。','铁卫点 2 和 5，冷却 3 回合。点「试打 200 局」。']},
 {name:'三角克制',base:[[1,3],[2,3],[1,3]],edit:[0,1,2],pairs:[[1,0],[2,1],[0,2]],range:[55,70],
  brief:'铁卫克刀客，星巫克铁卫，刀客克星巫。让每组左方小胜。',
  hints:['同回合放招，铁卫能挡连斩，星火能穿盾，连斩能打断星火。','试着让三只猫同回合放招。间隔越长，克制触发的次数通常越少。','三行都点 1 和 5，每四回合一起放招。点「试打 300 局」。']}
];
function rolls(seed){
 let x=Math.imul(seed+31,2654435769)>>>0;
 function draw(n){x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)%n}
 return {hp:[82+draw(37),82+draw(37)],
  rounds:Array.from({length:16},()=>[8+draw(8),8+draw(8),draw(2)])};
}
// Fifty fights, each with a second leg swapping HP, initiative and damage dice.
const samples=Array.from({length:50},(_,i)=>rolls(i));
const ready=([first,cd],round)=>round>=first&&(round-first)%cd===0;
const valid=p=>Array.isArray(p)&&p.length===2&&[1,2].includes(p[0])&&[2,3,4,5].includes(p[1]);
function check(level,plan){
 const s=stages[level];
 if(!s||!Array.isArray(plan)||plan.length!==roles.length)throw Error('排招表不完整');
 for(let i=0;i<3;i++){
  if(!valid(plan[i])||(!s.edit.includes(i)&&plan[i].some((v,k)=>v!==s.base[i][k])))throw Error('招式不可用');
 }
 return s;
}
function place(level,plan,who,round){
 const s=check(level,plan);
 if(!s.edit.includes(who)||!Number.isInteger(round)||round<1||round>7)throw Error('不能移动');
 const [first,cd]=plan[who],next=round<3?[round,cd]:[first,round-first];
 if(!valid(next))throw Error('冷却须为 2 至 5 回合');
 return plan.map((p,i)=>i===who?next:p.slice());
}
function hit(a,b,roll,x,y){
 let power=roll+(x?roles[a].bonus:0);
 if(b===1&&y)power-=a===2&&x?4:12;
 if(b===0&&y&&a===2&&x)power-=6;
 return Math.max(1,power);
}
function fight(plan,pair,i,log){
 const {hp,rounds}=samples[i>>1],m=i%2,[a,b]=pair;
 let left=hp[m],right=hp[1-m];
 for(let r=1;r<=rounds.length;r++){
  const v=rounds[r-1],x=ready(plan[a],r),y=ready(plan[b],r),first=v[2]^m;
  const out=hit(a,b,v[m],x,y),back=hit(b,a,v[1-m],y,x);
  // Both skills take effect at the start of the turn. A knockout cancels
  // only the slower attack; the slower cat's guard still applied.
  const loss=first||right>out?Math.min(left,back):0;
  const taken=!first||left>back?Math.min(right,out):0;
  left-=loss;right-=taken;
  if(log)log.push({r,skills:[x,y],first,damage:[taken,loss],hp:[left,right]});
  if(!left||!right)return left>0;
 }
 throw Error('回合超限');
}
function replay(level,plan,pair,index){
 const s=check(level,plan);
 if(!Number.isInteger(index)||index<0||index>=100||!s.pairs[pair])throw Error('没有该对局');
 const rounds=[],fighters=s.pairs[pair],leftWon=fight(plan,fighters,index,rounds);
 const max=samples[index>>1].hp.slice();if(index%2)max.reverse();
 return {fighters,rounds,max,winner:leftWon?0:1};
}
function test(level,plan){
 const s=check(level,plan),[lo,hi]=s.range;
 const stats=s.pairs.map(pair=>{
  const wins=Array.from({length:100},(_,i)=>fight(plan,pair,i));
  const rate=wins.filter(Boolean).length;
  return {wins,rate,ok:rate>=lo&&rate<=hi};
 });
 return {stats,pass:stats.every(r=>r.ok)};
}
const api={roles,stages,ready,place,replay,test};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else window.Balance=api;
})();
