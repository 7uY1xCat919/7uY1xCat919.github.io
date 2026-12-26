(function(root){
'use strict';

// A deterministic, dependency-free streaming simulation. The page owns only
// presentation and input. This module keeps the cache and hitch accounting
// explicit so an offline check can exercise every decision.
const scenes=[
  {id:'harbor',name:'晨雾港',subtitle:'首屏与港口人群',color:'amber',chunks:['码头','集市','信号塔','潮汐室'],weights:[1,1,1,1]},
  {id:'forest',name:'风切林道',subtitle:'枝叶与远景地形',color:'green',chunks:['林口','木桥','坡顶','风车屋'],weights:[1,2,1,2]},
  {id:'glacier',name:'冰川观测站',subtitle:'冰壁与观测舱',color:'blue',chunks:['雪线','裂谷','观测舱','极光台'],weights:[2,1,2,2]}
];
const bandwidths=[1,2,3,4];
const prefetches=[0,1,2];
const capacities=[2,3,4];
const maxHitches=1;
const totalSteps=scenes.reduce((n,s)=>n+s.chunks.length-1,0);
const valid=(list,value)=>list.includes(value);
const scene=state=>scenes[state.scene];

function start(seed=0){
  if(!Number.isInteger(seed)||seed<0)throw Error('无效种子');
  return {
    seed,scene:0,position:0,turn:0,totalSteps,
    bandwidth:2,prefetch:1,capacity:3,
    cache:[0],downloaded:1,hitches:0,outcome:'',reason:'',last:null,history:[]
  };
}

function choose(state,key,value){
  if(state.outcome)return state;
  if(key==='bandwidth'&&valid(bandwidths,value))return {...state,bandwidth:value};
  if(key==='prefetch'&&valid(prefetches,value))return {...state,prefetch:value};
  if(key==='capacity'&&valid(capacities,value))return {...state,capacity:value};
  return state;
}

function unique(values){return [...new Set(values)];}
function keepCache(values,current,capacity){
  const list=unique([...values,current]);
  list.sort((a,b)=>{
    if(a===current)return -1;
    if(b===current)return 1;
    return Math.abs(a-current)-Math.abs(b-current)||a-b;
  });
  return list.slice(0,capacity).sort((a,b)=>a-b);
}

function step(state){
  if(state.outcome)return state;
  const currentScene=scene(state);
  const nextPosition=state.position+1;
  const cache=state.cache.slice();
  let budget=state.bandwidth;
  let downloaded=state.downloaded;
  const loaded=[];
  const windowEnd=Math.min(currentScene.chunks.length-1,state.position+state.prefetch+1);
  for(let i=state.position+1;i<=windowEnd;i++){
    if(cache.includes(i))continue;
    const cost=currentScene.weights[i];
    if(cost>budget)break;
    budget-=cost;
    cache.push(i);
    loaded.push(i);
    downloaded++;
  }
  const hit=cache.includes(nextPosition);
  let hitches=state.hitches+(hit?0:1);
  if(!hit){
    // A miss pauses the frame, then the requested chunk arrives on demand.
    cache.push(nextPosition);
    downloaded++;
  }
  let nextScene=state.scene;
  let nextPos=nextPosition;
  let nextCache=keepCache(cache,nextPos,state.capacity);
  let transition=false;
  if(nextPosition>=currentScene.chunks.length-1){
    if(state.scene===scenes.length-1){
      const outcome=hitches<=maxHitches?'win':'fail';
      const reason=outcome==='win'
        ? `三张场景都已抵达，共缓存 ${downloaded} 个资源，卡顿 ${hitches} 次。`
        : `卡顿累计 ${hitches} 次，超过允许的 ${maxHitches} 次。下一轮要更早预取或提高带宽。`;
      const event={scene:currentScene.id,sceneName:currentScene.name,position:nextPosition,chunk:currentScene.chunks[nextPosition],hit,loaded,remaining:budget,transition:false};
      return {...state,position:nextPos,cache:nextCache,downloaded,hitches,turn:state.turn+1,outcome,reason,last:event,history:[...state.history,event]};
    }
    nextScene=state.scene+1;
    nextPos=0;
    nextCache=[0];
    downloaded++;
    transition=true;
  }
  const event={scene:currentScene.id,sceneName:currentScene.name,position:nextPosition,chunk:currentScene.chunks[nextPosition],hit,loaded,remaining:budget,transition};
  return {...state,scene:nextScene,position:nextPos,cache:nextCache,downloaded,hitches,turn:state.turn+1,last:event,history:[...state.history,event]};
}

function progress(state){
  const completed=state.scene+(state.position/(scene(state).chunks.length-1));
  return Math.min(1,completed/scenes.length);
}
function sceneProgress(state){
  return state.position/(scene(state).chunks.length-1);
}
function isCached(state,index){return state.cache.includes(index);}
const api={scenes,bandwidths,prefetches,capacities,maxHitches,totalSteps,start,choose,step,progress,sceneProgress,isCached,scene};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.Stream=api;
})(globalThis);
