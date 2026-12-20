(function(){
'use strict';
const A=window.Tavern,scene=window.tavernScene,$=id=>document.getElementById(id);
const sides=[$('berry'),$('mint')],done=new Set(),chapters=['一','二','三','四'];
const level=()=>A.levels[state.id],names=t=>t.map(i=>A.names[i]).join('、');
const sideOf=i=>state.teams.findIndex(t=>t.includes(i));
let state,undo=[],previous=[],analysis,drag,suppress,deal,signature;
function put(id,text){$(id).textContent=text}
function node(type,text,cls){
  const el=document.createElement(type);
  if(text!=null)el.textContent=text;
  if(cls)el.className=cls;
  return el;
}
function say(message,tone=''){
  put('line',message);$('line').dataset.tone=tone;
}
function roundStart(next){
  state=next;undo=[];analysis=A.policies(state);
  render();
}
function begin(id){
  previous=[];roundStart(A.create(id));
  if($('night').getBoundingClientRect().top<0)$('night').scrollIntoView({block:'start'});
}
function change(next,msg,enter=[]){
  if(next===state)return;
  undo.push(state);state=next;render(msg,enter);
}
function pickSide(d){
  if(state.turn!==d)state={...state,turn:d};
  render('已选'+A.sides[d]+'，点卡片安排座位');
}
function move(i,d,tip=false){
  const unit=A.party(level(),i);
  const dest=A.choose(state,i,d);
  if(dest===state){
    say(sideOf(i)===d?'已经在这队了':A.sides[d]+' 还差 '+(unit.length+state.teams[d].length-3)+' 个空位','bad');
    return;
  }
  const msg=tip?(d<0?'先撤下 '+names(unit):names(unit)+' → '+A.sides[d]):'';
  change(dest,msg,d<0?[]:unit);
}
function toggle(i){
  if(sideOf(i)!==-1)return move(i,-1);
  const d=state.turn,n=A.party(level(),i).length;
  if(state.teams[d].length+n>3&&state.teams[1-d].length+n<=3)return move(i,1-d);
  if(state.teams.every(t=>t.length+n>3)){
    say(n===2?'双排需要同队两个空位':'座位已满，先点一位客人撤下','bad');return;
  }
  move(i,d);
}
function createRoster(){
  const l=level();
  $('queue').replaceChildren();
  $('queue').style.setProperty('--n',state.pool.length);
  $('queue').dataset.size=state.pool.length;
  for(const i of state.pool){
    const b=node('button',null,'guest');b.id='guest'+i;b.dataset.guest=i;
    const canvas=node('canvas');canvas.width=canvas.height=48;
    canvas.setAttribute('aria-hidden','true');scene.portrait(canvas.getContext('2d'),i);
    const tags=node('span',null,'tags'),party=l.parties.findIndex(p=>p.includes(i));
    if(party!==-1)tags.append(node('b','双排'+'甲乙丙丁'[party]));
    if(l.heal.includes(i))tags.append(node('b','治疗','med'));
    b.append(node('b',l.power[i],'power'),canvas,node('span',A.names[i],'name'),tags,node('span','','badge'));
    b.onclick=e=>{
      if(e.detail&&suppress===i){suppress=null;return}
      toggle(i);
    };
    b.onpointerdown=e=>startDrag(e,i,b);
    $('queue').append(b);
  }
}
function render(msg='',enter=[]){
  const l=level(),v=A.check(state),key=[state.id,state.round,...state.pool].join('/');
  if(signature!==key){signature=key;createRoster()}
  put('night','第'+chapters[state.id]+'夜 · '+l.title);
  put('round','第 '+(state.round+1)+' / '+l.waves.length+' 桌');
  put('goal','每队 3 人 · '+(l.limit?'战力差 ≤ '+l.limit:'两队战力相等')+(l.heal.length?' · 各需治疗':''));
  for(const [d,t] of state.teams.entries()){
    put('sum'+d,v.sum[d]);
    sides[d].setAttribute('aria-pressed',state.turn===d);
    sides[d].setAttribute('aria-description','战力合计 '+v.sum[d]+'，'+(names(t)||'空桌'));
    const seats=$('seats'+d);seats.replaceChildren();seats.setAttribute('aria-hidden','true');
    for(let j=0;j<3;j++)seats.append(node('i',j<t.length?l.power[t[j]]:''));
  }
  put('gap',v.full?'差 '+v.gap:'VS');$('gap').classList.toggle('good',v.ok);
  for(const [n,i] of state.pool.entries()){
    const b=$('guest'+i),d=sideOf(i),urgent=A.last(state,i);
    b.setAttribute('aria-pressed',d!==-1);b.dataset.side=d;
    b.querySelector('.badge').textContent=d===-1?(urgent?'末轮':''):A.sides[d];
    b.setAttribute('aria-description',['战力 '+l.power[i],urgent?'本轮必须入座':'',d===-1?'待匹配':'点按撤下','快捷键 '+(n+1)].filter(Boolean).join('，'));
  }
  for(const [id,off] of [['undo',!undo.length],['back',!previous.length],['clear',state.teams.every(t=>!t.length)]]){
    $(id).setAttribute('aria-disabled',off);
  }
  $('diagnosis').hidden=true;
  $('serve').setAttribute('aria-expanded','false');
  $('serve').toggleAttribute('data-blocked',!v.ok);
  put('serve',v.ok?'确认对局 ✓':v.full?'检查阵容':'确认对局');
  if(!analysis.feasible.length)say('这批客人无法配齐，请回上一桌调整','bad');
  else if(v.full)say(v.ok?'两队已就绪，可以确认对局':v.issue,v.ok?'good':'bad');
  else if(msg)say(msg);
  else say('点客人加入'+A.sides[state.turn]+'，还差 '+(3-state.teams[state.turn].length)+' 人');
  put('note',state.id===0?'卡片数字是战力。点桌子换队，再点已入座的客人可撤下。':'双排伙伴必须同队。标有「末轮」的客人这桌就要上场。');
  scene.paint(state,enter);
}
function target(e){
  const el=document.elementFromPoint(e.clientX,e.clientY);
  return sides.findIndex(b=>b.contains(el));
}
function startDrag(e,i,b){
  if(e.button!==0||!e.isPrimary||drag)return;
  suppress=null;drag={b,i,id:e.pointerId,x:e.clientX,y:e.clientY};
  b.setPointerCapture(e.pointerId);
}
function endDrag(e){
  if(!drag||e&&e.pointerId!==drag.id)return;
  const {b,id,i,ghost}=drag;
  drag=null;sides.forEach(b=>b.classList.remove('over'));
  if(b.hasPointerCapture(id))b.releasePointerCapture(id);
  if(!ghost)return;
  suppress=i;ghost.remove();
  if(e?.type==='pointerup'){
    const d=target(e);
    if(d!==-1)move(i,d);
  }
}
document.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  if(!drag.ghost){
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<8)return;
    const ghost=node('canvas',null,'ghost');ghost.width=ghost.height=48;
    ghost.setAttribute('aria-hidden','true');scene.portrait(ghost.getContext('2d'),drag.i);
    document.body.append(ghost);drag.ghost=ghost;
  }
  drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';
  const hover=target(e);sides.forEach((b,i)=>b.classList.toggle('over',i===hover));
});
// A drag belongs to the table. Cancel only its native touch gesture so that
// the browser doesn't consume the very next tap as the end of a fling.
$('queue').addEventListener('touchmove',e=>{
  if(drag?.ghost&&e.cancelable)e.preventDefault();
},{passive:false});
for(const type of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,endDrag);
window.addEventListener('blur',()=>endDrag());
function openLevels(){
  $('levels').replaceChildren();
  A.levels.forEach((l,i)=>{
    const b=node('button','第'+chapters[i]+'夜 · '+l.title);
    b.dataset.level=i;b.append(node('span',done.has(i)?'已通关':l.waves.length+' 桌'));
    b.onclick=()=>{$('chapters').close();begin(i)};
    $('levels').append(b);
  });
  $('chapters').showModal();
}
function outlook(teams){
  const result=A.forecast(state,teams);
  if(!result)return '';
  if(result.gap===null)return '下一桌没法同时满足双排、治疗和末轮要求。';
  return '下一桌战力差最小为 '+result.gap+'，'+(result.valid?'有 '+result.valid+' 种排法达标。':'超过上限 '+level().limit+'。');
}
function ledger(){
  const v=A.check(state),l=level();
  const upcoming=state.round+1<l.waves.length;
  put('lookahead',!upcoming?'本桌是今晚最后一桌。所有在场客人都要入座。':
    v.ok?'按现在的排法，'+names(v.rest)+' 留到下一桌。'+outlook(state.teams):'本桌配好后，再来看下一桌的战力差。上一桌留下的客人会排到队首。');
  const box=$('arrivals');box.replaceChildren();
  let offset=l.waves.slice(0,state.round+1).reduce((a,b)=>a+b,0);
  for(let n=state.round;n<l.waves.length;n++){
    const now=n===state.round;
    const ids=now?state.pool:Array.from({length:l.waves[n]},()=>offset++);
    const list=node('ul');
    for(const i of ids){
      const cell=node('li'),img=node('canvas');
      img.width=img.height=48;img.setAttribute('aria-hidden','true');scene.portrait(img.getContext('2d'),i);
      const name=node('span',A.names[i]+' · '+l.power[i]);
      const pair=l.parties.findIndex(p=>p.includes(i)),tags=[];
      if(pair>=0)tags.push('双排'+'甲乙丙丁'[pair]);
      if(l.heal.includes(i))tags.push('治疗');
      if(A.last(state,i))tags.push('末轮');
      if(tags.length)name.append(node('small',tags.join(' ')));
      cell.append(img,name);list.append(cell);
    }
    box.append(node('h3','第 '+(n+1)+' 桌 · '+(now?'正在等候':'新增预约')),list);
  }
  $('ledger').showModal();$('ledger').scrollTop=0;
}
function compare(){
  const box=$('methods'),v=A.check(state);
  box.replaceChildren();
  function row(label,intro,r,index){
    const item=node('div',null,'method'),top=node('div');
    top.append(node('h3',label));
    if(index>=0){
      const b=node('button','试用这组');b.dataset.plan=index;
      b.onclick=()=>{
        $('policies').close();change({...state,teams:r.teams,turn:0},'',r.teams.flat());
      };
      top.append(b);
    }
    item.append(top,node('small',intro));
    if(r.full){
      const outcome=r.issue||(analysis.canFinish(r)?'可以排完整晚':outlook(r.teams)+'后续无完整解');
      item.append(node('p',r.sum.join(' 对 ')+(r.rest.length?' · 留下 '+names(r.rest):'')+' · '+outcome));
    }
    box.append(item);
  }
  row('我的安排',v.full?'按当前两队计算':'还没坐满，可以试用下面的排法',v,-1);
  row('先到先排','优先让排在前面的客人上场，按顺序分队。',analysis.samples[0],0);
  row('只看战力','取战力差最小的第一组，不考虑等待和治疗。',analysis.samples[1],1);
  put('space','双排始终同队。合并两队互换后，共 '+analysis.count+' 种排法，其中 '+analysis.valid+' 种符合本桌要求，'+analysis.feasible.length+' 种能排完整晚。这里提前知道后续来客。');
  $('policies').showModal();
}
function diagnose(v){
  const reasons=[],l=level();
  if(!v.full)reasons.push('还差 '+(6-state.teams.flat().length)+' 人，两队各需 3 人');
  if(v.leave.length)reasons.push(names(v.leave)+'本桌必须上场');
  if(l.heal.length)state.teams.forEach((t,d)=>{
    if(!t.some(i=>l.heal.includes(i)))reasons.push(A.sides[d]+' 需要治疗');
  });
  if(v.full&&v.gap>l.limit)reasons.push(v.sum.join(' 对 ')+'，战力差 '+v.gap+'，上限 '+l.limit);
  if(!analysis.feasible.length)reasons.push('当前候场名单无解，请撤回上一桌');
  $('diagnosis').hidden=false;
  $('serve').setAttribute('aria-expanded','true');
  $('adjust').hidden=!analysis.feasible.length;
  put('adjust',v.full?'试用建议':'安排一组');
  put('problems',reasons.join('。\n')+'。');
  $('diagnosis').scrollIntoView({block:'nearest'});
}
$('adjust').onclick=()=>{
  if(!A.check(state).full)stepHint();
  else{
    // Prefer the valid seating that changes the fewest assignments.
    let best,score=-1;
    for(const row of analysis.feasible)for(const teams of [row.teams,[...row.teams].reverse()]){
      const keep=teams.reduce((sum,t,d)=>sum+t.filter(i=>sideOf(i)===d).length,0);
      if(keep>score){score=keep;best=teams}
    }
    if(best)change({...state,teams:best},'',best.flat());
  }
  $('serve').focus();
  if(A.check(state).ok)say('建议已就座，点撤销可恢复原阵容','good');
};
function serve(){
  const v=A.check(state);
  if(!v.ok){say(v.issue,'bad');diagnose(v);return}
  deal=A.next(state);
  const end=!deal.pool.length,possible=analysis.canFinish(v);
  if(end)done.add(state.id);
  put('resultTitle',end?'第'+chapters[state.id]+'夜 · 全员匹配成功':possible?'这桌匹配成功':'这桌配齐了，下一桌怎么办？');
  put('tally',deal.round*6+' 人已匹配 · 最大战力差 '+Math.max(...deal.history.map(x=>x.gap))+' · 无人离开');
  $('matches').replaceChildren();
  deal.history.forEach((m,n)=>{
    const bill=node('div',null,'bill'),title=node('div');
    title.append(node('b','第 '+(n+1)+' 桌'),node('b',m.sum.join(' 对 ')));
    bill.append(title,node('p',names(m.teams[0])+'　对　'+names(m.teams[1])));
    $('matches').append(bill);
  });
  const takeaways=['把队列前半直接分给一队容易失衡。下一夜要为后来的人留搭档。','眼前势均力敌，也要看留下的两个人能不能与下一批组队。','治疗不能同时分给两队，提前消耗太多治疗会影响后面。','这间酒馆知道整晚的来客顺序。实际匹配时，下一批人和到达时间往往还未知。'];
  put('lesson',end?takeaways[state.id]:'留下 '+names(v.rest)+'，下一桌必须安排他们。'+outlook(state.teams)+(possible?'':'后续没有完整解，可以回去换人。'));
  put('next',!end?'下一桌':state.id<3?'下一夜':'选关');
  $('receipt').showModal();
}
function forward(){
  $('receipt').close();
  if(deal.pool.length){
    previous.push({state,undo});
    roundStart(deal);
  }else if(state.id<3)begin(state.id+1);
  else openLevels();
}
function undoMove(){
  if(!undo.length)return;
  state=undo.pop();render();
}
function stepHint(){
  if(!analysis.feasible.length){say('点「上一桌」调整留下的客人','bad');return}
  const tip=A.hint(state,analysis.feasible);
  if(tip)move(tip.i,tip.side,true);else say('这一桌能顺利接到后面，确认对局吧','good');
}
sides.forEach((b,d)=>b.onclick=()=>pickSide(d));
$('night').onclick=openLevels;
$('book').onclick=ledger;
$('help').onclick=()=>$('rules').showModal();
$('undo').onclick=undoMove;
$('hint').onclick=stepHint;
$('clear').onclick=()=>{
  if(state.teams.some(t=>t.length))change({...state,teams:[[],[]],turn:0});
};
$('compare').onclick=compare;
$('back').onclick=()=>{
  if(!previous.length)return;
  const last=previous.pop();undo=last.undo;state=last.state;analysis=A.policies(state);
  render();
};
$('serve').setAttribute('aria-controls','diagnosis');
$('serve').onclick=serve;
$('next').onclick=forward;
$('return').onclick=()=>$('receipt').close();
$('restart').onclick=()=>{$('receipt').close();begin(state.id)};
document.addEventListener('keydown',e=>{
  if(!state||e.ctrlKey||e.metaKey||e.altKey||e.repeat||drag||document.querySelector('dialog[open]'))return;
  const key=e.key.toLowerCase();
  if(key==='a'||key==='d')pickSide(key==='a'?0:1);
  if(key==='z')undoMove();
  if(/^[1-8]$/.test(key)&&state?.pool[+key-1]!=null)toggle(state.pool[+key-1]);
});
scene.init().then(()=>{
  document.querySelector('main').hidden=false;$('help').hidden=false;begin(0);
}).catch(err=>{
  document.body.append(node('p','酒馆加载失败，请检查本地文件是否完整。'));console.error(err);
});
})();
