// Small local matchmaking queues, ordered from oldest to newest.
// A ticket keeps its place across rounds. Parties always move as a unit.
(function(root){
'use strict';
const names=['阿橘','团子','青芽','煤球','桃桃','栗子','松露','小雪','豆包','花卷','小葵','南瓜','星野','布丁','冬青','半夏','米粒','小麦'];
const sides=['莓果队','薄荷队'];
const levels=[
  {"title":"新店开张","waves":[6],"power":[9,8,4,7,5,3],"limit":0,"parties":[],"heal":[],"rush":[]},
  {"title":"结伴同行","waves":[8,4],"power":[8,4,9,2,5,4,6,2,7,5,1,3],"limit":1,"parties":[[0,1],[8,9]],"heal":[],"rush":[2,3]},
  {"title":"治疗去哪了","waves":[8,4],"power":[3,6,2,5,4,5,6,6,5,6,9,7],"limit":1,"parties":[[0,1],[8,9]],"heal":[0,3,4,9],"rush":[2,3]},
  {"title":"满座之夜","waves":[8,6,4],"power":[5,6,2,4,9,3,8,3,5,8,8,6,4,7,3,6,9,2],"limit":1,"parties":[[0,1],[4,5],[8,9],[14,15]],"heal":[0,3,4,9,10,16],"rush":[2,3,8,11]}
];
function create(id){
  const l=levels[id];
  return {id,round:0,pool:Array.from({length:l.waves[0]},(_,i)=>i),teams:[[],[]],turn:0,history:[]};
}
function party(l,i){return l.parties.find(p=>p.includes(i))||[i]}
function last(s,i){
  const l=levels[s.id];
  return i<l.waves.slice(0,s.round).reduce((a,x)=>a+x,0)||l.rush.includes(i);
}
function choose(s,i,side){
  if(!s.pool.includes(i)||![-1,0,1].includes(side))return s;
  const l=levels[s.id],unit=party(l,i);
  const teams=s.teams.map(t=>t.filter(k=>!unit.includes(k)));
  if(side!==-1){
    if(teams[side].length+unit.length>3||s.teams[side].includes(i))return s;
    teams[side].push(...unit);
  }
  let turn=side<0?s.teams.findIndex(t=>t.includes(i)):side;
  if(turn<0)return s;
  if(teams[turn].length===3&&teams[1-turn].length<3)turn=1-turn;
  return {...s,teams,turn};
}
function check(s,teams=s.teams){
  const l=levels[s.id],sum=teams.map(t=>t.reduce((a,i)=>a+l.power[i],0));
  const gap=Math.abs(sum[0]-sum[1]),full=teams.every(t=>t.length===3);
  const rest=s.pool.filter(i=>teams.every(t=>!t.includes(i)));
  const leave=rest.filter(i=>last(s,i));
  const lack=l.heal.length?teams.findIndex(t=>!t.some(i=>l.heal.includes(i))):-1;
  const issue=!full?'两队各需要 3 人':leave.length?leave.map(i=>names[i]).join('、')+' 等不及了':lack!==-1?sides[lack]+' 缺治疗':gap>l.limit?'战力差 '+gap+'，超过 '+l.limit:'';
  return {full,sum,gap,rest,leave,lack,issue,ok:!issue};
}
function next(s,teams=s.teams){
  const r=check(s,teams),l=levels[s.id];
  if(!r.ok)return s;
  const round=s.round+1,from=l.waves.slice(0,round).reduce((a,x)=>a+x,0);
  const pool=r.rest.concat(Array.from({length:l.waves[round]||0},(_,j)=>j+from));
  return {...s,round,pool,teams:[[],[]],turn:0,history:[...s.history,{teams,...r}]};
}
function triples(s){
  const l=levels[s.id],p=s.pool,all=[];
  for(let x=0;x<p.length;x++)for(let y=x+1;y<p.length;y++)for(let z=y+1;z<p.length;z++){
    const t=[p[x],p[y],p[z]];
    if(t.every(i=>party(l,i).every(j=>t.includes(j))))all.push(t);
  }
  return all;
}
function options(s){
  const sets=triples(s),all=[];
  for(const [i,a] of sets.entries())for(const b of sets.slice(i+1)){
    if(a.some(k=>b.includes(k)))continue;
    const teams=[a,b];
    all.push({teams,...check(s,teams)});
  }
  return all;
}
// Downstream feasibility depends only on the remaining tickets and wave.
// Equal teams swapped between red and green share one branch.
function solve(s,memo=new Map()){
  const key=[s.id,s.round,...s.pool].join('/');
  if(memo.has(key))return memo.get(key);
  const rows=[];
  for(const row of options(s)){
    if(!row.ok)continue;
    const dest=next(s,row.teams);
    if(!dest.pool.length||solve(dest,memo).length)rows.push(row);
  }
  memo.set(key,rows);return rows;
}
function policies(s){
  const all=options(s),memo=new Map(),feasible=solve(s,memo);
  const canFinish=row=>row.ok&&feasible.some(o=>o.rest.join()===row.rest.join());
  const order=all.slice().sort((a,b)=>{
    for(const i of s.pool){
      const d=Number(a.rest.includes(i))-Number(b.rest.includes(i));
      if(d)return d;
    }
    return 0;
  });
  const candidates=[order[0],all.slice().sort((a,b)=>a.gap-b.gap)[0]];
  return {count:all.length,valid:all.filter(r=>r.ok).length,feasible,
    samples:candidates.map(o=>({...o,finish:canFinish(o)})),canFinish};
}
function forecast(s,teams=s.teams){
  const after=next(s,teams);
  if(after===s||!after.pool.length)return null;
  const legal=options(after).filter(o=>!o.leave.length&&o.lack<0);
  return {gap:legal.length?Math.min(...legal.map(o=>o.gap)):null,valid:legal.filter(o=>o.ok).length};
}
function hint(s,solutions){
  let best=null,overlap=-1;
  for(const {teams} of solutions)for(const pair of [teams,[teams[1],teams[0]]]){
    const n=pair.reduce((v,t,d)=>v+t.filter(i=>s.teams[d].includes(i)).length,0);
    if(n>overlap){best=pair;overlap=n}
  }
  if(!best)return null;
  for(const [d,t] of s.teams.entries())for(const i of t){
    if(!best[d].includes(i))return {i,side:-1};
  }
  for(const d of [s.turn,1-s.turn])for(const i of best[d]){
    if(!s.teams[d].includes(i))return {i,side:d};
  }
  return null;
}
const api={names,sides,levels,create,party,last,choose,check,next,options,solve,policies,forecast,hint};
if(typeof module==='object'&&module.exports)module.exports=api;else root.Tavern=api;
})(globalThis);
