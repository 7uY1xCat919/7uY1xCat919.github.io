(function exposeInputHeat(root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.InputHeatEngine = factory(); }(typeof self !== 'undefined' ? self : this, function createInputHeatEngine() {
  'use strict';
  const clone = value => JSON.parse(JSON.stringify(value));
  const STRATEGIES = Object.freeze({ direct: '直接采样', queue: '输入排队', merge: '合并重复' });
  const FILTERS = Object.freeze({ all: '全部', hot: '只看峰值' });
  const raw = [
    ['dash','闪避连点','连续闪避在 120ms 窗口内抵达，第二次输入晚到后会让预测多走一步。',['左移','闪避','闪避','停步','转向','闪避','收束'],[2,5,4,1,2,5,1]],
    ['combo','连招输入','连招的第二拍与第三拍靠近同一 tick，直接采样会把重复按键放大。',['轻击','重击','重击','技能','取消','轻击','完成'],[2,6,7,4,5,3,1]],
    ['touch','触屏滑动','触屏滑动的采样点密集且带有轻微抖动，合并策略可以减少回放噪声。',['按下','滑动','滑动','滑动','抬起','回弹','完成'],[1,4,6,5,3,2,1]]
  ];
  const SAMPLES = Object.freeze(raw.map(([id,name,summary,inputs,heats]) => ({id,name,summary,frames:inputs.map((input,index)=>({frame:index+1,input,heat:heats[index],arrival:heats[index]*7+index*3,predict:heats[index]*5+2,authority:heats[index]*4+1,converged:index>4?1:Math.min(4,Math.max(1,heats[index]-1)),checkpoint:index===0||index===4,hot:heats[index]>=5}))})));
  function stateFor(sample){ return {sampleId:sample.id,strategy:'direct',filter:'all',cursor:0,injected:false,restored:false,proof:false,log:[`${sample.name}样本已载入`]}; }
  function createState(){return stateFor(SAMPLES[0]);}
  function currentSample(state){return SAMPLES.find(sample=>sample.id===state.sampleId)||SAMPLES[0];}
  function visibleFrames(state){return currentSample(state).frames.filter(frame=>state.filter==='all'||frame.hot);}
  function reduce(state,action){
    const next=clone(state); const sample=currentSample(next); if(!action||!action.type)return next;
    if(action.type==='sample')return stateFor(SAMPLES.find(x=>x.id===action.id)||SAMPLES[0]);
    if(action.type==='strategy'&&STRATEGIES[action.value])next.strategy=action.value;
    if(action.type==='filter'&&FILTERS[action.value])next.filter=action.value;
    if(action.type==='inject'){next.injected=true;next.cursor=Math.max(next.cursor,1);next.log.unshift('已注入晚到输入，等待队列处理');}
    if(action.type==='step'){next.cursor=Math.min(sample.frames.length-1,next.cursor+1);next.log.unshift(`推进第 ${next.cursor+1} 帧 · ${sample.frames[next.cursor].input}`);}
    if(action.type==='restore'){next.restored=true;next.cursor=sample.frames.length-1;next.log.unshift(`恢复到${sample.frames[4].input}检查点，预测队列重新收敛`);}
    if(action.type==='prove'){next.proof=Boolean(next.injected&&next.restored&&next.cursor>=sample.frames.length-1);next.log.unshift(next.proof?'输入收敛证明已生成':'证明需要先注入异常并恢复检查点');}
    if(action.type==='reset')return stateFor(sample);
    return next;
  }
  function validate(){if(SAMPLES.length!==3||SAMPLES.some(s=>s.frames.length!==7))throw new Error('样本帧数异常');return true;}
  return {SAMPLES,STRATEGIES,FILTERS,createState,currentSample,visibleFrames,reduce,validate};
}));
