// Two durable character stores, one ownership record, one transfer ticket.
// A stored snapshot is not a second playable inventory. Only active write
// sessions can spend items. A crash here stops the worker, not its storage.
(function(root){
'use strict';
const commands={
  freeze:['一区停写','结清最后一条战利品记录，再锁住一区存档。'],
  send:['运送存档','把当前存档送到二区暂存，单号 M7。'],
  commit:['切换归属','登记二区为新归属，签发下一代写入许可。'],
  open:['二区上线','让角色进入二区，领取抵达奖励。']
};
const order=Object.keys(commands);
const shuffled=['send','freeze','open','commit'];
const rules={
  timeout:{title:'运送超时',options:{trust:'当作已送达',replace:'换新单重发',retry:'原单重发'}},
  before:{title:'切换前宕机',options:{unlock:'直接开放一区',recover:'恢复二区上线',cancel:'撤单回一区'}},
  after:{title:'切换后宕机',options:{unlock:'直接开放一区',recover:'恢复二区上线',cancel:'撤单回一区'}},
  old:{title:'旧会话重连',options:{accept:'直接放行',owner:'只核对区服',epoch:'核对区服和代次'}}
};
const defaults={timeout:'trust',before:'unlock',after:'unlock',old:'owner'};
const route=(loss,crash,old)=>({loss,crash,old});
const all=[];
for(const loss of ['ok','drop','ack'])for(const crash of ['ok','before','after'])
  for(const old of ['ok','login','write'])all.push(route(loss,crash,old));
const flights=[
  ['初次启航','安排四道指令，让最后一条鱼也跟着阿橘到二区。',all[0]],
  ['回执失踪','飞艇超时了。别让同一份行李被接收两次。',route('ack','ok','ok')],
  ['紧急返航','二区在交接前停机了。让阿橘安全回到一区。',route('ok','before','login')],
  ['风暴穿越','处理运送中断、交接后宕机和一份迟到的旧存档。',route('drop','after','write')]
];
const lossNames={ok:'正常送达',drop:'运送中断',ack:'丢回执'};
const crashNames={ok:'不停机',before:'切换前停机',after:'切换后停机'};
const oldNames={ok:'无旧请求',login:'旧登录',write:'旧存档'};
const describe=t=>[lossNames[t.loss],crashNames[t.crash],oldNames[t.old]].join(' · ');
const validOrder=q=>Array.isArray(q)&&q.length===4&&order.every(k=>q.includes(k));
function swap(q,a,b){
  if(!validOrder(q)||![a,b].every(i=>Number.isInteger(i)&&i>=0&&i<q.length))return q;
  const copy=q.slice();[copy[a],copy[b]]=[q[b],q[a]];return copy;
}
function simulate(q,t,policy={}){
  if(!validOrder(q))throw Error('指令必须各有一张');
  const frames=[];
  const s={one:{rev:17,fish:12},two:null,owner:1,epoch:7,writers:[1],down:false,
    freeze:false,ack:false,tickets:[],cancelled:false,opened:false,flight:0};
  let slot=-1;
  function record(kind,title,detail,ask=null){
    frames.push({kind,title,detail,ask,slot,state:{...s,one:{...s.one},two:s.two&&{...s.two},writers:[...s.writers],tickets:[...s.tickets]}});
  }
  function end(reason,why){record('fail',reason,why);return {frames,ok:false,pending:null}}
  function choice(k,title,detail){
    if(!Object.hasOwn(rules[k].options,policy[k])){record('ask',title,detail,k);return true}
    record('decision',title,'已选择「'+rules[k].options[policy[k]]+'」。',k);
    return false;
  }
  const pending=k=>({frames,ok:false,pending:k});
  function land(id){
    if(s.tickets.includes(id))return false;
    s.tickets.push(id);s.two={...s.one};s.flight=1;return true;
  }
  record('start','阿橘准备搬家','一区还有一条鱼没写入存档。');
  for(const action of q){
    slot++;
    if(action==='freeze'){
      s.one={rev:18,fish:13};s.freeze=true;s.writers=[];
      record('step','最后一条鱼入账','一区已锁定 v18，共 13 条鱼。现在没有区服可以写入。');
      if(s.two&&s.two.rev<s.one.rev)return end('快照少了一条鱼','飞艇带走了 v17，一区结清后却是 v18。先停写，再运送存档。');
    }
    if(action==='send'){
      if(t.loss!=='drop')land('M7');
      s.ack=t.loss==='ok';
      record('step',s.ack?'M7 已送达二区':'M7 等待回执',s.ack?'二区只暂存这份快照，还没有写入权限。':'发出后没收到回执。看一看二区有没有暂存记录。');
      if(!s.ack){
        if(choice('timeout','运送超时了','回执没有回来，存档可能还在路上，也可能已经落地。'))return pending('timeout');
        const method=policy.timeout;
        if(method==='trust'){
          if(!s.two)return end('二区没有收到存档','没有回执并不能证明已经送达。空存档不能接管角色。');
          record('step','这次碰巧送到了','M7 已入库，但如果丢的是请求，这个决定就会失败。');
        }else{
          const fresh=land(method==='retry'?'M7':'M8');
          if(s.tickets.length>1)return end('行李被导入了两次','M7 和 M8 分别登记了同一份行李。沿用原单号，二区才能识别重复请求。');
          record('step',fresh?'补传成功':'二区识别了重复投递',fresh?'暂存完成，背包只有一份。':'命中 M7 的收件记录，直接返回原结果，没有再次导入。');
        }
        s.ack=true;
      }
      if(t.crash==='before'){
        s.down=true;record('event','二区突然停机','暂存盘保留，归属登记尚未切换。');
        if(choice('before','现在要恢复哪一端？','归属仍在一区，M7 还没完成交接。先确保迟到的交接请求无法生效。'))return pending('before');
        if(policy.before==='unlock'){
          s.writers=[1];s.owner=2;s.epoch++;s.down=false;s.writers.push(2);
          return end('两个区同时可写','旧迁移单没有撤销。二区重启后继续执行，一区也已开放。');
        }
        if(policy.before==='recover')return end('二区无权接管','二区只有临时快照。归属未切换，本次故障要撤单返航。');
        if(!s.freeze)return end('战利品尚未结清','请先让一区写完最后一条鱼，再交给飞艇。');
        s.cancelled=true;s.epoch++;s.writers=[1];s.flight=0;
        record('step','撤单返航成功','一区以新代次恢复写入。二区暂存仍在磁盘，但旧单不能再生效。');
        break;
      }
    }
    if(action==='commit'){
      if(!s.freeze)return end('一区还在写入','交接时一区必须先停写，否则最新变化可能留在旧服。');
      if(!s.two||!s.ack)return end('二区没有可用的快照','先运送并确认存档，再切换归属。');
      if(s.two.rev!==s.one.rev)return end('存档版本落后','两端版本不同，不能交接。');
      s.owner=2;s.epoch++;
      record('step','归属切换到二区','登记已生效。旧的第 7 代许可失效，二区可凭第 8 代许可上线。');
      if(t.crash==='after'){
        s.down=true;record('event','切换后二区停机','新归属已登记，存档保存在二区磁盘上。');
        if(choice('after','这次还能回一区吗？','归属已切到二区。原迁移单已经提交，旧档不再是最新依据。'))return pending('after');
        if(policy.after==='cancel')return end('已提交的交接无法撤销','撤单只对未提交的迁移生效。应该恢复二区，从已登记的进度继续。');
        if(policy.after==='unlock'){
          s.writers=[1,2];s.down=false;
          return end('两份角色同时在线','二区重启后根据归属登记恢复，一区也被强行开放了。');
        }
        s.down=false;record('step','从二区磁盘恢复','归属和存档都还在，继续尚未执行的上线步骤。');
      }
    }
    if(action==='open'){
      if(!s.two)return end('找不到角色','二区没有收到快照，阿橘无法上线。');
      s.writers.push(2);
      if(s.writers.length>1)return end('两个区同时可写','一区尚未关闭。两边都能消费同一份行李。');
      if(s.owner!==2)return end('上线早于交接','二区还没有写入许可。切换归属后再上线。');
      s.two={rev:s.two.rev+1,fish:s.two.fish+2};s.opened=true;
      record('step','二区上线成功','抵达奖励 +2 条鱼。新存档 v19，共 15 条鱼。');
    }
  }
  slot=4;
  if(t.old!=='ok'){
    const login=t.old==='login';
    if(choice('old',login?'旧客户端又上线了':'旧存档排队写回','请求来自一区，携带第 7 代许可。当前归属为'+s.owner+'区，第 '+s.epoch+' 代。'))return pending('old');
    const allow=policy.old==='accept'||(policy.old==='owner'&&s.owner===1);
    if(allow&&login){
      s.writers.push(1);
      return end('旧会话也获得了写权限','即使回到同一区，旧登录也不能复用上一代许可。两次登录可能同时花掉一条鱼。');
    }
    if(allow){
      s[s.owner===1?'one':'two']={rev:17,fish:12};
      return end('旧档覆盖了新进度','迟到的 v17 覆盖了当前存档。写入时要校验归属和许可代次。');
    }
    record('step','旧请求已被拒绝',policy.old==='epoch'?'第 7 代许可已过期。当前角色和物品没有变化。':'来源区不匹配。这次被挡下了，返航后只看区服未必够用。');
  }
  const home=s.owner===1,live=home?s.one:s.two;
  if(s.writers.length!==1||s.writers[0]!==s.owner||s.tickets.length!==1||!live||live.fish!==(home?13:15)||home!==s.cancelled)
    return end('交接没有完成','检查当前归属、背包和写入会话。');
  record('win',home?'安全返航':'跨服迁移完成',home?'撤销旧单后，一区保住了全部 13 条鱼。':'二区独占写入权，13 条鱼和 2 条抵达奖励都在。');
  return {frames,ok:true,pending:null};
}
function audit(q,policy){
  const cases=all.map(t=>{
    const r=simulate(q,t,policy);
    return {t,ok:r.ok,diagnosis:r.frames.at(-1).title};
  });
  return {cases,pass:cases.filter(a=>a.ok).length};
}
// Use only what the player has seen. A suggestion never submits an answer.
function hint(q,history){
  const f=history.at(-1),s=f.state,failed=f.kind==='fail';
  if(f.kind==='win')return null;
  const k=f.kind==='ask'?f.ask:failed?history.at(-2)?.ask:null;
  if(k&&s.freeze){
    const same=s.owner===1;
    const [id,clue,why]={
      timeout:['retry','收件人按单号认行李。即使上次已经收到，怎样补寄才不会多算一份？','沿用 M7，丢件时能补上，收过的也只登记一次。'],
      before:['cancel','看「归属」。两边都有鱼，但二区还没接班。现在开放一区，万一交接单 M7 迟到了呢？','先让 M7 作废，再开放一区。这样二区重启也不能凭旧单接管。'],
      after:['recover','归属已经改成二区。停机只会中断运行，存好的进度还在哪一端？','交接已经生效。让二区读回存档，继续上线，不要再开放一区。'],
      old:['epoch',same?'两次登录都来自一区。把旧登录的第 7 代许可和当前代次比一比。':'旧请求来自一区。想想如果返航回一区，只检查区服还能拦住它吗？','当前是第 '+s.epoch+' 代。旧的第 7 代许可已经过期，即使区服相同也要拒绝。']
    }[k];
    return {clue,answer:(failed?'点「重选方案」，再':'')+'选「'+rules[k].options[id]+'」。'+why,choice:id};
  }
  const i=q.findIndex((id,n)=>id!==order[n]);
  if(i>=0){
    const j=q.indexOf(order[i]);
    const clue=[
      '还有一条鱼没入账。哪一步能让一区先结清行李，再停止写入？',
      '二区得先拿到存档，才能成为新归属。哪一步负责送到二区？',
      '暂存的行李还不能用。上线前要先把写入许可交给二区。'
    ][i];
    return {clue,answer:'点「'+commands[q[i]][0]+'」和「'+commands[q[j]][0]+'」互换。让「'+commands[q[j]][0]+'」排在第 '+(i+1)+' 步。',slots:[i,j]};
  }
  return {clue:'四步的顺序已经对了。看看归属和鱼的数量，停写时可以暂时没有人能写。',
    answer:'点「单步」看下一条记录，或让飞艇继续飞。遇到故障会自动停下。'};
}
const api={commands,order,shuffled,rules,defaults,all,flights,describe,validOrder,swap,simulate,audit,hint};
if(typeof module==='object'&&module.exports)module.exports=api;
else root.Ferry=api;
})(globalThis);
