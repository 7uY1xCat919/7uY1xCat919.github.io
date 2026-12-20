(() => {
  const root = document.getElementById('rewards');
  const get = selector => root.querySelector(selector);
  const select = get('#reward-id');
  const hops = [...root.querySelectorAll('#request-path li')];
  const paths = {
    ready:   [['发出请求','idle'], ['处理奖励','idle'], ['返回回执','idle']],
    request: [['请求丢失','lost'], ['未处理','idle'], ['无回执','idle']],
    reply:   [['请求送达','ok'], ['已处理','ok'], ['回执丢失','lost']],
    ok:      [['请求送达','ok'], ['已处理','ok'], ['回执送达','ok']]
  };
  const claim = get('#claim');
  const add = get('#new-reward');
  const history = get('#reward-history');
  const rows = history.querySelector('tbody');
  // 单文件实验没有书架，仍可使用原有的请求记录。
  const journal = window.RewardJournal?.attach(history);
  const amount = 100;
  const orders = new Map();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const number = n => '#' + String(n).padStart(3,'0');
  const current = () => orders.get(select.value);

  // 两个独立的模拟服务端。只有送达的请求才能进入 grant。
  function wallet(once,balance=0,issuedOrder=null) {
    const issued = new Map();
    if (issuedOrder) issued.set(issuedOrder.id,issuedOrder);
    return {
      get balance() { return balance; },
      has: id => issued.has(id),
      grant(order) {
        const previous = issued.get(order.id);
        if (once && previous) return {receipt:previous,credit:0};
        balance += order.amount;
        const receipt = {id:order.id,amount:order.amount};
        issued.set(order.id,receipt);
        return {receipt,credit:order.amount};
      }
    };
  }

  // 普通实验和复现共用发奖规则。只有请求送达才会修改这对背包。
  function deliver(order,network,each,once) {
    if (network==='request') return {left:null,right:null};
    return {left:each.grant(order),right:once.grant(order)};
  }

  let ordinary, guarded, requests;
  function newOrder() {
    const id = number(orders.size + 1);
    orders.set(id,{id,amount,last:null});
    select.add(new Option('奖励单 ' + id,id));
    select.value = id;
    select.disabled = orders.size === 1;
    render();
  }

  function paintWallet(selector, balance, outcome, extra, animate) {
    const panel = get(selector);
    const purse = panel.querySelector('.purse');
    const change = panel.querySelector('.change');
    const credit = outcome?.credit;
    purse.classList.toggle('many',balance>=10000);
    purse.querySelector('strong').textContent = balance;
    change.textContent = outcome === undefined ? '等待领取' :
      outcome === null ? '未收到请求' :
      credit ? (animate ? '本次 +' : '上次 +') + credit : '已领过，补回执';
    panel.classList.toggle('excess',extra);
    for (const a of purse.getAnimations({subtree:true})) a.cancel();
    if (!animate || reduced.matches) return;
    const bag = purse.querySelector('i');
    if (credit) {
      bag.animate([{transform:'translateY(0)'},{transform:'translateY(-5px)'},{transform:'translateY(0)'}],
        {duration:300,easing:'steps(5,end)'});
      const coin = document.createElement('span');
      coin.className = 'flying-coin';
      coin.setAttribute('aria-hidden','true');
      purse.append(coin);
      const flight = coin.animate([
        {transform:'translateY(-20px)',opacity:0},
        {transform:'translateY(-15px)',opacity:1,offset:.22},
        {transform:'translateY(9px)',opacity:1,offset:.8},
        {transform:'translateY(13px)',opacity:0}
      ],{duration:380,easing:'steps(8,end)'});
      flight.onfinish = flight.oncancel = () => coin.remove();
    }
  }

  function paintPath(network,animate) {
    paths[network].forEach(([label,state],i)=>{
      const hop = hops[i];
      hop.textContent = label;
      hop.dataset.step = state;
      for (const a of hop.getAnimations()) a.cancel();
      if (!animate || reduced.matches || state === 'idle') return;
      hop.animate([{opacity:.45},{opacity:1}],{duration:140,delay:i*95,fill:'backwards',easing:'steps(3,end)'});
    });
  }

  function render(animate=false) {
    const order = current();
    const last = order.last;
    const network = last?.network ?? 'ready';
    const extra = ordinary.balance - guarded.balance;
    add.disabled = !last;
    claim.textContent = !last ? '领取奖励' : network === 'ok' ? '重发同一笔' : '重试领取';
    root.dataset.state = !last ? 'ready' : network === 'ok' ? 'received' : 'timeout';
    root.classList.toggle('issued',guarded.has(order.id));
    get('#response').textContent = !last ? '等待领取 ' + order.id :
      network !== 'ok' ? order.id + ' 超时，没收到回执' :
      last.right.receipt.id + ' 已领取 ' + last.right.receipt.amount + ' 金币';
    paintPath(network,animate);
    paintWallet('#ordinary',ordinary.balance,last?.left,extra>0,animate);
    paintWallet('#once',guarded.balance,last?.right,false,animate);
    let note;
    if (!last) {
      note = orders.size===1 ? '两只背包从 0 开始。选一次网络状况，只影响下一次领取。'
        : order.id + ' 是另一笔通关奖励。金额相同，单号变了。';
    } else if (!animate) {
      note = '正在回看 ' + order.id + '，切换单号不会发奖。你可以重发这笔请求。';
    } else if (network === 'request') {
      note = guarded.has(order.id) ? '这次请求没到，之前领到的金币还在。' :
        '请求没到，两边都没发奖。重试时还用这张单。';
    } else if (last.right.credit === 0) {
      note = '这张单已经领过。' + (network === 'reply' ? '补发的回执也丢了。' : '右边只补回执。') +
        '左边累计多发 ' + extra + ' 金币。';
    } else if (network === 'reply') {
      note = '两边都已发奖，丢的是回执。再点一次，看看余额会不会变。';
    } else if (last.previous === 'request') {
      note = '上次请求没到，这次才发奖。两边都只领到一次，各加 100 金币。';
    } else {
      note = order.id + ' 首次到账，两边都增加了 100 金币。' +
        (orders.size === 1 ? '试试重发这张单。' : '可以切回旧单，再试一次。');
    }
    get('#reward-note').textContent = note;
    get('#request-count').textContent = '· 共 ' + requests + ' 次';
    history.hidden = !requests;
  }

  function send() {
    const order = current();
    const choice = get('#network input:checked');
    const network = choice.value;
    const issuedBefore = guarded.has(order.id);
    const {left,right} = deliver(order,network,ordinary,guarded);
    order.last = {left,right,network,previous:order.last?.network};
    get('#deliver').checked = true;
    const row = rows.insertRow(0);
    for (const value of [++requests,order.id,'+'+(left?.credit ?? 0),'+'+(right?.credit ?? 0),choice.labels[0].textContent]) {
      row.insertCell().textContent = value;
    }
    if (rows.rows.length>6) rows.deleteRow(-1);
    journal?.append({id:order.id,network,issuedBefore,ordinary:ordinary.balance,guarded:guarded.balance,
      added:left?.credit ?? 0,unique:right?.credit ?? 0});
    render(true);
  }

  // 两次推演从同一张单、同一笔操作前的余额出发，回看任一阶段都不改写原日志。
  function replay(row) {
    const view = document.getElementById('reward-replay').content.firstElementChild.cloneNode(true);
    const find = selector => view.querySelector(selector);
    const run = find('#replay-run');
    const restart = find('#restart-replay');
    const note = find('#replay-note');
    const order = {id:row.id,amount};
    const start = [row.ordinary-row.added,row.guarded-row.unique];
    const columns = ['request','reply'];
    const stages = ['领取前','超时后','重试后'];
    const labels = ['模拟两种超时','用原单重试','回看超时'];
    const messages = [
      '单号和起始余额相同。两边都超时，金币会一样多吗？',
      row.issuedBefore ? '这张单早已领过。回执丢失时，按请求发奖的背包又收到 100 金币。' :
        '两边都显示超时。左边没发奖，右边的金币已经到账。',
      row.issuedBefore ? '这张单早已领过。按单发奖只补回执，按请求发奖又发了 100 金币。' :
        '重试都成功了。回执丢失时，按请求发奖的背包多领了 100 金币。'
    ];
    let phase = 0;
    find('#replay-title').textContent='复现实验 · 第 '+row.turn+' 次';
    find('.replay-foot a').href='./journal.html#case-04';
    find('.order b').textContent='奖励单 '+row.id+' · '+amount+' 金币';
    find('.order span').textContent='原记录为'+window.RewardJournal.networks[row.network]+' · '+
      (row.issuedBefore ? '此前已领过' : '此前未领取');

    function balances(network,step) {
      const each=wallet(false,start[0]);
      const once=wallet(true,start[1],row.issuedBefore ? order : null);
      const read=()=>[each.balance,once.balance];
      let before=read();
      if (step>0) deliver(order,network,each,once);
      if (step===2) {
        before=read();
        deliver(order,'ok',each,once);
      }
      return {before,after:read()};
    }
    function show(step) {
      const forward=step>phase;
      phase=step;
      view.dataset.phase=['start','timeout','retry'][step];
      find('.round').textContent=stages[step];
      run.textContent=labels[step];
      restart.disabled=step===0;
      const summary=[];
      columns.forEach((network,index)=>{
        const {before,after}=balances(network,step);
        find('thead tr').cells[index+1].textContent=step===2 ?
          (network==='request' ? '先丢请求' : '先丢回执') : window.RewardJournal.networks[network];
        find('.client-row').cells[index+1].textContent=['等待领取','超时','已领取'][step];
        ['.per-request','.per-order'].forEach((selector,i)=>{
          const cell=find(selector).cells[index+1];
          const value=cell.querySelector('strong');
          const increase=after[i]>before[i];
          cell.querySelector('span').textContent=step ? before[i]+' → ' : '';
          value.textContent=after[i];
          cell.classList.toggle('credited',increase);
          cell.classList.toggle('large',after[i]>=1000);
          for(const animation of value.getAnimations()) animation.cancel();
          if(forward && increase && !reduced.matches) {
            value.animate([{transform:'translateY(0)'},{transform:'translateY(-5px)'},{transform:'translateY(0)'}],
              {duration:240,easing:'steps(4,end)'});
          }
        });
        summary.push(window.RewardJournal.networks[network]+'，按请求发奖余额 '+after[0]+'，按单发奖余额 '+after[1]);
      });
      note.textContent=messages[step];
      const detail=document.createElement('span');
      detail.className='visually-hidden';
      detail.textContent=stages[step]+'。'+summary.join('。');
      note.append(detail);
    }
    run.addEventListener('click',()=>show(phase===1 ? 2 : 1));
    restart.addEventListener('click',()=>{
      show(0);
      run.focus({preventScroll:true});
    });
    find('#exit-replay').addEventListener('click',()=>{
      view.remove();
      root.classList.remove('replaying');
      root.setAttribute('aria-labelledby','reward-title');
      claim.focus();
    });
    root.classList.add('replaying');
    root.setAttribute('aria-labelledby','replay-title');
    root.prepend(view);
    show(0);
  }

  function reset() {
    ordinary = wallet(false);
    guarded = wallet(true);
    requests = 0;
    orders.clear();
    select.replaceChildren();
    rows.replaceChildren();
    history.open = get('.reflection').open = false;
    get('#drop-reply').checked = true;
    newOrder();
  }
  select.addEventListener('change',()=>render());
  claim.addEventListener('click',send);
  add.addEventListener('click',()=>{
    newOrder();
    claim.focus({preventScroll:true});
  });
  get('#reward-reset').addEventListener('click',()=>{
    journal?.clear();
    reset();
  });
  reset();
  if (location.hash==='#replay' && window.RewardJournal) {
    const row = window.RewardJournal.selected();
    if (typeof row?.issuedBefore==='boolean') replay(row);
    else get('#reward-note').textContent='找不到完整的原记录，请重新领取一次。';
  }
  root.hidden = false;
})();
