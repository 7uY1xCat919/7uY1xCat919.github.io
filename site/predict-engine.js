// 输入预测工坊的纯规则层。每一波都用相同输入序列跑客户端与服务器，
// 只改变预测开关和输入缓冲，便于把延迟造成的轨迹分叉单独观察出来。
(function(root){
  'use strict';
  const actions=Object.freeze({left:-1,hold:0,right:1});
  const labels=Object.freeze({[-1]:'左移',[0]:'保持',[1]:'右移'});
  const symbols=Object.freeze({[-1]:'←',[0]:'·',[1]:'→'});
  const buffers=Object.freeze([0,1,2]);
  const levels=Object.freeze([
    Object.freeze({title:'河口急弯',story:'小船要在急弯前连续修舵。网络延迟只有一拍，先让客户端立即跟手，再观察服务器怎样追上来。',hint:'第一步点「右移」，把船头带向金色路径。',latency:1,ideal:Object.freeze({prediction:true,buffer:0}),script:Object.freeze([1,1,0,-1,-1,0]),maxDrift:1.35}),
    Object.freeze({title:'风暴斜坡',story:'风暴把往返输入挤在一起。两拍延迟下，预测仍要跟手，但送往服务器的输入要留一拍缓冲。',hint:'第一步仍是「右移」，第二拍可保持，让服务器轨迹显出迟到的一拍。',latency:2,ideal:Object.freeze({prediction:true,buffer:1}),script:Object.freeze([1,0,1,1,-1,0,-1,0]),maxDrift:2.3}),
    Object.freeze({title:'回声闸门',story:'闸门前的输入很短。这里先关闭预测，等服务器确认后再绘制本机轨迹，体会稳定优先的取舍。',hint:'第一步点「保持」，让服务器回声先成为唯一事实。',latency:1,ideal:Object.freeze({prediction:false,buffer:0}),script:Object.freeze([0,1,1,0,-1,-1,0,1,0]),maxDrift:.01})
  ]);
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  const validLevel=level=>Number.isInteger(level)&&!!levels[level];
  function options(value={}){return {prediction:Boolean(value.prediction),buffer:buffers.includes(Number(value.buffer))?Number(value.buffer):0}}
  function expected(level,step){if(!validLevel(level))throw Error('无效波次');return levels[level].script[step]??0}
  function actionLabel(value){return labels[Number(value)]??'保持'}
  function actionSymbol(value){return symbols[Number(value)]??'·'}
  function simulate(level,raw,inputs){
    if(!validLevel(level))throw Error('无效波次');
    const wave=levels[level],cfg=options(raw),source=Array.isArray(inputs)?inputs.map(v=>clamp(Math.round(Number(v)||0),-1,1)):[];
    const total=Math.max(wave.script.length,source.length)+wave.latency+cfg.buffer+1,arrivals=new Map();
    source.forEach((value,index)=>{const tick=index+wave.latency+cfg.buffer,list=arrivals.get(tick)||[];list.push(value);arrivals.set(tick,list)});
    const frames=[];let server=0,client=0,lastServer=0,maxDrift=0,totalCorrection=0;
    for(let tick=0;tick<total;tick++){
      const arrived=arrivals.get(tick)||[];if(arrived.length)lastServer=arrived[arrived.length-1];
      const serverBefore=server,clientBefore=client;server=clamp(server+lastServer,-6,6);
      const localInput=cfg.prediction?(source[tick]??0):lastServer,predicted=clamp(client+localInput,-6,6),drift=predicted-server;
      const correction=cfg.prediction?clamp(drift*.42,-.65,.65):0;client=clamp(predicted-correction,-6,6);
      const actualDrift=client-server;maxDrift=Math.max(maxDrift,Math.abs(actualDrift));totalCorrection+=Math.abs(correction);
      frames.push({tick,input:source[tick]??0,arrived:arrived.slice(),server,client,serverBefore,clientBefore,drift:actualDrift,correction});
    }
    return {level,options:cfg,inputs:source,frames,maxDrift,totalCorrection,server,client,target:wave.script.reduce((sum,value)=>sum+value,0)};
  }
  function evaluate(level,raw,inputs){
    if(!validLevel(level))throw Error('无效波次');
    const wave=levels[level],cfg=options(raw),run=simulate(level,cfg,inputs),target=wave.script.reduce((sum,value)=>sum+value,0);
    const actionMatch=wave.script.length===run.inputs.length&&wave.script.every((value,index)=>value===run.inputs[index]);
    const configMatch=cfg.prediction===wave.ideal.prediction&&cfg.buffer===wave.ideal.buffer,end=run.frames.at(-1),finalMatch=end&&Math.abs(end.server-target)<.01,stable=run.maxDrift<=wave.maxDrift+.01,reasons=[];
    if(!actionMatch)reasons.push('输入序列还没有走完金色路线');if(!configMatch)reasons.push('这波的预测开关或缓冲拍数不合适');if(!finalMatch)reasons.push('服务器还没收到全部输入');if(!stable)reasons.push('客户端漂移超过了可接受范围');
    const score=clamp(Math.round(100-(run.maxDrift*15+run.totalCorrection*3+(configMatch?0:18)+(actionMatch?0:24))),0,100);
    return {...run,actionMatch,configMatch,finalMatch,stable,won:reasons.length===0,score,reasons};
  }
  const api={levels,actions,labels,symbols,buffers,options,expected,actionLabel,actionSymbol,simulate,evaluate};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PredictEngine=api;
})(globalThis);

