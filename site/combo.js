(function(){
'use strict';
const D=window.Dojo,art=window.ComboArt,$=id=>document.getElementById(id);
const dlg=$('dialog'),sheet=$('sheet'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
const storage='amao.combo.medals.v1';
const rules={buffer:true,cancel:true,slow:false};
let level=0,events=[],began=0,paused=null,finished=null,round,medals=[],loop=0,rendered=-100,compare=null,tapeRules;
try{const cached=JSON.parse(sessionStorage.getItem(storage));medals=D.stages.map((_,i)=>cached?.[i]===true)}catch{}
const lesson=()=>D.stages[level];
const speed=()=>tapeRules?.slow ? 0.5 : 1;
const terminal=r=>['win','goal','fail'].includes(r.status);
function node(tag,text,cls=''){
 const n=document.createElement(tag);n.textContent=text;n.className=cls;return n;
}
function button(id,text,fn){
 const b=node('button',text);b.id=id;b.onclick=fn;return b;
}
function set(id,text){const n=$(id);if(n.textContent!==text)n.textContent=text}
function advice(title,body,bad=false){
 set('head',title);set('tip',body);$('feedback').classList.toggle('bad',bad);
}
function switchView(id,val){$(id).setAttribute('aria-pressed',String(val))}
function settings(){
 for(const id of ['buffer','cancel','slow']){
  switchView(id,rules[id]);$(id).disabled=!!events.length&&!finished;
 }
}
const firstBrief={...document.body.dataset};
function init(i=level){
 level=i;events=[];finished=null;began=0;tapeRules=null;
 $('title').textContent='0'+(level+1)+' · '+lesson().name;
 $('goal').textContent=lesson().goal;
 $('feedback').removeAttribute('data-game-result');
 Object.assign(document.body.dataset,level?{
  goal:['','连出轻击轻击重击','连出重击轻击重击','按出五连击'][level],
  start:['','轻击后在黄区再按轻击','重击后在青区接轻击','先轻击再在青区接重击'][level],
  win:lesson().goal
 }:firstBrief);
 $('sequence').replaceChildren(...[...lesson().keys].map(k=>node('span',D.moves[k].name)));
 $('next').hidden=true;$('replay').disabled=true;
 $('light').disabled=false;$('heavy').disabled=false;
 settings();update(performance.now(),true);
}
function end(r,t){
 finished={r,t};
 $('feedback').setAttribute('data-game-result','');
 if(r.status==='win'){
  medals[level]=true;
  try{sessionStorage.setItem(storage,JSON.stringify(medals))}catch{}
  $('next').hidden=false;set('next',level===D.stages.length-1?'查看战绩':'下一关 ▶');
 }
 $('replay').disabled=false;
 $('light').disabled=true;$('heavy').disabled=true;settings();
}
function meter(r,t){
 const sample=!events.length||!r.tail;
 const w=sample?D.range({key:lesson().keys[0]},lesson().keys[1],rules):r.window;
 const dt=r.tail?t-r.tail.start:0;
 const span=(id,a,b)=>{
  const el=$(id);el.style.left=a+'%';el.style.width=(b-a)+'%';
 };
 if(!w){span('yellow',0,0);span('cyan',0,0);span('green',0,100);$('needle').style.left='calc(100% - 4px)';return}
 const pct=n=>n*100/w.last;
 span('yellow',pct(w.early),pct(w.ready));span('cyan',pct(w.ready),pct(w.normal));span('green',pct(w.normal),100);
 $('needle').style.left='clamp(3px,'+Math.min(100,Math.max(0,pct(dt)))+'%,100% - 4px)';
}
function describe(r,t){
 if(terminal(r)){
  advice(r.status==='win'?'连招成功！':r.status==='goal'?'命中全部动作':'断招了',D.explain(r),r.status!=='win');
  return;
 }
 if(!events.length){
  const goal=lesson(),instruction=goal.buffer&&!rules.buffer?'本关需要提前按，先打开输入缓冲。':
    goal.cancel&&!rules.cancel?'本关需要截断收招，先打开动作取消。':
    level===0?'指针进绿区再轻击。可先开半速。':
    level===1?'第二下轻击在黄区按，等阿猫自动出手，再接重击。':
    level===2?'重击命中后，在青区按轻击，提前结束收招。':'先在青区换招。连续两次轻击时，第二次在黄区按。';
  advice('先按'+D.moves[goal.keys[0]].name+' '+goal.keys[0],instruction);return;
 }
 const dt=t-r.tail.start;
 if(dt<0){advice('已暂存 '+r.tail.key,'这招会自动出手。等指针重新起跑。');return}
 if(!r.next){advice('最后一击','等阿猫打中木桩。');return}
 const w=r.window,key=D.moves[r.next].name+' '+r.next;
 if(dt<w.early)advice('下一招 · '+key,'等指针进入色块。');
 else if(dt<w.ready)advice('可暂存 · '+key,'现在按，阿猫会在可以接招时出手。');
 else if(dt<w.normal)advice('可取消 · '+key,'现在按，直接截断上一招的收招。');
 else if(dt<=w.last)advice('现在接 · '+key,'绿区结束前接上下一招。');
 else advice('错过了','下次试试提前一点按。',true);
}
function update(now,force=false){
 const t=!events.length?0:finished?finished.t:Math.max(events.at(-1).t,Math.round((now-began)*speed()));
 round=finished?.r||D.judge(level,events,tapeRules||rules,t);
 if(!finished&&terminal(round)){end(round,t);force=true}
 if(force||!finished&&events.length){
  set('hits',round.hits+' / '+lesson().keys.length+' 击');
  Array.from($('sequence').children).forEach((el,i)=>{
   const cls=i<round.hits?'hit':i<round.seq.length?'input':i===round.seq.length?'active':'';
   if(el.className!==cls)el.className=cls;
  });
  meter(round,t);describe(round,t);
 }
 if(force||now-rendered>=1000/45){
  const sim=events.length?t:now;
  art.paint($('dojo'),round,sim,now,reduce.matches);rendered=now;
 }
}
function press(key){
 if(dlg.open||finished||document.hidden)return;
 if(paused!==null)resume();
 const now=performance.now();
 if(events.length){
  update(now);if(finished||!round.next)return;
 }else{began=now;tapeRules={...rules}}
 events.push({key,t:Math.round((now-began)*speed())});
 settings();update(now,true);
}
function tick(now){
 loop=0;
 if(document.hidden)return;
 if(compare)renderComparison(now);
 else if(!dlg.open)update(now);
 if(compare||(!dlg.open&&(!reduce.matches||events.length&&!finished)))loop=requestAnimationFrame(tick);
}
function resume(){
 cancelAnimationFrame(loop);loop=0;const now=performance.now();
 if(document.hidden||dlg.open){
  if(paused===null)paused=now;
 }else if(paused!==null){
  if(events.length)began+=now-paused;
  paused=null;
 }
 loop=requestAnimationFrame(tick);
}
function popup(title,...content){
 set('caption',title);$('compare').hidden=true;dlg.classList.remove('dual');
 sheet.replaceChildren(...content.map(x=>typeof x==='string'?node('p',x):x));
 dlg.showModal();dlg.scrollTop=0;resume();
}
function levels(){
 popup('道场记录 · '+medals.filter(Boolean).length+' / '+D.stages.length,...D.stages.map((l,i)=>button('level'+i,
  (medals[i]?'✓ ':'')+'0'+(i+1)+' · '+l.name+'　'+l.keys,()=>{dlg.close();init(i)})));
}
function hint(){
 const solutions=[
  '按 J，再过 650 毫秒按 J。两下轻击就能过关。',
  '打开输入缓冲。按 J，过 450 毫秒按 J，再过 720 毫秒按 K。第二击会等 100 毫秒才出手。',
  '打开动作取消。按 K，过 600 毫秒按 J，再过 600 毫秒按 K。第二击提前截断收招。',
  '两项都开。先按 J，之后每次分别等 420、600、450、700 毫秒，依次按 K、J、J、K。'
 ];
 const p=node('p',solutions[level]+' 半速时把间隔加倍。','plan');p.id='solution';p.hidden=true;
 const b=button('answer','看一套节奏',()=>{p.hidden=false;b.hidden=true;$('close').focus()});
 popup('训练提示',lesson().goal+'。重练后可切换半速。',level===0?'按一次轻击就开始。第二下落在黄色或绿色都能接上。':
   '黄区可以先按一次，等阿猫自动打出去。青区可以换攻击，跳过本来要等的收招时间。',b,p);
}
const flags=r=>'缓冲'+(r.buffer?'开':'关')+' · 取消'+(r.cancel?'开':'关');
function beginReplay(){
 const final=D.judge(level,events,compare.alt);
 const maxTime=r=>Math.max(r.mistake?.at||0,(r.tail?.hit||0)+260);
 compare.end=Math.max(events.at(-1).t+240,maxTime(final),maxTime(finished.r));
 compare.from=performance.now();compare.endState=final;
 set('baseRules',flags(tapeRules));set('altRules',flags(compare.alt));
 switchView('testBuffer',compare.alt.buffer);switchView('testCancel',compare.alt.cancel);
 resume();
}
function replay(){
 if(!finished)return;
 popup('同一段按键 · 半速对照');
 $('compare').hidden=false;dlg.classList.add('dual');
 set('tape','按键时间（毫秒）　'+events.map(e=>e.key+' '+e.t).join(' · '));
 const same=rules.buffer===tapeRules.buffer&&rules.cancel===tapeRules.cancel;
 compare={alt:same?{buffer:!tapeRules.buffer,cancel:!tapeRules.cancel}:{...rules}};
 beginReplay();
}
function renderComparison(now){
 const t=Math.min(compare.end,Math.max(0,(now-compare.from)/2));
 for(const [id,result,rule,final] of [['original','baseResult',tapeRules,finished.r],['alternative','altResult',compare.alt,compare.endState]]){
  const r=t===compare.end?final:D.judge(level,events,rule,t);
  art.paint($(id),r,Math.min(t,r.mistake?.at??Infinity),now,reduce.matches);
  const note=terminal(r)?D.explain(r):r.tail?.start>t?'已暂存，等待出手':'出招中';
  set(result,r.hits+' 击 · '+note);
  $(result).classList.toggle('bad',r.status==='fail'||r.status==='goal');
 }
 $('playback').firstElementChild.style.width=100*t/compare.end+'%';
 if(t===compare.end)compare=null;
}
function rerun(which){
 if(!finished)return;
 const alt={buffer:$('testBuffer').getAttribute('aria-pressed')==='true',cancel:$('testCancel').getAttribute('aria-pressed')==='true'};
 if(which)alt[which]=!alt[which];
 compare={alt};beginReplay();
}
for(const [id,k] of [['light','J'],['heavy','K']]){
 $(id).onpointerdown=e=>{if(e.button===0){press(k);resume()}};
 $(id).onclick=e=>{if(!e.detail){press(k);resume()}};
}
for(const id of ['slow','buffer','cancel'])$(id).onclick=()=>{rules[id]=!rules[id];settings();update(performance.now(),true)};
$('levels').onclick=levels;$('hint').onclick=hint;
$('help').onclick=()=>popup('跟着指针接招',
 '按顺序点轻击和重击，或按 J 和 K。第一招启动指针，失误后按 R 重练。',
 '灰区先等，绿区正常接招。黄区可提前最多 200 毫秒存一次按键。青区可切换轻重击，打断收招。',
 '在起手前开启半速练习，所有按键间隔都可延长一倍。提示里的节奏按正常速度标注。',
 '结束后点「实录对照」，用同一段按键比较两套规则。实录按游戏内速度计时，重放不计成绩。');
$('reset').onclick=()=>{init();resume()};
$('next').onclick=()=>{if(level===D.stages.length-1)levels();else{init(level+1);resume()}};
$('replay').onclick=replay;$('again').onclick=()=>rerun();
$('testBuffer').onclick=()=>rerun('buffer');$('testCancel').onclick=()=>rerun('cancel');
dlg.onclose=()=>{compare=null;resume()};
document.addEventListener('keydown',e=>{
 if(dlg.open||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;
 const key=e.key.toUpperCase();
 if(key==='J'||key==='K'){press(key);resume()}
 else if(key==='R')$('reset').click();
});
document.addEventListener('visibilitychange',resume);
reduce.addEventListener('change',resume);
document.querySelector('main').hidden=false;init();resume();
})();
