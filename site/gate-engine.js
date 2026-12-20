// A bounded, deterministic login model. A tick is one simulated second.
(function(root){
  'use strict';
  const duration=16,total=100;
  const nights=[
    {name:'百人齐到',description:'100 人在第 1 秒同时抵达。',slots:100,retryGoal:10,budget:20},
    {name:'两波集结',description:'第 1 秒到 60 人，第 9 秒再到 40 人。',slots:24,retryGoal:38,budget:26},
    {name:'风暴来袭',description:'100 人同时抵达。第 5 至 9 秒，服务器处理能力减半。',slots:60,retryGoal:35,budget:26}
  ];
  const power=[6,10,14,18], rates=[4,5,6,7,8,9,10,12,14,16,18,100];
  const defaults={power:10,rate:100,queue:false,spread:false};
  const arrival=(night,id)=>night===1&&id>=60?9:1;
  const capacity=(night,t,base)=>night===2&&t>=5&&t<=9?base/2:base;
  const first=(night)=>({
    night,t:0,entered:[],line:[],waiting:[],retries:0,wait:0,cost:0,overloads:0,
    people:Array.from({length:total},(_,id)=>({id,due:arrival(night,id),attempts:0,done:0})),
    arrivals:0,again:0,sent:0,cap:0,admitted:[],rejected:[],over:false
  });
  function advance(s,plan){
    if(s.t===duration||s.entered.length===total)return s;
    const {night}=s, t=s.t+1;
    const people=s.people.map(person=>({...person}));
    const cap=capacity(night,t,plan.power);
    const due=people.filter(p=>p.due===t);
    const again=due.filter(p=>p.attempts>0).length;
    for(const p of due){p.due=0;p.attempts++}
    // Existing reservations are honoured even if the gate stops accepting new ones.
    const ready=s.line.concat(due.map(p=>p.id));
    const sent=Math.min(ready.length,plan.rate);
    const left=ready.slice(sent);
    const retained=Math.max(s.line.length-sent,0);
    const line=left.slice(0,plan.queue?nights[night].slots:retained);
    // Above capacity, contention halves useful service. Failed calls return
    // to clients, including calls the server rejected after leaving the queue.
    const over=sent>cap;
    const admitted=ready.slice(0,over?Math.floor(cap/2):sent);
    const rejected=ready.slice(admitted.length,sent).concat(left.slice(line.length));
    for(const id of rejected){
      const p=people[id];
      const delay=plan.spread?2+((id*7+p.attempts*11)%Math.min(4,p.attempts+2)):1;
      p.due=t+delay;
    }
    let wait=s.wait;
    for(const id of admitted){people[id].done=t;wait+=t-arrival(night,id)+1}
    return {
      night,t,people,entered:s.entered.concat(admitted),line,
      waiting:people.filter(p=>p.due>t&&p.attempts>0).map(p=>p.id),retries:s.retries+again,
      wait,cost:s.cost+power.indexOf(plan.power)+1,overloads:s.overloads+Number(over),
      arrivals:due.length-again,again,sent,cap,admitted,rejected,over,plan:{...plan}
    };
  }
  function simulate(night,plan){
    const frames=[first(night)];
    while(true){
      const s=frames.at(-1);
      const next=advance(s,typeof plan==='function'?plan(s.t+1):plan);
      if(next===s)return frames;
      frames.push(next);
    }
  }
  const average=s=>s.entered.length?(s.wait/s.entered.length).toFixed(1):'—';
  function stars(s){
    if(s.entered.length!==total)return 0;
    const goal=nights[s.night];
    return 1+Number(s.retries<=goal.retryGoal)+Number(s.cost<=goal.budget);
  }
  const api={nights,duration,total,power,rates,defaults,first,arrival,capacity,advance,simulate,average,stars};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.Night=api;
})(globalThis);
