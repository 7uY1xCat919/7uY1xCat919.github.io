(()=>{
  'use strict';
  const {buyers,first,play,withRetry,move,audit,price,initialCoins}=window.Market;
  const $=id=>document.getElementById(id);
  const track=$('track'),scrub=$('scrub'),story=$('story');
  const defaults={order:first,reserve:false,dedupe:false,cursor:0};
  let model={...defaults},history=[],timer=0,drag=null;
  const scenarios=()=>model.order.length===7;
  const position=()=>model.cursor;
  const face=who=>'<i aria-hidden="true" class="sprite '+(who?'bird':'bunny')+'"></i>';
  const nodes=[$('rabbit'),$('penguin')];
  function playbackLabel(){
    const b=$('play');
    b.textContent=timer?'暂停':position()===model.order.length?'重播':'播放';
    b.classList.toggle('playing',!!timer);
  }
  function pause(){
    clearInterval(timer);timer=0;playbackLabel();
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let flight;
  function transfer(run,index){
    if(reduced.matches||!index)return;
    const {who}=run.events[index-1];
    const before=run.frames[index-1].people[who],after=run.frames[index].people[who];
    const coin=before.coins>after.coins;
    if(!coin&&before.items===after.items)return;
    const field=$('market'),bounds=field.getBoundingClientRect();
    const buyer=nodes[who].getBoundingClientRect();
    const customer=buyer.left+buyer.width/2-bounds.left;
    const start=coin?customer:bounds.width/2,finish=coin?bounds.width/2:customer;
    const y=buyer.bottom-bounds.top+22;
    const sprite=document.createElement('i');
    sprite.className='sprite flight '+(coin?'coin':'sword');
    sprite.setAttribute('aria-hidden','true');
    field.append(sprite);
    const point=(x,y)=>'translate('+Math.round(x-18)+'px,'+Math.round(y-18)+'px)';
    const arc=Math.min(104,y*.5);
    flight=sprite.animate([{transform:point(start,y)},{transform:point((start+finish)/2,y-arc)},{transform:point(finish,y)}],
      {duration:460,easing:'ease-in-out'});
    flight.onfinish=flight.oncancel=()=>sprite.remove();
  }
  reduced.addEventListener('change',()=>flight?.cancel());
  function render(extra='',animate=false){
    flight?.cancel();document.querySelector('.flight')?.remove();
    const {order,reserve,dedupe,cursor}=model;
    const run=play(order,model),state=run.frames[cursor],end=cursor===order.length;
    // A lucky ordering alone does not protect the next pair of buyers.
    const settled=end&&run.safe&&reserve&&(order.length===6||dedupe);
    if(window.townReport){
      const status=!end?'pending':!reserve?'stock':'retry';
      window.townReport(settled?(run.end.people[0].items===1?'rabbit':'penguin'):status);
    }
    const current=run.events[cursor-1];
    if(end)pause();
    $('retry').checked=scenarios();$('reserve').checked=reserve;$('dedupe').checked=dedupe;
    $('stock').textContent=state.stock;
    $('board').classList.toggle('loss',state.stock<0);
    state.people.forEach((p,i)=>{
      const box=nodes[i],[coins,items]=box.querySelectorAll('strong');
      coins.textContent=p.coins;items.textContent=p.items;
      box.querySelector('small').textContent=p.status;
      box.classList.toggle('active',current?.who===i);
      box.classList.toggle('loss',p.coins<initialCoins-price);
    });
    window.drawMarket(state);
    if(animate)transfer(run,cursor);
    if(track.children.length!==order.length){
      track.replaceChildren(...run.events.map((_,i)=>{
        const btn=document.createElement('button');
        btn.type='button';btn.id='step'+i;btn.dataset.index=i;
        return btn;
      }));
    }
    run.events.forEach(({who,name},i)=>{
      const btn=track.children[i];
      btn.dataset.who=who;
      btn.innerHTML=face(who)+'<span>'+name+'</span>';
      btn.setAttribute('aria-label','第 '+(i+1)+' 步，'+buyers[who]+name);
      btn.setAttribute('aria-current',cursor===i+1?'step':'false');
      btn.classList.toggle('past',i+1<cursor);
    });
    scrub.max=order.length;scrub.value=cursor;
    scrub.style.setProperty('--pct',cursor/order.length*100+'%');
    $('prev').setAttribute('aria-disabled',String(!cursor));
    $('next').setAttribute('aria-disabled',String(end));
    $('counter').textContent=cursor+' / '+order.length;
    const rule=reserve?'查到有货就预留。':'发货时才减库存。';
    const intro=extra || (reserve||dedupe||scenarios() ?
      rule+(scenarios()?(dedupe?'棉花兔的扣款重试将按单号去重。':'棉花兔丢失扣款回执后会重试。'):dedupe?'当前没有扣款重试，去重暂时用不上。':'点播放，看看这次谁能拿到剑。') : state.note);
    story.className=end?(run.safe?'safe':'danger'):'';
    story.textContent=end?(run.safe?'本局通过。':'本局异常，')+run.result+'。'+
      (run.extra?'重试时没有识别原单号。':run.sent>1?'两次查库存都早于第一次发货。':'试试验算全部顺序。'):
      cursor?state.note:intro;
    scrub.setAttribute('aria-valuetext','第 '+cursor+' 步，共 '+order.length+' 步');
    $('undo').disabled=!history.length;
    $('solve').textContent='验算全部 '+(scenarios()?35:20)+' 种顺序';
    playbackLabel();
  }
  function commit(next,message){
    pause();
    history.push({...model});
    if(history.length>100)history.shift();
    model={...model,...next};
    render(message);
  }
  function seek(cursor,animate=false){
    pause();model.cursor=Math.max(0,Math.min(cursor,model.order.length));render("",animate);
  }
  $('prev').onclick=()=>seek(position()-1);
  $('next').onclick=()=>seek(position()+1,position()<model.order.length);
  scrub.oninput=()=>seek(Number(scrub.value));
  $('play').onclick=()=>{
    if(timer)return pause();
    if(position()===model.order.length)model.cursor=0;
    const advance=()=>{model.cursor++;render('',true)};
    timer=setInterval(advance,1250);
    advance();
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
  $('reserve').onchange=e=>commit({reserve:e.target.checked});
  $('dedupe').onchange=e=>commit({dedupe:e.target.checked});
  $('retry').onchange=e=>{
    const enabled=e.target.checked;
    const order=withRetry(model.order,enabled);
    const at=play(enabled?order:model.order).events.findIndex(event=>event.op==='retry');
    const cursor=position()+(position()>at?(enabled?1:-1):0);
    commit({order,cursor});
  };
  $('undo').onclick=()=>{
    if(!history.length)return;
    pause();model=history.pop();render('已撤销上一次调序或规则修改。');
    if(!history.length)$('reset').focus({preventScroll:true});
  };
  $('reset').onclick=()=>commit(defaults,'已恢复两人同时抢购。可以点播放，或一步一步看。');

  // Use the same constrained move for pointer gestures and the keyboard.
  function targetIndex(from,to){
    const dir=Math.sign(to-from);
    let i=from;
    while(i!==to && model.order[i+dir]!==model.order[from])i+=dir;
    return i;
  }
  function reorder(from,to){
    pause();
    const order=move(model.order,from,to);
    const target=targetIndex(from,to);
    if(order===model.order){
      story.className='';
      story.textContent='只能越过另一位买家的步骤，不能打乱自己的操作顺序。';
      return;
    }
    commit({order},'已调整交易顺序。点播放，或点任一步查看结果。');
    track.children[target].focus({preventScroll:true});
  }
  track.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key)||drag)return;
    e.preventDefault();
    const from=+e.target.dataset.index;
    reorder(from,Math.max(0,Math.min(model.order.length-1,from+(e.key==='ArrowRight'?1:-1))));
  });
  let swallow=false;
  track.addEventListener('click',e=>{
    if(swallow&&e.detail){swallow=false;return}
    const btn=e.target.closest('button');
    if(btn)seek(+btn.dataset.index+1);
  });
  track.addEventListener('pointerdown',e=>{
    const btn=e.target.closest('button');
    if(!btn||e.button!==0||!e.isPrimary||drag)return;
    pause();swallow=false;
    const from=+btn.dataset.index;
    drag={id:e.pointerId,btn,from,to:from,x:e.clientX,moved:false};
    btn.setPointerCapture(e.pointerId);
  });
  track.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x;
    if(!drag.moved&&Math.abs(dx)<6)return;
    drag.moved=true;
    const {btn,from}=drag;
    const pitch=track.children[1].offsetLeft-track.children[0].offsetLeft;
    drag.to=Math.max(0,Math.min(model.order.length-1,from+Math.round(dx/pitch)));
    const dest=targetIndex(from,drag.to);
    for(const step of track.children){
      const i=+step.dataset.index;
      step.classList.toggle('drop',i===dest && i!==from);
    }
    btn.classList.add('dragging');
    btn.style.setProperty('--drag',Math.min((model.order.length-1-from)*pitch,Math.max(-from*pitch,dx))+'px');
  });
  // Once a step is being dragged horizontally the browser must not treat
  // its release as a fling and consume the next tap. Vertical scroll stays native.
  track.addEventListener('touchmove',e=>{
    if(drag?.moved&&e.cancelable)e.preventDefault();
  },{passive:false});
  function release(e){
    if(!drag||drag.id!==e.pointerId)return;
    const {btn,from,to,moved}=drag;
    drag=null;
    btn.classList.remove('dragging');btn.style.removeProperty('--drag');
    for(const step of track.children)step.classList.remove('drop');
    swallow=moved;
    if(moved&&e.type==='pointerup'&&from!==to)reorder(from,to);
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])track.addEventListener(type,release);

  const dialog=$('audit');
  function populate(){
    const rows=audit(scenarios(),model);
    const failed=rows.filter(row=>!row.safe);
    const over=rows.filter(r=>r.sent>1).length, extra=rows.filter(r=>r.extra).length;
    $('totals').textContent='通过 '+(rows.length-failed.length)+' / '+rows.length+'　超卖 '+over+'　多扣 '+extra;
    $('lesson').textContent=failed.length?
      (over?'两人都先查到有货，就可能超卖。试试先占库存。':'')+
      (extra?'重试可能多扣一次，试试同单去重。':'')+
      (extra && over?'同一局可能同时出现两种异常。':''):
      '所有顺序都只发一把剑，只有拿到剑的人付了 30 金币。'+(scenarios()?'这次也挡住了重复扣款。':'再模拟一次扣款重试，看看结果。');
    $('bad').disabled=!failed.length;
    if(!failed.length)$('bad').checked=false;
    const shown=$('bad').checked?failed:rows;
    $('sequences').innerHTML=shown.map(({order,safe,result})=>{
      const who=Array.from(order,c=>buyers[c==='A'?0:1]).join('、');
      return '<button data-order="'+order+'" class="'+(safe?'safe':'danger')+'" aria-label="载入 '+who+'。'+result+'">'+
        '<span>'+Array.from(order,c=>face(c==='B')).join('')+'</span><b>'+result+'</b></button>';
    }).join('');
    $('sequences').scrollTop=0;
  }
  $('bad').onchange=populate;
  $('solve').onclick=()=>{
    pause();$('bad').checked=false;populate();dialog.showModal();
  };
  $('sequences').onclick=e=>{
    const btn=e.target.closest('button');
    if(!btn)return;
    dialog.close();
    commit({order:btn.dataset.order,cursor:0},'已载入所选顺序。点播放，从第一步开始看。');
    $('play').focus();
  };
  $('help').onclick=()=>{pause();$('manual').showModal()};
  document.querySelectorAll('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
  render();
})();
