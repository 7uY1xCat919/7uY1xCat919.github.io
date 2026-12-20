// Persist only the player's choices. Recompute each downstream input on load,
// including the prior performance used as a comparison after a replay.
(function(root){
'use strict';
const modules=typeof module==='object'&&module.exports
  ?[require('./fair-plan.js'),require('./fair-gate.js'),require('./fair-square.js')]
  :[root.FairPlan,root.FairGate,root.FairSquare];
const route=[
  {id:'market',name:'策划工坊',verb:'排摊位'},
  {id:'gate',name:'服务端城门',verb:'开城门'},
  {id:'arena',name:'烟花广场',verb:'放烟花'}
];
const copy=v=>JSON.parse(JSON.stringify(v));
const sum=a=>a.reduce((n,x)=>n+x,0);
function compute(i,input,choice){
  if(choice==null||!route[i])return null;
  try{return modules[i].compute(input,copy(choice))}catch{return null}
}
function valid(i,input,r){
  if(!r)return false;
  if(i===0)return r.total>0&&r.arrivals.length===3&&r.arrivals.every(n=>Number.isInteger(n)&&n>=0&&n<=90)&&sum(r.arrivals)===r.total;
  if(i===1)return r.entered>0&&r.entered+r.missed===input.total&&r.waves.length===3&&
    r.waves.every((w,d)=>w.length===10&&w.every(n=>Number.isInteger(n)&&n>=0)&&sum(w)<=input.arrivals[d])&&
    sum(r.waves.flat())===r.entered&&Number.isFinite(r.wait);
  return Number.isInteger(r.over)&&r.over>=0&&r.over<=30&&r.beauty>=0&&r.beauty<=100;
}
function replay(choices){
  const results=[];
  if(Array.isArray(choices))for(const [i,c] of choices.slice(0,3).entries()){
    const input=results.at(-1)??null;
    const r=compute(i,input,c);
    if(!valid(i,input,r))break;
    results.push(r);
  }
  return results;
}
function goals([plan,gate,show]){
  return [plan.total>=180,gate.missed===0,show.over===0&&show.beauty>=80];
}
function create(saved){
  const state={active:saved?.active===true,done:[],draft:null,previous:[]};
  let results=replay(saved?.done);
  if(results.length)state.done=copy(saved.done.slice(0,results.length));
  if(replay(saved?.previous).length===3)state.previous=copy(saved.previous);
  const index=()=>results.length;
  const input=()=>results.at(-1)??null;
  function draft(i,c){
    if(i!==index()||!compute(i,input(),c))return false;
    state.draft=copy(c);return true;
  }
  draft(index(),saved?.draft);
  function commit(i,c){
    if(i!==index()||!state.active)return false;
    const r=compute(i,input(),c);
    if(!valid(i,input(),r))return false;
    state.done.push(copy(c));results.push(r);state.draft=null;
    return true;
  }
  function retry(i){
    if(!Number.isInteger(i)||i<0||i>=index())return false;
    if(index()===3)state.previous=copy(state.done);
    state.draft=state.done[i];
    state.done.length=results.length=i;state.active=true;
    return true;
  }
  return {state,results,index,input,draft,commit,retry};
}
const api={create,goals,replay,modules,route};
if(typeof module==='object'&&module.exports)module.exports=api;
else root.FairEngine=api;
})(globalThis);
