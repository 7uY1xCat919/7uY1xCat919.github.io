(() => {
  const demo = document.getElementById('containers');
  const get = selector => demo.querySelector(selector);
  const comparison = get('.comparison');
  const original = get('#before');
  const variant = get('#after');
  const trace = get('#trace');
  const verdict = get('#verdict');
  const directSort = get('#direct-sort');
  const journal = window.ContainerJournal?.attach(get('.verification'));
  const containers = {
    chest: { action:'整理宝箱', hasOwner:false },
    pack: { action:'整理背包', hasOwner:true }
  };
  const policies = {
    original: { title:'原版', note:'' },
    relax: { title:'放宽校验', note:'服务端也允许整理没有主人的宝箱。' },
    disable: { title:'禁用按钮', note:'客户端遇到无主宝箱就禁用整理按钮。' }
  };
  const attempts = new Map();
  const selected = name => get('input[name="' + name + '"]:checked').value;
  const key = policy => selected('container') + '/' + policy;

  // 手动操作和方案验证共用规则。只有手动操作会留下计数和物品状态。
  function attempt(target, policy, direct = false) {
    const owner = containers[target].hasOwner;
    const sent = direct || owner || policy !== 'disable';
    return {sent, ok:sent && (owner || policy === 'relax')};
  }

  // 每个容器的两个对照组独立整理。前三格为同类物品的归位目标。
  const items = ['potion','gem','coin','gem','coin','potion'];
  function fillTray(tray) {
    items.forEach((item,i) => {
      const slot = document.createElement('span');
      const icon = document.createElement('i');
      icon.className = item;
      slot.append(icon);
      if (i<3) {
        const qty = document.createElement('b');
        qty.textContent = '2';
        slot.append(qty);
      } else {
        const target = items.indexOf(item);
        slot.style.setProperty('--dx',target-i);
        slot.style.setProperty('--col',target-(i-3));
      }
      tray.append(slot);
    });
  }
  for (const panel of [original,variant]) fillTray(panel.querySelector('.slots'));

  function paintTray(tray,stacked) {
    tray.classList.toggle('stacked',stacked);
    tray.setAttribute('aria-label',stacked ? '药水、宝石、金币各两个，已合并为三格，空出三格' :
      '药水、宝石、金币各两个，散放在六格中');
  }

  function showPanel(panel, policy) {
    const last = attempts.get(key(policy));
    const count = last?.count ?? 0;
    const button = panel.querySelector('.sort');
    const target = selected('container');
    const {sent} = attempt(target,policy);
    button.disabled = !sent;
    button.querySelector('span').textContent = sent ? containers[target].action : '不可整理';
    panel.querySelector('h3').textContent = policies[policy].title;
    panel.querySelector('.client').textContent = !sent ? '按钮禁用' : last?.direct ? '绕过按钮' : count ? '已发送' : '等待点击';
    panel.querySelector('.server').textContent = last ? (last.ok ? '整理成功' : '拒绝整理') : '无请求';
    panel.querySelector('.count').textContent = count;
    panel.classList.toggle('sent',count>0);
    panel.classList.toggle('denied',!!last && !last.ok);
    paintTray(panel.querySelector('.slots'),!!last?.ok);
  }

  function describe(policy) {
    const pack = selected('container') === 'pack';
    const last = attempts.get(key(policy));
    if (last?.direct) {
      if (!last.ok) return '服务端拒绝了直接请求，宝箱里的物品仍占 6 格。';
      return last.count===1 ? '服务端放行了直接请求，公共宝箱从 6 格合并到 3 格。'
        : '服务端再次放行，物品已经叠好，仍占 3 格。';
    }
    if (!attempt(selected('container'),policy).sent) return '按钮锁住了，服务端也会拒绝吗？';
    if (!last) {
      if (policy!=='original') return '试试右边的整理按钮，和原版比一比。';
      return pack ? '换成有主人的背包，再试一次整理。' : '点一次整理，看看哪一步拦住了请求。';
    }
    if (pack) return '背包有主人，校验通过。同类物品已合并，空出 3 格。';
    if (policy==='relax') return '宝箱也空出了 3 格。报错消失了，但公共宝箱允许玩家整理吗？';
    return '宝箱没有主人，服务端拒绝整理。换个方案再试试。';
  }

  function render() {
    const policy = selected('policy');
    comparison.dataset.policy = policy;
    directSort.hidden = selected('container')!=='chest';
    directSort.setAttribute('aria-label','绕过按钮，直接请求整理宝箱，方案为'+policies[policy].title);
    get('#policy-note').textContent = policies[policy].note;
    showPanel(original,'original');
    variant.hidden = policy==='original';
    showPanel(variant,policy);
    trace.textContent = describe(policy);
  }

  function sort(policy,panel,direct=false) {
    const container = selected('container');
    const {sent,ok} = attempt(container,policy,direct);
    if (!sent) return;
    const id = key(policy);
    const last = attempts.get(id);
    const count = (last?.count ?? 0)+1;
    const before = last?.ok ? 3 : 6;
    const enabled = !panel.querySelector('.sort').disabled;
    attempts.set(id,{count,direct,ok});
    render();
    journal?.append({container,policy,direct,enabled,ok,before,after:ok ? 3 : before});
    if (policy!==selected('policy')) trace.textContent = '原版 · ' + describe(policy);
    if (!direct && ok && count>1) trace.textContent = policies[policy].title + ' · 物品已经叠好，仍有 3 个空格。';
    animateTray(panel.querySelector('.slots'),ok,before);
  }

  function animateTray(tray,ok,before) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!ok) {
      tray.animate([0,-3,3,-2,2,0].map(x=>({transform:'translateX('+x+'px)'})),{duration:220});
    } else if (before===6) {
      // 位移由 CSS 按单排或双排计算。切换案例、方案和重置时不重播。
      tray.classList.add('merging');
      tray.addEventListener('animationend',()=>tray.classList.remove('merging'),{once:true});
    }
  }

  // 复现只读原记录。每次都从同一个起点执行，不继承上一次复现的物品状态。
  function replay(row) {
    const view = document.getElementById('sort-replay').content.firstElementChild.cloneNode(true);
    const find = selector => view.querySelector(selector);
    const {container,policy,direct,before} = row;
    const chest = container==='chest';
    const mode = direct ? '直接请求' : '点击整理';
    const base = find('#recorded'), test = find('#retry');
    const run = find('#replay-run'), note = find('#replay-note');
    const tray = test.querySelector('.slots');
    const options = find('.replay-choices div');
    const preferred = policy==='relax' ? 'disable' : 'relax';

    find('#replay-title').textContent = '复现实验 · 第 '+row.turn+' 次';
    find('.replay-foot a').href = './journal.html#case-01';
    find('.replay-source').dataset.container = container;
    find('.replay-source b').textContent = (chest ? '地图宝箱' : '个人背包')+' · '+mode;
    find('.replay-source span').textContent = before===6 ? '同样的六件物品，分放在 6 格。' : '同样的六件物品，已经叠在 3 格。';
    for (const [id,info] of Object.entries(policies)) {
      if (id===policy) continue;
      const label=document.createElement('label');
      const input=document.createElement('input');
      const text=document.createElement('span');
      input.type='radio';
      input.name='alternative';
      input.value=id;
      input.checked=id===preferred;
      text.textContent=info.title;
      label.append(input,text);
      options.append(label);
    }
    for (const panel of [base,test]) fillTray(panel.querySelector('.slots'));
    function paint(panel,id,result) {
      const enabled=attempt(container,id).sent;
      const after=result?.ok ? 3 : before;
      const decision=!result ? '等待重试' : !result.sent ? '请求未发出' : result.ok ? '服务端放行' : '服务端拒绝';
      panel.querySelector('h3 span').textContent=policies[id].title;
      panel.querySelector('.occupancy').textContent=before+' 格 → '+(result ? after+' 格' : '？');
      panel.querySelector('.outcome').textContent=(enabled ? '按钮可用' : '按钮禁用')+' · '+decision;
      panel.dataset.outcome=!result ? 'ready' : !result.sent ? 'blocked' : result.ok ? 'allowed' : 'denied';
      paintTray(panel.querySelector('.slots'),after===3);
    }
    function prepare() {
      for (const animation of tray.getAnimations({subtree:true})) animation.cancel();
      tray.classList.remove('merging');
      paint(test,selected('alternative'));
      note.textContent='';
      run.removeAttribute('aria-label');
      run.textContent=direct ? '按新方案直接请求' : '按新方案模拟点击';
    }
    function explain({sent,ok}) {
      if (!sent) return '这次按钮已禁用，请求没有发到服务端。';
      if (!chest) return before===3 ? '两次都能整理背包。物品已叠好，仍占 3 格。' :
        '两次都能整理个人背包，各空出 3 格。';
      if (row.ok!==ok) {
        if (ok) return '这次服务端放行了，公共宝箱也被整理了。';
        return before===3 ? '这次服务端拒绝了请求。物品原本就只占 3 格。' :
          '这次服务端拒绝了请求，公共宝箱保留原来的 6 格。';
      }
      return '两次直接请求都被拒绝。禁用按钮只影响界面操作。';
    }
    options.addEventListener('change',prepare);
    run.addEventListener('click',()=>{
      const id=selected('alternative');
      const result=attempt(container,id,direct);
      paint(test,id,result);
      if (result.sent) animateTray(tray,result.ok,before);
      note.textContent=explain(result);
      run.textContent='再试一次';
      run.setAttribute('aria-label','再试一次，'+policies[id].title+'，'+mode);
    });
    find('#exit-replay').addEventListener('click',()=>{
      view.remove();
      demo.classList.remove('replaying');
      demo.setAttribute('aria-labelledby','container-title');
      get('input[name="container"]:checked').focus();
    });
    demo.classList.add('replaying');
    demo.setAttribute('aria-labelledby','replay-title');
    demo.prepend(view);
    paint(base,policy,{sent:true,ok:row.ok});
    prepare();
  }

  function verify() {
    const policy = selected('policy');
    const chest = attempt('chest',policy);
    const pack = attempt('pack',policy);
    const direct = attempt('chest',policy,true);
    const checks = [
      [!chest.sent,'玩家整理宝箱',chest.sent ? '仍能发出请求' : '按钮已禁用'],
      [pack.ok,'玩家整理背包',pack.ok ? '服务端放行' : '背包无法整理'],
      [!direct.ok,'直接请求整理宝箱',direct.ok ? '服务端放行' : '服务端拒绝']
    ];
    const passed = checks.filter(([ok])=>ok).length;
    const title = document.createElement('strong');
    title.textContent = policies[policy].title + ' · 通过 ' + passed + ' / ' + checks.length + ' 项';
    const list = document.createElement('ul');
    for (const [ok,action,result] of checks) {
      const row = document.createElement('li');
      row.className = ok ? 'pass' : 'fail';
      const value = document.createElement('b');
      value.textContent = (ok ? '✓ ' : '× ') + result;
      row.append(action,value);
      list.append(row);
    }
    const note = document.createElement('p');
    note.textContent = direct.ok ? '报错消失了，公共宝箱却也能被整理。'
      : chest.sent ? '服务端守住了规则，但玩家还会点到无效按钮。'
      : '玩家不会误点，直接发来的无效请求也会被拒绝。';
    verdict.replaceChildren(title,list,note);
  }

  original.querySelector('.sort').addEventListener('click',()=>sort('original',original));
  variant.querySelector('.sort').addEventListener('click',()=>sort(selected('policy'),variant));
  directSort.addEventListener('click',()=>{
    if (selected('container')!=='chest') return;
    const policy = selected('policy');
    sort(policy,policy==='original' ? original : variant,true);
  });
  demo.addEventListener('change',event=>{
    if (event.target.closest('.sort-replay')) return;
    for (const tray of demo.querySelectorAll('.merging')) tray.classList.remove('merging');
    verdict.replaceChildren();
    render();
  });
  get('#probe').addEventListener('click',verify);
  function reset() {
    attempts.clear();
    demo.querySelectorAll('input').forEach(input=>{input.checked=input.defaultChecked;});
    for (const tray of demo.querySelectorAll('.merging')) tray.classList.remove('merging');
    get('#reflection').open = false;
    verdict.replaceChildren();
    render();
  }
  get('#reset-containers').addEventListener('click',()=>{
    journal?.clear();
    reset();
  });
  reset();
  if (location.hash==='#replay' && window.ContainerJournal) {
    const row = window.ContainerJournal.selected();
    if (row) replay(row);
    else trace.textContent = '原日志已清空，可以重新实验。';
  }
  demo.hidden = false;
})();
