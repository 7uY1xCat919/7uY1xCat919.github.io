// One stall, two customers. Each letter advances only its owner's next operation.
// This finite model has no real payments, timeouts, worker failures or cancellations.
(function(root){
  'use strict';
  const buyers=['棉花兔','豆豆企鹅'];
  const price=30, initialCoins=100;
  const names={read:'查库存',hold:'占库存',pay:'扣款',retry:'重试',send:'发货'};
  const first='ABABAB';
  function steps(order,reserve){
    if(!/^[AB]+$/.test(order) || ![6,7].includes(order.length) || order.split('B').length!==4)
      throw Error('交易顺序不完整');
    const seen=[0,0];
    return Array.from(order,letter=>{
      const who=letter==='A'?0:1;
      const ops=[reserve?'hold':'read','pay','send'];
      if(!who && order.length===7)ops.splice(2,0,'retry');
      const op=ops[seen[who]++];
      return {who,op,name:names[op]};
    });
  }
  function withRetry(order,enabled){
    if(enabled===(order.length===7))return order;
    if(enabled)return order.replace(/^(B*AB*A)/,'$1A');
    return order.replace(/^(B*AB*AB*)A/,'$1');
  }
  // A request can cross the other buyer's actions but cannot pass its own predecessor or successor.
  function move(order,from,to){
    if(!Number.isInteger(from)||!Number.isInteger(to)||!order[from]||!order[to])return order;
    const left=order.slice(0,from).lastIndexOf(order[from])+1;
    const next=order.indexOf(order[from],from+1);
    const dst=Math.max(left,Math.min(to,next<0?order.length-1:next-1));
    const letters=order.split('');
    letters.splice(dst,0,...letters.splice(from,1));
    return letters.join('');
  }
  function initial(){
    return {stock:1,people:buyers.map(()=>({coins:initialCoins,items:0,allowed:false,paid:false,status:'准备抢购'})),
      note:'最后一把霜月剑，两个人都想买。点播放，看看谁能拿到。'};
  }
  function advance(before,{who,op},rules){
    const s={stock:before.stock,people:before.people.map(p=>({...p}))};
    const p=s.people[who],name=buyers[who];
    if(op==='read'||op==='hold'){
      p.allowed=s.stock>0;
      if(!p.allowed){
        p.status='没抢到';
        s.note=name+'看到可售库存为 0，这笔订单停止，不会扣款。';
      }else if(op==='hold'){
        s.stock--;
        p.status='已预留';
        s.note=name+'查到有货，同时占住这把剑。可售库存变为 0。';
      }else{
        p.status='看到有货';
        s.note=s.people[1-who].allowed?'两人都看到了最后一把剑，谁也没有预留。':name+'查到还有一把。只读了数量，库存没有变化。';
      }
    }else if(!p.allowed){
      s.note=name+'没有抢到剑，跳过这次'+names[op]+'。';
    }else if(op==='pay'||op==='retry'){
      if(rules.dedupe && p.paid){
        p.status='已付款';
        s.note=name+'用原单号重试。收银台查到已付款，返回原结果。';
      }else{
        p.coins-=price;
        p.paid=true;
        p.status=op==='retry'?'重复扣款':'已付款';
        s.note=op==='retry'?'同一笔订单又扣了 30 金币。棉花兔已付了两次钱。':
          name+'支付了 30 金币。'+(!who && rules.retry?'回执丢失，稍后会用原单号重试。':'等待发货。');
      }
    }else{
      if(!rules.reserve)s.stock--;
      p.items++;
      p.status=p.coins<initialCoins-price?'多付 30':'拿到剑了';
      s.note=s.stock<0?'两笔订单都按先前的查询结果发货，一把剑卖了两次。':
        name+'拿到霜月剑。'+(rules.reserve?'发放预留的剑，无需再减库存。':'发货时才减库存。');
    }
    return s;
  }
  function play(order,{reserve=false,dedupe=false}={}){
    const rules={reserve,dedupe,retry:order.length===7};
    const events=steps(order,reserve), frames=[initial()];
    for(const event of events)frames.push(advance(frames.at(-1),event,rules));
    const end=frames.at(-1);
    const sent=end.people.reduce((sum,p)=>sum+p.items,0);
    const extra=end.people.reduce((sum,p)=>sum+initialCoins-p.coins-p.items*price,0);
    const safe=sent===1 && end.stock===0 && end.people.every(p=>p.coins===initialCoins-price*p.items);
    const winner=buyers[end.people.findIndex(p=>p.items)];
    const result=[sent>1?'超卖 1 把':'',extra?'多扣 '+extra+' 金币':''].filter(Boolean).join('，')||winner+'成交，另一位未扣款';
    return {events,frames,end,extra,sent,safe,result};
  }
  function orders(retry){
    const all=[];
    function visit(path,a,b){
      if(!a && !b)all.push(path);
      if(a)visit(path+'A',a-1,b);
      if(b)visit(path+'B',a,b-1);
    }
    visit('',retry?4:3,3);
    return all;
  }
  function audit(retry,rules){
    return orders(retry).map(order=>{
      const {safe,result,extra,sent}=play(order,rules);
      return {order,safe,result,extra,sent};
    });
  }
  const api={buyers,first,price,initialCoins,play,withRetry,move,audit};
  if(typeof module==='object' && module.exports)module.exports=api;
  else root.Market=api;
})(globalThis);
