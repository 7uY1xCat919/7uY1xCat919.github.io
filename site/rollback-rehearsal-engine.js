(() => {
  'use strict';
  const FRAMES = Object.freeze([
    {id:1,input:'右移',local:12.0,server:12.0,checkpoint:'cp-01',state:'clean'},
    {id:2,input:'右移',local:24.0,server:24.0,checkpoint:'cp-02',state:'clean'},
    {id:3,input:'停留',local:24.0,server:24.0,checkpoint:'cp-02',state:'clean'},
    {id:4,input:'左移',local:18.5,server:20.0,checkpoint:'cp-02',state:'anomaly'},
    {id:5,input:'右移',local:26.5,server:24.0,checkpoint:'cp-02',state:'anomaly'},
    {id:6,input:'上跳',local:30.0,server:28.0,checkpoint:'cp-03',state:'anomaly'},
    {id:7,input:'停留',local:30.0,server:28.0,checkpoint:'cp-03',state:'pending'},
    {id:8,input:'左移',local:24.0,server:24.0,checkpoint:'cp-04',state:'clean'}
  ]);
  const clone = value => JSON.parse(JSON.stringify(value));
  function makeState() {
    return {phase:'idle',cursor:0,rolled:false,replayed:0,converged:0,selectedCheckpoint:'—',logs:[],frames:[],before:'—',after:'—'};
  }
  function addLog(state,kind,title,copy) {
    state.logs.push({kind,title,copy,time:String(state.logs.length + 1).padStart(2,'0')});
  }
  function start(input) {
    const state=makeState();
    state.phase='diagnosing';
    addLog(state,'info','开始采样','读取 8 帧输入和对应的权威快照。');
    return step(state,input);
  }
  function step(state,input=FRAMES) {
    const next=clone(state);
    if(next.phase==='idle'||next.phase==='success') return next;
    if(next.cursor>=input.length) return next;
    const frame=input[next.cursor];
    next.cursor+=1;
    next.frames.push(frame);
    if(frame.state==='anomaly') {
      next.phase='anomaly';
      next.selectedCheckpoint=frame.checkpoint;
      addLog(next,'bad',`帧 ${frame.id} 出现偏差`,`本地 ${frame.local.toFixed(2)}，服务器 ${frame.server.toFixed(2)}，差值 ${(frame.local-frame.server).toFixed(2)}。`);
    } else if(next.phase!=='anomaly') {
      addLog(next,'info',`帧 ${frame.id} 已确认`,`输入「${frame.input}」与权威位置一致。`);
    }
    return next;
  }
  function rollback(state) {
    const next=clone(state);
    if(next.phase==='idle'||!next.frames.some(f=>f.state==='anomaly')) return next;
    next.before=`偏差 ${Math.abs(next.frames.find(f=>f.state==='anomaly').local-next.frames.find(f=>f.state==='anomaly').server).toFixed(2)}`;
    next.rolled=true;
    next.phase='rolled-back';
    const checkpoint=next.selectedCheckpoint;
    next.frames=next.frames.filter(frame=>frame.checkpoint===checkpoint&&frame.state!=='anomaly');
    addLog(next,'warn','回滚到权威快照',`恢复点 ${checkpoint} 已保留，异常帧从本地预测中移除。`);
    return next;
  }
  function replay(state) {
    const next=clone(state);
    if(!next.rolled) return next;
    next.replayed=FRAMES.filter(frame=>frame.id>=4).length;
    next.converged=1;
    next.phase='success';
    next.cursor=FRAMES.length;
    next.after='偏差 0.00';
    next.frames=FRAMES.map(frame=>({...frame,state:'converged',local:frame.server}));
    addLog(next,'good','重放完成','剩余输入按权威顺序重演，客户端与服务器位置重新收敛。');
    return next;
  }
  function reset() { return makeState(); }
  window.RollbackRehearsalEngine=Object.freeze({FRAMES,makeState,start,step,rollback,replay,reset,clone});
})();
