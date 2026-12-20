(function(){
'use strict';
const E=window.Festival,$=id=>document.getElementById(id),nights=['首夜','次夜','末夜'];
const reduce=matchMedia('(prefers-reduced-motion: reduce)'),draw=window.FestivalScene.prepare($('stage'));
const key='amao-festival-v1';
let wins=[];
try{
 const saved=JSON.parse(sessionStorage.getItem(key));
 if(Array.isArray(saved))wins=E.levels.map((_,i)=>i).filter(i=>saved.includes(i));
}catch{}
let level,rule,day,route,original,last,prior,phase,timeout,paused;
const el=(tag,value,style)=>{const t=document.createElement(tag);t.textContent=value;if(style)t.className=style;return t};
const btn=(id,title,action)=>{const b=el('button',title);b.id=id;b.onclick=action;return b};
function text(id,s){$(id).textContent=s}
function board(){
 const grid=$('grid');
 const money=el('strong','');money.id='budget';grid.append(money);
 for(let d=0;d<3;d++)grid.append(btn('night'+d,'',()=>inspect(d)));
 E.stalls.forEach((s,k)=>{
  const title=el('div',s.name,'stall s'+k);
  title.append(el('small',s.cost+' 券 · '+s.energy+' 力'));
  grid.append(title);
  nights.forEach((_,d)=>{
   const b=btn('slot'+d+k,'',()=>toggle(d,k));
   b.className='slot s'+k;grid.append(b);
  });
 });
}
function show(title,note){
 const running=phase==='running',won=phase==='won',done=won||phase==='lost';
 const night=route.days[day];
 $('advice').toggleAttribute('data-game-result',done&&!title);
 text('title','0'+(level+1)+' · '+rule.name);text('goal',rule.goal);
 text('budget','余 '+(rule.budget-route.cost)+'/'+rule.budget+' 券');
 nights.forEach((name,d)=>{
  const n=$('night'+d);
  n.setAttribute('aria-pressed',String(d===day));
  n.disabled=running;
  n.replaceChildren(el('b',name),el('small',route.days[d].count+' 只'));
  E.stalls.forEach((s,k)=>{
   const b=$('slot'+d+k),on=E.active(route.plan[d],k),sum=route.days[d].visits[k];
   b.disabled=running;
   b.classList.toggle('current',d===day);
   b.setAttribute('aria-pressed',String(on));
   b.setAttribute('aria-label',name+s.name+'，'+(on?'已开，'+sum+' 只，点按撤摊':'开摊需 '+s.cost+' 券'));
   b.textContent=on?'✓ '+sum+' 只':'＋';
  });
 });
 $('teams').replaceChildren(...E.groups.map((g,i)=>{
  const t=night.teams[i];
  const card=el('div','');
  card.append(el('strong',g.name+' ×'+g.size+' · '+t.before+'力'),
   el('span',t.pick<0?t.reason:E.stalls[t.pick].name+(t.reason?' · '+(t.reason.startsWith('撞期')?'撞期':'次选'):' ✓')));
  return card;
 }));
 if(running){
  title=nights[day]+' · '+night.count+' 只到场';
  note=E.names(night.mask)+'。累计 '+night.total+' 人次。';
 }else if(done&&!title){
  title=(won?'达成！':'再试试 · ')+E.result(route);
  note=E.explain(route);
 }else if(!title){
  title='点格子开摊或撤摊 · '+nights[day]+'预演';
  note=level?rule.brief:'先点 ✓ 撤摊，再点末夜的 ＋ 开摊。排好后点「开办灯会」。';
 }
 text('head',title);text('tip',note);
 text('run',running?'跳到结果':won?(level===2?'查看战绩':'下一关 ▶'):done?'调整排期':'开办灯会 ▶');
 $('run').classList.toggle('won',won);
 draw(level,day,night,running,won,reduce.matches);
}
function stop(){clearTimeout(timeout);paused=false}
const firstBrief={...document.body.dataset};
function load(i){
 stop();level=i;rule=E.levels[i];route=original=E.simulate(i,rule.plan);
 Object.assign(document.body.dataset,[
  firstBrief,
  {goal:'给蓝队留足休息时间',start:'先点次夜看蓝队的体力',win:'每队玩过两种摊位'},
  {goal:'三种摊位都要接到客人',start:'点次夜查看哪队不在场',win:'三夜至少来20人次'}
 ][level]);
 phase='plan';day=0;last=prior=null;show();
}
function issuesFor(night){
 return night.teams.map((t,i)=>t.reason&&E.groups[i].name+t.reason).filter(Boolean).join('，');
}
function inspect(d){
 if(phase==='running')return;
 day=d;
 const night=route.days[d];
 show(nights[d]+' · '+night.count+' 只到场',issuesFor(night)||'大家都赶上了喜欢的摊位！');
}
function toggle(d,k){
 if(phase==='running'||$('dialog').open)return;
 const step=E.change(level,route.plan,d,k);
 day=d;
 if(step.over){show('礼券还差 '+step.over+' 张','先点带 ✓ 的格子撤摊，礼券会全额退回。');return}
 phase='plan';route=E.simulate(level,step.plan);
 const action=E.active(route.plan[d],k)?'开了':'撤了';
 const night=route.days[d];
 show(nights[d]+action+E.stalls[k].name+' · 预计 '+night.count+' 只',issuesFor(night)||'三队都有喜欢的摊位。点「开办灯会」看三夜结果。');
}
function finish(){
 stop();day=2;prior=last;last=route;
 phase=route.won?'won':'lost';
 if(route.won){
  if(!wins.includes(level)){
   wins.push(level);
   try{sessionStorage.setItem(key,JSON.stringify(wins))}catch{}
  }
  window.dispatchEvent(new CustomEvent('amao:design-pass',{detail:{stage:level+1,result:E.result(route)}}));
 }
 show();
}
function advance(){
 if(phase!=='running'||paused)return;
 if(day===2||reduce.matches){finish();return}
 day++;show();timeout=setTimeout(advance,1500);
}
function play(){
 if($('dialog').open)return;
 if(phase==='running')finish();
 else if(phase==='won'){if(level===2)levels();else load(level+1)}
 else if(phase==='lost'){phase='plan';day=0;show()}
 else if(!route.cost)show('三夜都没开摊','点一个「＋」放上摊位，再开办灯会。');
 else{phase='running';day=-1;advance()}
}
function popup(title,...nodes){
 if(phase==='running'){
  clearTimeout(timeout);paused=true;draw(level,day,route.days[day],true,false,true);
 }
 text('caption',title);$('sheet').replaceChildren(...nodes);
 $('dialog').showModal();$('dialog').scrollTop=0;
}
function levels(){
 popup('灯会战绩 · '+wins.length+' / 3',...E.levels.map((l,i)=>btn('level'+i,(wins.includes(i)?'✓ ':'')+'0'+(i+1)+' · '+l.name,()=>{
  $('dialog').close();load(i);
 })));
}
function help(){
 popup('怎么玩 · 三夜猫灯会',
  el('p','点「＋」用礼券开摊，点「✓」撤摊并退券。点夜次看当晚谁会来，点舞台上的摊位也能改排。','clue'),
  el('p','同一队一起行动，每夜只逛一个摊。先试最爱，再试次选，没开或体力不足就跳过。每只猫每玩一次计 1 人次。'),
  ...E.groups.map(g=>el('p',g.name+' ×'+g.size+'　首选'+E.stalls[g.likes[0]].name+'，再选'+E.stalls[g.likes[1]].name)),
  el('p','每只猫初始 2 力，每过一夜回 1 力，上限 3 力。摊位标的券是每晚固定开支，力是每只猫玩的消耗。'),
  el('p','按 1 / 2 / 3 切夜，Q / W / E 改捞鱼、击鼓、放灯。R 操作中间按钮，Esc 返回。所有数据均为本地虚构模拟。'));
}
function hint(){
 popup('排期提示 · '+rule.name,el('p',rule.clue,'clue'),btn('answer','看完整排期',()=>{
  $('answer').replaceWith(...rule.sample.map((mask,d)=>el('p',nights[d]+'　'+E.names(mask))),el('p',rule.why,'clue'),el('p','撤掉多余摊位，补上缺的，再开办灯会。'));
  $('close').focus({preventScroll:true});
 }));
}
function compare(){
 const ref=phase==='plan'?last:prior;
 const items=[el('p','同样的九只猫、起始体力和预算。各夜列出到场数。')];
 const table=el('table','');
 function row(values,label=false){
  const tr=el('tr','');
  values.forEach((s,i)=>{const c=el(i&&!label?'td':'th',s);if(!i||label)c.scope=label?'col':'row';tr.append(c)});
  table.append(tr);
 }
 row(['排期',...nights,'人次','集齐'],true);
 function add(name,r){row([name,...r.days.map(n=>n.count),r.total,r.both+' 队'])}
 add('原案',original);if(ref)add('上次',ref);add('当前',route);items.push(table);
 const diff=route.total-original.total;
 items.push(el('p','较原案 '+(diff>0?'+':'')+diff+' 人次。当前用了 '+route.cost+' 券，'+route.kinds+' 摊接客。集齐指玩过两种喜欢的摊位。','clue'));
 route.days.forEach((night,d)=>{
  const was=original.plan[d],gain=night.count-original.days[d].count;
  const change=gain?'（'+(gain>0?'+':'')+gain+' 只）':'';
  items.push(el('strong',nights[d]+' · '+(night.mask!==was?E.names(was)+' → ':'')+E.names(night.mask)+change));
  const info=el('div','');
  night.teams.forEach((t,i)=>info.append(el('p',E.groups[i].name+'　'+t.before+' → '+t.after+' 力　'+(t.pick<0?'':E.stalls[t.pick].name+' ')+t.reason)));
  items.push(info);
 });
 popup('同节对照 · '+rule.name,...items);
}
$('help').onclick=help;$('levels').onclick=levels;$('hint').onclick=hint;
$('run').onclick=play;$('compare').onclick=compare;$('reset').onclick=()=>load(level);
$('stage').onclick=e=>{
 const rect=$('stage').getBoundingClientRect();
 const x=(e.clientX-rect.left)/rect.width*384,y=(e.clientY-rect.top)/rect.height*144;
 const k=Math.floor(x/128);
 if(y>=38&&y<107&&Math.abs(x-(k*128+64))<=52)toggle(day,k);
};
$('dialog').onclose=()=>{
 if(paused&&phase==='running'){paused=false;show();timeout=setTimeout(advance,1500)}
};
window.addEventListener('keydown',e=>{
 if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||$('dialog').open)return;
 const key=e.key.toLowerCase();
 if(/^[123]$/.test(key))inspect(Number(key)-1);
 else if(/^[qwe]$/.test(key))toggle(day,'qwe'.indexOf(key));
 else if(key==='r')play();
});
reduce.addEventListener('change',()=>show());
board();document.querySelector('main').hidden=false;load(0);
})();
