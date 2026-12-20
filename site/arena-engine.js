// A deterministic two-view dodge simulation. All times are milliseconds on
// the same match clock. Inputs are immutable and reused for counterfactuals.
(function(root){
  'use strict';
  const cycle=2000, impact=1350, travel=120, cooldown=150;
  const attacks=[[2],[0,1,4],[2,3,4],[0,1,2],[0,3,4],[1,2,3]];
  const defaults={lag:180,loss:0,predict:true};
  const demo=[{at:1200,dir:1}];
  const strike=i=>i*cycle+impact;
  const clamp=x=>Math.max(0,Math.min(4,x));
  // One stable loss draw per input, deliberately independent of viewing mode.
  function dropped(i,loss){
    return (17+i*61)%100<loss;
  }
  function moves(inputs,cfg){
    return inputs.map(({at,dir},i)=>({at,dir,arrive:at+cfg.lag,ack:at+2*cfg.lag,drop:dropped(i,cfg.loss)}));
  }
  // The server starts a received step after one trip. Without prediction the
  // player sees it after two. Prediction replays outstanding inputs locally,
  // removing a lost command once its simulated confirmation window expires.
  function pose(events,cfg,t,local){
    let x=2,facing=1,phase=1;
    for(const e of events){
      const predicted=local&&cfg.predict;
      const start=predicted?e.at:local?e.ack:e.arrive;
      if(start>t)break;
      if(e.drop&&(!predicted||t>=e.ack))continue;
      facing=e.dir;
      const next=clamp(x+e.dir);
      phase=next===x?1:Math.min(1,(t-start)/travel);
      x+=(next-x)*phase;
    }
    return {x,facing,phase,lane:facing>0?Math.floor(x+.5):Math.ceil(x-.5)};
  }
  function judge(events,cfg,index){
    const time=strike(index),hazard=attacks[index];
    const client=pose(events,cfg,time,true).lane,server=pose(events,cfg,time,false).lane;
    const seen=hazard.includes(client),hit=hazard.includes(server);
    return {time,client,server,seen,hit,mismatch:seen!==hit};
  }
  function simulate(inputs,cfg,count=attacks.length){
    const events=moves(inputs,cfg);
    const shots=Array.from({length:count},(_,i)=>judge(events,cfg,i));
    return {events,shots,score:shots.filter(s=>!s.hit).length,misses:shots.filter(s=>s.mismatch).length};
  }
  function sample(run,cfg,time){
    const i=Math.min(run.shots.length-1,Math.floor(time/cycle));
    return {i,time,clock:time-cycle*i,shot:run.shots[i],hot:attacks[i],
      local:pose(run.events,cfg,time,true),authority:pose(run.events,cfg,time,false)};
  }
  // Correction drills inject one lost step into a fixed recording. The server
  // is evaluated once. Changes to display policy only sample the recording.
  const drills=[
    {name:'轻轻落地',lag:180,steps:[[870,1]],goal:'别瞬移。落地时让两只猫相差不超过 0.1 格。',tip:'用平滑追赶，把追赶时间调到 120 ms 以内。'},
    {name:'反向闪避',lag:190,steps:[[850,1],[1080,-1]],goal:'右移丢了，左移还在路上。落地时让两只猫同格。',tip:'回滚到上次确认的位置，再重演还没收到回执的左移。'},
    {name:'最后一瞬',lag:200,steps:[[920,1],[1180,1]],goal:'只剩 30 ms，第二步还没送到。落地时让两只猫同格。',tip:'立即拉回确认位置。第二步在落地后才会到达服务器。'}
  ];
  function recording(index,inputs){
    const drill=drills[index],lag=drill?drill.lag:180;
    const list=drill?drill.steps.map(([at,dir])=>({at,dir})):inputs;
    if(!list?.length)return null;
    const cfg={lag,loss:0,predict:true};
    const events=moves(list,cfg);
    events[0].drop=true;
    const ack=events[0].ack;
    const wave=attacks.findIndex((_,i)=>strike(i)>=ack);
    if(wave<0)return null;
    const shot=judge(events,cfg,wave);
    // The visible position just before the correction, including the bad input.
    const before=pose(events.map(e=>({...e,drop:false})),cfg,ack,true);
    const pending=events.filter(e=>e.at<=ack&&e.ack>ack);
    return {events,ack,wave,shot,before,pending,cfg,index,
      start:Math.max(0,events[0].at-140),end:shot.time+300};
  }
  function screen(r,t,method,duration){
    // Rollback uses the same prediction replay as regular play. Snap and
    // smooth deliberately wait for further receipts instead of replaying.
    if(t<r.ack||method==='rewind')return pose(r.events,r.cfg,t,true);
    const receipt=pose(r.events,{...r.cfg,predict:false},t,true);
    if(method==='snap'||t>=r.ack+duration)return receipt;
    const x=r.before.x+(receipt.x-r.before.x)*(t-r.ack)/duration;
    const facing=x<r.before.x?-1:1;
    return {x,facing,phase:x===r.before.x?1:0,lane:facing>0?Math.floor(x+.5):Math.ceil(x-.5)};
  }
  function correction(r,method,duration,t=r.shot.time){
    const {events,ack,cfg,shot,wave,before,index}=r;
    const local=screen(r,t,method,duration),authority=pose(events,cfg,t,false);
    const landing=screen(r,shot.time,method,duration);
    const jump=Math.abs(before.x-screen(r,ack,method,duration).x);
    const delta=Math.abs(landing.x-pose(events,cfg,shot.time,false).x);
    const same=landing.lane===shot.server;
    const passed=index===0?jump<.001&&delta<=.1:same;
    return {local,authority,shot:{...shot,seen:attacks[wave].includes(landing.lane),client:landing.lane},
      i:wave,time:t,hot:t<wave*cycle?[]:attacks[wave],clock:Math.max(0,t-wave*cycle),jump,delta,passed,same,
      origin:t>=ack&&t<=shot.time?before.x:null};
  }
  const api={cycle,impact,travel,cooldown,attacks,defaults,demo,strike,simulate,sample,dropped,drills,recording,correction};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.Arena=api;
})(globalThis);
