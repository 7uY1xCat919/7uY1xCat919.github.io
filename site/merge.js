(function(){
'use strict';
const M=window.MergeEngine,$=id=>document.getElementById(id),view=window.MergeScene.build($('village'));
const storage='amao.merge.v1';
let s,stage,history=[],parcels,doors,checked=false,wins=[];
try{const saved=JSON.parse(sessionStorage.getItem(storage));wins=M.levels.map((_,i)=>saved?.[i]===true)}catch{}
function node(tag,value){
  const el=document.createElement(tag);el.textContent=value;return el;
}
function button(id,text,fn){
  const b=node('button',text);b.id=id;b.onclick=fn;return b;
}
function card(id,code,fn){
  const b=button(id,'',fn);b.className='card';b.append(node('b',code),node('strong',''),node('span',''),node('em',''));return b;
}
function load(i){
  s=M.start(i);stage=M.levels[i];history=[];checked=false;
  $('title').textContent='0'+(i+1)+' · '+stage.title;
  $('task').textContent=stage.task;
  parcels=stage.tasks.map((t,k)=>{
    const b=card('item'+k,k+1,()=>{
      s={...s,selected:k};checked=false;render();
    });
    b.children[1].textContent=t.label+(t.kind==='会旗'?'旗':'');
    b.children[2].textContent=(t.kind==='会旗'?'会长 ':t.kind==='邮件'?'收件 ':'')+M.key(t.owner);
    return b;
  });
  doors=stage.homes.map((h,j)=>{
    const b=card('dest'+j,h.hold?'柜':h.id,()=>place(j));
    b.children[1].textContent=h.name;return b;
  });
  $('parcels').replaceChildren(...parcels);$('doors').replaceChildren(...doors);render();
}
function place(j){
  if(s.done||s.plan[s.selected]===j)return;
  history.push(s);
  s=M.attach(s,s.selected,j);checked=false;render();
}
function render(){
  const {selected:i,plan,done}=s,t=stage.tasks[i],check=M.inspect(s);
  const count=plan.filter(d=>d>=0).length;
  $('score').textContent=done?'全数迁入':'已安排 '+count+' / '+plan.length;
  $('submit').textContent=done?(s.level===M.levels.length-1?'再玩一轮':'下一关 ▶'):'确认合服';
  $('submit').classList.toggle('ready',check.ok);
  $('undo').disabled=!history.length||done;$('hint').hidden=done;
  parcels.forEach((b,k)=>{
    const h=stage.homes[plan[k]],bad=checked&&k===check.index;
    b.disabled=done;b.setAttribute('aria-pressed',String(!done&&k===i));
    b.classList.toggle('wrong',bad);
    b.children[3].textContent=h?(bad?'! ':'→ ')+(h.hold?'柜':h.id):'';
    b.setAttribute('aria-description',h?'已安排到'+M.display(h):'未安排');
  });
  doors.forEach((b,j)=>{
    const h=stage.homes[j],occupants=M.residents(s,j);
    b.children[2].textContent=h.hold?'查无此人':occupants.length?occupants.map(M.key).join('、'):h.permit?h.permit+'预留':'空屋';
    b.disabled=done;
  });
  let title,body;
  if(done){title='合服完成！';body=stage.win}
  else if(checked){title='第 '+(i+1)+' 单没通过';body=check.notes[i]}
  else if(count===plan.length){
    title=check.ok?'名册核对通过':'搬家预览 · 还有差错';
    body=check.ok?'确认后全体一起搬入新镇。':check.notes[check.index];
  }else{
    title='第 '+(i+1)+' 单 · '+t.label;
    body=t.kind==='居民'?'点右边的门牌安排住处。可点左边已分配的猫重新安排。':t.kind==='会旗'?'对照门牌，查找会长 '+M.key(t.owner)+'。':'对照门牌，查找收件人 '+M.key(t.owner)+'。';
  }
  $('head').textContent=title;$('note').textContent=body;
  view.show(s);
}
$('undo').onclick=()=>{if(history.length&&!s.done){s=history.pop();checked=false;render()}};
$('reset').onclick=()=>load(s.level);
$('submit').onclick=()=>{
  if(s.done){load((s.level+1)%M.levels.length);parcels[0].focus();return}
  const c=M.inspect(s);
  if(!c.ok){
    checked=true;s={...s,selected:c.index};render();parcels[c.index].focus();return;
  }
  s={...s,done:true};wins[s.level]=true;
  try{sessionStorage.setItem(storage,JSON.stringify(wins))}catch{}
  render();
};
const modal=$('dialog'),content=$('content');
function open(title,...items){
  $('caption').textContent=title;
  content.replaceChildren(...items.map(item=>typeof item==='string'?node('p',item):item));
  modal.showModal();modal.scrollTop=0;
}
$('levels').onclick=()=>open('搬家单 · '+wins.filter(Boolean).length+' / '+M.levels.length,
  ...M.levels.map((l,i)=>button('level'+i,(wins[i]?'✓ ':'')+'0'+(i+1)+' · '+l.title+(s.level===i?'　当前':''),()=>{
    modal.close();if(i!==s.level)load(i);
  })));
$('help').onclick=()=>open('搬家手册',
  '东港和西湾要搬到同一座新镇。老居民可能同名、同号，认准「原区 + 旧号」才能找到本尊。',
  '左边亮起的搬家单正在等你安排，点右边的新门牌。安排完会自动选下一单，点左边可以改派。',
  '一间屋住一只猫，会旗跟着会长，信件跟着收件人。找不到收件人就放在暂存柜。',
  '「名册」可预览每一家的住户和物品。点「确认合服」一起验收，出错时保留全部安排。');
$('hint').onclick=()=>{
  const h=M.hint(s);
  const reveal=button('answer','看下一步',()=>{
    reveal.replaceWith(node('b',h.answer));$('close').focus();
  });
  open('搬家提示',h.clue,reveal);
};
$('log').onclick=()=>{
  const labels=stage.homes.map((house,j)=>{
    const line=node('p',''),who=M.residents(s,j).map(p=>M.key(p)+' '+p.name);
    line.append(node('b',M.display(house)+(house.hold?'':' · '+house.name)),node('br',''));
    if(!house.hold)line.append(who.join('、')||'空屋',node('br',''));
    const list=stage.tasks.flatMap((t,k)=>s.plan[k]===j&&t.kind!=='居民'?[t.kind+'「'+t.label+(t.kind==='会旗'?'·'+t.owner.realm:'')+'」来自第 '+(k+1)+' 单']:[]);
    line.append(list.join('、')||'没有物品');return line;
  });
  const c=M.inspect(s);
  open(s.done?'新镇名册':'搬家预览',...labels,c.ok?'所有搬家单核对通过。':'第 '+(c.index+1)+' 单 · '+c.notes[c.index]);
};
load(0);document.querySelector('main').hidden=false;
})();
