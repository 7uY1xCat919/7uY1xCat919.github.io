(function(root){
'use strict';
// One bit per stall. Each night is independent of the editing order.
const stalls=[
 {name:'捞鱼',cost:2,energy:1},
 {name:'击鼓',cost:3,energy:2},
 {name:'放灯',cost:3,energy:2}
];
const groups=[
 {name:'橘队',size:4,likes:[0,1]},
 {name:'蓝队',size:3,likes:[1,2]},
 {name:'雪队',size:2,likes:[2,0]}
];
const levels=[
 {name:'错开开幕夜',goal:'三夜共 19 人次',budget:7,plan:[3,1,0],sample:[1,1,2],
  brief:'每队一夜只玩一摊。把首夜一摊移到末夜。',
  clue:'橘队最爱捞鱼，撞上击鼓就会错过鼓点。末夜有四只橘猫和三只蓝猫想击鼓。',
  why:'前两夜捞鱼各有 6 只。末夜单开击鼓，橘队也能来，凑齐 19 人次。'},
 {name:'给蓝队喘口气',goal:'每队玩过两种摊位',budget:8,plan:[2,4,1],sample:[2,1,4],
  brief:'鼓、灯各耗 2 力。每夜结束只回 1 力。',
  clue:'蓝队想击鼓也想放灯。中间留一夜给另外两队，蓝队就能存够体力。',
  why:'蓝队首夜击鼓后体力归零，第二夜休息，到末夜正好有 2 力放灯。'},
 {name:'压轴大合演',goal:'三摊都接客 · 20 人次',budget:10,plan:[3,4,1],sample:[1,4,3],away:[1,0],
  brief:'橘队次夜外出。让蓝队留足体力，接连两夜出场。',
  clue:'蓝队要在次夜和末夜各花 2 力，首夜先休息，次夜才能攒到 3 力。让橘队在末夜有鱼可捞。',
  why:'首夜蓝队休息，次夜和雪队一起放灯。末夜橘、雪捞鱼，蓝队击鼓，9 只全来。'}
];
const active=(mask,k)=>!!(mask&(1<<k));
const names=mask=>stalls.filter((_,k)=>active(mask,k)).map(x=>x.name).join('＋')||'休市';
function simulate(level,plan){
 const rule=levels[level];
 if(!rule||!Array.isArray(plan)||plan.length!==3||!Array.from(plan).every(n=>Number.isInteger(n)&&n>=0&&n<8))throw Error('无效排期');
 const energy=[2,2,2],seen=[0,0,0],attended=[0,0,0];
 let total=0,cost=0;
 const days=plan.map((mask,d)=>{
  const visits=[0,0,0];
  let count=0;
  stalls.forEach((st,k)=>{if(active(mask,k))cost+=st.cost});
  const teams=groups.map((g,i)=>{
   const before=Math.min(3,energy[i]+Number(d>0));
   const choices=g.likes.filter(k=>active(mask,k));
   const away=rule.away?.[0]===d&&rule.away[1]===i;
   const options=choices.filter(k=>stalls[k].energy<=before);
   const pick=away||!options.length?-1:options[0];
   energy[i]=before;
   let reason='';
   if(pick!==-1){
    energy[i]-=stalls[pick].energy;
    visits[pick]+=g.size;attended[pick]+=g.size;
    count+=g.size;seen[i]|=1<<pick;
    if(options.length>1)reason='撞期，错过'+stalls[options[1]].name;
    else if(pick!==choices[0])reason='体力不足，改玩次选';
   }else reason=away?'外出':choices.length?'缺体力':mask?'想玩的没开':'休市';
   return {before,after:energy[i],pick,reason};
  });
  total+=count;
  return {mask,teams,count,visits,total};
 });
 const both=seen.filter(mask=>(mask&(mask-1))!==0).length;
 const kinds=attended.filter(Boolean).length;
 const won=cost<=rule.budget&&[total>=19,both===3,total>=20&&kinds===3][level];
 return {level,plan:plan.slice(),days,total,cost,both,kinds,won,seen,attended};
}
function change(level,plan,d,k){
 if(![d,k].every(x=>Number.isInteger(x)&&x>=0&&x<3))throw Error('无效位置');
 const next=plan.slice();next[d]^=1<<k;
 const cost=simulate(level,next).cost,over=cost-levels[level].budget;
 return over>0?{over,plan}:{over:0,plan:next};
}
function result(r){
 return r.total+' 人次 · '+(r.level===1?r.both+' 队集齐':r.kinds+' 摊接客');
}
function explain(r){
 const rule=levels[r.level];
 if(r.cost>rule.budget)return '礼券超出预算。';
 if(r.won){
  const [a,b,c]=r.days.map(n=>n.count);
  return [
   '两夜捞鱼各来 6 只。击鼓单开，橘队也来，共 7 只。',
   r.days[0].teams[1].pick<0?'蓝队首夜休息，次夜有 3 力，连玩两夜。':'蓝队次夜休息，末夜恢复到 2 力，赶上最后一摊。',
   '三夜各来 '+a+'、'+b+'、'+c+' 只。末夜橘、雪捞鱼，蓝队击鼓。'
  ][r.level];
 }
 if(r.level===1){
  const i=r.seen.findIndex(mask=>!(mask&(mask-1)));
  const missed=groups[i].likes.find(k=>!active(r.seen[i],k));
  return groups[i].name+'没玩到'+stalls[missed].name+'。'+(r.days.some(day=>day.teams[i].reason==='缺体力')?'耗力的两摊之间留一夜休息。':'检查喜欢的两摊是否开了、是否错开。');
 }
 if(r.level===2&&r.kinds<3)return stalls[r.attended.indexOf(0)].name+'还没接客。让喜欢它的猫留够体力。';
 const gap=(r.level===2?20:19)-r.total;
 const rest=r.days.findIndex(day=>!day.mask);
 if(rest>=0)return '差 '+gap+' 人次。第 '+(rest+1)+' 夜休市了，把别夜的摊位移过来。';
 const tired=r.days.findIndex(day=>day.teams.some(t=>t.reason==='缺体力'));
 if(tired>=0)return '差 '+gap+' 人次。第 '+(tired+1)+' 夜'+groups[r.days[tired].teams.findIndex(t=>t.reason==='缺体力')].name+'体力不足。';
 return '差 '+gap+' 人次。'+rule.brief;
}
const api={stalls,groups,levels,simulate,change,active,names,result,explain};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.Festival=api;
})(globalThis);
