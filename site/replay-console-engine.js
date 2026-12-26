(function exposeReplayConsoleEngine(root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ReplayConsoleEngine = factory();
}(typeof self !== 'undefined' ? self : this, function createReplayConsoleEngine() {
  'use strict';
  const clone = value => JSON.parse(JSON.stringify(value));
  const STRATEGIES = Object.freeze({snap: '立即贴合', blend: '平滑过渡', replay: '重放输入'});
  const SPEEDS = Object.freeze({slow: .5, normal: 1, fast: 2});
  const SEGMENTS = Object.freeze([
    {id: 'opening', name: '入场大厅', copy: '首个输入包稳定抵达，适合观察渲染延迟基线。', seed: 1, inputs: ['向右','向右','确认','向上','向右','停留','向左','向上']},
    {id: 'ambush', name: '雾林埋伏', copy: '第 4 帧出现丢包，回放策略会保留输入再追赶权威状态。', seed: 4, inputs: ['闪避','向右','向右','攻击','向上','向右','停留','确认']},
    {id: 'return', name: '归港结算', copy: '结尾有一次晚到快照，适合比较立即、平滑和重放的差异。', seed: 7, inputs: ['向左','向左','确认','向下','向右','攻击','向右','停留']}
  ]);
  const round = n => Number(n.toFixed(2));
  function buildFrames(segment) {
    let local = 0, server = 0;
    return segment.inputs.map((input, index) => {
      const delta = input === '向右' ? 1 : input === '向左' ? -.7 : input === '向上' ? .55 : input === '向下' ? -.35 : input === '攻击' ? .25 : input === '闪避' ? .15 : input === '确认' ? 0 : .05;
      const dropped = (index + segment.seed) % 5 === 0;
      local = round(local + delta);
      if (!dropped) server = round(server + delta);
      return {frame: index + 1, input, local, server, difference: round(local - server), dropped, renderDelay: 18 + ((index * 7 + segment.seed * 3) % 18), status: dropped ? '丢包' : '已确认'};
    });
  }
  class ReplayConsoleEngine {
    constructor() { this.listeners = new Set(); this.reset(); }
    reset() { this.state = {phase:'idle', segment:'opening', strategy:'replay', speed:'normal', cursor:0, frames:buildFrames(SEGMENTS[0]), timeline:[], compare:null, diagnosis:'选择片段后开始回放。', metrics:{rendered:0,dropped:0,corrected:0,replayed:0,finalDelta:0}}; this._record('ready','console.ready','回放观察台已待命。选择片段或播放速度。','neutral'); this._notify(); return this.snapshot(); }
    snapshot() { return clone(this.state); }
    subscribe(fn) { if (typeof fn !== 'function') return () => {}; this.listeners.add(fn); fn(this.snapshot()); return () => this.listeners.delete(fn); }
    configure({strategy,speed}={}) { if (this.state.phase === 'playing') return this.snapshot(); if (Object.hasOwn(STRATEGIES,strategy)) this.state.strategy=strategy; if (Object.hasOwn(SPEEDS,speed)) this.state.speed=speed; this._record('ready','console.configure',`${STRATEGIES[this.state.strategy]} · ${SPEEDS[this.state.speed]}x 回放。`,'option'); this._notify(); return this.snapshot(); }
    setSegment(id) { const segment=SEGMENTS.find(item=>item.id===id); if (!segment || this.state.phase==='playing') return this.snapshot(); this.state.segment=id; this.state.phase='idle'; this.state.cursor=0; this.state.frames=buildFrames(segment); this.state.timeline=[]; this.state.compare=null; this.state.metrics={rendered:0,dropped:0,corrected:0,replayed:0,finalDelta:0}; this.state.diagnosis=`${segment.name}已载入，准备逐帧观察。`; this._record('ready','segment.load',`${segment.name}：${segment.copy}`,'option'); this._notify(); return this.snapshot(); }
    play() { if (this.state.phase==='converged') return this.snapshot(); this.state.phase='playing'; this.state.diagnosis='自动回放中，可以随时暂停。'; this._record('playing','play.start',`${this.currentSegment().name} · ${SPEEDS[this.state.speed]}x。`,'playing'); this._notify(); return this.snapshot(); }
    pause() { if (this.state.phase==='playing') { this.state.phase='paused'; this.state.diagnosis='已暂停，可继续播放或单步推进。'; this._record('paused','play.pause','回放暂停，保留当前帧。','option'); this._notify(); } return this.snapshot(); }
    step() { if (!['idle','paused','playing'].includes(this.state.phase)) return this.snapshot(); const row=this.state.frames[this.state.cursor]; if (!row) return this.finish(); this.state.metrics.rendered+=1; if (row.dropped) { this.state.metrics.dropped+=1; this.state.phase='paused'; this.state.diagnosis=`第 ${row.frame} 帧丢包，先执行校正再继续回放。`; this._record('loss',`frame.${row.frame}.loss`,`输入「${row.input}」未在渲染窗口抵达，偏差 ${row.difference.toFixed(2)}。`,'warning'); } else { this.state.cursor+=1; this.state.diagnosis=`第 ${row.frame} 帧已确认，渲染延迟 ${row.renderDelay}ms。`; this._record('playing',`frame.${row.frame}.render`,`渲染第 ${row.frame} 帧，权威位置 ${row.server.toFixed(2)}。`,'sampling'); if (this.state.cursor>=this.state.frames.length) return this.finish(); } this._notify(); return this.snapshot(); }
    correct() { if (this.state.phase!=='paused') return this.snapshot(); const row=this.state.frames[this.state.cursor]; if (!row?.dropped) return this.snapshot(); const before=row.local; if (this.state.strategy==='snap') row.local=row.server; else if (this.state.strategy==='blend') row.local=round((row.local+row.server)/2); else { row.local=row.server; this.state.metrics.replayed+=1; } row.difference=round(row.local-row.server); row.status=STRATEGIES[this.state.strategy]; this.state.metrics.corrected+=1; this.state.cursor+=1; this.state.phase='paused'; this.state.diagnosis=`${STRATEGIES[this.state.strategy]}完成，继续播放后验证收敛。`; this._record('corrected','correction.apply',`第 ${row.frame} 帧从 ${before.toFixed(2)} 调整到 ${row.local.toFixed(2)}。`,'correct'); if(this.state.cursor>=this.state.frames.length) return this.finish(); this._notify(); return this.snapshot(); }
    compare() { const current=this.state.strategy; const results=Object.entries(STRATEGIES).map(([id,name])=>{let corrections=0, replayed=0, max=0; this.state.frames.forEach(row=>{if(row.dropped){corrections+=1; if(id==='replay') replayed+=1; max=Math.max(max,Math.abs(row.difference));}}); return {id,name,corrections,replayed,maxDelta:round(max),verdict:id===current?'当前策略':'可切换'};}); this.state.compare=results; this.state.diagnosis='三种校正策略已完成同一片段的对比回放。'; this._record('compare','compare.complete','已比较立即贴合、平滑过渡和重放输入。','option'); this._notify(); return this.snapshot(); }
    finish() { this.state.phase='converged'; this.state.cursor=this.state.frames.length; this.state.metrics.finalDelta=0; this.state.diagnosis='片段回放完成，客户端和权威快照已收敛。'; this._record('converged','replay.converged',`完成 ${this.state.frames.length} 帧，校正 ${this.state.metrics.corrected} 次。`,'success'); this._notify(); return this.snapshot(); }
    currentSegment() { return SEGMENTS.find(item=>item.id===this.state.segment)||SEGMENTS[0]; }
    _record(phase,code,detail,tone) { const tick=this.state.timeline.length?this.state.timeline.at(-1).tick+120:0; this.state.timeline.push({phase,code,detail,tone,tick}); }
    _notify() { const state=this.snapshot(); this.listeners.forEach(fn=>fn(state)); }
  }
  ReplayConsoleEngine.STRATEGIES=STRATEGIES; ReplayConsoleEngine.SPEEDS=SPEEDS; ReplayConsoleEngine.SEGMENTS=SEGMENTS; ReplayConsoleEngine.buildFrames=buildFrames; return ReplayConsoleEngine;
}));
