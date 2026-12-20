(function(){
'use strict';
const R=window.Rail,$=id=>document.getElementById(id),modal=$('modal'),sheet=$('sheet');
const store='amao-rail-1';
let g=R.start(0),selected=0,wins=new Set(),medals=new Set(),sound=false,synth;
function node(type,parent,content=''){
 const el=document.createElement(type);el.textContent=content;parent.append(el);return el;
}
function save(){
 try{sessionStorage.setItem(store,JSON.stringify({run:g.run,seed:g.seed,history:g.log.map(r=>[r.i,r.act]),selected,wins:[...wins],medals:[...medals]}))}catch{}
}
function restore(){
 try{
  const v=JSON.parse(sessionStorage.getItem(store));
  if(!v||!Array.isArray(v.history)||v.history.length>10)return;
  let restored=R.start(v.run,v.seed);
  for(const [i,act] of v.history){
    if(![0,1,2].includes(i)||!R.available(restored,i,act))return;
    restored=R.step(restored,i,act);
  }
  if(![0,1,2].includes(v.selected))return;
  wins=new Set(v.wins.filter(x=>[0,1,2].includes(x)));
  if(Array.isArray(v.medals))medals=new Set(v.medals.filter(x=>wins.has(x)));
  g=restored;selected=v.selected;
 }catch{}
}
function ring(notes){
 if(!sound)return;
 try{
  synth??=new AudioContext();
  if(synth.state==='suspended')synth.resume().catch(()=>{});
  notes.forEach((hz,i)=>{
   const start=synth.currentTime+.105*i,tone=synth.createOscillator(),v=synth.createGain();
   tone.type='triangle';tone.frequency.value=hz;v.gain.setValueAtTime(.0001,start);
   v.gain.exponentialRampToValueAtTime(.06,start+.015);
   v.gain.exponentialRampToValueAtTime(.0001,start+.26);
   tone.connect(v);v.connect(synth.destination);tone.start(start);tone.stop(start+.28);
  });
 }catch{sound=false}
}
const tickets=R.names.map((name,i)=>{
 const b=node('button',$('stops'));b.id='stop'+i;b.className='stop';
 const t=node('span',b);t.className='ticket';
 const line=node('b',t,name+' '),mode=node('em',line),desc=node('small',t);
 b.onclick=()=>{selected=i;ring([392,523]);render()};
 b.onkeydown=e=>{
  if(['ArrowLeft','ArrowRight'].includes(e.key)){
   e.preventDefault();const to=(i+(e.key==='ArrowLeft'?2:1))%3;
   tickets[to].b.focus();tickets[to].b.click();
  }
 };
 return {b,mode,desc};
});
function actionName(s,act){
 if(act==='up')return s.rate===0?'试跑 10%':s.rate===10?'扩大到 50%':s.rate===50?'升至 100%':s.hold?'本站已隔离':'本站已全量';
 return {watch:'观察一班',rush:'直达全量',back:'回滚本站'}[act];
}
function message(s){
 if(g.outcome==='win')return [R.medal(g)?'线路达标 · ★ 稳健站长':'线路达标 · 安全收车',g.reason+(R.medal(g)?'':'下次三站都从 10% 试跑可获章。')];
 if(g.outcome)return [g.errors>R.runs[g.run].limit?'登录失败人数超限':'班次用完了',g.reason];
 const danger=g.stations.find(t=>!t.hold&&R.alarm(t));
 if(danger)return [danger.name+' 告警 · 最近 20 人有 '+R.total(danger.last)+' 人失败','选中告警站，回滚旧版以隔离故障。'];
 if(g.turn===0)return ['全量开通正常站，故障站回滚隔离',g.run===0?'点击车站，试跑新版本。三站都从 10% 起步并通关，可获稳健站长勋章。':R.runs[g.run].note];
 if(s.hold)return ['已隔离 '+s.name+' · 旧版服务中','登录异常得到控制。点另一座车站继续试跑。'];
 if(!s.rate)return ['下一站 · '+s.name,'先试跑 10 人。每走一班，其他已开通的车站也会接待新玩家。'];
 if(s.last.length<20&&R.total(s.last)>0)return ['样本还少，先别急着回滚','再观察一班。最近 20 人中有 3 人或更多失败，列车才会发出告警。'];
 if(s.rate===100)return [s.name+' 已全量运行','选另一站继续。仍需全量或隔离 '+g.stations.filter(t=>!R.done(t)).map(t=>t.name).join('、')+'。'];
 if(g.run===2&&s.rate===10)return ['小流量暂时正常','午夜有重载风险。先扩大到 50%，看失败人数有没有突增。'];
 return ['暂时正常 · 本班全线新增失败 '+g.log.at(-1).delta+' 人',s.rate===10?'可逐步放量，也可直达全量来节省班次。':'可升至 100%，再派车到下一站。'];
}
function render(){
 const s=g.stations[selected],run=R.runs[g.run];
 $('journeys').textContent='线路 '+wins.size+'/3';
 $('title').textContent=run.name;
 $('time').textContent='剩 '+(run.turns-g.turn)+' 班';
 $('impact').textContent='失败 '+g.errors+' / '+run.limit+' 人';
 $('impact').classList.toggle('danger',g.errors>=run.limit);
 tickets.forEach(({b,mode,desc},i)=>{
   const t=g.stations[i];
   b.setAttribute('aria-pressed',String(i===selected));
   mode.textContent=t.hold?'已隔离':R.alarm(t)?'告警 '+t.rate+'%':t.rate?t.rate+'%':'旧版';
   mode.className=t.hold||R.alarm(t)?'danger':'';
   desc.textContent=t.samples?'失败 '+t.errors+' / '+t.samples:'尚未发车';
 });
 $('selected').textContent=s.name+' · '+(s.hold?'已隔离':s.rate?'试用 '+s.rate+'%':'待发车');
 $('metric').textContent='最近 '+s.last.length+' 人 · 失败 '+R.total(s.last);
 $('dots').replaceChildren();
 for(let i=0;i<20;i++){
   const el=node('span',$('dots'),s.last[i]?'×':'');
   el.className=i>=s.last.length?'':s.last[i]?'error':'ok';
 }
 const [title,detail]=message(s);
 $('status').textContent=title;$('detail').textContent=detail;
 $('status').classList.toggle('danger',g.outcome==='fail'||g.stations.some(t=>R.alarm(t)&&!t.hold));
 $('actions').hidden=!!g.outcome;$('final').hidden=!g.outcome;
 $('hint').hidden=!!g.outcome;$('log').disabled=!g.turn;
 $('next').hidden=g.outcome!=='win';
 $('next').textContent=g.run===2?'换一张班表':'下一条线路';
 for(const a of R.fields){
  $(a).disabled=!R.available(g,selected,a);
  $(a).textContent=actionName(s,a);
 }
 window.railScene(g,selected);save();
}
function focusStop(){tickets[selected].b.focus({preventScroll:true})}
function newGame(run,seed=0){
 if(modal.open)modal.close();g=R.start(run,seed);selected=0;render();focusStop();
}
for(const a of R.fields)$(a).onclick=()=>{
 const updated=R.step(g,selected,a);
 if(updated===g)return;
 g=updated;
 if(g.outcome==='win')wins.add(g.run);
 if(R.medal(g))medals.add(g.run);
 ring(g.outcome==='win'?[523,659,784,1047]:g.outcome==='fail'?[330,247,196]:g.log.at(-1).delta?[392,294]:[523,659]);
 render();
 if(g.outcome)$(g.outcome==='win'?'next':'retry').focus({preventScroll:true});
 else if($(a).disabled)focusStop();
};
$('retry').onclick=()=>newGame(g.run,g.seed);
$('next').onclick=()=>g.run===2?newGame(2,(g.seed+1)%6):newGame(g.run+1);
function popup(title){
 $('caption').textContent=title;sheet.replaceChildren();modal.showModal();modal.scrollTop=0;
}
function choice(id,text,fn,main=false){
 const b=node('button',sheet,text);b.id=id;b.onclick=fn;if(main)b.className='main';return b;
}
const p=text=>node('p',sheet,text);
$('journeys').onclick=()=>{
 popup('选择线路');
 p('选线路会重新发车，已通关的记录会保留。稳健站长勋章 '+medals.size+' / 3。');
 R.runs.forEach((r,i)=>choice('run'+i,(medals.has(i)?'★ ':wins.has(i)?'✓ ':'')+(i+1)+' · '+r.name+'　'+r.turns+' 班　最多失败 '+r.limit+' 人',()=>newGame(i),i===g.run));
 p(R.runs[g.run].note);
};
$('help').onclick=()=>{
 popup('站长手册');
 p('每座车站代表一个区服，每班都有 100 名新玩家到站。点车站，把新版本开放给其中的 10%、50% 或 100%。其余玩家沿用旧版。');
 p('每次操作消耗一班，所有开通的区服都会接客。观察一班会维持全线当前比例。车票上显示累计失败人数和试用人数。');
 p('色块记录最近 20 位试用玩家，× 表示登录失败。凑满 20 人且至少失败 3 人才会告警。这时回滚能隔离故障站。提前回滚只会停运并清空这组色块，累计失败人数依然保留。');
 p('在班次用完前让正常站全部开通，故障站隔离。全线累计失败人数不能超过上限。可随时点提示，或查看运行记录。');
 p('让三站都从 10% 试跑起步并通关，可获稳健站长勋章。告警门槛是本局模拟规则。');
 choice('sound',sound?'关闭音效':'开启音效',()=>{sound=!sound;ring([523,659,784]);$('sound').textContent=sound?'关闭音效':'开启音效'});
};
$('restart').onclick=()=>{
 popup('重新排班');
 p('同局重试会保留故障位置。更换班表后，车站的情况也会变化。');
 choice('same','同局重试',()=>newGame(g.run,g.seed),true);
 choice('shuffle','更换班表',()=>newGame(g.run,(g.seed+1)%6));
};
$('hint').onclick=()=>{
 const {i,act,why}=R.suggest(g),t=g.stations[i];
 popup('站长提示');
 p(t.name+' · '+why);
 const d=node('details',sheet);node('summary',d,'直接看建议操作');
 node('p',d,'选中「'+t.name+'」，点「'+actionName(t,act)+'」。');
 p('只根据已看到的样本建议下一步。若剩余班次或容错人数不足，可重开本局。');
};
$('log').onclick=()=>{
 popup('运行记录');
 p('每行列出本班新增失败人数 / 试用人数。');
 const list=node('ol',sheet);list.id='journal';
 [...g.log].reverse().forEach((r,j)=>{
   const li=node('li',list);
   node('b',li,'第 '+(g.turn-j)+' 班 · '+r.name+' '+r.label);
   node('strong',li,'+'+r.delta+' 人');
   node('span',li,r.stats.map((a,i)=>R.names[i]+' '+(a.hold?'隔离':a.batch?a.lost+'/'+a.batch:'旧版')).join('　'));
 });
};
document.addEventListener('keydown',e=>{if(e.repeat&&(e.key==='Enter'||e.key===' '))e.preventDefault()});
restore();document.querySelector('main').hidden=false;render();
})();
