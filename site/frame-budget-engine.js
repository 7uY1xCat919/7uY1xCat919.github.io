(function exposeFrameBudget(root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.FrameBudgetEngine = factory(); }(typeof self !== 'undefined' ? self : this, function createFrameBudgetEngine() {
  'use strict';
  const clone = value => JSON.parse(JSON.stringify(value));
  const FILTERS = Object.freeze({all:'全部帧', diff:'只看超时', stable:'只看稳定'});
  const EFFECTS = Object.freeze({low:'低', medium:'中', high:'高'});
  const SAMPLES = Object.freeze([
    {id:'steady', name:'稳定战斗', summary:'输入、模拟、渲染和合成在目标预算内，适合校准基线。', checkpoint:'稳定战斗 · 检查点 A', frames:[
      ['移动',1.2,3.4,5.1,1.0,6,8,2,'stable'],['转向',1.1,3.8,5.4,1.0,6,8,2,'stable'],['锁定',1.4,4.1,5.6,1.1,7,9,2,'stable'],['攻击',1.5,4.3,6.0,1.2,7,10,2,'stable'],['命中',1.3,4.0,5.8,1.1,7,9,2,'stable'],['收束',1.0,3.2,5.0,1.0,6,8,2,'stable'],['停下',.9,3.0,4.8,.9,6,7,2,'stable'],['完成',.9,2.9,4.7,.9,6,7,2,'stable']
    ]},
    {id:'effects', name:'特效峰值', summary:'高密度特效把 GPU 和合成推到临界，降低级别后重新观察预算。', checkpoint:'特效峰值 · 检查点 B', frames:[
      ['进场',1.4,4.0,6.2,1.2,7,10,2,'stable'],['聚怪',1.6,4.4,9.8,1.8,8,15,3,'late'],['爆发',1.8,5.1,14.6,2.5,9,22,4,'over'],['余波',1.5,4.8,12.8,2.2,8,19,4,'over'],['清屏',1.3,4.2,8.4,1.5,7,13,3,'late'],['贴回',1.2,3.8,7.2,1.2,7,11,2,'stable'],['收束',1.0,3.2,5.8,1.0,6,9,2,'stable'],['完成',.9,3.0,5.0,.9,6,8,2,'stable']
    ]},
    {id:'recovery', name:'恢复重绘', summary:'检查点恢复后重绘被丢弃的帧，观察预算如何重新回到安全区。', checkpoint:'恢复重绘 · 检查点 C', frames:[
      ['进入',1.1,3.2,5.2,1.0,6,8,2,'stable'],['丢帧',1.5,4.5,11.4,1.9,8,17,4,'late'],['回滚',1.7,5.2,13.8,2.6,10,21,5,'over'],['重绘',1.8,5.6,15.1,2.8,11,24,5,'over'],['补上',1.5,4.8,10.8,2.0,9,17,4,'late'],['恢复',1.2,4.0,7.1,1.3,7,11,3,'redraw'],['稳定',1.0,3.4,5.8,1.0,6,9,2,'stable'],['完成',.9,3.0,5.1,.9,6,8,2,'stable']
    ]}
  ].map(sample => ({...sample, frames:sample.frames.map((row,index)=>({frame:index+1,input:row[0],sim:row[1],render:row[2],composite:row[3],cpu:row[4],gpu:row[5],network:row[6],status:row[7],checkpoint:index===0||index===5,diff:row[7]!=='stable'}))})));
  const stateFor = sample => ({sampleId:sample.id,fps:60,effects:'medium',prediction:true,interpolation:true,filter:'all',cursor:0,injected:false,restored:false,proof:false,playing:false,log:[`${sample.name}样本已载入`]});
  const currentSample = state => SAMPLES.find(sample=>sample.id===state.sampleId)||SAMPLES[0];
  const visibleFrames = state => currentSample(state).frames.filter(frame=>state.filter==='all'||(state.filter==='diff'?frame.diff:!frame.diff));
  function createState(){return stateFor(SAMPLES[0]);}
  function reduce(state,action){const next=clone(state);const sample=currentSample(next);if(!action||!action.type)return next;if(action.type==='sample')return stateFor(SAMPLES.find(item=>item.id===action.id)||SAMPLES[0]);if(action.type==='fps')next.fps=[30,60,120].includes(Number(action.value))?Number(action.value):60;if(action.type==='effects'&&EFFECTS[action.value])next.effects=action.value;if(action.type==='prediction')next.prediction=!next.prediction;if(action.type==='interpolation')next.interpolation=!next.interpolation;if(action.type==='filter'&&FILTERS[action.value])next.filter=action.value;if(action.type==='inject'){next.injected=true;next.cursor=Math.max(next.cursor,2);next.log.unshift('已注入预算超时与重绘，等待恢复处理');}if(action.type==='step'){next.cursor=Math.min(sample.frames.length-1,next.cursor+1);next.log.unshift(`推进第 ${next.cursor+1} 帧 · ${sample.frames[next.cursor].input}`);}if(action.type==='restore'){next.restored=true;next.cursor=sample.frames.length-1;next.log.unshift(`恢复到${sample.checkpoint}，四轨预算重新对齐`);}if(action.type==='prove'){next.proof=Boolean(next.injected&&next.restored&&next.cursor>=sample.frames.length-1);next.log.unshift(next.proof?'流畅度诊断证明已生成':'证明需要先注入异常、恢复检查点并走到末帧');}if(action.type==='toggle')next.playing=!next.playing;if(action.type==='reset')return stateFor(sample);return next;}
  function validate(){if(SAMPLES.length!==3||SAMPLES.some(sample=>sample.frames.length!==8))throw new Error('样本帧数异常');return true;}
  return {SAMPLES,EFFECTS,FILTERS,createState,currentSample,visibleFrames,reduce,validate};
}));
