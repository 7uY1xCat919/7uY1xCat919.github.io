(function exposeGestureReplay(root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.GestureReplayEngine = factory(); }(typeof self !== 'undefined' ? self : this, function createGestureReplayEngine() {
  'use strict';
  const clone = value => JSON.parse(JSON.stringify(value));
  const STRATEGIES = Object.freeze({ raw: '原始采样', smooth: '平滑轨迹', snap: '阈值吸附' });
  const FILTERS = Object.freeze({ all: '全部点', drift: '只看漂移' });
  const raw = [
    ['swipe','快速滑动','单指快速划过屏幕，末端速度过高时识别会提前结束。',['按下','移动','移动','加速','减速','抬起','完成'],[18,31,48,76,64,38,12],[2,3,4,5,4,3,1]],
    ['pinch','双指缩放','两根手指同时靠近再分开，采样间隔会让中心点短暂漂移。',['双指按下','靠近','靠近','中心锁定','分开','分开','完成'],[22,39,55,68,52,35,15],[2,4,5,6,5,3,1]],
    ['drag','长按拖拽','长按后拖动卡片，压力变化和停顿会影响拖拽边界。',['按下','长按','拖动','停顿','拖动','释放','完成'],[15,28,44,62,71,46,12],[1,2,4,5,6,3,1]]
  ];
  const SAMPLES = Object.freeze(raw.map(([id,name,summary,phases,xs,scores]) => ({id,name,summary,points:phases.map((phase,index)=>({point:index+1,phase,x:xs[index],y:100-(scores[index]*5)+index*3,velocity:(scores[index]*1.7+index*2),pressure:0.2+scores[index]/10,score:scores[index],drift:scores[index]>=5,checkpoint:index===0||index===3}))})));
  function stateFor(sample){return {sampleId:sample.id,strategy:'raw',filter:'all',threshold:70,cursor:0,injected:false,restored:false,proof:false,log:[`${sample.name}样本已载入`]};}
  function createState(){return stateFor(SAMPLES[0]);}
  function currentSample(state){return SAMPLES.find(sample=>sample.id===state.sampleId)||SAMPLES[0];}
  function visiblePoints(state){return currentSample(state).points.filter(point=>state.filter==='all'||point.drift);}
  function recognition(state,point){const score=point.score+(state.strategy==='smooth'?8:state.strategy==='snap'?12:0)-(state.injected&&point.point===3?18:0);return score>=state.threshold?'稳定':'漂移';}
  function reduce(state,action){const next=clone(state);const sample=currentSample(next);if(!action||!action.type)return next;
    if(action.type==='sample')return stateFor(SAMPLES.find(x=>x.id===action.id)||SAMPLES[0]);
    if(action.type==='strategy'&&STRATEGIES[action.value])next.strategy=action.value;
    if(action.type==='filter'&&FILTERS[action.value])next.filter=action.value;
    if(action.type==='threshold')next.threshold=Math.max(45,Math.min(90,Number(action.value)||70));
    if(action.type==='inject'){next.injected=true;next.cursor=Math.max(next.cursor,1);next.log.unshift('已注入触控抖动，第 3 个采样点需要重新识别');}
    if(action.type==='step'){next.cursor=Math.min(sample.points.length-1,next.cursor+1);next.log.unshift(`推进第 ${next.cursor+1} 点 · ${sample.points[next.cursor].phase}`);}
    if(action.type==='restore'){next.restored=true;next.cursor=sample.points.length-1;next.log.unshift(`恢复到${sample.points[3].phase}检查点，轨迹重新对齐`);}
    if(action.type==='prove'){next.proof=Boolean(next.injected&&next.restored&&next.cursor>=sample.points.length-1);next.log.unshift(next.proof?'手势识别证明已生成':'证明需要先注入抖动并恢复检查点');}
    if(action.type==='reset')return stateFor(sample);
    return next;
  }
  function validate(){if(SAMPLES.length!==3||SAMPLES.some(s=>s.points.length!==7))throw new Error('手势采样点异常');return true;}
  return {SAMPLES,STRATEGIES,FILTERS,createState,currentSample,visiblePoints,recognition,reduce,validate};
}));
