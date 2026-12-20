(function(root){
'use strict';
// Replay uses the original simulation timestamps. Rendering rate and wall-clock
// playback speed have no part in deciding whether a key landed in a window.
const moves={
 J:{name:'轻击',impact:155,ready:550,cut:285,last:960},
 K:{name:'重击',impact:285,ready:850,cut:445,last:1260}
};
const stages=[
 {name:'双爪起手',keys:'JJ',goal:'连中两次轻击'},
 {name:'预存一击',keys:'JJK',goal:'至少一次在黄区按键',buffer:true},
 {name:'截断收招',keys:'KJK',goal:'至少一次在青区接招',cancel:true},
 {name:'破阵五连',keys:'JKJJK',goal:'黄区、青区各接一次',buffer:true,cancel:true}
];
function range(last,key,rules){
 const m=moves[last.key],ready=rules.cancel&&last.key!==key?m.cut:m.ready;
 const early=rules.buffer?Math.max(m.impact,ready-200):ready;
 return {early,ready,normal:m.ready,last:m.last};
}
function judge(level,events,rules,now=Infinity){
 const stage=stages[level],seq=[];
 let mistake=null;
 for(const e of events){
  if(e.t>now||seq.length===stage.keys.length)break;
  const key=stage.keys[seq.length],prev=seq.at(-1);
  if(prev&&e.t<prev.start){mistake={error:'queued',at:e.t,delta:prev.start-e.t,key};break}
  const win=prev?range(prev,key,rules):null;
  const dt=prev?e.t-prev.start:0;
  if(prev&&dt>win.last){mistake={error:'late',at:e.t,delta:dt-win.last,key};break}
  if(e.key!==key){mistake={error:'wrong',at:e.t,pressed:e.key,key};break}
  if(prev&&dt<win.early){mistake={error:'early',at:e.t,delta:win.early-dt,key};break}
  const wait=prev?Math.max(0,win.ready-dt):0;
  const cut=prev?Math.max(0,win.normal-dt-wait):0;
  const start=e.t+wait;
  seq.push({key,t:e.t,start,hit:start+moves[key].impact,wait,cut});
 }
 const tail=seq.at(-1),next=stage.keys[seq.length],window=tail&&next?range(tail,next,rules):null;
 // Brief grace lets a late key report the actual lateness; it never extends the valid range.
 if(!mistake&&window&&now>tail.start+window.last+320){
  mistake={error:'miss',at:tail.start+window.last+320,key:next};
 }
 // Stop both renderers on the exact same input that broke the sequence.
 const hits=seq.filter(x=>x.hit<=Math.min(now,mistake?.at??Infinity)).length;
 // A buffered press can also skip recovery, but cannot count as a manual cyan press.
 const stored=seq.some(x=>x.wait>0),cut=seq.some(x=>x.cut>0&&!x.wait);
 const finish=hits===stage.keys.length&&now>=tail.hit+250;
 const missing=finish?(stage.buffer&&!stored?'buffer':stage.cancel&&!cut?'cancel':''):'';
 const status=mistake?'fail':finish?(missing?'goal':'win'):events.length?'playing':'ready';
 return {seq,hits,tail,next,window,stored,cut,status,missing,mistake};
}
function explain(r){
 const m=r.mistake;
 if(m){
  if(m.error==='early')return '早了 '+m.delta+' 毫秒，等指针进色块再按 '+m.key+'。';
  if(m.error==='late')return '晚了 '+m.delta+' 毫秒，下次早一点按 '+m.key+'。';
  if(m.error==='queued')return '上一招还在等出手。再等 '+m.delta+' 毫秒，让它先打出去。';
  if(m.error==='miss')return '错过了 '+m.key+'。指针离开绿区前就要接招。';
  return '按成了 '+m.pressed+'，这一步是 '+moves[m.key].name+' '+m.key+'。';
 }
 if(r.missing==='buffer')return '已全部命中。打开缓冲，在黄区提前按一次。';
 if(r.missing==='cancel')return '已全部命中。打开取消，在青区换另一种攻击。';
 if(r.status==='win')return [r.stored?'成功暂存':null,r.cut?'截断收招':null].filter(Boolean).join(' · ')||'衔接成功';
 return '';
}
const api={moves,stages,range,judge,explain};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.Dojo=api;
})(globalThis);
