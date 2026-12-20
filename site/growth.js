(function(){
'use strict';
const E=window.GrowthEngine,$=id=>document.getElementById(id),dialog=$('dialog');
const reduce=matchMedia('(prefers-reduced-motion: reduce)'),key='amao.growth.v1';
let stage,plan,selected,last,previous,battle,now,clock,start,won=[];
try{
 const saved=JSON.parse(sessionStorage.getItem(key));
 won=E.stages.map((_,i)=>saved?.[i]===true);
}catch{}
const map=()=>E.stages[stage];
const same=(a,b)=>a.every((v,i)=>v===b[i]);
const node=(tag,txt,cls='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=txt;return n};
const button=(id,txt,on)=>{const b=node('button',txt);b.id=id;b.onclick=on;return b};
function tell(head,tip,bad=false){
 $('head').textContent=head;$('tip').textContent=tip;$('advice').classList.toggle('bad',bad);
}
function card(i){
 const name=E.names[i],boss=i===4;
 const el=boss?button('boss','',scout):button('slot'+i,'',()=>pick(i));
 if(boss){el.classList.add('boss');el.setAttribute('aria-haspopup','dialog')}
 el.classList.add('slot');
 el.append(node('strong',name),node('small',''),node('b',''),node('span',''));
 return el;
}
const cards=E.names.map((_,i)=>card(i));
$('board').append(...cards);
function hud(hp,xp){
 $('rank').textContent='Lv.'+E.level(xp);
 $('hp').textContent='♥ '+hp+'/12';
 $('atk').textContent='攻 '+E.attack(xp);
 $('xp').textContent='经验 '+xp;
}
function paint(){
 window.showGrowth(stage,selected,battle||last,now,reduce.matches);
}
function draw(){
 $('title').textContent='0'+(stage+1)+' · '+map().name;
 let xp=0;
 for(const [i,el] of cards.entries()){
  const prize=plan[i],[health,damage]=map().foes[i],rank=E.level(xp);
  if(typeof prize==='number')xp+=prize;
  el.children[1].textContent=health+'血 '+damage+'攻';
  el.children[2].textContent=i===4?'侦察':E.label(prize);
  el.disabled=!!battle;
  const result=last?.rows[i];
  const line=last?(result?(result.hp?'余 '+result.hp+' 血':'倒下'):'未到达'):'入场 Lv.'+rank;
  el.children[3].textContent=line;
  el.dataset.prize=typeof prize==='number'?'star':prize||'boss';
  el.classList.toggle('current',now?.j===i);
  el.classList.toggle('down',!!last?.rows[i]&&!last.rows[i].foe);
  el.classList.toggle('blocked',!!last?.rows[i]?.foe);
  if(i<4){
   el.setAttribute('aria-pressed',String(selected===i));
   el.setAttribute('aria-description','第'+(i+1)+'战，击败后得'+E.label(prize)+'，入场等级'+rank+'。点两格交换战利品。');
  }
 }
 hud(now?.hp??12,now?.xp??0);
 for(const id of ['help','levels','compare','hint'])$(id).disabled=!!battle;
 $('run').textContent=battle?'看结局 ▸':last?'再跑一次':'出发 ▶';
 $('next').hidden=!last?.won;
 $('next').textContent=stage===E.stages.length-1?'战绩':'下一关 ▶';
 $('controls').classList.toggle('clear',!!last?.won);
 $('advice').toggleAttribute('data-game-result',!!last&&selected===null);
 $('hint').hidden=!!last?.won;
 if(selected!==null){
  tell('已选'+E.names[selected]+' · '+E.label(plan[selected]),'点另一格交换掉落，再点原格取消。');
 }else if(last){
  const row=last.last;
  const lesson=[
   '首战升到 2 级，赤菇少反击 2 次，省下 4 血。',
   '火羽后吃鱼干，3 血回到 8 血，扛住铁卫。',
   '双击砍出 10 点伤害，少挨火羽 1 次反击。'
  ][stage];
  const why=last.won?lesson:
   '挨了 '+row.counters+' 次反击，每次扣 '+row.damage+' 血。换掉落再试。';
  tell(E.result(last),why,!last.won);
 }else if(!battle){
  tell(map().task,'点两格交换奖励，再点「出发」。打赢才拿到奖励。');
 }
 paint();
}
function reset(i){
 cancelAnimationFrame(clock);
 stage=i;plan=map().loot.slice();battle=last=previous=now=selected=null;
 draw();
}
function pick(i){
 if(battle)return;
 if(selected===null||selected===i){selected=selected===i?null:i;draw();return}
 plan=E.swap(plan,selected,i);
 if(last)previous=last;
 last=now=selected=null;
 draw();
 tell(map().task,'奖励已换好。点「出发」实战，或点「对比」预演。');
}
function finish(){
 if(!battle)return;
 cancelAnimationFrame(clock);
 last=battle;now=last.frames.at(-1);battle=null;
 if(last.won){
  won[stage]=true;
  try{sessionStorage.setItem(key,JSON.stringify(won))}catch{}
  window.dispatchEvent(new CustomEvent('amao:design-pass',{detail:{stage:stage+1,result:'Lv.'+E.level(last.xp)+' '+E.result(last)}}));
 }
 draw();
}
function animate(t){
 if(!battle)return;
 const elapsed=t-start;
 if(reduce.matches||elapsed>=battle.ms){finish();return}
 const f=battle.frames.find(k=>k.ms+k.duration>elapsed);
 if(f!==now){
  now=f;
  const row=battle.rows[f.j];
  let line=E.names[f.j]+'剩 '+f.foe+' 血，阿猫还剩 '+f.hp+' 血。';
  if(f.type==='loot'){
   const reward=row.prize==='heal'?'鱼干回复 '+row.heal+' 血':E.label(row.prize);
   line=reward+(E.level(row.xp)<E.level(row.after)?'，升级！攻击升至 '+E.attack(row.after)+'。':'，向下一站出发！');
  }
  tell('第 '+(f.j+1)+' 战 · '+E.names[f.j],line);
  hud(f.hp,f.xp);
  cards.forEach((el,i)=>el.classList.toggle('current',f.j===i));
 }
 window.showGrowth(stage,null,battle,now,false,(elapsed-f.ms)/f.duration);
 clock=requestAnimationFrame(animate);
}
function embark(){
 if(battle){finish();return}
 selected=now=last=null;battle=E.run(stage,plan);start=performance.now();
 if(reduce.matches){finish();return}
 draw();animate(start);
}
function popup(title,...items){
 $('caption').textContent=title;
 $('sheet').replaceChildren(...items.map(t=>typeof t==='string'?node('p',t):t));
 dialog.showModal();dialog.scrollTop=0;
}
function levels(){
 popup('山路手册 · '+won.filter(Boolean).length+' / '+E.stages.length,...E.stages.map((s,i)=>button('level'+i,
  (won[i]?'✓ ':'')+'0'+(i+1)+' · '+s.name+'　'+['升级','补给','双击'][i],()=>{dialog.close();reset(i)})));
}
function hints(){
 const full=node('p',map().target.map(E.label).join(' → ')+'。按从左到右排好，再点「出发」。','line');
 full.id='solution';full.hidden=true;
 const tactic=node('p',map().tactic,'line');tactic.hidden=true;
 const answer=button('answer','查看完整方案',()=>{answer.hidden=true;full.hidden=false;$('close').focus()});
 answer.hidden=true;
 const more=button('more','下一条提示',()=>{more.hidden=true;tactic.hidden=answer.hidden=false;answer.focus()});
 popup('山路提示',map().clue,more,tactic,answer,full);
}
function scout(){
 const [life,damage]=map().foes[4],current=last||E.run(stage,plan);
 const xp=plan.reduce((v,p)=>v+(typeof p==='number'?p:0),0),power=E.attack(xp);
 const bonus=plan[3]==='rush';
 const hits=Math.max(1,Math.ceil(life/power)-Number(bonus)),need=(hits-1)*damage+1;
 const entry=current.rows[4]?.start;
 popup('侦察首领 · 狮王',
  '狮王有 '+life+' 血，每次反击扣 '+damage+' 血。按当前掉落排法，走到山顶时阿猫有 '+power+' 攻'+(bonus?'，首刀伤害翻倍':'')+'。',
  node('p','击败狮王需要 '+hits+' 刀。它会反击 '+(hits-1)+' 次，至少带 '+need+' 血进场。','line'),
  (last?'刚才的实战':'当前预演')+(entry?'能带 '+entry+' 血进场，'+(entry>=need?'足够取胜。':'还差 '+(need-entry)+' 血。'):'在'+E.names[current.last.j]+'这里就会倒下。'));
}
function compare(){
 const before=previous||E.run(stage,map().loot),after=last||E.run(stage,plan);
 const grid=node('div','','grid');
 grid.append(node('b','山路'),node('b',previous?'上次实战':'原版预演'),node('b',last?'本次实战':'当前预演'));
 E.names.forEach((name,i)=>{
  grid.append(node('strong',name));
  for(const r of [before,after]){
   const row=r.rows[i],cell=node('div','','cell');
   if(!row){cell.textContent='未到达';grid.append(cell);continue}
   const tag=row.foe?'倒下':i===4?'胜利':E.label(row.prize);
   cell.append(node('b','Lv.'+E.level(row.xp)+' · '+tag));
   cell.append(node('small','挨 '+row.counters+' 次 · 余 '+row.hp+' 血'));
   if(row.heal)cell.append(node('small','实际回复 '+row.heal+' 血'));
   if(row.bonus)cell.append(node('small','首刀 '+row.power*2+' 点'));
   const meter=node('i','');meter.style.width=row.hp/12*100+'%';cell.append(meter);grid.append(cell);
  }
 });
 const changed=after.rows.find((r,i)=>r.power!==before.rows[i]?.power||r.hp!==before.rows[i]?.hp||r.bonus!==before.rows[i]?.bonus);
 const was=changed&&before.rows[changed.j];
 const swing=was?'打'+E.names[was.j]+'时，首刀从 '+was.power*(was.bonus?2:1)+' 到 '+changed.power*(changed.bonus?2:1)+'，反击次数从 '+was.counters+' 到 '+changed.counters+'，战后生命从 '+was.hp+' 到 '+changed.hp+'。':
  same(before.plan,plan)?'两边掉落相同。返回后交换两格，再来比较。':'两套安排在已到达的战斗中表现相同。';
 popup('同路对比 · '+map().name,'绿条表示领取掉落后的生命。两边都从 12 血出发。',grid,swing);
}
$('trail').onclick=e=>{
 const rect=$('trail').getBoundingClientRect(),i=Math.floor(5*(e.clientX-rect.left)/rect.width);
 if(i>=0&&i<4)pick(i);
 else if(i===4&&!battle)scout();
};
$('levels').onclick=levels;
$('hint').onclick=hints;
$('compare').onclick=compare;
$('run').onclick=embark;
$('next').onclick=()=>stage===E.stages.length-1?levels():reset(stage+1);
$('reset').onclick=()=>reset(stage);
$('help').onclick=()=>popup('把战利品摆到山路上',
 '从左往右连打五场。打赢才领取奖励，生命不会自动补满。点狮王可侦察。',
 '阿猫有 12 血、3 攻，每刀先手。敌人若存活就按攻击力反击一次，任一方血量归零便结束战斗。',
 '累计 4、8 经验时，攻击升到 5、7。第二关的鱼干回复 5 血，最高 12。第三关的双击让下一战首刀伤害翻倍。',
 '数字键 1 至 4 选格，G 出发或跳过演出，R 重置。开启系统减弱动效可直接看结果。数据为本地虚构模拟。');
document.addEventListener('keydown',e=>{
 if(e.repeat||dialog.open||e.altKey||e.ctrlKey||e.metaKey)return;
 if(/^[1-4]$/.test(e.key))pick(Number(e.key)-1);
 else if(e.key.toLowerCase()==='r')reset(stage);
 else if(e.key.toLowerCase()==='g'||(e.code==='Space'&&(e.target===document.body||e.target===$('run')))){e.preventDefault();embark()}
});
reduce.addEventListener('change',()=>{if(battle&&reduce.matches)finish();else paint()});
document.querySelector('main').hidden=false;reset(0);
})();
