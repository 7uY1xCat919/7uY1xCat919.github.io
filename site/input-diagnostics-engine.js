(function exposeInputDiagnosticsEngine(root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.InputDiagnosticsEngine = factory();
}(typeof self !== 'undefined' ? self : this, function createInputDiagnosticsEngine() {
  'use strict';
  const clone = value => JSON.parse(JSON.stringify(value));
  const STRATEGIES = Object.freeze({ snap: '立即贴合', blend: '平滑校正', replay: '重放剩余输入' });
  const INPUTS = Object.freeze(['右移','右移','上移','右移','停留','闪避','右移','确认']);
  class InputDiagnosticsEngine {
    constructor() { this.listeners = new Set(); this.reset(); }
    reset() {
      this.state = { phase:'idle', prediction:true, strategy:'replay', cursor:0, local:0, server:0, anomaly:null, inputs:[], timeline:[], metrics:{sampled:0,predicted:0,corrected:0,anomalies:0}, diagnosis:'等待一轮输入采样。' };
      this._record('idle','diagnostic.ready','诊断台已待命，准备采样一段可复核的输入。','neutral'); this._notify(); return this.snapshot();
    }
    snapshot() { return clone(this.state); }
    subscribe(listener) { if(typeof listener!=='function')return()=>{}; this.listeners.add(listener); listener(this.snapshot()); return()=>this.listeners.delete(listener); }
    setPrediction(enabled) { if(this.state.phase!=='idle')return this.snapshot(); this.state.prediction=Boolean(enabled); this._record('idle','prediction.toggle',`客户端预测已${this.state.prediction?'开启':'关闭'}。`,'option'); this._notify(); return this.snapshot(); }
    setStrategy(strategy) { if(this.state.phase!=='idle'||!Object.hasOwn(STRATEGIES,strategy))return this.snapshot(); this.state.strategy=strategy; this._record('idle','correction.strategy',`校正策略改为「${STRATEGIES[strategy]}」。`,'option'); this._notify(); return this.snapshot(); }
    start() {
      if(this.state.phase!=='idle')return this.snapshot();
      this.state.phase='sampling'; this.state.inputs=INPUTS.map((input,index)=>({frame:index+1,input,local:0,server:0,delta:0,status:'等待',cause:''})); this.state.diagnosis='逐帧采样中，先找出第一个偏差点。'; this._record('sampling','input.start','开始采样 8 帧输入，记录本地和服务器的双重位置。','sampling'); this._notify(); return this.snapshot();
    }
    step() {
      if(this.state.phase==='sampling') {
        const row=this.state.inputs[this.state.cursor]; if(!row){ this.state.phase='diagnosing'; this._record('diagnosing','diagnostic.scan','输入样本已齐，开始扫描异常帧。','scan'); }
        else { const delta=row.input==='上移'?0.55:row.input==='闪避'?0.25:row.input==='确认'?0:row.input==='停留'?0.05:1; this.state.local=Number((this.state.local+delta).toFixed(2)); const late=row.frame===5; const serverDelta=late?0:delta; this.state.server=Number((this.state.server+serverDelta).toFixed(2)); row.local=this.state.local; row.server=this.state.server; row.delta=Number((row.local-row.server).toFixed(2)); row.status=late?'异常':'正常'; row.cause=late?'输入晚到 1 帧':'—'; this.state.metrics.sampled+=1; if(this.state.prediction){this.state.metrics.predicted+=1;} if(late){this.state.anomaly=row.frame; this.state.metrics.anomalies+=1; this.state.phase='anomaly'; this.state.diagnosis='第 5 帧出现输入晚到，预测位置领先服务器 0.05。'; this._record('anomaly','frame.5.late','定位到第 5 帧，输入「停留」晚到一个 tick。','warning');} else {this._record('sampling',`frame.${row.frame}`,`第 ${row.frame} 帧 ${row.input}，位置 ${row.local.toFixed(2)}。`,'sampling'); this.state.cursor+=1;} }
      } else if(this.state.phase==='anomaly') {
        this.state.phase='correcting'; this.state.metrics.corrected+=1; const row=this.state.inputs[this.state.cursor]; if(this.state.strategy==='snap'){this.state.local=this.state.server; row.status='已贴合';} else if(this.state.strategy==='blend'){this.state.local=Number(((this.state.local+this.state.server)/2).toFixed(2)); row.status='平滑中';} else {this.state.local=this.state.server; row.status='重放中';} row.delta=Number((this.state.local-this.state.server).toFixed(2)); this._record('correcting','correction.apply',`执行「${STRATEGIES[this.state.strategy]}」，将异常帧拉回服务器基线。`,'correct');
      } else if(this.state.phase==='correcting') { this.state.cursor+=1; this.state.phase='diagnosing'; this._record('diagnosing','diagnostic.resume','继续检查剩余输入，确认没有第二个偏差点。','scan');
      } else if(this.state.phase==='diagnosing') { if(this.state.cursor<this.state.inputs.length){ const row=this.state.inputs[this.state.cursor]; const delta=row.input==='上移'?0.55:row.input==='闪避'?0.25:row.input==='确认'?0:row.input==='停留'?0.05:1; this.state.local=Number((this.state.local+delta).toFixed(2)); this.state.server=Number((this.state.server+delta).toFixed(2)); row.local=this.state.local; row.server=this.state.server; row.delta=0; row.status='已确认'; this.state.metrics.sampled+=1; this.state.cursor+=1; this._record('diagnosing',`frame.${row.frame}.check`,`第 ${row.frame} 帧复核通过。`,'scan'); } else {this.state.phase='converged'; this.state.diagnosis='异常帧已定位并校正，整段输入收敛。'; this._record('converged','diagnostic.done','8 帧全部复核完成，异常原因和校正结果已保留。','success');} }
      this._notify(); return this.snapshot();
    }
    jumpToAnomaly(){ if(this.state.phase==='sampling'||this.state.phase==='diagnosing') { while(this.state.phase==='sampling'&&this.state.cursor<4)this.step(); } return this.snapshot(); }
    _record(phase,code,detail,tone){const tick=this.state.timeline.length?this.state.timeline[this.state.timeline.length-1].tick+120:0;this.state.timeline.push({phase,code,detail,tone,tick});}
    _notify(){const state=this.snapshot();this.listeners.forEach(listener=>listener(state));}
  }
  return InputDiagnosticsEngine;
}));
