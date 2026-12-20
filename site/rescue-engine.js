(function(root){
'use strict';
// One signed HP change per server event. A buffered event cannot change HP
// before every earlier event has arrived on the current connection.
const levels=[
  {title:'落水的战报',intro:'掉线了！从 10 号接着收，捞回三箱战报。',base:10,hp:7,changes:[-3,2,-1],initial:3,window:4,budget:4,order:[[1,3],[2,3],[3,3]],newEvents:[],
   lesson:'从最后确认的 10 号接着收，补齐 11 到 13 号。已经结算过的伤害不会再算一次。'},
  {title:'逆流抢救',intro:'快沉的箱子先捞。跳号的先存着，旧号不用捞。',base:20,hp:6,changes:[-2,5,-3],initial:3,window:4,budget:4,order:[[0,3],[1,3],[3,1],[2,2]],newEvents:[],
   lesson:'23、22 号先到也得等。捞起 21 号后依次结算三箱，旧的 20 号不用重算。'},
  {title:'错过潮窗',intro:'船上只有 30 号，最早能补的是 33 号。留意取快照时的新战报。',base:30,hp:8,changes:[-2,1,-3,3,-2,1,4,-3],initial:6,window:4,budget:7,order:[],newEvents:[{at:2,life:2},{at:4,life:1}],
   lesson:'漏掉的 31、32 号已经超出保留范围。快照装载到 36 号，之后的新战报仍要补齐。'},
  {title:'幽灵航线',intro:'两只 41 号箱来自不同连接。只认本代，新箱也会随浪漂来。',base:40,hp:8,changes:[-4,1,3,-2],initial:3,window:3,budget:5,order:[[1,4,'old'],[2,1],[1,3],[3,4]],newEvents:[{at:2,life:1}],
   lesson:'新船接管后，上一代的箱子即使编号正确也会被拦下。只让本代战报改变血量。'}
];
const price=5;
const level=s=>levels[s.level];
function latest(s){const l=level(s);return l.base+l.initial+l.newEvents.filter(({at})=>at<=s.turn).length}
const oldest=s=>latest(s)-level(s).window+1;
const health=(s,id)=>level(s).changes.slice(0,id-level(s).base).reduce((v,d)=>v+d,level(s).hp);
const remaining=s=>level(s).budget-s.turn;
function start(i){
  const l=levels[i];
  return {level:i,turn:0,gen:6,connected:false,ack:l.base,hp:l.hp,boxes:[],stash:[],done:false,failed:false,events:[],head:'等待重连',note:l.intro};
}
function choices(s){
  if(s.failed||s.done)return [];
  return !s.connected?['resume',...(remaining(s)>=price?['snapshot']:[])]:s.boxes.map((_,i)=>'pick'+i);
}
function crate(s,n,life,old=false){
  const l=level(s);
  return {id:l.base+n,life,gen:old?s.gen-1:s.gen,delta:old?4:n===0?-1:l.changes[n-1]};
}
function actionText(s,id){
  if(id==='resume')return '断点续传';
  if(id==='snapshot')return '完整快照';
  const i=Number(id.slice(4)),b=s.boxes[i];
  return '第 '+(i+1)+' 箱 · '+b.id+' 号'+(s.level===3?' · '+b.gen+' 代':'');
}
const deltaText=d=>(d>0?'+':'')+d;
function advance(prev,id){
  if(!choices(prev).includes(id))return prev;
  const s={...prev,boxes:prev.boxes.slice(),stash:prev.stash.slice(),turn:prev.turn+(id==='snapshot'?price:1)};
  const l=level(s);
  if(!prev.connected){
    if(id==='resume'&&prev.ack+1<oldest(prev)){
      s.head='续传断档';s.note='最早只有 '+oldest(prev)+' 号，缺少 '+(prev.ack+1)+' 号。';
    }else{
      s.connected=true;s.gen++;
      if(id==='snapshot'){
        s.ack=latest(prev);s.hp=health(prev,s.ack);
        s.head='快照到 '+s.ack+' 号';s.note='快照取自出发时。留意新到的战报。';
      }else{
        s.boxes=l.order.map(([n,t,k])=>crate(s,n,t,k==='old'));
        s.head='第 '+s.gen+' 代连接建立';
        s.note=['点海上的箱子或下方号码牌。每捞一次过一浪。','先捞只剩 1 浪的箱子。20 号已经收过了。','','只收 7 代的箱子。下一浪还有 44 号漂来。'][s.level];
      }
    }
  }else{
    const i=Number(id.slice(4)),b=prev.boxes[i];
    s.boxes=prev.boxes.filter((_,k)=>k!==i).map(v=>({...v,life:v.life-1}));
    if(b.gen!==s.gen){s.head='拦下旧连接';s.note=b.gen+' 代的 '+b.id+' 号已失效，血量不变。'}
    else if(b.id<=s.ack||s.stash.includes(b.id)){
      s.head='拦下重复箱';s.note=b.id+' 号收过了，血量不变。';
    }else{
      s.stash.push(b.id);s.stash.sort((a,b)=>a-b);
      const applied=[];
      while(s.stash[0]===s.ack+1){
        s.ack=s.stash.shift();s.hp+=l.changes[s.ack-l.base-1];applied.push(s.ack);
      }
      if(applied.length){
        s.head='结算 '+applied.join('、')+' 号';s.note='血量 '+prev.hp+' → '+s.hp+'，接着找 '+(s.ack+1)+' 号。';
      }else{
        s.head=b.id+' 号已暂存';s.note='还缺 '+(s.ack+1)+' 号，暂存箱先不算血量。';
      }
    }
  }
  if(s.connected){
    l.newEvents.forEach(({at,life},k)=>{
      if(at>prev.turn&&at<=s.turn){
        const box=crate(s,l.initial+k+1,life);
        s.boxes.push(box);s.note+=' '+box.id+' 号到了。';
      }
    });
  }
  const lost=s.boxes.find(b=>b.life<=0&&b.gen===s.gen&&b.id>s.ack&&!s.stash.includes(b.id));
  s.boxes=s.boxes.filter(b=>b.life>0);
  const received=s.head;
  if(s.connected&&s.ack===l.base+l.changes.length&&s.hp===health(s,s.ack)&&!s.stash.length){
    s.done=true;s.head='已追上战场！';s.note=l.lesson;
  }else{
    const need=s.connected?l.base+l.changes.length-s.ack-s.stash.length:price+l.base+l.changes.length-latest(s);
    if(lost||need>remaining(s)||!s.boxes.length){
      s.failed=true;
      if(lost){
        const reason=s.head==='拦下重复箱'||s.head==='拦下旧连接'?s.head+'，':'';
        s.head=reason+lost.id+' 号沉了';s.note='少一箱就接不上战报。撤销这一步，先救快沉的箱子。';
      }else if(id==='resume')s.note+='撤销后试试完整快照。';
      else{
        s.head=(s.head.startsWith('拦下')?s.head+'，':'')+'来不及了';
        s.note=id==='snapshot'?'装快照用了 5 浪，赶不上新战报。撤销后从断点续传。':'救援时间不够。撤销后改捞本代还没收到的箱子。';
      }
    }
  }
  s.events=[...prev.events,{turn:s.turn,action:actionText(prev,id),head:s.failed?s.head:received,hp:s.hp}];
  return s;
}
function solve(s){
  if(s.done)return [];
  for(const id of choices(s)){
    const rest=solve(advance(s,id));
    if(rest)return [id,...rest];
  }
  return null;
}
function hint(history){
  for(let i=history.length-1;i>=0;i--){
    const before=history[i],moves=solve(before);
    if(!moves)continue;
    const count=history.length-i-1,id=moves[0];
    if(!id)return null;
    const clue=!before.connected?(before.ack+1<oldest(before)?'下一号已经超出保留范围，得从整份战况开始。':'下一号还在保留范围，选择最快的重连方式。'):
      '先找本代还没收到的箱子。谁先沉就先捞谁，跳号可以暂存。';
    const answer=(count?'先撤销 '+count+' 步，再':'')+'点「'+actionText(before,id)+'」。';
    return {count,id,clue,answer};
  }
  return null;
}
const api={levels,start,latest,oldest,health,remaining,choices,actionText,deltaText,advance,solve,hint,price};
if(typeof module==='object'&&module.exports)module.exports=api;else root.RescueEngine=api;
})(globalThis);
