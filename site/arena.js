(function(){
'use strict';
const A=window.Arena, $=id=>document.getElementById(id);
const local=$('client').getContext('2d'), server=$('server').getContext('2d');
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
let cfg=read(),inputs=[],run=A.simulate(inputs,cfg),original,baseline;
let phase='ready',time=0,anchor=0,frame,shown=-1,playingBack=false,slowUntil=0;
const end=()=>run.shots.length*A.cycle;
function read(){return {lag:+$('lag').value,loss:+$('loss').value,predict:$('predict').checked}}
function apply(c){
  $('lag').value=c.lag;$('loss').value=c.loss;$('predict').checked=c.predict;
  change();
}
function put(id,value){
  if($(id).textContent!==value)$(id).textContent=value;
}
function change(){
  if(phase!=='review'&&phase!=='ready')return;
  cfg=read();run=A.simulate(inputs,cfg,run.shots.length);
  put('delay',cfg.lag+' ms');put('percent',cfg.loss+'%');
  if(phase==='review')compare();
  paint();
}
const challengeBrief={...document.body.dataset};
function mode(next){
  phase=next;document.body.dataset.phase=phase;
  const review=phase==='review',locked=!review&&phase!=='ready';
  $('start').toggleAttribute('data-game-again',review);
  if(phase==='review'){
    Object.assign(document.body.dataset,run.shots.length===1?
      {goal:'看清这次压线闪避',start:'调低单程延迟再看判定',win:'两边都判定为闪避'}:
      {goal:'比较两边的落地判定',start:'点波次查看受击或闪避原因',win:'服务器判定六次闪避'});
  }else if(phase==='demo'){
    Object.assign(document.body.dataset,{goal:'观察压线闪避',start:'看最后一刻的右移',win:'找出判定不同的原因'});
  }else Object.assign(document.body.dataset,challengeBrief);
  $('review').hidden=!review;$('foot').hidden=review;
  $('settings').disabled=locked;$('demo').disabled=locked;
  $('lab').disabled=phase==='play'||phase==='demo';
  $('own').hidden=!review||run.shots.length!==6||!A.recording(3,inputs);
  $('left').disabled=$('right').disabled=phase!=='play';
  $('left').hidden=$('right').hidden=review;
  $('impact').hidden=$('slow').hidden=!review;
  put('start',({ready:'开始挑战',play:'暂停',paused:'继续挑战',demo:'跳到判定',review:'开始新挑战'})[phase]);
}
function lane(id,pos,res,impact,judged){
  const label='第 '+(pos.lane+1)+' 格';
  put(id,impact?(res?'受击':'闪避')+' · '+(pos.lane===judged?label:'现第 '+(pos.lane+1)+' 格'):label);
  if(impact)$(id).dataset.hit=res;
  else if($(id).hasAttribute('data-hit'))delete $(id).dataset.hit;
}
function paint(){
  const s=A.sample(run,cfg,time),landed=s.clock>=A.impact;
  window.arenaScene.draw(local,s,true,reduced.matches);
  window.arenaScene.draw(server,s,false,reduced.matches);
  const n=s.i+Number(landed),count=run.shots.length,exact=s.clock===A.impact;
  const score=phase==='review'?run.score:run.shots.slice(0,n).filter(v=>!v.hit).length;
  put('wave',(slowUntil?'慢放 ':phase==='review'?'回放 ':phase==='demo'?'演示 ':'第 ')+(s.i+1)+' / '+count+' 波');
  put('score',(phase==='review'?'全局闪避 ':'闪避 ')+score+' / '+count);
  lane('localLane',s.local,s.shot.seen,landed,s.shot.client);
  lane('serverLane',s.authority,s.shot.hit,landed,s.shot.server);
  let hint;
  if(phase==='ready')hint='左右移出红格，按服务器判定计分';
  else if(phase==='paused')hint='挑战已暂停';
  else if(landed){
    hint=s.shot.mismatch?(s.shot.hit?'本地躲开了，服务器判定受击':'本地看似受击，服务器判定躲开'):s.shot.hit?'受击！落地时还在红格':'躲开了！';
    if(phase==='review'){
      const last=run.events.filter(e=>e.at<=s.shot.time).at(-1);
      if(exact&&run.score===6)hint='六波全躲开！';
      if(!exact)hint='落地时 · '+hint;
      else if(last&&s.shot.hit&&s.shot.mismatch){
        if(last.drop)hint='本地躲开了，移动指令丢失';
        else if(last.arrive>s.shot.time)hint='本地躲开了，指令晚到 '+(last.arrive-s.shot.time)+' ms';
      }
    }
  }else if(phase==='demo')hint='留意最后 150 毫秒的右移';
  else hint='避开第 '+s.hot.map(x=>x+1).join('、')+' 格';
  put('hint',hint);
  const status=s.i*2+Number(landed);
  if(shown!==status){
    shown=status;put('announce','第 '+(s.i+1)+' 波，'+hint+'。已躲过 '+score+' 波');
  }
  $('bar').style.transform='scaleX('+Math.max(0,1-s.clock/A.impact)+')';
  if(phase==='review'){
    $('scrub').value=time;put('stamp',time+' ms');
    for(const [i,b] of Array.from($('picks').children).entries()){
      const on=String(s.i===i);
      if(b.getAttribute('aria-pressed')!==on)b.setAttribute('aria-pressed',on);
    }
    put('reason',explain(s));
    if(!playingBack)put('replay',exact&&count>1?'从本波看':'看回放');
  }
}
function explain({shot,i,hot}){
  const moves=run.events.filter(e=>e.at<=shot.time);
  const e=moves.at(-1);
  const outcome='第 '+(i+1)+' 波在 '+shot.time+' ms 落下，红格为 '+hot.map(x=>x+1).join('、')+'。';
  const lanes='落地时，本地在第 '+(shot.client+1)+' 格，服务器在第 '+(shot.server+1)+' 格。';
  if(!e)return outcome+'落地前没有移动指令。'+lanes;
  let reason='最后一次'+(e.dir===1?'右移':'左移')+'发生在 '+e.at+' ms，';
  if(e.drop)reason+='这条指令丢失了。'+(cfg.predict?'本地在 '+e.ack+' ms 撤销预测。':'服务器没有移动。');
  else{
    reason+='服务器在 '+e.arrive+' ms 收到';
    const delta=e.arrive-shot.time;
    reason+=delta>0?'，比火球晚了 '+delta+' ms。':delta>-A.travel/2?'，距离落地不足半步。':'。';
    if(!cfg.predict)reason+='本地在 '+e.ack+' ms 收到回执。';
  }
  const losses=moves.filter(m=>m.drop).length;
  const lost=losses&&!e.drop?' 此前有 '+losses+' 条指令丢失。':'';
  const tip=run.shots.length===1&&cfg.lag>90&&cfg.predict&&!e.drop?' 单程延迟调到 90 ms 试试。':'';
  return outcome+reason+lost+lanes+tip;
}
function compare(){
  const changed=cfg.lag!==original.lag||cfg.loss!==original.loss||cfg.predict!==original.predict;
  const count=run.shots.length;
  const label=changed?'原局闪避 '+baseline.score+' → 重算 '+run.score:'闪避 '+run.score+' / '+count;
  const result=count===6&&run.score===6?'六波全躲开！':'';
  put('summary',result+label+' · 判定不同 '+run.misses+' 次');
  $('restore').disabled=!changed;
  const picks=$('picks');
  if(picks.children.length!==count){
    picks.replaceChildren();
    run.shots.forEach((s,i)=>{
      const b=document.createElement('button');
      b.onclick=()=>seek(A.strike(i));
      picks.appendChild(b);
    });
  }
  run.shots.forEach((s,i)=>{
    const b=picks.children[i];
    b.dataset.wrong=s.mismatch;
    b.textContent=(i+1)+' · '+(s.mismatch?'分歧':s.hit?'受击':'躲开');
    b.setAttribute('aria-label','第 '+(i+1)+' 波，服务器判定'+(s.hit?'受击':'闪避')+(s.mismatch?'，本地不同':''));
  });
}
function stop(){
  cancelAnimationFrame(frame);playingBack=false;slowUntil=0;
  put('slow','¼× 慢放');put('replay','看回放');
}
function seek(t){
  stop();time=t;paint();
}
function finish(){
  stop();original={...cfg};baseline=run;
  const pick=run.shots.find(s=>s.mismatch)||run.shots.find(s=>s.hit)||run.shots.at(-1);
  time=pick.time;shown=-1;mode('review');$('scrub').max=end();
  compare();paint();
  if(document.activeElement===document.body)$('start').focus({preventScroll:true});
  put('announce','回放。'+$('summary').textContent+'。'+$('reason').textContent);
}
function tick(){
  const elapsed=(performance.now()-anchor)/(slowUntil?4:1);
  time=Math.min(end(),Math.max(0,Math.round(elapsed)));
  if(slowUntil&&time>=slowUntil)return seek(slowUntil);
  if((phase==='demo'&&time>=A.impact)||(phase==='play'&&time===end()))return finish();
  paint();
  if(time===end())return stop();
  frame=requestAnimationFrame(tick);
}
function go(){
  anchor=performance.now()-time*(slowUntil?4:1);tick();
}
function start(example){
  stop();time=0;shown=-1;
  inputs=example?A.demo.slice():[];
  if(example){
    mode('ready');apply(A.defaults);
  }
  run=A.simulate(inputs,cfg,example?1:A.attacks.length);
  mode(example?'demo':'play');
  $('start').focus({preventScroll:true});
  if($('start').getBoundingClientRect().bottom>innerHeight||$('wave').getBoundingClientRect().top<0)
    document.querySelector('.topline').scrollIntoView({block:'start'});
  if(example&&reduced.matches)return finish();
  go();
}
function pause(){
  if(phase==='drill')stopDrill();
  else if(phase==='play'){
    time=Math.min(end(),Math.round(performance.now()-anchor));
    if(time>=end())return finish();
    stop();mode('paused');paint();
  }else if(phase==='demo')finish();
  else if(playingBack)seek(time);
}
function move(dir){
  if(phase!=='play')return;
  const at=Math.round(performance.now()-anchor);
  if(at>=end()||at-(inputs.at(-1)?.at??-Infinity)<A.cooldown)return;
  inputs.push({at,dir});
  run=A.simulate(inputs,cfg);time=at;
  paint();
}
$('start').onclick=()=>{
  if(phase==='play'||phase==='demo')pause();
  else if(phase==='paused'){mode('play');go()}
  else start(false);
};
$('demo').onclick=()=>start(true);
$('restore').onclick=()=>{
  apply(original);
  $('lag').focus();
};
function currentStrike(){
  return A.strike(Math.min(run.shots.length-1,Math.floor(time/A.cycle)));
}
$('impact').onclick=()=>seek(currentStrike());
$('slow').onclick=()=>{
  if(slowUntil)return seek(time);
  stop();slowUntil=currentStrike();time=slowUntil-600;playingBack=true;
  put('slow','暂停慢放');put('replay','暂停回放');go();
};
$('replay').onclick=()=>{
  if(playingBack)return seek(time);
  if(time===end())time=0;
  else if(time%A.cycle===A.impact)time-=A.impact;
  playingBack=true;put('replay','暂停回放');go();
};
$('scrub').oninput=()=>seek(+$('scrub').value);
$('settings').oninput=change;
$('help').onclick=()=>{pause();$('rules').showModal()};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
window.addEventListener('blur',pause);
for(const [id,dir] of [['left',-1],['right',1]]){
  const b=$(id);
  b.onpointerdown=e=>{if(e.button===0)move(dir)};
  b.onclick=e=>{if(!e.detail)move(dir)};
}
window.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey||$('rules').open||e.target.tagName==='INPUT')return;
  if(e.key==='Escape'&&(phase==='play'||phase==='paused')){
    if(!e.repeat)$('start').click();
    return;
  }
  const dir=({arrowleft:-1,arrowright:1,a:-1,d:1})[e.key.toLowerCase()];
  if(!dir||phase!=='play')return;
  e.preventDefault();
  if(!e.repeat)move(dir);
});
// A drill uses a separate playback clock. The match, configuration, score and
// review cursor survive entering and leaving it, even midway through a replay.
const policies=['snap','smooth','rewind'];
const cleared=new Set();
let prior,record,policy='snap',trialTime,trialFrame=null,passed=false;
const tips={
  snap:'收到纠正就回到确认位置，等下一步的回执。',
  smooth:'把拉回过程摊开。试试把追赶时间调短。',
  rewind:'回到确认位置，再重演还没有回执的按键。'
};
function stopDrill(){
  if(trialFrame!==null)cancelAnimationFrame(trialFrame);
  trialFrame=null;
  put('showFix',reduced.matches?'单步':'慢放');
}
function drawDrill(t){
  trialTime=t;
  const s=A.correction(record,policy,+$('duration').value,t);
  const landed=t>=s.shot.time;
  window.arenaScene.draw(local,s,true,reduced.matches);
  window.arenaScene.draw(server,s,false,reduced.matches);
  lane('localLane',s.local,s.shot.seen,landed,s.shot.client);
  lane('serverLane',s.authority,s.shot.hit,landed,s.shot.server);
  put('wave',t+' ms');
  put('score',landed?'判定 · '+(s.shot.hit?'受击':'躲开'):'距落地 '+(s.shot.time-t)+' ms');
  const delta=Math.abs(s.local.x-s.authority.x).toFixed(2);
  put('hint',(t<record.ack?'预测中':t===record.ack?'收到纠正':'纠正后')+' · 相差 '+delta+' 格');
  $('bar').style.transform='scaleX('+Math.max(0,1-(t-record.start)/(s.shot.time-record.start))+')';
  $('track').value=t;
  return s;
}
function setPolicy(id){
  policy=id;
  stopDrill();
  passed=false;
  const own=record.index===3;
  put('verify',own?'比较':'验算');
  $('clue').hidden=own;
  for(const p of policies)$(p).setAttribute('aria-pressed',String(id===p));
  $('duration').disabled=id!=='smooth';
  put('durationValue',$('duration').value+' ms');
  drawDrill(trialTime);
  put('feedback',tips[id]);
}
function preset(index){
  record=A.recording(index,inputs);
  $('lesson').value=String(index);
  const own=index===3;
  Object.assign(document.body.dataset,{
    goal:'比较三种位置纠正方式',
    start:'切换纠正方式再点验算',
    win:own?'对照三种落地误差':'满足本题的纠正要求'
  });
  put('objective',own?'你的操作 · 单程 180 ms，第一步丢失。比较落地误差。':A.drills[index].goal);
  const after=record.pending.map(e=>e.dir===1?'→':'←').join(' ');
  const arrow=record.events[0].dir===1?'右':'左';
  put('tape','首步'+arrow+'移丢失 · '+record.ack+' ms 纠正 · '+(after?'待确认 '+after:'无待确认')+' · '+record.shot.time+' ms 落地');
  $('track').min=record.start;$('track').max=record.end;
  trialTime=record.shot.time;
  $('duration').value=240;
  setPolicy(index===2?'rewind':'snap');
}
function enterDrill(index){
  if(phase==='play'||phase==='demo')return;
  prior={phase,focus:document.activeElement,top:scrollY};
  stop();
  $('fromRun').hidden=$('own').hidden;
  phase='drill';document.body.dataset.phase=phase;
  $('drill').hidden=false;
  $('review').hidden=$('foot').hidden=true;
  $('lab').setAttribute('aria-expanded','true');put('lab','返回原局');
  preset(index);
  scrollTo(0,0);
  $(policy).focus({preventScroll:true});
}
function leaveDrill(){
  stopDrill();$('drill').hidden=true;
  $('lab').setAttribute('aria-expanded','false');put('lab','纠正挑战');
  mode(prior.phase);paint();
  prior.focus.focus({preventScroll:true});
  scrollTo(0,prior.top);
}
$('lab').onclick=()=>phase==='drill'?leaveDrill():enterDrill(0);
$('own').onclick=()=>enterDrill(3);
$('lesson').onchange=()=>preset(+$('lesson').value);
for(const id of policies)$(id).onclick=()=>setPolicy(id);
$('duration').oninput=()=>setPolicy('smooth');
$('track').oninput=()=>{stopDrill();drawDrill(+$('track').value)};
$('atAck').onclick=()=>{stopDrill();drawDrill(record.ack)};
$('atHit').onclick=()=>{stopDrill();drawDrill(record.shot.time)};
$('clue').onclick=()=>{stopDrill();put('feedback',A.drills[record.index].tip)};
$('showFix').onclick=()=>{
  if(trialFrame!==null)return stopDrill();
  const first=trialTime>=record.shot.time?record.start:trialTime;
  if(reduced.matches){
    const steps=[record.start,...record.events.map(e=>e.at),record.ack-1,record.ack,
      Math.round((record.ack+record.shot.time)/2),record.shot.time].sort((a,b)=>a-b);
    drawDrill(trialTime>=record.shot.time?record.start:steps.find(t=>t>trialTime));
    return;
  }
  put('showFix','暂停');
  const epoch=performance.now();
  function step(){
    const t=Math.min(record.shot.time,first+Math.round((performance.now()-epoch)/5));
    drawDrill(t);
    if(t>=record.shot.time)return stopDrill();
    trialFrame=requestAnimationFrame(step);
  }
  step();
};
$('verify').onclick=()=>{
  stopDrill();
  if(passed){
    if(cleared.size===A.drills.length)return leaveDrill();
    preset(A.drills.findIndex((_,i)=>!cleared.has(i)));$(policy).focus({preventScroll:true});return;
  }
  const s=drawDrill(record.shot.time);
  if(record.index===3){
    const errors=policies.map(p=>$(p).textContent+' '+A.correction(record,p,+$('duration').value).delta.toFixed(2));
    put('feedback','落地误差（格）　'+errors.join(' · '));
    return;
  }
  passed=s.passed;
  if(passed){
    cleared.add(record.index);
    const opt=$('lesson').options[record.index];
    if(!opt.text.startsWith('✓'))opt.text='✓ '+opt.text;
    put('verify',cleared.size===A.drills.length?'返回':'下一题');
    put('feedback','✓ '+cleared.size+' / 3　'+['轻轻落地！120 ms 内追上确认位置，没有瞬移。','躲开了！重演左移，保留了还没确认的那一步。','这次来不及躲，拉回后画面与受击判定一致。'][record.index]);
  }else{
    put('feedback',record.index===0&&s.jump>0?'还会瞬移 '+s.jump.toFixed(1)+' 格。换个方式缓冲一下。':
      '落地相差 '+s.delta.toFixed(2)+' 格。点「纠正点」看看当时发生了什么。');
  }
};
document.addEventListener('keydown',e=>{
  if(phase==='drill'&&e.key==='Escape'&&!$('rules').open&&!e.repeat)leaveDrill();
});
window.arenaScene.ready().then(()=>{
  mode('ready');paint();$('help').hidden=$('lab').hidden=false;document.querySelector('main').hidden=false;
}).catch(()=>{
  const warning=document.createElement('p');
  warning.textContent='竞技场图像加载失败，请检查本地文件是否完整。';
  document.body.appendChild(warning);
});
})();
