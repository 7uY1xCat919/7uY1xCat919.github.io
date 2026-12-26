(function exposeVersionedReplayEngine(root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.VersionedReplayEngine = factory();
}(typeof self !== 'undefined' ? self : this, function createVersionedReplayEngine() {
  'use strict';
  const clone = value => JSON.parse(JSON.stringify(value));
  const PROTOCOLS = Object.freeze({ v047: 'V0.47 输入协议', v048: 'V0.48 输入协议' });
  const STRATEGIES = Object.freeze({ snap: '立即校正', replay: '重放剩余输入' });
  const OLD = Object.freeze(['move_r', 'move_r', 'jump', 'pause', 'dash', 'move_r', 'confirm']);
  const MAP = Object.freeze({ move_r: '右移', jump: '上移', pause: '停留', dash: '闪避', confirm: '确认' });
  class VersionedReplayEngine {
    constructor() { this.listeners = new Set(); this.reset(); }
    reset() {
      this.state = { phase:'idle', source:'v047', target:'v048', strategy:'replay', cursor:0, local:0, server:0, anomaly:null, frames:[], timeline:[], metrics:{converted:0, anomalies:0, corrected:0, converged:0}, note:'等待选择协议版本。' };
      this._record('idle','version.ready','版本回放台已待命，准备比较旧帧与新协议。','neutral'); this._notify(); return this.snapshot();
    }
    snapshot() { return clone(this.state); }
    subscribe(listener) { if(typeof listener!=='function')return()=>{}; this.listeners.add(listener); listener(this.snapshot()); return()=>this.listeners.delete(listener); }
    setSource(source) { if(this.state.phase!=='idle'||!Object.hasOwn(PROTOCOLS,source))return this.snapshot(); this.state.source=source; this.state.target=source==='v047'?'v048':'v047'; this._record('idle','protocol.select',`${PROTOCOLS[source]} → ${PROTOCOLS[this.state.target]}。`,'option'); this._notify(); return this.snapshot(); }
    setStrategy(strategy) { if(this.state.phase!=='idle'||!Object.hasOwn(STRATEGIES,strategy))return this.snapshot(); this.state.strategy=strategy; this._record('idle','correction.select',`校正策略改为「${STRATEGIES[strategy]}」。`,'option'); this._notify(); return this.snapshot(); }
    start() {
      if(this.state.phase!=='idle')return this.snapshot(); this.state.phase='replaying'; this.state.frames=OLD.map((raw,index)=>({frame:index+1,raw,normalized:MAP[raw]||'未知',oldFrame:index+10,newFrame:0,status:'等待',reason:''})); this.state.note='开始回放旧协议帧，转换器会为每帧分配新序号。'; this._record('replaying','replay.start','开始读取 V0.47 帧序列，逐帧转换为目标协议。','frame'); this._notify(); return this.snapshot();
    }
    step() {
      if(this.state.phase==='replaying') { const row=this.state.frames[this.state.cursor]; if(!row){this.state.phase='correcting';this._record('correcting','replay.scan','帧序列读取完成，扫描转换异常。','scan');} else {row.newFrame=100+this.state.cursor;row.status='已转换';this.state.metrics.converted+=1;this.state.local+=row.normalized==='上移'?0.5:row.normalized==='闪避'?0.2:row.normalized==='确认'?0:1;const anomaly=row.raw==='pause';if(anomaly){row.status='异常';row.reason='旧协议 pause 需要显式映射';this.state.anomaly=row.frame;this.state.metrics.anomalies+=1;this.state.note='发现第 4 帧兼容异常，需要确认停留动作的语义。';this._record('anomaly','protocol.pause','第 4 帧使用旧协议 pause，已映射为新协议「停留」。','warning');this.state.cursor+=1;this.state.phase='anomaly';}else{row.reason='—';this._record('replaying',`frame.${row.frame}`,`旧帧 ${row.oldFrame} → 新帧 ${row.newFrame}，${row.normalized}。`,'frame');this.state.cursor+=1;}} }
      else if(this.state.phase==='anomaly'){this.state.phase='correcting';this.state.metrics.corrected+=1;const row=this.state.frames[this.state.cursor-1];row.status=this.state.strategy==='snap'?'已贴合':'已重放';row.reason=`${STRATEGIES[this.state.strategy]}处理`;this._record('correcting','compatibility.fix',`使用「${STRATEGIES[this.state.strategy]}」处理旧协议差异。`,'correct');}
      else if(this.state.phase==='correcting'){this.state.phase='converged';this.state.server=Number(this.state.local.toFixed(2));this.state.metrics.converged+=1;this.state.note='所有旧帧都已转换，目标协议序列最终收敛。';this._record('converged','version.converged','转换后的客户端状态与目标协议服务器快照一致。','success');}
      this._notify(); return this.snapshot();
    }
    locate(){if(this.state.phase==='replaying'){while(this.state.cursor<3)this.step();}return this.snapshot();}
    _record(phase,code,detail,tone){const tick=this.state.timeline.length?this.state.timeline[this.state.timeline.length-1].tick+140:0;this.state.timeline.push({phase,code,detail,tone,tick});}
    _notify(){const state=this.snapshot();this.listeners.forEach(listener=>listener(state));}
  }
  return VersionedReplayEngine;
}));
