(function(){
'use strict';
const $=id=>document.getElementById(id),E=window.FairEngine;
const storage='amao:town:lantern:v1';
const el=(tag,text,cls)=>{
  const node=document.createElement(tag);
  if(text!=null)node.textContent=text;
  if(cls)node.className=cls;
  return node;
};
function button(id,label,fn,cls){
  const b=el('button',label,cls);
  b.id=id;b.type='button';b.onclick=fn;return b;
}
const names=['首夜','次夜','末夜'];
const themes=['策划','服务端','客户端'];
const labels=['摊位排期','城门放行','广场烟花'];
const stops=E.route;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');

window.createFair=function(town){
  let loaded=null,temporary=false;
  try{loaded=JSON.parse(sessionStorage.getItem(storage))}catch{temporary=true}
  const run=E.create(loaded),{index,state,results}=run;
  const desk=$('fairDesk'),station=$('fairStation'),host=$('fairGame'),story=$('fairStory');
  let cleanup=null,animation=null,last=0;
  const save=()=>{try{sessionStorage.setItem(storage,JSON.stringify(state))}catch{temporary=true}};
  function sign(id){
    if(!state.active)return null;
    const i=stops.findIndex(s=>s.id===id);
    if(i===-1)return null;
    return {title:(i<index()?'✓ ':i+1+' · ')+stops[i].name,target:i===index()};
  }
  function nextLine(){
    const [p,g]=results;
    return [
      '用 10 张礼券安排三晚摊位，争取 180 人次。',
      p?'三夜到场 '+p.arrivals.join(' / ')+' 人。安排放行，尽量不落下一位。':'',
      g?'已入场 '+g.entered+' 人次，最高每拍 '+g.peak+' 人。准备烟花演出。':'',
      '打开手册看成绩，或从其中一站重试。'
    ][index()];
  }
  function describe(id,local,put){
    if(!state.active||(!id&&local!==-1))return false;
    const mark=sign(id);
    if(id&&!mark)return false;
    const i=index();
    put('title',i===3?'灯会落幕 · '+E.goals(results).filter(Boolean).length+' / 3 星':'灯会 '+(i+1)+'/3 · '+stops[i].name);
    put('desc',nextLine());
    put('action',mark?.target?stops[i].verb:i===3?'看战报':'灯会手册');
    return true;
  }
  function stopArt(){cancelAnimationFrame(animation);animation=null}
  function draw(now){
    if(!desk.open||document.hidden)return;
    if(!now||now-last>100){window.FairArt.banner($('fairBanner'),reduce.matches?0:now,index());last=now}
    if(!reduce.matches)animation=requestAnimationFrame(draw);
  }
  function startArt(){stopArt();draw(0)}
  reduce.addEventListener('change',startArt);
  document.addEventListener('visibilitychange',startArt);
  function closeDesk(){
    stopArt();
    if(desk.open)desk.close();
  }
  function clear(){
    const detach=cleanup;cleanup=null;
    detach?.();host.replaceChildren();
  }
  function closeStop(){
    clear();
    if(station.open)station.close();
  }
  desk.addEventListener('close',()=>{if(!desk.open){stopArt();town.resume()}});
  station.addEventListener('close',()=>{if(!station.open){clear();town.resume()}});
  $('fairMap').onclick=closeDesk;
  $('fairBack').onclick=closeStop;
  function launch(direct){
    state.active=true;save();closeDesk();town.update();
    const dest=stops[index()].id;
    if(direct)enter(dest);
    else town.walk(dest);
  }
  function enter(id){
    const step=index();
    if(!state.active||!sign(id)?.target)return menu();
    town.pause();town.arrive(id);
    $('fairStop').textContent=(step+1)+' / 3　'+labels[step]+' · '+themes[step];
    station.showModal();
    // Remount from a copy; the station never owns the upstream result.
    const current=()=>station.open&&index()===step;
    cleanup=E.modules[step].mount(host,run.input(),structuredClone(state.draft),
      c=>{if(current()&&run.draft(step,c))save()},
      c=>{
        if(!current()||!run.commit(step,c))return;
        // Carry unchanged choices into a comparison run where still valid.
        if(index()<3)run.draft(index(),state.previous[index()]);
        save();closeStop();town.update();
        if(index()===3)menu();
        else town.walk(stops[index()].id);
      });
    station.scrollTop=0;$('fairStop').focus({preventScroll:true});
  }
  function change(i){
    if(!run.retry(i))return;
    launch(false);
  }
  function pauseFair(){
    state.active=false;save();closeDesk();town.update();town.resume();
    $('lantern').focus({preventScroll:true});
  }
  function route(){
    const list=el('ol',null,'fairRoute');
    const [p,g]=results;
    const brief=['用十张礼券安排捞鱼、击鼓和放灯。','给三晚分派帮手，别让客人在门外等太久。','看入场节奏，挑烟花绽放的时机。'];
    if(p)brief[0]='三夜到场 '+p.arrivals.join(' / ')+' 人，共 '+p.total+' 人次。';
    if(g)brief[1]='进场 '+g.entered+' 人次，错过 '+g.missed+' 人次。';
    for(const [i,title] of labels.entries()){
      const item=el('li',null,i===index()?'here':i<index()?'passed':'');
      item.append(el('b',i<index()?'✓':String(i+1)),el('strong',title),el('span',brief[i]));
      list.append(item);
    }
    story.append(list);
    const actions=el('div',null,'fairActions');
    actions.append(button('fairQuick','直接进站',()=>launch(true)),
      button('fairBegin','带路去'+stops[index()].name+' ▶',()=>launch(false),'sunny'));
    story.append(actions);
    const choices=el('div',null,'fairExtras');
    for(let i=0;i<index();i++)choices.append(button('fairRetry'+i,'重做'+labels[i],()=>change(i)));
    if(state.active)choices.append(button('fairPause','暂停灯会',pauseFair));
    if(choices.childElementCount)story.append(choices);
  }
  function report(){
    const [p,g,s]=results,goals=E.goals(results),prior=E.replay(state.previous);
    const stars=goals.filter(Boolean).length;
    $('fairTitle').textContent='灯会战报　'+'★'.repeat(stars)+'☆'.repeat(3-stars);
    const rows=el('div',null,'fairBreakdown');
    const details=[
      [p.total+' 人次到场','目标 180 人次', '试试首夜捞鱼、次夜放灯，末夜捞鱼和击鼓同开，让蓝队能连玩两晚。'],
      [g.entered+' 人次入场','目标全部入场', '先给人多的夜晚错峰，再把帮手调到最挤的一晚。'],
      [s.beauty+' 分 · 超支 '+s.over+' 拍','目标 ≥80 分且零超支', s.over?'三夜改用合批，在人多的夜晚提前放烟花。':'让更多入场的游客赶上烟花，再提高演出等级。']
    ];
    for(const [i,[value,goal,tip]] of details.entries()){
      const row=el('div',null,goals[i]?'won':'');
      row.append(el('strong',(goals[i]?'★ ':'☆ ')+labels[i]),el('b',value),el('small',goal));
      if(!goals[i])row.append(el('span',tip));
      rows.append(row);
    }
    story.append(rows);
    const ledger=el('table',null,'fairLedger');
    ledger.append(el('caption',prior.length?'两场灯会对照':'三夜客流 · 到场 → 入场'));
    function addRow(...texts){
      const tr=el('tr');
      texts.forEach((t,k)=>tr.append(el(!k||!ledger.rows.length?'th':'td',String(t))));
      ledger.append(tr);
    }
    if(prior.length){
      addRow('指标','上一场','本场');
      const [a,b,c]=prior;
      addRow('到场人次',a.total,p.total);
      addRow('入场人次',b.entered,g.entered);
      addRow('平均等候',b.wait+' 拍',g.wait+' 拍');
      addRow('单拍最多',b.peak+' 人',g.peak+' 人');
      addRow('超支拍数',c.over,s.over);
      addRow('演出得分',c.beauty,s.beauty);
    }else{
      addRow('场次',...names);
      addRow('到场',...p.arrivals);
      addRow('入场',...g.waves.map(w=>w.reduce((a,b)=>a+b,0)));
      addRow('单拍最多',...g.waves.map(w=>Math.max(...w)));
    }
    story.append(ledger);
    story.append(timeline(prior));
    story.append(el('p','平均等候 '+g.wait+' 拍。广场最高开销 '+s.peak+'，每拍预算 '+s.budget+'。均为游戏内模拟。'));
    const actions=el('div',null,'fairActions');
    actions.append(button('fairAgain','从头再办',()=>change(0)),
      button('fairStreet','去逛灯会 ▶',()=>{state.active=true;save();closeDesk();town.update();town.resume()},'sunny'));
    story.append(actions);
    const extras=el('div',null,'fairExtras');
    extras.append(button('fairRetry1','重排城门',()=>change(1)),button('fairRetry2','重放烟花',()=>change(2)));
    if(state.active)extras.append(button('fairPause','收摊回镇',pauseFair));
    story.append(extras);
  }
  function timeline(prior){
    const panel=el('details');
    panel.id='fairTrace';
    const controls=el('div'),line=el('input'),label=el('label'),output=el('div');
    label.htmlFor=line.id='fairBeat';
    line.type='range';line.min=1;line.max=10;line.step=1;
    output.setAttribute('role','status');
    const tabs=names.map((name,i)=>button('fairNight'+i,name,()=>pick(i)));
    let night;
    function pick(i){
      night=i;
      tabs.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
      line.value=results[2].nights[i].frames.findIndex(f=>f.fire)+1;
      update();
    }
    function update(){
      label.textContent=names[night]+'第 '+line.value+' 拍';
      output.replaceChildren();
      for(const [tag,run] of [['本场',results],['上场',prior]]){
        if(!run.length)continue;
        const f=run[2].nights[night].frames[Number(line.value)-1];
        const row=el('div');
        row.append(el('b',tag+'　入场 '+f.arrived+' 人　同屏 '+f.crowd+' 人'),
          el('span','布景 '+(f.cost-f.fire-f.guests)+' ＋ 游客 '+f.guests+' ＋ 烟花 '+f.fire+' ＝ '+f.cost+' / '+run[2].budget+
            (f.cost>run[2].budget?'　超支':'')));
        output.append(row);
      }
    }
    controls.append(...tabs);
    line.oninput=update;
    panel.append(el('summary','逐拍回看入场和烟花开销'),controls,label,line,output);
    pick(results[0].arrivals.indexOf(Math.max(...results[0].arrivals)));
    return panel;
  }
  function menu(){
    if(desk.open||station.open)return;
    town.pause();
    $('fairTitle').textContent='灯会开幕';
    story.replaceChildren();
    if(index()===3)report();
    else{
      story.append(el('p',index()?nextLine():'阿猫接下了三晚的灯会。你安排的摊位会引来客人，城门放行的节奏会影响广场上的烟花。'));
      route();
    }
    if(temporary)story.append(el('small','浏览器未开放存储，请在本页玩完。'));
    desk.showModal();desk.scrollTop=0;
    $('fairTitle').focus({preventScroll:true});startArt();
  }
  $('lantern').onclick=menu;
  return {active:()=>state.active,index,menu,enter,describe,sign};
};
})();
