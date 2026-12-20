// A turn represents one tide. A party reserves a whole instance on a single host.
// The allocation history is the complete state. Occupancy follows [arrival, expiry).
(function(root){
'use strict';
const hosts=['赤帆','青贝','紫鲸'];
const levels=[
  ['南风初航',[6,6,6],[[3,4],[3,4],[6,3],[5,2]],'两支小队能共用一台机器。别让空位散在三个码头。'],
  ['潮水轮换',[4,6,8],[[2,2],[4,2],[3,4],[4,2],[8,2],[5,2]],'第 5 潮有 8 人团。小队可以先占大码头，只要及时离港。'],
  ['双团会师',[6,6,8],[[3,3],[3,2],[4,5],[6,4],[6,4],[2,2],[2,2],[7,2]],'第 4 和第 5 潮各来一个 6 人团。算算它们会在哪一潮离开。'],
  ['满潮之夜',[5,7,8],[[2,3],[4,3],[4,3],[6,2],[4,5],[4,2],[2,3],[5,3],[8,2],[7,2]],'最后三潮依次来 5、8 和 7 人团。预留整台机器，别只看总空位。']
].map(([title,caps,parties,tip])=>({title,caps,tip,parties:parties.map(([size,duration],i)=>({i,size,duration,exit:i+duration}))}));
function board(level,path){
  const {caps,parties}=levels[level],i=path.length;
  const rooms=caps.map(()=>[]);
  for(let j=0;j<i;j++)if(parties[j].exit>i)rooms[path[j]].push(parties[j]);
  const free=rooms.map((list,h)=>list.reduce((n,p)=>n-p.size,caps[h]));
  const now=parties[i];
  const choices=now?free.map((n,h)=>n>=now.size?h:-1).filter(h=>h>=0):[];
  return {i,now,rooms,free,choices,total:free.reduce((a,b)=>a+b,0),state:!now?'won':choices.length?'ready':'stuck'};
}
function place(level,path,h){
  if(!board(level,path).choices.includes(h))return path;
  return path.concat(h);
}
function valid(level,path){
  if(!Number.isInteger(level)||!levels[level]||!Array.isArray(path)||path.length>levels[level].parties.length)return false;
  let past=[];
  for(const h of path){
    const next=place(level,past,h);
    if(past===next)return false;
    past=next;
  }
  return true;
}
function undo(path){return path.slice(0,-1)}
function solve(level,path){
  const b=board(level,path);
  if(b.state==='won')return path;
  for(const h of b.choices){
    const solution=solve(level,path.concat(h));
    if(solution)return solution;
  }
  return null;
}
// Return to the most recent recoverable tide before offering one safe berth.
// A hint is advisory, never commits a placement, and preserves previous successes.
function hint(level,path){
  const {parties,tip}=levels[level];
  if(path.length===parties.length)return null;
  let past=path,solution=solve(level,past);
  while(!solution&&past.length){
    past=undo(past);
    solution=solve(level,past);
  }
  if(!solution)throw Error('航线无解');
  const i=past.length,h=solution[i],back=path.length-i;
  const a=board(level,past),p=parties[i],left=a.free[h]-p.size;
  const next=parties.slice(i+1,p.exit).find(other=>other.size>p.size);
  const clue=back?'当前安排无法接完所有队伍。从第 '+(i+1)+' 潮重新分配，后面的队伍就有机会靠岸。':
    a.choices.length===1?'只有一个码头能接下整队。看各自的空位数。':
    next?'第 '+(next.i+1)+' 潮有 '+next.size+' 人到港，那时本船还没离开。记得给他们留出一台能坐下整队的机器。':tip;
  const answer=(back?'先撤销 '+back+' 次。':'')+'第 '+(i+1)+' 潮选「'+hosts[h]+'」，接完后还剩 '+left+' 个空位。';
  return {h,back,clue,answer};
}
const api={hosts,levels,board,place,valid,undo,hint,solve};
if(typeof module==='object'&&module.exports)module.exports=api;
else root.Dock=api;
})(globalThis);
