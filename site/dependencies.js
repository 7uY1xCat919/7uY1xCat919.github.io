(() => {
  const demo = document.getElementById('dependencies');
  const find = selector => demo.querySelector(selector);
  const changes = find('#dep-change');
  const result = find('#dep-result');
  const log = find('#dep-log');
  const journal = window.DependencyJournal?.attach(log);
  const spend = find('#spend');
  const roles = [...demo.querySelectorAll('.professions input')].map(input => ({ input, name: input.value }));
  const archer = roles.find(role => role.name === '弓手');
  const choices = [...demo.querySelectorAll('[name="owner"]')];
  const task = find('#dep-task');
  const initialTask = task.textContent;
  let changed = null;
  const central = find('#central');
  const local = find('#local');
  const roster = new Set();
  let stamina = 100;

  // 同一项同步能力。左边在基类查职业名单，右边在职业上安装调用它的函数。
  const sync = value => '同步 ' + value;
  function configure(role) {
    if (role.input.checked) {
      roster.add(role.name);
      role.onChange = value => sync(value);
    } else {
      roster.delete(role.name);
      delete role.onChange;
    }
  }

  for (const panel of [central, local]) {
    panel.append(find('#dep-graph').content.cloneNode(true));
    const arrow = panel.querySelector('marker');
    arrow.id = panel.id + '-arrow';
    for (const path of panel.querySelectorAll('path')) {
      path.setAttribute(panel === central ? 'marker-end' : 'marker-start', 'url(#' + arrow.id + ')');
    }
    for (const role of roles) {
      const node = document.createElement('span');
      node.textContent = role.name;
      panel.querySelector('.role-nodes').append(node);
    }
  }

  function draw() {
    const selected = find('[name="owner"]:checked')?.value;
    demo.dataset.owner = selected || '';
    for (const panel of [central, local]) {
      panel.classList.toggle('chosen', panel.id === selected);
      const edges = panel.querySelectorAll('path');
      const nodes = panel.querySelectorAll('.role-nodes span');
      roles.forEach((role, i) => {
        const linked = panel === central ? roster.has(role.name) : !!role.onChange;
        edges[i].classList.toggle('linked', linked);
        nodes[i].classList.toggle('linked', linked);
        nodes[i].classList.toggle('edited', panel === local && role === changed);
      });
    }
    central.querySelector('.base-node').classList.toggle('edited', !!changed);
    central.querySelector('.location').textContent = changed ? '体力基类' : '—';
    local.querySelector('.location').textContent = changed ? changed.name + '模块' : '—';
    central.querySelector('.references').textContent = roster.size + ' 个';
    local.querySelector('.references').textContent = '0 个';
    find('#role-choice').textContent = '改' + (changed || archer).name + '模块';
    if (!changed) {
      task.textContent = initialTask;
      changes.textContent = '选一种改法，看看两张图里分别要改哪里。';
      return;
    }
    const { name, input } = changed;
    task.textContent = '这次要' + (input.checked ? '开启' : '关闭') + name + '的体力同步。';
    if (selected === 'central') {
      changes.textContent = '基类的同步名单' + (input.checked ? '加入' : '移除') + name +
        '，现在需要识别 ' + roster.size + ' 个职业。';
    } else if (selected === 'local') {
      changes.textContent = name + '模块' + (input.checked ? '增加' : '移除') + '一次同步调用，体力基类保持不变。';
    } else {
      changes.textContent = '两边已同时更新。左边改体力基类，右边改' + name + '模块。';
    }
  }

  function refill() {
    stamina = 100;
    log.hidden = true;
    log.open = false;
    log.querySelector('tbody').replaceChildren();
    result.textContent = changed === archer && archer.input.checked && !roster.has('法师')
      ? '再勾选法师，看看哪边还要改基类。三人的体力都是 100。'
      : '三人当前体力都是 100。';
    spend.querySelector('span').textContent = '让三人各消耗 10 点体力';
  }

  function run() {
    if (!stamina) return refill();
    stamina -= 10;
    const body = log.querySelector('tbody');
    body.replaceChildren();
    let checks = 0;
    const synced = [];
    let same = true;
    for (const role of roles) {
      checks++;
      const left = roster.has(role.name) ? sync(stamina) : null;
      const right = role.onChange?.(stamina) ?? null;
      if (left !== right) same = false;
      if (right) synced.push(role.name);
      const row = body.insertRow();
      const title = document.createElement('th');
      title.scope = 'row';
      title.textContent = role.name;
      row.append(title);
      row.insertCell().textContent = '查名单 → ' + (left || '跳过');
      row.insertCell().textContent = right ? '调用 → ' + right : '无调用';
    }
    let outcome = synced.length ? '两边都同步了' + synced.join('、') + '的体力' : '两边都没有同步';
    if (!same) outcome = '两边的同步结果不同，请查看调用记录';
    result.textContent = '体力 ' + (stamina + 10) + ' → ' + stamina + '。' + outcome +
      '。左边的基类判断了 ' + checks + ' 次职业，右边 0 次。';
    if (log.hidden) log.open = true;
    log.hidden = false;
    // 逐人核对两条实际调用路径后才共用一份同步名单。切换观察视角、补满体力都不记一笔。
    if (same) journal?.append({stamina, changed: changed?.name ?? null, synced, checks});
    if (!stamina) spend.querySelector('span').textContent = '恢复到 100 点体力';
  }

  function apply(role) {
    changed = role;
    configure(role);
    draw();
    refill();
  }
  for (const role of roles) {
    role.input.addEventListener('change', () => apply(role));
  }
  for (const choice of choices) {
    choice.addEventListener('change', () => {
      // 只在初始需求下加入弓手。之后切换观察角度，保留手选名单和执行记录。
      if (changed) return draw();
      archer.input.checked = true;
      apply(archer);
    });
  }
  function reset() {
    changed = null;
    for (const choice of choices) choice.checked = false;
    find('.reflection').open = false;
    for (const role of roles) {
      role.input.checked = role.input.defaultChecked;
      configure(role);
    }
    draw();
    refill();
  }
  spend.addEventListener('click', run);
  find('#dep-reset').addEventListener('click', () => {
    reset();
    journal?.clear();
  });
  reset();
  demo.hidden = false;
})();
