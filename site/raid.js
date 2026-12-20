(function(){
'use strict';
const $=id=>document.getElementById(id),R=window.Raid,scene=window.RaidScene;
const colors=['#ffb498','#83f4bd','#87e6ff'],key='amao:raid:v1'+(window.name==='amao-night'?':night':''),modal=$('modal');
const cup=['一','二','三','四'];
let level=0,mask=0,w,order,run,cursor=0,timer=0,cardTimer=0,completed=0;
const presets=[0,0,0,0];
try{
  const d=JSON.parse(sessionStorage.getItem(key));
  if(Number.isInteger(d?.completed)&&d.completed>=0&&d.completed<16)completed=d.completed;
}catch{}
function save(){
  completed|=1<<level;
  try{sessionStorage.setItem(key,JSON.stringify({completed}))}catch{}
}
const name=p=>R.teams[p.zone]+' #'+p.id;
const killer=f=>f.kills.map(i=>R.teams[i]).join('、')||'暂无';
const sum=f=>f.points.reduce((a,b)=>a+b,0);
const hit=i=>run.frames[i];
function button(label,fn,cls=''){
  const b=document.createElement('button');b.textContent=label;b.onclick=fn;b.className=cls;return b;
}
function note(title,text,cls=''){
  const p=document.createElement('p'),b=document.createElement('b');
  b.textContent=title;b.className=cls;p.append(b,text);$('detail').append(p);
}
function dialog(title){
  pause();$('heading').textContent=title;$('detail').replaceChildren();
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
}
function report(title,detail,cls=''){
  const b=document.createElement('b');b.textContent=title;
  $('report').className=cls;$('report').replaceChildren(b,detail);
}
function controls(){
  $('prev').disabled=!cursor;$('next').disabled=cursor===order.length;
  $('play').textContent=timer?'暂停':cursor===order.length?'重新播放':cursor?'继续播放':'播放战斗';
}
function pause(){clearTimeout(timer);timer=0;if(order)controls()}
function describe(f){
  const {p,read,before,hp,expected,credit,skip,batch}=f;
  const prefix='第 '+(batch+1)+' 批 · '+name(p)+'　';
  const again=run.frames.slice(1,cursor).some(a=>a.p.id===p.id&&a.p.old===p.old&&a.p.zone===p.zone);
  const line=prefix+(skip?skip+'，血量 '+hp:'读到 '+read+'，写回 '+hp+'，贡献 +'+credit);
  let why='当前血量和贡献都正确。';
  if(!f.ok){
    if(skip&&!again&&!p.old&&expected.hp<hp&&skip.includes('重复'))why='不同区的招式也可能同号。'+R.teams[p.zone]+'这一招被误拦了。';
    else if(p.old&&!skip)why='这是上一场的伤害，本场不应扣血。';
    else if(again&&!skip)why='这招已经结算过，重发不能再扣一次。';
    else if(!skip&&read!==before)why='写入前还剩 '+before+'，却从 '+read+' 开始扣。上一笔伤害被覆盖了。';
    else if(credit>before&&!skip)why='只剩 '+before+' 点血，贡献却加了 '+credit+'。溢出的伤害也被记上了。';
    else why='正确血量应为 '+expected.hp+'。从第 '+run.first+' 条记录开始查。';
  }else if(skip)why='这次没有改动血量和贡献。';
  else if(!hp)why='尾刀归 '+killer(f)+'，合计贡献 '+sum(f)+'。';
  if(cursor===order.length){
    if(run.ok)why='本局正确，尾刀归 '+killer(f)+'。点「验算」检查其他顺序。';
    else if(f.kills.length>1)why='同一个首领发了两次尾刀。点「对账」看血量从哪一步开始出错。';
    else if(run.first!==cursor)why='首领剩 '+hp+' 点血，尾刀 '+killer(f)+'。点红色记录，查看第 '+run.first+' 招的异常。';
  }
  report(line,why,f.ok&&!(cursor===order.length&&!run.ok)?(cursor===order.length?'pass':''):'bad');
}
function render(animate=false){
  const f=hit(cursor);
  $('hp').textContent=f.hp;$('meter').firstElementChild.style.transform='scaleX('+f.hp/R.hp+')';
  $('counter').textContent=cursor+' / '+order.length;
  $('budget').textContent=R.count(mask)+' / '+w.budget;
  $('test').textContent='验算 '+R.orders[level].length+' 种';
  $('choose').textContent='战役 '+R.count(completed)+'/4';
  $('round').textContent=matchMedia('(max-width:620px)').matches?'第'+cup[level]+'战':'第'+cup[level]+'战 · '+w.name;
  [...$('teams').children].forEach((b,i)=>{
    const crown=f.kills.includes(i);
    b.textContent=R.teams[i]+' '+f.points[i]+(crown?' 尾刀':'');b.classList.toggle('tail',crown);
  });
  [...$('cards').children].forEach((b,i)=>b.setAttribute('aria-pressed',!!(mask&(1<<i))));
  [...$('events').children].forEach((b,i)=>{
    const fault=cursor>=run.first&&i+1===run.first;
    b.classList.toggle('fault',fault);
    b.setAttribute('aria-label',b.dataset.label+(fault?'，第一处错误':''));
    b.setAttribute('aria-pressed',cursor===i+1);
  });
  controls();scene.show(f,animate);
  clearTimeout(cardTimer);$('delta').hidden=true;
  if(cursor){
    describe(f);
    if(animate&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
      cardTimer=setTimeout(()=>{
        const d=f.hp-f.before;
        $('delta').textContent=f.skip?'拦截':d>0?'+'+d:String(d);
        $('delta').hidden=false;
        cardTimer=setTimeout(()=>{$('delta').hidden=true},440);
      },245);
    }
  }else report(w.name+' · '+w.goal,'播放后点带「!」的招式查错，选规则再验算。');
}
function seek(n){
  pause();cursor=Math.max(0,Math.min(n,order.length));render();
}
function replay(){
  if(timer)return pause();
  if(cursor===order.length)cursor=0;
  function step(){
    cursor++;
    timer=cursor<order.length?setTimeout(step,1080):0;
    render(true);
  }
  step();
}
function use(i){
  pause();
  const next=R.toggle(level,mask,i);
  if(next===mask)return report('本场最多装 '+w.budget+' 条规则','点亮的规则可以再点一次卸下。两种去重方式可以直接互换。','bad');
  mask=next;presets[level]=mask;
  run=R.play(level,mask,order);render();
  if(!cursor)report(R.cards[i][0]+(mask&(1<<i)?' · 已启用':' · 已卸下'),R.cards[i][1]);
}
function load(n,seq=R.orders[n][0],at=0){
  pause();level=n;w=R.waves[level];mask=presets[level];order=seq;
  run=R.play(level,mask,order);cursor=at;
  const seen=new Set();
  $('events').replaceChildren(...run.frames.slice(1).map((f,i)=>{
    const p=f.p,tag=name(p),packet=tag+'/'+p.old,again=seen.has(packet);seen.add(packet);
    const b=button(tag,()=>seek(i+1)),small=document.createElement('small');
    b.id='hit'+i;b.style.setProperty('--color',colors[p.zone]);
    small.textContent=(p.old?'上场':again?'重发':'伤害')+' '+p.damage;
    b.append(small);b.setAttribute('aria-label','第 '+(i+1)+' 招，第 '+(f.batch+1)+' 批，'+tag+'，'+small.textContent);
    b.dataset.label=b.getAttribute('aria-label');return b;
  }));
  render();
}
function plot(){
  const chart=document.createElement('canvas');
  chart.width=820;chart.height=306;chart.setAttribute('role','img');
  const series=run.frames.map(f=>f.hp),target=run.frames.map(f=>f.expected?.hp??R.hp);
  chart.setAttribute('aria-label','开战至结束的实际血量 '+series.join('、')+'，正确血量 '+target.join('、'));
  const g=chart.getContext('2d'),px=i=>50+i*720/order.length,py=hp=>222-hp*1.52;
  g.textAlign='center';g.font='bold 27px sans-serif';
  run.frames.forEach((f,i)=>{
    g.fillStyle=cursor===i?'#38325b':'#242644';
    g.fillRect(px(i)-(cursor===i?33:1),4,cursor===i?66:2,290);
    g.fillStyle=cursor===i?'#ffe073':'#c3cce9';g.fillText(i?'第'+i+'招':'开战',px(i),289);
  });
  function line(values,col,dash){
    g.strokeStyle=g.fillStyle=col;g.setLineDash(dash);g.lineWidth=5;g.beginPath();
    values.forEach((v,i)=>g.lineTo(px(i),py(v)));g.stroke();
    values.forEach((v,i)=>{
      g.fillRect(px(i)-6,py(v)-6,12,12);
      const below=dash.length?v<series[i]:v<target[i];
      if(!dash.length||series[i]!==v)g.fillText(v,px(i),py(v)+(below?31:-13));
    });
  }
  line(series,'#ffbe7d',[]);line(target,'#64f9df',[9,8]);
  $('detail').append(chart);
}
function score(){
  const f=hit(cursor),e=f.expected||f;
  dialog('战斗对账 · 第 '+cursor+' 步');
  const legend=document.createElement('p');legend.className='legend';
  legend.innerHTML='<span style="color:#ffbe7d">━ 实际血量</span><span class="pass">┄ 正确血量</span>';
  $('detail').append(legend);plot();
  R.teams.forEach((team,i)=>{
    const row=document.createElement('p');row.className='balance';
    const title=document.createElement('b');title.textContent=team+'区';
    title.className=f.points[i]===e.points[i]?'pass':'bad';
    row.append(title,'贡献 '+f.points[i]+'　 应计 '+e.points[i]+'　 差额 '+(f.points[i]-e.points[i]));
    $('detail').append(row);
  });
  note('尾刀　'+killer(f),'正确归属为 '+killer(e)+'。共打掉 '+(R.hp-f.hp)+' 点血，贡献合计 '+sum(f)+'。');
  if(run.first)$('detail').append(button('看第一处异常',()=>{modal.close();seek(run.first)},'gold'));
}
function choose(){
  dialog('选择战役');
  R.waves.forEach((entry,i)=>{
    const done=completed&(1<<i);
    $('detail').append(button((done?'✓ ':'')+'第'+cup[i]+'战 · '+entry.name,()=>{modal.close();load(i)},i===level?'gold':''));
  });
  note('已通过 '+R.count(completed)+' / 4 场','过关记录保存在当前标签页。可以自由选关。');
}
function guide(){
  dialog('你负责跨服结算');
  note('三支队伍，共用一条血','播放战斗，观察每个区写回的血量。默认同批招式都读批次开始时的血量，后写入的值可能盖掉先前的伤害。');
  note('回到出错的那一招','点伤害记录逐步回看，点「对账」核对各区得分和尾刀。点击下方规则，立刻用同一批攻击重新计算。');
  note('怎样算通过','每一招都要与正确账本一致。只收本场有效攻击，每招只算一次。按收到的顺序扣血，实扣多少记多少贡献。扣掉最后一点血的区拿尾刀。');
  note('本地模拟','游戏把一条攻击和它的重发当作两次投递。验算会固定每批的条数，交换投递顺序。没有真实联网对战。');
}
function audit(){
  pause();
  const result=R.audit(level,mask),total=result.total;
  if(result.bad){
    const bad=R.play(level,mask,result.bad),f=bad.frames[bad.first];
    dialog('通过 '+result.passed+' / '+total+' 种顺序');
    note(run.ok?'这一局碰巧正确':'还有结算错误','固定每一批的条数，换一换攻击抵达的顺序，仍有 '+(total-result.passed)+' 种会出错。');
    const mismatch=f.hp!==f.expected.hp?'实际剩 '+f.hp+' 点血，应剩 '+f.expected.hp+'。':
      '实际总贡献 '+sum(f)+'，应计 '+sum(f.expected)+'。';
    note('失败样本 · 第 '+bad.first+' 招',name(f.p)+' 结算后，'+mismatch,'bad');
    $('detail').append(button('定位第一处错误',()=>{modal.close();load(level,result.bad,bad.first)},'gold'));return;
  }
  save();cursor=order.length;render();dialog('验算通过 · '+total+' / '+total);
  const end=hit(cursor);
  if(level===0)window.dispatchEvent(new CustomEvent('amao:first-clear',{detail:total+' 种顺序 · '+killer(end)+' 尾刀'}));
  note(w.name+'　✓','本局尾刀归 '+killer(end)+'。每种到达顺序的逐笔血量、各区贡献、击杀归属都与对应账本一致。','pass');
  note('本场用到的规则',R.cards.filter((_,i)=>mask&(1<<i)).map(c=>c[0]).join('、'));
  const remaining=R.waves.map((_,i)=>(level+i+1)%4).find(i=>!(completed&(1<<i)));
  if(remaining!=null)$('detail').append(button('下一战 · '+R.waves[remaining].name,()=>{modal.close();load(remaining)},'gold'));
  else{
    note('四场全胜','所有战役均已通过。你可以换一种到达顺序，再看一次尾刀归属。');
    $('detail').append(button('换个顺序再战',()=>{modal.close();const a=R.orders[level];load(level,a[(a.indexOf(order)+7)%a.length])},'gold'));
  }
}
$('play').onclick=replay;$('prev').onclick=()=>seek(cursor-1);$('next').onclick=()=>seek(cursor+1);
$('test').onclick=audit;$('score').onclick=score;$('choose').onclick=choose;$('guide').onclick=guide;
$('shuffle').onclick=()=>{
  const a=R.orders[level];
  load(level,a[(a.indexOf(order)+7)%a.length]);
  report('已交换攻击抵达的顺序','保留本场规则和每批条数。再播一次，看看尾刀归谁。');
};
$('reset').onclick=()=>{presets[level]=0;load(level)};
$('explain').onclick=()=>{dialog('结算规则');R.cards.forEach(([title,text])=>note(title,text));note('装配上限','本场最多选 '+w.budget+' 条。两种去重规则互斥。')};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
scene.ready.then(()=>{
  $('teams').replaceChildren(...R.teams.map((team,i)=>{
    const d=document.createElement('div');d.style.setProperty('--color',colors[i]);return d;
  }));
  $('cards').replaceChildren(...R.cards.map(([title,text],i)=>{
    const b=button(title.slice(0,2),()=>use(i)),s=document.createElement('span');
    b.id='rule'+i;s.textContent=title.slice(2);b.append(s);b.title=text;return b;
  }));
  $('loading').hidden=true;document.querySelector('main').hidden=false;load(0);
  matchMedia('(max-width:620px)').addEventListener('change',()=>render());
}).catch(e=>{$('loading').textContent='雪原资源未能加载，请检查文件是否完整。';console.error(e)});
})();
