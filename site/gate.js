(()=>{
  'use strict';
  const {total,duration,nights,power,rates,defaults,first,capacity,advance,average,stars}=window.Night;
  const $=id=>document.getElementById(id);
  const show=(id,text)=>{$(id).textContent=text};
  const titles=['第一夜','第二夜','第三夜'];
  const title=i=>titles[i]+' · '+nights[i].name;
  const history=nights.map(()=>[]);
  const medals=nights.map(()=>null);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let night=0,frames=[first(night)],phase='ready',timer=0,remaining=0,ctx,sound=false;
  const now=()=>frames.at(-1);
  const plan=()=>({power:power[+$('power').value],rate:rates[+$('rate').value],
    queue:$('queue').checked,spread:$('spread').checked});
  const limit=n=>n===100?'不限':n+' 人';
  const end=()=>phase==='won'||phase==='lost';
  function tone(notes){
    if(!sound||!ctx)return;
    notes.forEach((freq,i)=>{
      const osc=ctx.createOscillator(),gain=ctx.createGain(),at=ctx.currentTime+i*.11;
      osc.type='triangle';osc.frequency.value=freq;
      gain.gain.setValueAtTime(.0001,at);gain.gain.linearRampToValueAtTime(.08,at+.012);
      gain.gain.exponentialRampToValueAtTime(.0001,at+.19);
      osc.connect(gain).connect(ctx.destination);osc.start(at);osc.stop(at+.2);
    });
  }
  $('sound').onclick=()=>{
    if(!window.AudioContext)return;
    if(!ctx)ctx=new AudioContext();
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
    sound=!sound;$('sound').setAttribute('aria-pressed',String(sound));
    if(sound)tone([523,784])
  };
  $('sound').hidden=!window.AudioContext;
  function knobs(){
    const cfg=plan(),s=now(),next=end()?1:s.t+1;
    const max=capacity(night,next,cfg.power);
    show('capacity',cfg.power+' 人/秒');
    show('limit',limit(cfg.rate));
    show('cost','每秒消耗 '+(power.indexOf(cfg.power)+1)+' 晶石');
    show('slots',nights[night].slots+' 位');
    show('load',(end()?'开局':'下一秒')+(max<cfg.power?'风暴减半，':'')+'可处理 '+max+' 人');
    $('load').classList.toggle('warn',max<cfg.power);
    for(const id of ['power','rate']){
      const el=$(id);
      el.style.setProperty('--pct',el.value/el.max*100+'%');
      el.setAttribute('aria-valuetext',$(id==='power'?'capacity':'limit').textContent)
    }
  }
  function describe(s){
    if(end())return '进服 '+s.entered.length+' 人，重试 '+s.retries+' 次。调好参数后可以再开一局。';
    if(!s.t)return nights[night].description+'在 16 秒内让所有人进城。';
    const storm=night===2&&s.t===4?'下一秒起容量减半！':'';
    return storm+'本秒放行 '+s.sent+' 人，容量 '+s.cap+' 人，'+(s.over?'过载后仅':'')+'进服 '+s.admitted.length+' 人。';
  }
  function display(s){
    show('joined',s.entered.length);show('left',duration-s.t);show('line',s.line.length);
    show('waiting',s.waiting.length);show('retries',s.retries);show('spent',s.cost);
    $('progress').style.width=s.entered.length+'%';
    $('timebar').style.width=(duration-s.t)/duration*100+'%';
  }
  function render(ms=0){
    const s=now(),counting=phase==='count',running=phase==='run';
    document.body.dataset.phase=phase;
    show('choose',title(night));
    display(s);
    $('countdown').hidden=!counting;
    if(counting)show('countdown',remaining);
    show('state',end()?(phase==='won'?'全员进服':'时间到'):counting?'准备开城':!s.t?'等待开服':s.over?'服务过载':'第 '+s.t+' 秒');
    $('state').classList.toggle('warn',!end()&&s.over);
    show('news',describe(s));
    show('start',counting?'跳过倒计时':running?'暂停':end()?'再开一局':s.t?'继续':'开始挑战');
    show('fast',end()?'查看战报':'直接结算');
    show('step',end()?'新一局':'走 1 秒');
    $('step').hidden=end();
    knobs();
    window.renderGate(s,phase,ms);
  }
  function stop(){
    clearTimeout(timer);
    if(phase==='run'||phase==='count'){phase=now().t?'paused':'ready';render()}
  }
  function reset(fresh=false){
    clearTimeout(timer);
    replayMode(false);
    if(fresh){
      $('power').value=power.indexOf(defaults.power);$('rate').value=rates.indexOf(defaults.rate);
      $('queue').checked=defaults.queue;$('spread').checked=defaults.spread;
    }
    frames=[first(night)];phase='ready';render();
  }
  function finished(s){return s.entered.length===total||s.t===duration}
  function finish(ms){
    const s=now();
    phase=s.entered.length===total?'won':'lost';
    history[night].unshift(frames);history[night].length=Math.min(2,history[night].length);
    medals[night]=Math.max(stars(s),medals[night]||0);
    render(ms);
    tone(phase==='won'?[523,659,784,1047]:[330,262,196]);
    if(ms)timer=setTimeout(report,ms+140);
    else report();
  }
  function tick(){
    if(end())return;
    const prev=now(),s=advance(prev,plan());frames.push(s);
    const ms=reduced.matches||!s.admitted.length?0:820;
    if(finished(s))return finish(ms);
    if(s.over&&!prev.over)tone([220,165]);
    else if(s.admitted.length)tone([440+s.admitted.length*22]);
    render(ms);
    if(phase==='run')timer=setTimeout(tick,1000);
  }
  function count(){
    if(remaining===0){phase='run';tick();return}
    phase='count';render();tone([392]);remaining--;timer=setTimeout(count,570);
  }
  $('start').onclick=()=>{
    if(phase==='count'){clearTimeout(timer);phase='run';tick();return}
    if(phase==='run')return stop();
    if(end())reset();
    if(now().t){phase='run';tick()}
    else{remaining=reduced.matches?0:3;count()}
  };
  $('step').onclick=()=>{
    if(end())return;
    stop();phase='paused';tick();
  };
  $('fast').onclick=()=>{
    if(end())return report();
    stop();
    const cfg=plan();
    while(!finished(now()))frames.push(advance(now(),cfg));
    finish(0)
  };
  $('reset').onclick=()=>reset(true);
  for(const id of ['power','rate','queue','spread'])$(id).addEventListener('input',knobs);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  function rules(i){
    const n=nights[i];
    return n.description+'候场 '+n.slots+' 位。全员进服后，重试不超过 '+n.retryGoal+' 次、消耗不超过 '+n.budget+' 晶石各得一星。'
  }
  $('help').onclick=()=>{
    stop();show('task',rules(night));$('guide').showModal()
  };
  function choose(){
    stop();
    $('nights').innerHTML=nights.map((n,i)=>'<button data-night="'+i+'"><b>'+title(i)+'</b><small>'+
      (medals[i]===null?'未挑战':medals[i]+' / 3 星')+'</small><span>'+rules(i)+'</span></button>').join('');
    $('levels').showModal();
  }
  $('choose').onclick=choose;
  $('nights').onclick=e=>{
    const button=e.target.closest('button');if(!button)return;
    night=+button.dataset.night;$('levels').close();reset(true);$('start').focus({preventScroll:true});
  };
  document.querySelectorAll('.close').forEach(btn=>btn.onclick=()=>btn.closest('dialog').close());

  let selected=1,which=0;
  function replayMode(active){
    $('controls').hidden=$('reset').hidden=active;
    $('replay').hidden=!active;
  }
  function inspect(i){
    which=i;
    const time=+$('seek').value;
    const runs=history[night],s=runs[i][time]||runs[i].at(-1);
    const plan=s.plan;
    $('current').setAttribute('aria-pressed',String(!i));
    $('prior').setAttribute('aria-pressed',String(!!i));
    show('state',i?'上轮回放':'本轮回放');
    $('state').classList.toggle('warn',s.over);
    show('mark','第 '+time+' 秒');
    $('seek').style.setProperty('--pct',(time-1)/($('seek').max-1)*100+'%');
    $('seek').setAttribute('aria-valuetext','第 '+time+' 秒');
    show('news',time>s.t?'已在第 '+s.t+' 秒全员进服，画面停留在结算时。':
      '新到 '+s.arrivals+' 人，重试 '+s.again+' 次，放行 '+s.sent+' 人，'+(s.over?'过载后仅':'')+'进服 '+s.admitted.length+' 人。');
    show('policy','实际容量 '+s.cap+' 人/秒 · 放行'+limit(plan.rate)+' · '+(plan.queue?'可排队':'不排队')+' · '+(plan.spread?'错峰重试':'下一秒重试'));
    display(s);
    window.renderGate(s,'replay');
  }
  $('watch').onclick=()=>{
    $('report').close();replayMode(true);
    $('prior').hidden=!history[night][1];
    $('seek').max=Math.max(...history[night].map(seq=>seq.length-1));
    $('seek').value=selected;inspect(0);$('seek').focus({preventScroll:true});
  };
  $('seek').oninput=()=>inspect(which);
  $('current').onclick=()=>inspect(0);
  $('prior').onclick=()=>inspect(1);
  $('return').onclick=()=>{
    const stamp=Math.min(now().t,+$('seek').value);
    replayMode(false);render();$('fast').focus({preventScroll:true});
    report();detail(stamp);
  };
  function detail(t){
    selected=t;
    const s=frames[t],cfg=s.plan;
    for(const btn of $('bars').children)btn.setAttribute('aria-pressed',String(+btn.dataset.t===t));
    show('detail','第 '+t+' 秒，新到 '+s.arrivals+'，重试 '+s.again+'，放行 '+s.sent+'，容量 '+s.cap+'，进服 '+s.admitted.length+'。'+
      '限流 '+limit(cfg.rate)+'，'+(cfg.queue?'排队开启':'排队关闭')+'，'+(cfg.spread?'错峰重试':'次秒重试')+'。')
  }
  $('bars').onclick=e=>{const b=e.target.closest('button');if(b)detail(+b.dataset.t)};
  function report(){
    clearTimeout(timer);
    if(!end()||document.querySelector('dialog[open]'))return;
    const s=now(),last=history[night][1]?.at(-1),grade=stars(s),goal=nights[night];
    show('report-title',titles[night]+'战报');
    show('grade','★'.repeat(grade)+'☆'.repeat(3-grade));$('grade').setAttribute('aria-label',grade+' 颗星');
    show('outcome',s.entered.length===total?s.t+' 秒全员进服':'还有 '+(total-s.entered.length)+' 人未进服');
    const note=grade===3?'城门守住了！一百人全部进服，两项预算也都达标。':
      s.overloads?'有 '+s.overloads+' 秒过载。试试把放行人数降到当秒容量以内，剩下的人先排队。':
      s.retries>goal.retryGoal?'不少玩家反复敲门。开启排队候场，队满时用错峰重试分散压力。':
      grade===0?'城门开得太慢。对照放行人数和容量，找出空闲的处理能力。':
      '全部进服了。可以降低空闲时的服务器容量，省下晶石。';
    show('diagnosis',note);
    const rows=[['进服人数',s=>s.entered.length+' / 100'],['平均用时',s=>average(s)+' 秒'],
      ['累计重试 ≤ '+goal.retryGoal,s=>s.retries+' 次'],['晶石消耗 ≤ '+goal.budget,s=>s.cost+' 颗']];
    $('figures').innerHTML=rows.map(([label,f])=>'<tr><th scope="row">'+label+'</th><td>'+f(s)+'</td><td>'+(last?f(last):'—')+'</td></tr>').join('');
    $('bars').innerHTML=frames.slice(1).map(f=>'<button data-t="'+f.t+'" aria-label="第 '+f.t+' 秒，进服 '+f.admitted.length+' 人'+(f.over?'，过载':'')+'">'+
      '<i class="'+(f.over?'hot':'')+'" style="height:'+(3+f.admitted.length*2)+'px"></i>'+f.t+'</button>').join('');
    detail(frames.find(f=>f.over)?.t||s.t);
    show('nextNight',night===2?'选关':'下一夜');
    $('report').showModal();$('report').scrollTop=0;
  }
  $('repeat').onclick=()=>{
    $('report').close();reset();$('start').focus({preventScroll:true});
  };
  $('nextNight').onclick=()=>{
    $('report').close();
    if(night===2)return choose();
    night++;reset(true);$('choose').focus({preventScroll:true})
  };
  document.querySelector('main').hidden=false;
  $('choose').hidden=$('help').hidden=false;
  reset(true);
})();
