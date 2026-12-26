(function(){
'use strict';

const CATEGORIES = [
  {key:'guide', label:'引导', short:'引'},
  {key:'challenge', label:'挑战', short:'挑'},
  {key:'reward', label:'奖励', short:'奖'},
  {key:'rest', label:'休息', short:'息'}
];
const STAGES = [
  {key:'onboarding', name:'认识规则', hint:'先让玩家知道自己在做什么', target:{guide:3,challenge:2,reward:1,rest:2}},
  {key:'trial', name:'试错爬坡', hint:'把挑战推到中段，给一次安全试错', target:{guide:1,challenge:4,reward:2,rest:1}},
  {key:'breakthrough', name:'突破回收', hint:'让高点有回报，也留出收尾呼吸', target:{guide:0,challenge:5,reward:2,rest:1}}
];
const INITIAL_PLANS = {
  a:[[3,2,1,2],[1,4,2,1],[0,5,2,1]],
  b:[[3,2,1,2],[0,6,1,1],[0,5,2,1]]
};
const WEIGHTS = {guide:9, challenge:11, reward:7, rest:8};
const BUDGET = 8;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const round=n=>Math.round(n*10)/10;
const clone=plan=>plan.map(stage=>stage.slice());
const stageObject=values=>Object.fromEntries(CATEGORIES.map((c,i)=>[c.key,values[i]]));

function validatePlan(plan){
  if(!Array.isArray(plan)||plan.length!==STAGES.length) throw Error('需要三段节奏预算');
  plan.forEach((stage,index)=>{
    if(!Array.isArray(stage)||stage.length!==CATEGORIES.length) throw Error('第 '+(index+1)+' 段预算不完整');
    if(stage.some(value=>!Number.isInteger(value)||value<0||value>BUDGET)) throw Error('预算必须是 0 至 '+BUDGET+' 的整数');
    if(stage.reduce((sum,value)=>sum+value,0)!==BUDGET) throw Error('每段必须刚好分配 '+BUDGET+' 格预算');
  });
  return plan;
}

function adjust(plan,stageIndex,categoryIndex,delta){
  validatePlan(plan);
  if(!Number.isInteger(stageIndex)||stageIndex<0||stageIndex>=STAGES.length) throw Error('段落不存在');
  if(!Number.isInteger(categoryIndex)||categoryIndex<0||categoryIndex>=CATEGORIES.length) throw Error('预算类型不存在');
  if(!Number.isInteger(delta)||Math.abs(delta)!==1) throw Error('每次只调整一格');
  const next=clone(plan),row=next[stageIndex];
  const donor=row.findIndex((value,index)=>delta>0&&index!==categoryIndex&&value>0);
  if(delta>0){
    if(donor<0||row[categoryIndex]>=BUDGET) return next;
    row[donor]-=1;row[categoryIndex]+=1;
  }else{
    if(row[categoryIndex]<=0) return next;
    const receiver=row.findIndex((value,index)=>index!==categoryIndex&&value<BUDGET);
    if(receiver<0) return next;
    row[categoryIndex]-=1;row[receiver]+=1;
  }
  return next;
}

function evaluatePlan(plan){
  validatePlan(plan);
  const rows=plan.map(stage=>stageObject(stage));
  const scores=rows.map((row,index)=>{
    const target=STAGES[index].target;
    const distance=CATEGORIES.reduce((sum,c)=>sum+Math.abs(row[c.key]-target[c.key])*WEIGHTS[c.key],0);
    const rawScore=clamp(100-distance,0,100);
    const pressure=clamp(50 + row.challenge*12 - row.guide*8 - row.rest*7 - row.reward*2,0,100);
    const next=rows[index+1];
    const protectedByRest=Boolean(next&&rawScore<70&&next.rest>=2);
    const score=clamp(rawScore+(protectedByRest?10:0),0,100);
    const low=score<58;
    return {stage:index+1,score,rawScore,distance,pressure,protected:protectedByRest,low,
      label:low?(protectedByRest?'可恢复':'流失风险'):(protectedByRest?'有保护':'稳定')};
  });
  const drops=scores.slice(1).map((row,index)=>round(scores[index].score-row.score));
  const largestDrop=Math.max(0,...drops);
  const largestDropIndex=drops.indexOf(largestDrop);
  const overall=round(scores.reduce((sum,row)=>sum+row.score,0)/scores.length);
  const fail=scores.find(row=>row.low&&!row.protected);
  const midDropoff=Math.max(0,drops[0]||0);
  const success=!fail&&overall>=78&&midDropoff<=18;
  let settlement;
  if(success){
    settlement='三段节奏都可恢复，中段流失控制在 '+midDropoff+' 分以内。';
  }else if(fail){
    settlement='第 '+fail.stage+' 段降到 '+fail.score+' 分，失败保护没有接住这次陡坡。';
  }else if(midDropoff>18){
    settlement='第 1 段到第 2 段落差 '+midDropoff+' 分，中段是最明显的流失点。';
  }else{
    settlement='整体坡度接近目标，再提高一点奖励或休息即可过线。';
  }
  const recovery=scores.filter(row=>row.protected).map(row=>row.stage);
  return {plan:clone(plan),stages:scores,drops,overall,midDropoff,largestDrop,largestDropIndex,
    recovery,failStage:fail?.stage??null,success,settlement};
}

function comparePlans(first,second){
  const left=evaluatePlan(first),right=evaluatePlan(second);
  const winner=left.overall===right.overall?'tie':left.overall>right.overall?'a':'b';
  const middle=left.midDropoff===right.midDropoff?'tie':left.midDropoff<right.midDropoff?'a':'b';
  return {a:left,b:right,winner,middle};
}

const api={CATEGORIES,STAGES,INITIAL_PLANS,BUDGET,validatePlan,adjust,evaluatePlan,comparePlans,clone};
if(typeof module!=='undefined'&&module.exports) module.exports=api;
else window.PacingEngine=api;
})();
