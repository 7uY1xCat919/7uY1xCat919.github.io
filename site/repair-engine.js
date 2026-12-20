// A sealed checkpoint, a contiguous event stream and the signed item totals
// are independent evidence. Equal final counts alone cannot prove correctness.
(function(root){
'use strict';
const items=['币','鱼','星'];
const point=(seq,name,bag,broken=false)=>({seq,name,bag,broken});
const row=(seq,name,delta)=>({seq,name,delta});
const cases=[
  {title:'消失的鱼篓',guest:'阿橘',story:'我钓了三条鱼，卖掉两条，刚收钱就掉线了。',end:12,receipt:[4,1,0],
    points:[point(10,'出港',[2,0,0]),point(11,'断电',[2,1,0],true)],
    rows:[row(11,'收网',[0,3,0]),row(12,'卖鱼',[2,-2,0])],
    lesson:'从完整存档出发，按序补齐之后的流水。断电时只写入一部分物品的存档不可用。'},
  {title:'多出的一网鱼',guest:'小雪',story:'只收过一次网。那天回执没到，渔船又发了一遍。',end:23,receipt:[3,1,1],
    points:[point(20,'上船',[2,1,0]),point(21,'收网后',[2,3,0])],
    rows:[row(21,'收网',[0,2,0]),row(22,'卖鱼',[2,-2,0]),row(21,'重传',[0,2,0]),row(23,'买星',[-1,0,1])],
    lesson:'流水号相同的收网只生效一次。若从收网后的存档开始，连第一份收网也不用重放。'},
  {title:'停电的星星铺',guest:'薄荷',story:'电灯灭了两次。钟楼把收据按送达顺序塞了进来。',end:34,receipt:[0,2,1],
    points:[point(32,'停电',[2,1,1],true),point(30,'开店',[1,2,0])],
    rows:[row(33,'买星',[-3,0,1]),row(31,'工钱',[2,0,0]),row(34,'换鱼',[0,1,-1]),row(32,'换星',[0,-1,1])],
    lesson:'送达时间不能代替成交顺序。越过受损的存档，从上一次完整存档按编号追到最后一笔。'},
  {title:'午夜拍卖会',guest:'芝麻',story:'我拿鱼换星，又原样退了。四十一号收据丢了。',end:46,receipt:[2,2,1],
    points:[point(40,'入场',[0,1,1]),point(42,'成交后',[3,0,1]),point(44,'闪断',[1,1,0],true)],
    rows:[row(46,'返现',[1,0,0]),row(44,'换星',[0,-2,1]),row(42,'卖鱼',[2,-1,0]),
      row(45,'退货',[0,2,-1]),row(43,'买鱼',[-2,2,0]),row(44,'重传',[0,-2,1])],
    lesson:'缺失的 41 号已包含在 42 号存档里。换星和退货抵消了数量，但两笔都要保留，才能证明没有跳账。'}
];
const summary=bag=>bag.map((n,i)=>items[i]+n).join(' · ');
const change=delta=>delta.map((n,i)=>n?items[i]+(n>0?'+':'')+n:'').filter(Boolean).join(' ');
const open=id=>({id,point:-1,path:[]});
function select(s,kind,i){
  const c=cases[s.id];
  if(kind==='point'&&Number.isInteger(i)&&c.points[i])return s.point===i?s:{id:s.id,point:i,path:[]};
  if(kind!=='row'||!Number.isInteger(i)||!c.rows[i]||s.point<0)return s;
  const path=s.path.includes(i)?s.path.filter(j=>j!==i):[...s.path,i];
  return {...s,path};
}
function usable(c,p){
  if(!p||p.broken)return false;
  for(let n=p.seq+1;n<=c.end;n++)if(!c.rows.some(r=>r.seq===n))return false;
  return true;
}
function replay(s){
  const c=cases[s.id],p=c.points[s.point],steps=[];
  if(!p)return {ok:false,bag:null,steps,fault:'empty',reason:'要先选一个恢复点。'};
  let bag=p.bag.slice(),fault='',reason='',bad=-1;
  function reject(type,why,index=-1){if(!fault){fault=type;reason=why;bad=index}}
  if(p.broken)reject('broken','第 '+p.seq+' 号存档只写入了一部分物品，封条已破。');
  else if(!usable(c,p))reject('gap','从这里出发缺少 '+(p.seq+1)+' 号流水。找一个已包含它的完整存档。');
  const seen=new Set();
  for(const [pos,i] of s.path.entries()){
    const r=c.rows[i],expected=p.seq+1+pos;
    bag=bag.map((n,k)=>n+r.delta[k]);
    if(r.seq<=p.seq)reject('included',r.seq+' 号已计入恢复点。再放一次就会多记。',pos);
    else if(seen.has(r.seq))reject('repeat',r.seq+' 号已经放过。重传的记录不能再计一次。',pos);
    else if(r.seq!==expected)reject('order','第 '+(pos+1)+' 步应接 '+expected+' 号，你先放了 '+r.seq+' 号。',pos);
    else if(bag.some(n=>n<0))reject('negative','第 '+(pos+1)+' 步会透支背包。',pos);
    steps.push({seq:r.seq,name:r.name,delta:r.delta,bag});seen.add(r.seq);
  }
  if(p.seq+s.path.length<c.end)reject('short','交还前还得补上 '+(p.seq+s.path.length+1)+' 号流水。');
  if(!bag.every((n,k)=>n===c.receipt[k]))reject('total','合计数与失物单不一致。');
  return {ok:!fault,bag,steps,fault,reason,bad};
}
// Advise one reversible action. Keep any viable checkpoint and valid prefix.
function advice(s){
  const c=cases[s.id],p=c.points[s.point],r=replay(s);
  if(!usable(c,p)){
    const good=c.points.map((v,i)=>({v,i})).filter(t=>usable(c,t.v)).sort((a,b)=>b.v.seq-a.v.seq)[0];
    return {kind:'point',i:good.i,
      clue:p?r.reason:'找一张封条完整、又能接上后面每一笔流水的存档。',
      answer:'选「'+good.v.seq+' '+good.v.name+'」。从它的下一号开始重放。'};
  }
  if(r.bad>=0){
    const i=s.path[r.bad];
    return {kind:'row',i,clue:r.reason,answer:'再点第 '+(r.bad+1)+' 步的「'+c.rows[i].seq+' '+c.rows[i].name+'」，把它从队列里取出。'};
  }
  if(r.ok)return {kind:'submit',clue:'封条完整、编号连续，三种物品都与失物单相符。',answer:'可以按「交还背包」了。'};
  const expected=p.seq+s.path.length+1,i=c.rows.findIndex(row=>row.seq===expected);
  return {kind:'row',i,clue:'恢复点已经包含 '+p.seq+' 号及以前的交易。按流水号连续重放到 '+c.end+' 号。',answer:'下一步点「'+expected+' '+c.rows[i].name+'」，背包将变化 '+change(c.rows[i].delta)+'。'};
}
root.Repair={cases,items,summary,change,open,select,replay,advice};
})(globalThis);
