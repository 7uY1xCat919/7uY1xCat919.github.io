(function(){
'use strict';
const E=window.Economy,$=id=>document.getElementById(id),dialog=$('dialog'),sheet=$('sheet');
const storage='amao.economy.v1',archive=[];
let won=[],s,pick;
try{const history=JSON.parse(sessionStorage.getItem(storage));won=E.weeks.map((_,i)=>history?.[i]===true)}catch{}
const node=(tag,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;n.className=cls;return n};
function button(id,label,fn,cls=''){
 const b=node('button',label,cls);b.id=id;b.onclick=fn;return b;
}
const signed=v=>v>0?'+'+v:String(v);
const week=()=>E.weeks[s.level];
const day=i=>'周'+E.days[i];
const eventName=n=>n>0?'红包 +'+n:n<0?'修港 '+n:'平日';
function popup(title,...parts){
 $('caption').textContent=title;
 sheet.replaceChildren(...parts.map(x=>typeof x==='string'?node('p',x):x));
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;
}
function levels(){
 popup('猫港手册 · '+won.filter(Boolean).length+' / 3',...E.weeks.map((w,i)=>button('level'+i,
  (won[i]?'✓ ':'')+'0'+(i+1)+' · '+w.name,()=>{dialog.close();start(i)})));
}
const firstBrief={...document.body.dataset};
function start(i){
 if(s?.book.length===7)archive[s.level]=s;
 s=E.start(i);pick=1;
 Object.assign(document.body.dataset,[
  firstBrief,
  {goal:'七天内卖出至少39条鱼',start:'先看红包再选行动开市',win:'每晚20币能买至少4条'},
  {goal:'卖满45条且每晚鱼价不超5币',start:'看哪天缺鱼再决定何时派船',win:'周末保留96至144币'}
 ][i]);
 render();
}
function choose(i){
 if(!E.available(s,i))return;
 pick=i;preview();
}
function trade(){
 if(!E.available(s,pick))return;
 const prior=E.quote(s,pick);
 s=E.settle(s,pick);pick=1;
 if(E.win(s)){
  won[s.level]=true;
  try{sessionStorage.setItem(storage,JSON.stringify(won))}catch{}
  window.dispatchEvent(new CustomEvent('amao:design-pass',{detail:{stage:s.level+1,
   result:'卖出 '+s.sold+' 条鱼 · 最高夜价 '+s.peak+' 币 · 余 '+s.cash+' 币'}}));
 }
 render(prior);
}
function undo(){
 if(!s.book.length)return;
 if(s.book.length===7)archive[s.level]=s;
 pick=s.book.at(-1).order;
 s=E.replay(s.level,s.book.slice(0,-1).map(r=>r.order));render();
}
function advice(head,tip,bad=false){
 $('head').textContent=head;$('tip').textContent=tip;
 $('advice').classList.toggle('bad',bad);
}
function preview(prior){
 const r=E.quote(s,pick);
 for(const b of $('orders').children)b.setAttribute('aria-pressed',b.id==='a'+pick);
 const last=s.book.at(-1);
 const alert=week().power&&r.power<4;
 $('trade').textContent='开市 · '+E.orders[pick].name;
 $('cash').textContent=(pick===1?'流通 ':'预计流通 ')+r.cash+' 币';
 $('price').textContent='鱼价 '+r.price+' 币';
 $('power').textContent='20 币买 '+Math.floor(20/r.price)+' 条';
 const news=last?day(last.day)+'卖了 '+last.sold+' 条。':(s.level||pick!==1?'点「开市」确认。':'试试发赏金再开市。');
 const cause=r.close>r.price?'抢购涨至':r.close<r.price?'积压降至':'夜价维持';
 advice('预计卖 '+r.sold+' 条 · '+cause+' '+r.close+' 币',
  news+'到货 '+r.supply+'，想买 '+r.demand+'。'+(alert?'今晚 20 币只够 '+r.power+' 条！':'今晚 20 币能买 '+r.power+' 条。'),alert);
 window.showEconomy(s,r,prior);
}
function render(prior){
 const w=week(),i=s.book.length,end=i===7,passed=E.win(s);
 $('title').textContent='0'+(s.level+1)+' · '+w.name;
 $('mission').textContent=w.task;
 $('day').textContent=end?'本周收市':day(i)+' '+(w.events[i]?eventName(E.morning(s).event):'');
 $('total').textContent='已卖 '+s.sold+' 条';
 $('undo').disabled=!i;
 $('hint').hidden=passed;
 $('week').replaceChildren(...w.stock.map((count,j)=>{
  const old=s.book[j];
  const b=button('day'+j,'',()=>details(j),old?'past':'');
  b.setAttribute('aria-haspopup','dialog');
  if(i===j)b.setAttribute('aria-current','date');
  b.append(node('b',day(j)),node('small',old?'卖'+old.sold:count+'条'));
  b.setAttribute('aria-description',old?'已卖 '+old.sold+' 条鱼，'+E.orders[old.order].name:'到货 '+count+' 条鱼，'+eventName(w.events[j]));
  if(s.level)b.append(node('small',old?E.orders[old.order].short:w.events[j]?signed(w.events[j]):'‒'));
  return b;
 }));
 $('advice').toggleAttribute('data-game-result',end);
 $('trade').hidden=end;$('next').hidden=!end;
 if(!end){
  $('orders').replaceChildren(...E.orders.slice(0,w.boats?4:3).map((a,k)=>{
   const b=button('a'+k,'',()=>choose(k));
   b.disabled=!E.available(s,k);
   b.append(node('b',a.name+(k===3?' ×'+s.boats:'')),node('small',b.disabled?k===3?'已用完':'币不足':a.note));
   return b;
  }));
  preview(prior);return;
 }
 $('cash').textContent='流通 '+s.cash+' 币';
 $('price').textContent='末价 '+s.price+' 币';
 $('power').textContent='20 币买 '+s.book.at(-1).power+' 条';
 const base=E.forecast(E.start(s.level));
 $('orders').replaceChildren(...[['成交',s.sold+' 条'],['最高夜价',s.peak+' 币'],['比照常增减',signed(s.sold-base.sold)+' 条']].map(([label,value])=>{
  const box=node('div','','metric');box.append(node('small',label),node('b',value));return box;
 }));
 const reasons=E.problems(s);
 advice(passed?'达标！小鱼干分到家':'还差一点 · '+reasons[0],
  passed?['赏金带动成交，周末流通量守住上限。','烟花收回多余猫币，庆典七晚都买得起鱼。','冷藏船补上缺口，修港后仍有足够猫币。'][s.level]:
  reasons.length>1?reasons.slice(1).join('，')+'。点提示看改法。':'可撤销回到上一天，或看提示换个方案。',!passed);
 $('next').textContent=passed?s.level===2?'查看战绩':'下一关 ▶':'重试本周';
 window.showEconomy(s,s.book.at(-1),prior);
}
function entry(r,preview=false){
 const box=node('div','','line');
 box.append(node('b',day(r.day)+' · '+E.orders[r.order].name+(preview?'（预计）':'')+' · '+eventName(r.event)),
  node('p','流通 '+r.open+[r.event,r.delta].filter(Boolean).map(n=>(n>0?' + ':' − ')+Math.abs(n)).join('')+' = '+r.cash+' 币'),
  node('p','预算 '+r.budget+' 币 ÷ 鱼价 '+r.price+'，能买 '+r.demand+' 条。到货 '+r.arrivals+(r.order===3?' + 3':'')+'，成交 '+r.sold+' 条，转手 '+r.amount+' 币。'),
  node('p','夜价 '+r.close+' 币，20 币能买 '+r.power+' 条。'));
 return box;
}
function details(j){
 const w=week();
 if(j<=s.book.length)return popup(day(j)+' · 鱼市明细',entry(s.book[j]||E.quote(s,pick),!s.book[j]));
 popup(day(j)+' · 到港预告','预计送来 '+w.stock[j]+' 条鱼。'+(w.events[j]?eventName(w.events[j])+' 币。':'没有额外收支。'),
  '鱼价按前一晚的收市价计算。');
}
function ledger(){
 const issued=s.book.reduce((n,r)=>n+Math.max(0,r.delta)+Math.max(0,r.event),0);
 const sunk=week().cash+issued-s.cash;
 popup('猫币账本 · '+s.book.length+' 天已结',
  node('b','期初 '+week().cash+' + 投放 '+issued+' − 回收 '+sunk+' = '+s.cash+' 币'),
  '买卖只让猫币换手。系统发赏金、发红包会增加流通，卖烟花、收修港费会减少流通。',
  ...(s.book.length<7?[entry(E.quote(s,pick),true)]:[]),...s.book.slice().reverse().map(r=>entry(r)));
}
function compare(last=false){
 const a=last?archive[s.level]:E.forecast(E.start(s.level)),b=E.forecast(s,pick);
 const table=node('table'),row=(cells,heading=false,active=false)=>{
  const tr=node('tr','',''+(active?'active':''));
  tr.append(...cells.map(t=>node(heading?'th':'td',t)));table.append(tr);
 };
 row(['日期','行动','卖鱼','夜价','流通币'],true);
 const pair=(x,y)=>x+' → '+y;
 for(const r of a.book){
  const m=b.book[r.day];
  row([day(r.day),pair(E.orders[r.order].short,E.orders[m.order].short),pair(r.sold,m.sold),pair(r.close,m.close),pair(r.cash,m.cash)],false,r.day===s.book.length);
 }
 const parts=[];
 if(archive[s.level]){
  const group=node('div','','row');
  for(const [id,label,mode] of [['base','全周照常',false],['prior','上次收市',true]]){
   const b=button(id,label,()=>compare(mode));b.setAttribute('aria-pressed',last===mode);group.append(b);
  }
  parts.push(group);
 }
 const diff=b.sold-a.sold;
 popup('同周对比 · '+(last?'上次':'照常')+' → 本次',...parts,
  node('b','成交 '+pair(a.sold,b.sold)+' 条（'+signed(diff)+'） · 最高夜价 '+pair(a.peak,b.peak)+' 币'),
  s.book.length<7?'本次按今天的选择预演，之后每天照常。高亮为今天。':'两次使用相同到货和活动日历。',table,
  '发＝发赏金，常＝照常，收＝卖烟花，船＝派冷藏船。');
}
function hint(){
 const h=E.hint(s),j=s.book.length-h.undo,action=E.orders[h.route[j]];
 const guide=(h.undo?'先撤销 '+h.undo+' 天，回到'+day(j)+'。':'今天')+'选「'+action.name+'」再开市。';
 const answer=node('p','周一到周日依次选 '+h.route.map(a=>E.orders[a].name).join('、')+'。预计成交 '+h.sold+' 条鱼。','line');
 const detail=node('p',guide,'line');
 const all=button('answer','看全周方案',()=>{answer.hidden=false;all.hidden=true;answer.scrollIntoView({block:'nearest'})});
 const one=button('clue','下一步怎么做',()=>{detail.hidden=false;all.hidden=false;one.hidden=true;all.focus()});
 detail.hidden=all.hidden=answer.hidden=true;
 popup('港长提示',h.clue,one,detail,all,answer);
}
$('help').onclick=()=>popup('经营七天鱼市',
 '点行动先看预计销量，点「开市」才算过完一天。剩鱼不留到明天。点周一到周日查明细。',
 '全港拿流通币的四分之一买鱼，按早市价买整条。成交量不超过到货量，买鱼的钱仍在港内流通。',
 '想买的比到货多，晚上就涨 1 币。剩下至少 2 条就跌 1 币。其余不变。鱼价在 2 到 9 币之间，今晚的价格沿用到明早。',
 '日历里的正数是红包，负数是修港费。都在行动前结算，修港费最多收走现有猫币。第三关可调两次冷藏船，每次当天补 3 条鱼。',
 '按 1 至 4 选行动，再按空格开市。Z 撤销一天。本作使用虚构数据，全部在本地模拟。');
$('levels').onclick=levels;$('ledger').onclick=ledger;$('compare').onclick=()=>compare();
$('trade').onclick=trade;$('undo').onclick=undo;$('hint').onclick=hint;
$('reset').onclick=()=>start(s.level);
$('next').onclick=()=>!E.win(s)?start(s.level):s.level===2?levels():start(s.level+1);
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||dialog.open)return;
 if(e.code==='Space'&&document.activeElement===document.body){
  e.preventDefault();if(!e.repeat)trade();
 }
 if(e.repeat)return;
 if(e.key.toLowerCase()==='z')undo();
 if(/^[1-4]$/.test(e.key)&&E.available(s,Number(e.key)-1)){
  choose(Number(e.key)-1);$('trade').focus({preventScroll:true});
 }
});
document.querySelector('main').hidden=false;start(0);
})();
