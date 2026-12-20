// One tick fans out logical messages, then drains each FIFO up to its reservation.
// The unacknowledged tail is retained, including while the recipient is offline.
(function(root){
'use strict';
const names=['世界','公会','私聊'], recipients=[8,4,1], limit=10;
const stages=[
  {title:'开服首播',brief:'两条世界消息要投递 16 份。先点世界，再看哪条队伍最长。',waves:[
    [2,1,1],[1,0,2],[0,3,1],[0,2,3],[0,0,10],[1,0,5],[0,1,1],[0,0,0]]},
  {title:'公会慢线',brief:'公会接收变慢时，记得隔离。否则三路都只能发 2 份。',slow:[3,6],waves:[
    [0,4,1],[1,0,2],[1,0,0],[1,1,1],[0,1,10],[0,0,9],[1,2,1],[0,2,1],[0,0,0],[0,0,0]]},
  {title:'私聊失联',brief:'私聊掉线后会积压。重连时从上次送达的位置续传。',off:[3,5],waves:[
    [1,0,8],[0,1,7],[1,1,4],[1,0,5],[0,3,4],[0,0,1],[1,0,5],[0,2,4],[1,1,0],[0,1,0],[0,0,0]]},
  {title:'风暴之夜',brief:'公会变慢，私聊也将掉线。根据待发量切换优先频道。',slow:[2,5],off:[4,7],waves:[
    [0,3,4],[2,0,1],[0,1,11],[1,0,4],[1,1,4],[0,3,4],[1,0,2],[0,1,0],[1,0,5],[0,2,2],[1,0,0],[0,0,0],[0,0,0],[0,0,0]]}
];
const start=level=>({level,step:0,queued:[0,0,0],acked:[0,0,0],isolated:false,resumed:false,peak:0,result:''});
const sum=a=>a.reduce((x,y)=>x+y,0);
function preview(s,focus=-1,action=false){
  const {waves,slow,off}=stages[s.level],n=s.step+1;
  const within=r=>!!r&&n>=r[0]&&n<=r[1];
  const slowNow=within(slow),offline=within(off),rejoined=!!off&&n>off[1];
  const need=slowNow&&!s.isolated?'隔离慢线':rejoined&&!s.resumed?'断点续传':'';
  const isolated=s.isolated||!!(action&&need==='隔离慢线');
  const resumed=s.resumed||!!(action&&need==='断点续传');
  const blocked=offline||(rejoined&&!resumed);
  const raw=waves[s.step]||[0,0,0], incoming=raw.map((v,i)=>v*recipients[i]);
  const waiting=incoming.map((v,i)=>v+s.queued[i]);
  const cap=waiting.map((_,i)=>{
    if(i===2&&blocked)return 0;
    if(slowNow&&(!isolated||i===1))return 2;
    return focus===-1?4:focus===i?8:2;
  });
  const sent=cap.map((c,i)=>Math.min(c,waiting[i]));
  const left=waiting.map((num,i)=>num-sent[i]);
  return {need,slowNow,offline,isolated,resumed,blocked,raw,incoming,waiting,cap,sent,left};
}
function advance(s,focus=-1,action=false){
  if(s.result)return s;
  const p=preview(s,focus,action);
  const acked=s.acked.map((v,i)=>v+p.sent[i]),step=s.step+1;
  const peak=Math.max(s.peak,...p.left);
  const overflow=p.left.findIndex((v,i)=>v>limit&&!(i===2&&p.offline));
  const end=step===stages[s.level].waves.length;
  const result=overflow>=0?'overflow':end?(sum(p.left)?'late':'win'):'';
  return {level:s.level,step,queued:p.left,acked,isolated:p.isolated,resumed:p.resumed,peak,result,overflow};
}
// Suggest the first move of a complete solution, never just the biggest queue.
function solve(s){
  const failed=new Set();
  function visit(state){
    if(state.result)return state.result==='win'?[]:null;
    const key=[state.step,...state.queued,state.isolated,state.resumed].join(',');
    if(failed.has(key))return null;
    const action=!!preview(state).need;
    const options=[-1,0,1,2].map(focus=>({focus,next:advance(state,focus,action)}));
    const cost=x=>sum(x.next.queued)+Math.max(...x.next.queued);
    for(const {focus,next} of options.sort((a,b)=>cost(a)-cost(b))){
      const tail=visit(next);
      if(tail)return [{focus,action},...tail];
    }
    failed.add(key);return null;
  }
  return visit(s);
}
const api={names,recipients,limit,stages,start,preview,advance,solve,sum};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RadioEngine=api;
})(globalThis);
