(function(){
'use strict';
const A=window.Auction,$=id=>document.getElementById(id),dialog=$('dialog'),sheet=$('sheet');
const storage='amao.auction.v1';
let history,s,won=[];
try{const old=JSON.parse(sessionStorage.getItem(storage));won=A.lots.map((_,i)=>old?.[i]===true)}catch{}
const lot=()=>A.lots[s.level];
const node=(tag,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;n.className=cls;return n};
function button(id,text,handler,cls=''){
 const b=node('button',text,cls);b.id=id;b.onclick=handler||(()=>step(id));return b;
}
function reset(i){s=A.start(i);history=[s];draw()}
function advise(headline,message,bad=false){
 $('head').textContent=headline;$('tip').textContent=message;$('advice').classList.toggle('bad',bad);
}
function step(id){
 const next=A.act(s,id);
 if(next.error){advise('再看一眼',next.error,true);return}
 s=next.state;history.push(s);
 if(s.phase==='win'){
  won[s.level]=true;
  try{sessionStorage.setItem(storage,JSON.stringify(won))}catch{}
 }
 draw();
 if(document.activeElement===document.body&&document.querySelector(':focus-visible')===null&&keyboardMode){
  const target=s.phase==='read'?document.querySelector('#bids button:enabled'):document.querySelector('#action button');
  target?.focus({preventScroll:true});
 }
}
function bidCard(b,i){
 const rec=s.records.find(r=>r.i===i),sel=s.picked===i;
 const btn=button('bid'+i,'',null,rec?'seen':'');
 btn.dataset.who=b.who;
 btn.disabled=!A.actions(s).includes(btn.id);
 if(sel)btn.setAttribute('aria-pressed','true');
 btn.append(node('span',b.key+' 单','stamp'),node('b',A.names[b.who]+' '+b.amount+' 金'),
  node('small','发出 '+b.sent+' ms'),node('strong',rec?(rec.deny?'已退单':'已冻 '+rec.delta+' 金'):'到达 '+b.at));
 return btn;
}
function showAmounts(i){
 const n=node('button');n.disabled=true;n.dataset.who=i;
 const paid=s.winner===i;
 n.append(node('b',A.names[i]),node('small','可用 '+s.coins[i]+' 金'),node('strong',paid?'已付 '+s.seller+' 金':'冻结 '+s.held[i]+' 金'));
 return n;
}
function draw(){
 const phase=s.phase,l=lot(),active=['read','decide'].includes(phase),final=phase==='win';
 $('title').textContent='0'+(s.level+1)+' · '+l.name;
 $('treasure').textContent=l.item;
 $('price').textContent=(s.winner>=0?'成交 ':'现价 ')+(s.seller||A.price(s))+' 金';
 $('undo').disabled=history.length===1;
 $('hint').hidden=final;
 $('brief').textContent=active?'截止 1000 毫秒 · '+s.records.length+' / '+l.bids.length+' 单已处理':s.winner===-1?'收件结束。把拍品交给最高有效出价者。':'卖家到账 '+s.seller+' 金 · 共冻结 '+(s.held[0]+s.held[1])+' 金';
 $('bids').setAttribute('aria-label',active?'按到达时间选取出价单':'买家余额');
 $('bids').replaceChildren(...(active?l.bids.map(bidCard):[0,1].map(showAmounts)));
 const box=$('action');box.replaceChildren();
 if(phase==='read'){
  const last=s.records.at(-1);
  advise('点最早到达的待办单',last?.deny||l.note);
  box.append(button('replay','收件慢放 ▶',replay));
 }else if(phase==='decide'){
  const b=l.bids[s.picked],delta=Math.max(0,b.amount-s.held[b.who]);
  advise(A.names[b.who]+'的 '+b.key+' 单 · '+b.at+' 毫秒到达',l.note);
  box.append(button('hold','冻结 '+delta+' 金',null,'gold'),button('reject','退单'));
 }else if(phase==='close'){
  advise('落槌给谁？','确认最高有效出价。落槌后，钱会从赢家的冻结款中划给卖家。');
  for(const i of [0,1])box.append(button('pay'+i,A.names[i]+'落槌',null,'gold'));
 }else if(phase==='refund'){
  advise('谁的钱还没退？','只有赢家要实际付款。把落败者的冻结款解开，送回钱包。');
  for(const i of [0,1])box.append(button('back'+i,'解冻'+A.names[i],null,'gold'));
 }else{
  advise('成交！'+A.names[s.winner]+'拍下'+l.item,'两位买家的冻结款已清零。点「账本」可核对每笔出价和付款。');
  const end=s.level===A.lots.length-1;
  box.append(button('next',end?'查看战绩':'下一关 ▶',()=>end?levels():reset(s.level+1),'gold'));
 }
 window.showAuction(s);
}
function popup(name,...content){
 $('caption').textContent=name;
 sheet.replaceChildren(...content.map(n=>typeof n==='string'?node('p',n):n));
 dialog.showModal();dialog.scrollTop=0;
}
function levels(){
 popup('拍卖手册 · '+won.filter(Boolean).length+' / '+A.lots.length,...A.lots.map((l,i)=>button('level'+i,
  (won[i]?'✓ ':'')+'0'+(i+1)+' · '+l.name+'　'+l.item,()=>{dialog.close();reset(i)})));
}
function replay(){
 const start=800,end=1020;
 const pos=t=>(t-start)*100/(end-start)+'%';
 const rack=node('div','','rack');
 const label=node('div','','cut');label.textContent='1000 截止';rack.append(label);
 for(const b of lot().bids){
  const row=node('div','','track'),lane=node('div','','lane'),flight=node('i');
  row.dataset.who=b.who;
  row.append(node('b',b.key+' 单 · '+A.names[b.who]+' '+b.amount+' 金'),node('small',b.sent+' → '+b.at+' 毫秒'));
  flight.style.left=pos(b.sent);
  flight.style.width=(b.at-b.sent)*100/(end-start)+'%';
  flight.style.animationDelay=(b.sent-start)*15+'ms';
  flight.style.animationDuration=(b.at-b.sent)*15+'ms';
  if(b.at>=A.cut)flight.className='past';
  lane.append(flight);row.append(lane);rack.append(row);
 }
 const again=button('again','再放一次',()=>{
  for(const flight of rack.querySelectorAll('i'))for(const animation of flight.getAnimations()){
   animation.cancel();animation.play();
  }
 });
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)again.hidden=true;
 popup('收件慢放','从第 800 毫秒开始观察。横条从发出时起跑，到服务器收到时停下。右端触到红线就晚了。',rack,again);
}
$('help').onclick=()=>popup('最后一秒',
 '你替猫猫拍卖行处理最后一秒的所有出价。时间已经停住，慢慢核对。1 秒是 1000 毫秒（ms）。',
 '每次点到达时间最早的待办单。到达时间必须小于 1000 毫秒，出价要高于现价，每张单号只登记一次。有效就冻结，否则退单。',
 '两位买家各有 100 金。冻结款暂时不能用。自己追价时只补差额。最后落槌给最高有效报价者，收款后解冻落败者的金币。',
 '数字键 1 至 3 选择出价单。进入处理环节后，1 和 2 对应底栏中间的两个按钮。按 Z 撤销。');
$('hint').onclick=()=>{
 const [clue,answer]=A.hint(s),p=node('p',answer,'line');p.hidden=true;p.id='solution';
 const b=button('answer','看答案',()=>{p.hidden=false;b.hidden=true;$('close').focus()});
 popup('拍卖师提示',clue,b,p);
};
$('ledger').onclick=()=>{
 const rows=[node('p','起价 '+lot().opening+' 金。到达时间从最后一秒开始计，1000 毫秒整截止。')];
 for(const r of s.records){
  const b=lot().bids[r.i],line=node('div','','line');
  line.append(node('b',b.at+' 毫秒 · '+b.key+' 单 · '+A.names[b.who]+' '+b.amount+' 金'),node('p',r.deny?'退单。'+r.deny:'接受出价，新冻 '+r.delta+' 金。'));
  rows.push(line);
 }
 if(!s.records.length)rows.push('尚未处理出价。');
 if(s.winner>=0)rows.push(A.names[s.winner]+'付款 '+s.seller+' 金，卖家已收到。');
 if(s.phase==='win'&&s.records.some(r=>r.delta&&lot().bids[r.i].who!==s.winner))rows.push(A.names[1-s.winner]+'的冻结款已全部返还。');
 for(const i of [0,1])rows.push(node('b',A.names[i]+'　可用 '+s.coins[i]+' 金 · 冻结 '+s.held[i]+' 金'));
 popup('竞价账本 · '+lot().item,...rows);
};
$('levels').onclick=levels;
$('undo').onclick=()=>{if(history.length>1){history.pop();s=history.at(-1);draw()}};
$('reset').onclick=()=>reset(s.level);
let keyboardMode=false;
document.addEventListener('pointerdown',()=>{keyboardMode=false});
document.addEventListener('keydown',e=>{
 keyboardMode=true;
 if(e.metaKey||e.ctrlKey||e.altKey||e.repeat||dialog.open)return;
 if(e.key.toLowerCase()==='z')$('undo').click();
 if(/^[1-3]$/.test(e.key)){
  const i=Number(e.key)-1;
  if(s.phase==='read')$('bid'+i)?.click();
  else if(s.phase!=='win')$('action').children[i]?.click();
 }
});
document.querySelector('main').hidden=false;reset(0);
})();
