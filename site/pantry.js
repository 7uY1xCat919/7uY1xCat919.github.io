(function(){
'use strict';
const {foods,limit,menus,initial,action,choices,cook,best}=globalThis.Pantry;
const el=id=>document.getElementById(id);
const scene=globalThis.PantryScene(el('cafe'));
const marks=['一','二','三','四'];
const key='amao.pantry.v1';
let state=initial(0),history=[],pick=-1,clue=0,cleared=menus.map(()=>false);
function save(){
  try{sessionStorage.setItem(key,JSON.stringify({id:state.id,path:history.map(r=>r.pick),cleared}))}catch{}
}
function restore(){
  try{
    const {id,path,cleared:record}=JSON.parse(sessionStorage.getItem(key));
    if(!Number.isInteger(id)||!menus[id]||!Array.isArray(path)||path.length>menus[id].waves.length)return;
    let s=initial(id);const rows=[];
    for(const v of path){
      if(!choices(s).includes(v))return;
      const row=cook(s,v);rows.push(row);
      if(row.lost||row.won){if(rows.length!==path.length)return}
      else s=row.next;
    }
    history=rows;state=s;cleared=menus.map((_,i)=>record?.[i]===true);
  }catch{}
}
function label(r){return r.pick<0?'直接开锅':foods[r.pick]+r.method}
function tip(r){
  const {orders,pick,method}=r;
  if(method==='合单')return foods[pick]+'的 '+orders[pick]+' 个请求共用一锅，省下 '+(orders[pick]-1)+' 锅。';
  if(method==='预热')return '提前用一锅做好'+foods[pick]+'，接下来两轮都能直接拿。';
  if(method==='错峰')return foods[pick]+'晚一轮到期，下一轮仍有现货。';
  return '本轮只用 '+r.load+' 锅，直接开锅就行。';
}
function rewindTo(){
  let n=history.length-1;
  while(n>0&&!best(history[n].state))n--;
  return n;
}
function showHint(){
  const plan=best(state);
  if(!plan){
    const back=rewindTo(),s=history[back].state,r=cook(s,best(s).steps[0]);
    return '只改本轮已经无法通关。退到第 '+(s.turn+1)+' 轮，'+(clue===1?'提前为后面的高峰做准备。':'试试「'+label(r)+'」。'+tip(r));
  }
  const r=cook(state,plan.steps[0]);
  if(clue===2)return '建议「'+label(r)+'」。'+tip(r);
  switch(r.method){
    case '错峰':return '还剩 1 轮的现货这次用完就过期了。试试给'+foods[r.pick]+'多留一轮。';
    case '合单':return '先找没现货又有多份订单的餐台。这些订单能共用一次查询。';
    case '预热':return '看看下轮订单。趁现在有空锅，给热门菜提前备一份。';
    default:return '这轮的现货够用，看看不干预时需要几锅。';
  }
}
const stalls=foods.map((food,i)=>{
  const b=document.createElement('button');
  b.className='stall';b.id='stall'+i;
  b.addEventListener('click',()=>{pick=pick===i?-1:i;clue=0;render()});
  el('stalls').append(b);
  return b;
});
function end(){const prev=history.at(-1);return prev?.won||prev?.lost?prev:null}
function render(){
  const {id,turn,ttl}=state,menu=menus[id],prev=history.at(-1);
  const result=end(),r=result||cook(state,pick);
  const future=menu.waves[turn+1],current=turn+1,level='第'+marks[id]+'班';
  el('name').textContent=level+' · '+menu.name;
  el('wave').textContent='第 '+current+' / '+menu.waves.length+' 轮';
  el('menu').textContent='换班 '+cleared.filter(Boolean).length+'/4';
  stalls.forEach((b,i)=>{
    const method=action(state,i);
    const info=ttl[i]?'现货 '+ttl[i]+' 轮':'已空台';
    const actionName=method||(!ttl[i]?'现做一锅':'直接取餐');
    b.disabled=!!result||!method;
    b.setAttribute('aria-pressed',i===r.pick?'true':'false');
    const next=future?'下轮 '+future[i]+' 份':'最后一轮';
    const show=result?(r.lost?'未出餐':ttl[i]?'直接取餐':r.pick===i?r.method+'成功':'已出餐'):(i===r.pick?'✓ 已':'')+actionName;
    b.innerHTML='<span class="ticket"><b>'+foods[i]+' × '+r.orders[i]+'</b> <small>'+next+'</small><em class="'+(ttl[i]?'':'cold')+'">'+info+' · '+r.pots[i]+' 锅</em><span class="act">'+show+'</span></span>';
  });
  const high=r.load>limit;
  el('count').classList.toggle('high',high);
  el('count').textContent=(result?(high?'超载':'出餐'):'预计')+' '+r.load+' / '+limit+' 锅';
  [...el('pots').children].forEach((pot,i)=>pot.classList.toggle('fire',i<r.load));
  el('total').textContent='共 '+r.raw+' 份 · 现货 '+r.hot+' 份';
  let title,detail;
  if(result?.won){
    const sum=field=>history.reduce((n,e)=>n+e[field],0);
    title=level+'收工！共送出 '+sum('raw')+' 份餐';
    detail='后厨一共开了 '+sum('load')+' 锅。打开「账单」查看每轮省下的工作。';
  }else if(result?.lost){
    title='后厨忙不过来，多了 '+(r.load-limit)+' 锅！';
    detail=foods.map((food,i)=>r.pots[i]?food+'要 '+r.pots[i]+' 锅':'').filter(Boolean).join('，')+'。这轮还没出餐，可以退回重试。';
  }else if(pick>=0){
    title=label(r)+' · '+(high?'还超出 '+(r.load-limit)+' 锅':'本轮能出餐');
    detail=tip(r);
  }else{
    title=high?'后厨只有三口锅，当前超出 '+(r.load-limit)+' 锅':prev?'上轮 '+prev.raw+' 份只开了 '+prev.load+' 锅':'守住每一轮，别超过三锅';
    detail=turn===0?'每轮可点一个餐台。'+menu.goal:high?'上轮 '+prev.raw+' 份用了 '+prev.load+' 锅。空台的同款订单可以合单。':future?'看看下轮的订单。现在有余力，能给后面的高峰做点什么？':'锅数足够，可以收工了。';
  }
  if(!result&&turn>0&&!best(state)&&!best(history.at(-1).state))detail='前面有一步埋下了隐患，打开「提示」看看可以从哪里挽回。';
  el('talk').className=result?.won?'win':result?.lost?'lose':'';
  el('message').textContent=title;el('detail').textContent=detail;
  el('hint').hidden=!!result?.won;
  el('hint').textContent=['提示','看建议','收起'][clue];
  el('hint').setAttribute('aria-expanded',String(!!clue));
  el('clue').textContent=clue?showHint():'';
  const rescue=clue&&!result&&!best(state);
  el('rescue').hidden=!rescue;
  if(rescue)el('rescue').textContent='退到第 '+(rewindTo()+1)+' 轮看建议';
  el('undo').disabled=history.length===0;
  el('serve').textContent=result?.lost?'退回第 '+(history[rewindTo()].state.turn+1)+' 轮':result?.won?(id===menus.length-1?'再选一班':'下一班'):'开锅出餐';
  scene(r,result?.won?'won':result?.lost?'lost':'play');
}
function commit(){clue=0;pick=-1;save();render()}
function start(id){state=initial(id);history=[];commit()}
function undo(n){
  if(!history.length)return;
  state=history[n].state;history.length=n;commit();
}
el('undo').onclick=()=>undo(history.length-1);
el('reset').onclick=()=>start(state.id);
el('rescue').onclick=()=>{undo(rewindTo());clue=2;render();el('hint').focus()};
el('hint').onclick=()=>{clue=(clue+1)%3;render()};
el('serve').onclick=()=>{
  const done=end();
  if(done?.lost){const keep=clue;undo(rewindTo());clue=keep;render();return}
  if(done?.won){if(state.id===menus.length-1)choose();else start(state.id+1);return}
  const r=cook(state,pick);history.push(r);
  if(r.won)cleared[state.id]=true;
  if(!r.won&&!r.lost)state=r.next;
  commit();scene.serve(r);
};
function popup(title,html){
  el('caption').textContent=title;el('content').innerHTML=html;
  el('dialog').showModal();el('dialog').scrollTop=0;
}
function choose(){
  popup('挑一个班次','<p>切换班次会从第一轮开始，已通关的标记会保留。</p>'+menus.map((m,i)=>
    '<button class="entry" id="level'+i+'" aria-current="'+(state.id===i)+'"><b>第'+marks[i]+'班 · '+m.name+(cleared[i]?'　✓ 已过':'')+'</b><span>'+m.goal+'</span></button>').join(''));
  menus.forEach((_,i)=>el('level'+i).onclick=()=>{el('dialog').close();start(i)});
}
el('menu').onclick=choose;
el('help').onclick=()=>popup('猫厨师手册',`
  <p><b>每轮最多三锅。</b> 点一只猫选择帮忙的餐台，再点一次取消。看「预计」的锅数，按「开锅出餐」结算。也可以直接开锅。</p>
  <p><b>餐台是缓存。</b> 每份订单代表一个查询。只要这道菜有现货，所有客人都能直接拿。现货轮数包含本轮。</p>
  <p><b>后厨是数据库。</b> 空台的订单同时到达，每份各用一锅。成功现做后，接下来两轮有现货。几张台一起过期，就可能压垮后厨。</p>
  <p><b>合单</b>　同一空台有多份订单时，合为一次查询，只用一锅。</p>
  <p><b>预热</b>　空台没人点时，用一锅提前备好接下来两轮的现货。</p>
  <p><b>错峰</b>　现货仅剩一轮时，把过期时间延后一轮，不用开锅。这里假设菜品数据没有变化。</p>
  <p>「提示」先给线索，再点「看建议」看操作。用 Tab 键移动焦点，回车或空格确认。仅在本标签页保存进度。</p>`);
el('log').onclick=()=>{
  const rows=history.map(r=>'<div class="entry"><b>第 '+(r.state.turn+1)+' 轮 · '+label(r)+(r.lost?' · 超载未出餐':'')+'</b><span>'+foods.map((f,i)=>f+' '+r.orders[i]+' 份用 '+r.pots[i]+' 锅').join('，')+'</span><span>到单 '+r.raw+' 份，现货接下 '+r.hot+' 份，后厨'+(r.lost?'需':'用')+' '+r.load+' 锅。'+(r.method==='合单'?'合单省了 '+(r.orders[r.pick]-1)+' 锅。':'')+'</span></div>');
  const ahead=menus[state.id].waves.map((ns,i)=>'<tr><th scope="row">第 '+(i+1)+' 轮'+(i===state.turn?' ◀':'')+'</th>'+ns.map(n=>'<td>'+n+'</td>').join('')+'</tr>');
  popup('本班账单','<table><caption>每轮预订份数</caption><thead><tr><th>轮次</th>'+foods.map(f=>'<th scope="col">'+f+'</th>').join('')+'</tr></thead><tbody>'+ahead.join('')+'</tbody></table>'+(rows.reverse().join('')||'<p>开锅后，这里会记下每轮订单和后厨用量。</p>'));
};
document.addEventListener('keydown',e=>{if(e.repeat&&e.key==='Enter')e.preventDefault()});
restore();el('loading').hidden=true;document.querySelector('main').hidden=false;render();
})();
