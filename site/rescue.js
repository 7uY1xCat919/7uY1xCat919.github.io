(function(){
'use strict';
const $=id=>document.getElementById(id),E=window.RescueEngine,draw=window.RescueScene.build($('sea'),play),key='amao.rescue.v1';
let s,history,wins=[];
try{const old=JSON.parse(sessionStorage.getItem(key));wins=E.levels.map((_,i)=>old?.[i]===true)}catch{}
function el(tag,text){
  const n=document.createElement(tag);n.textContent=text;return n;
}
function button(id,text,fn){
  const b=el('button',text);b.id=id;b.onclick=fn;return b;
}
function begin(i,focus=false){s=E.start(i);history=[s];render();if(focus)$('resume').focus()}
function play(id){
  const next=E.advance(s,id);
  if(next===s)return;
  const byKey=document.activeElement===$(id);
  history.push(next);s=next;
  if(s.done){wins[s.level]=true;try{sessionStorage.setItem(key,JSON.stringify(wins))}catch{}}
  render(id.startsWith('pick')?Number(id.slice(4)):-1);
  if(byKey)(s.done?$('next'):s.failed?$('undo'):$(id)||$('pick0'))?.focus({preventScroll:true});
}
function render(grab=-1){
  const l=E.levels[s.level],actions=$('actions');
  $('title').textContent='0'+(s.level+1)+' · '+l.title;
  $('waves').textContent=s.done?'安全返航':'剩 '+E.remaining(s)+' / '+l.budget+' 浪';
  $('ack').textContent=s.ack+' 号';
  $('range').textContent=E.oldest(s)+' – '+E.latest(s)+' 号';
  $('hp').textContent='♥ '+s.hp;
  $('head').textContent=s.head;$('note').textContent=s.note;
  $('report').className='row '+(s.done?'win':s.failed?'fail':'');
  $('job').textContent=s.done?'战报已补齐':!s.connected?'选择重连方式':'捞战报 · 第 '+s.gen+' 代';
  $('stash').textContent=s.connected?'暂存 '+(s.stash.join('、')||'空'):'每次捞箱用 1 浪';
  $('undo').disabled=history.length<=1;
  $('next').hidden=!s.done;$('hint').hidden=s.done;
  $('next').textContent=s.level===E.levels.length-1?'再出航 ▶':'下一关 ▶';
  actions.className=s.connected?'boxes':'';
  if(s.done){
    actions.replaceChildren(el('strong','✓ 追到 '+s.ack+' 号 · 血量 '+s.hp));
  }else if(!s.connected){
    actions.replaceChildren(...['resume','snapshot'].map((id,k)=>{
      const b=button(id,'',()=>play(id));
      b.append(el('strong',k?'完整快照':'断点续传'),el('span',k?'取整份 · 5 浪':'补缺口 · 1 浪'));
      b.disabled=!E.choices(s).includes(id);return b;
    }));
  }else{
    actions.replaceChildren(...s.boxes.map((box,i)=>{
      const id='pick'+i,b=button(id,'',()=>play(id));
      b.className=box.life===1?'urgent':'';
      b.append(el('strong',box.id+' 号'),el('span',(s.level===3?box.gen+'代 ':'血量 ')+E.deltaText(box.delta)),el('em','剩 '+box.life+' 浪'));
      b.disabled=s.failed;b.setAttribute('aria-label','第 '+(i+1)+' 箱 '+[...b.children].map(n=>n.textContent).join(' '));
      return b;
    }));
    if(!s.boxes.length)actions.append(el('strong','没有可打捞的战报'));
  }
  draw(s,s.failed?-1:grab);
}
$('undo').onclick=()=>{if(history.length>1){history.pop();s=history.at(-1);render()}};
$('reset').onclick=()=>begin(s.level);
$('next').onclick=()=>begin((s.level+1)%E.levels.length,true);
const dialog=$('dialog');
function open(title,...parts){
  $('caption').textContent=title;
  $('content').replaceChildren(...parts.map(n=>typeof n==='string'?el('p',n):n));
  dialog.showModal();dialog.scrollTop=0;
}
$('levels').onclick=()=>open('航线 · '+wins.filter(Boolean).length+' / '+E.levels.length,
 ...E.levels.map((l,i)=>button('level'+i,(wins[i]?'✓ ':'')+'0'+(i+1)+' · '+l.title+(s.level===i?'　当前':''),()=>{
   dialog.close();if(i!==s.level)begin(i,true);
 })));
$('help').onclick=()=>open('救援手册',
 '战斗还在继续。追上服务器的战报，找回角色当前的血量。只有行动才会过浪，随时可以停下来想。',
 '船上已收的下一号还在服务器保留范围里，就用断点续传。否则取完整快照，装载时新来的战报还要捞。',
 '点海上的箱子或下方的号码牌。每浪捞一箱，先救剩 1 浪的。跳号的先暂存，缺口补齐后一起结算。受伤也要如实补回。',
 '只收本代的新战报。重复和旧连接的箱子会被拦下，但打捞也要花时间。撤销能回到上一步。');
$('hint').onclick=()=>{
  const h=E.hint(history);if(!h)return;
  const reveal=button('answer','看下一步',()=>{reveal.replaceWith(el('b',h.answer));$('close').focus()});
  open('领航提示',h.count?'当前路线接不上了。'+h.clue:h.clue,reveal);
};
$('log').onclick=()=>open('航海日志','掉线时收到 '+E.levels[s.level].base+' 号，血量 '+E.levels[s.level].hp+'。',
  ...s.events.map(e=>'第 '+e.turn+' 浪 · '+e.action+'　'+e.head+' · 血量 '+e.hp),
  '已连续收到 '+s.ack+' 号。'+(s.stash.length?'暂存 '+s.stash.join('、')+' 号。':'暂存区为空。'));
begin(0);document.querySelector('main').hidden=false;
})();
