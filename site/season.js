(function(){
'use strict';
const $=id=>document.getElementById(id),E=window.Season,V=window.SeasonScene;
const key='amao:season:v1',code=['一','二','三','四'],modal=$('modal');
const roster=E.players,nm=i=>roster[i].name,id=i=>'#'+String(roster[i].id).padStart(2,'0');
const marker={report:'收单中',wait:'整点已到',tie:'同分待排',lock:'等待封榜',mail:'榜单已锁',error:'结算异常',win:'颁奖完成'};
const names={ack:'只补回执',retry:'原单重试',new:'换单补发'};
let level=0,done=0,records=[[],[],[],[]],s,w,history;
function node(tag,text,cn=''){
  const x=document.createElement(tag);x.className=cn;if(text)x.textContent=text;return x;
}
function btn(title,fn,cn=''){
  const b=node('button',title,cn);b.onclick=fn;return b;
}
function save(){
  try{sessionStorage.setItem(key,JSON.stringify({level,done,records}))}catch{}
}
function restore(){
  try{
    const d=JSON.parse(sessionStorage.getItem(key));
    if(!Number.isInteger(d?.level)||!E.nights[d.level]||!Array.isArray(d.records)||d.records.length!==4)return;
    if(!Number.isInteger(d.done)||d.done<0||d.done>15)return;
    if(d.records.every((a,i)=>Array.isArray(a)&&a.length<=24&&E.replay(i,a))){
      level=d.level;records=d.records;done=d.done;
    }
  }catch{}
}
function open(n){
  if(modal.open)modal.close();
  level=n;w=E.nights[level];history=records[level];
  s=E.replay(level,history);render();
}
function advance(a){
  const next=E.step(s,a);if(next===s)return;
  history.push(a);s=next;
  if(s.phase==='win')done|=1<<level;
  render();
}
function rewind(n){
  if(modal.open)modal.close();
  history.length=n;s=E.replay(level,history);render();
}
function rewindTo(tag){
  for(let i=0;i<history.length;i++){
    if(E.marker(E.replay(level,history.slice(0,i)))===tag){rewind(i);return}
  }
}
function dialog(title){
  $('caption').textContent=title;$('detail').replaceChildren();if(!modal.open)modal.showModal();modal.scrollTop=0;
}
function note(title,body){
  const p=node('p');p.append(node('b',title),body);$('detail').append(p);
}
function book(){
  dialog('选择赛季');
  E.nights.forEach((a,i)=>{
    const status=done&(1<<i)?'已夺杯':records[i].length?'继续':'开始';
    $('detail').append(btn('第'+code[i]+'季 · '+a.title+'　'+status,()=>open(i),level===i?'gold':''));
  });
  note('本页存档','每季可单独重开。当前标签页会记住进度，关闭后清空。禁用存储时，刷新会清空。');
}
function guide(){
  dialog('结算台手册');
  note('① 收单','22:00:00 前完赛，且最迟 22:00:10 送达的战报才计分。对局号相同的重发只算一次。');
  note('② 排名','积分高的在前。同分看谁先达到这个分数，用完赛时间，精确到秒。仍相同，选手编号小的优先。原有积分在 21:59:00 已确定。');
  note('③ 封榜','等收单结束再锁定名次。金、银、铜牌分别发 100、60、30 枚星币，第四名没有奖励。');
  note('④ 超时','发奖端没收到回执时，先查背包流水。只补回执不会发币。背包按单号去重，原单重试可以安全重放。若另开新单，旧请求也可能到达。');
  note('模拟范围','这是一场本地推演。对局号在本季唯一，比赛只加分。背包会一起写入单号和余额，查看流水时可以读到已入账的记录。');
}
function board(){
  dialog(s.frozen?'封榜快照':'实时积分榜');
  const ties=E.tie(s);
  E.standings(s).forEach((a,i)=>{
    const row=node('div',null,'person'),copy=node('div');
    copy.append(node('b',(i+1)+'. '+nm(a.who)+' '+id(a.who)),node('small',s.phase==='tie'&&ties.some(b=>b.who===a.who)?'同分待排 · '+E.clock(a.last):E.clock(a.last)+' 达分'));
    row.append(V.portrait(a.who,s.phase==='win'),copy,node('strong',a.score+' 分'));
    $('detail').append(row);
  });
  note('同分时','先达到当前分数的选手排在前面。达分时间相同，小编号优先。');
  if(s.phase==='win'||s.phase==='mail')$('detail').append(btn('核对发奖流水',journal,'teal'));
}
function journal(){
  dialog('战报与发奖流水');
  if(!s.picks.length)note('等待第一份战报','处理战报后，这里会记录每次加分和驳回。');
  else note('收单记录','选择一条可回到处理前，之后的操作会一并撤销。');
  s.picks.forEach((include,i)=>{
    const r=w.reports[i],b=btn('',()=>rewindTo('report:'+i),'line');
    const x=node('div',r.id+' · '+nm(r.who)+' +'+r.points);
    x.append(node('span','　'+(include?'计入':'驳回')));
    b.append(x,node('span',E.clock(r.end)+' → '+E.clock(r.arrival)));
    $('detail').append(b);
  });
  if(s.phase==='mail'||s.phase==='win'||s.log.length){
    note('发奖记录','本季每位得奖者只有一笔应得奖励。');
    s.frozen.slice(0,3).forEach((a,i)=>{
      const job=s.log.find(e=>e.rank===i),active=s.faults.includes(i);
      const label=E.label(s,i)+' · '+nm(a.who)+' · 应发 '+E.amounts[i];
      if(active&&!(s.looked&&s.faults[0]===i))note(label,'等待查账，发奖端尚未收到回执。');
      else{
        const ids=s.deliveries.filter(x=>x.who===a.who).map(x=>x.id);
        note(label,(job?names[job.action]:'背包流水')+' · 实收 '+E.balance(s,a.who)+' 枚 · '+(ids.join('、')||'无记录'));
      }
    });
  }
}
function ticket(title,desc,who,fields=[]){
  const box=$('ticket'),copy=node('div',null,'copy');box.replaceChildren();
  box.className=s.phase;
  if(who!=null)box.append(V.portrait(who,s.phase==='win'));
  copy.append(node('b',title),node('p',desc));box.append(copy);
  if(fields.length){
    const list=node('div',null,'values');
    for(const [label,value] of fields){
      const pair=node('div');pair.append(node('small',label),node('b',value));list.append(pair);
    }
    box.append(list);
  }
}
function choice(a,title,cn='',fn=()=>advance(a)){
  const b=btn(title,fn,cn);b.id=a;$('choices').append(b);return b;
}
function prompt(title,tip){
  $('heading').textContent=title;$('hint').textContent=tip;
}
function convey(){
  if(!history.length)return '等待本季第一份战报';
  const last=history.at(-1);
  if(last==='include'||last==='reject'){
    const r=w.reports[s.picks.length-1];
    return r.id+' · '+nm(r.who)+(last==='include'?' +'+r.points+' 分':' 未计分');
  }
  if(last.startsWith('pick:'))return nm(s.chosen.at(-1))+' 的名次已确定';
  if(last==='collect')return '已收齐后续战报';
  if(last==='seal')return s.phase==='error'?'发奖已暂停':'奖箱已寄出';
  if(last==='lookup')return '已核对背包流水';
  const job=s.log.at(-1);
  if(job)return nm(s.frozen[job.rank].who)+' · '+(last==='retry'&&job.existed?'原单已自动去重':names[last]);
  return '';
}
function exercise(){
  dialog('发奖演练');
  note('三份奖箱，27 种组合','每份可能正常送达、已入账但回执丢失，或尚未入账。选择超时处理方式，比较同一份榜单的模拟结果。');
  const group=node('div',null,'policies'),summary=node('div',null,'summary'),sample=node('div',null,'sample');
  summary.setAttribute('role','status');sample.setAttribute('aria-live','polite');
  const labels={ok:'正常送达',ack:'丢回执',missing:'未入账'};
  let index=5,results;
  function preview(){
    const example=results.trials[index];
    sample.replaceChildren();
    const nav=node('div',null,'row');
    const prev=btn('上一组',()=>{index=(index+26)%27;preview();sample.firstChild.firstChild.focus()});
    const next=btn('下一组',()=>{index=(index+1)%27;preview();sample.firstChild.lastChild.focus()});
    prev.id='samplePrev';next.id='sampleNext';
    nav.append(prev,node('b','第 '+(index+1)+' / 27 组'),next);sample.append(nav);
    example.paid.forEach((n,i)=>{
      const a=s.frozen[i],line=node('div',null,'person');
      line.append(V.portrait(a.who,n===E.amounts[i]),node('span',nm(a.who)+' · '+labels[example.mail[i]]),
        node('strong',n+' / '+E.amounts[i]+' 枚',n===E.amounts[i]?'winner':'wrong'));
      sample.append(line);
    });
  }
  function run(policy){
    results=E.exercise(s,policy);
    for(const b of group.children)b.setAttribute('aria-pressed',String(b.id==='method-'+policy));
    const {pass,over,under,checks,resends}=results;
    const title=node('strong','正确 '+pass+' / 27　多发 '+over+' 枚　漏发 '+under+' 枚',pass===27?'winner':'wrong');
    const desc={ack:'直接标记完成，没入账的玩家会落空。',new:'这里模拟新旧单都到达。单号不同，背包会收两次。',retry:'请求可以重复。背包按同一个单号只入账一次。',inspect:'查到到账记录就补回执，否则按原单重试。'};
    summary.replaceChildren(title,node('p','共查账 '+checks+' 次，主动补发 '+resends+' 次。'+desc[policy]));
    preview();
  }
  for(const [k,t] of Object.entries({...names,inspect:'先查再补'})){
    const b=btn(t,()=>run(k));b.id='method-'+k;group.append(b);
  }
  $('detail').append(group,summary,sample);run('new');
}
function render(){
  save();
  const focus=$('choices').contains(document.activeElement),rows=E.standings(s);
  $('season').textContent='第'+code[level]+'季 · '+w.title;
  $('status').textContent=marker[s.phase];
  $('book').textContent='赛季 '+done.toString(2).replace(/0/g,'').length+'/4';
  $('fourth').textContent='第 4 名　'+nm(rows[3].who)+' '+rows[3].score;
  $('news').textContent=convey();
  $('undo').disabled=$('restart').disabled=!history.length;
  $('choices').replaceChildren();V.render(rows,s.phase);
  const i=s.picks.length;
  switch(s.phase){
    case 'report':{
      const r=w.reports[i],again=w.reports.slice(0,i).find(x=>x.id===r.id);
      prompt('处理战报　'+(i+1)+' / '+w.reports.length,'22:00 前完赛，最迟 22:00:10 送达。同一对局只计一次。');
      ticket(r.id+'　'+nm(r.who)+' +'+r.points+' 分',again?'同号战报曾在 '+E.clock(again.arrival)+' 送达。':'这场胜利要计入本赛季吗？',r.who,
        [['完赛时间',E.clock(r.end)],['送达时间',E.clock(r.arrival)]]);
      choice('reject','不计入');
      choice('include','计入本季','gold');break;
    }
    case 'wait':{
      prompt('22:00:00 · 赛季结束','收单窗口还剩 10 秒。比赛结束和收到战报是两个时间。');
      ticket('整点到了，现在封榜吗？','还有区服正在传送战报。封榜后，后续送达的积分将无法计入。',rows[0].who);
      choice('close','现在封榜');choice('collect','等到收单截止','gold');break;
    }
    case 'tie':{
      const list=E.tie(s),n=rows.findIndex(a=>a.who===list[0].who)+1;
      prompt('同分裁定 · 第 '+n+' 名','先达到该分数的在前。同一秒达分，选手编号小的在前。');
      ticket(list.length+' 人同获 '+list[0].score+' 分，谁排在前面？','下面显示每位选手的编号和达分时间。同分名次暂未确定。');
      for(const a of list){
        const b=choice('pick'+a.who,'','pick',()=>advance('pick:'+a.who)),copy=node('div',nm(a.who)+' '+id(a.who));
        copy.append(node('small',E.clock(a.last)));b.append(V.portrait(a.who),copy);
      }
      break;
    }
    case 'lock':
      prompt('核对最终排名','封榜时会保存一份排名快照。本季按这份快照发奖。');
      ticket('战报已处理完，准备颁奖','冠军 100 枚星币，亚军 60 枚，季军 30 枚。',rows[0].who);
      choice('review','核对积分榜','',board);choice('seal','封榜并发奖','gold');break;
    case 'mail':{
      const rank=s.faults[0],a=rows[rank],paid=E.balance(s,a.who),order=E.label(s,rank);
      prompt('发奖超时 · 还有 '+s.faults.length+' 笔','背包按单号去重。另开新单时，原单仍可能到达。');
      const detail=s.looked?(paid?'已入账 '+paid+' 枚，背包记有原单号。':'背包没有这笔流水，当前入账 0 枚。'):'发奖端没收到回执。先看看背包里有没有这笔奖励。';
      ticket(E.medals[rank]+'牌 · '+nm(a.who)+'　'+E.amounts[rank]+' 枚',detail,a.who,[['发奖单号',order],['背包记录',s.looked?(paid?'已到账':'无记录'):'未查询']]);
      if(!s.looked)choice('lookup','查背包流水','teal');
      choice('ack',names.ack);choice('retry',names.retry);choice('new',names.new);break;
    }
    case 'error':
      prompt('核对未通过','回到出错的步骤，可以保留之前的正确决定。');
      ticket(s.error.title,s.error.why);
      choice('audit','查看流水','',journal);
      choice('repair','回到出错处','gold',()=>rewindTo(s.error.rewind));break;
    case 'win':{
      const target=[1,2,3,4].map(n=>(level+n)%4).find(n=>!(done&(1<<n)));
      prompt(target===undefined?'四季圆满':'本季结算完成','试试「发奖演练」，比较四种方案在 27 种投递情况下的表现。');
      ticket(nm(rows[0].who)+'夺冠！共发出 190 枚星币',s.waste?'重复投递已被背包拦下，三位选手都收到了正确奖励。':'榜单、收件人和金额全部吻合，没有多发或漏发。',rows[0].who);
      choice('audit','查看流水','',journal);
      choice('exercise','发奖演练','teal',exercise);
      if(target!==undefined)choice('next','下一季','gold',()=>open(target));
      else choice('album','四季战绩','gold',book);
      break;
    }
  }
  if(focus)$('choices').firstElementChild?.focus();
}
$('book').onclick=book;$('board').onclick=board;$('records').onclick=journal;$('help').onclick=guide;
$('undo').onclick=()=>{if(history.length)rewind(history.length-1)};
$('restart').onclick=()=>{
  dialog('重开本季？');note(w.title,'本季操作记录会清空，已取得的奖杯和其他赛季的进度都会保留。');
  $('detail').append(btn('重新收单',()=>rewind(0),'gold'));
};
V.ready.then(()=>{
  restore();$('loading').hidden=true;document.querySelector('main').hidden=false;open(level);
}).catch(e=>{$('loading').textContent='颁奖台加载失败，请检查文件是否完整。';console.error(e)});
})();
