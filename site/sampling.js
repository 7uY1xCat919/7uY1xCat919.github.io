(() => {
  const byId = id => document.getElementById(id);
  const area = byId('area');
  const limit = byId('limit');
  const narrow = matchMedia('(max-width: 520px)');
  const events = 1000;
  const positions = 1000;
  const stride = Number(limit.max);
  const originalCap = Number(limit.defaultValue);
  const candidates = new Float64Array(events * stride);
  const strategies = [...document.querySelectorAll('[name="strategy"]')];
  const direct = document.querySelector('[name="strategy"][value="direct"]');
  const nextMiss = byId('next-miss');
  const grids = [byId('rejection-grid'), byId('construction-grid')];
  const columns = () => narrow.matches ? 25 : 40;
  let round = 0;
  let lastArea = area.defaultValue;
  let batch;
  let selected = null;

  // 每次刷新独占一行随机数。先找到首次命中的序号，再用同一个序号核对两种尝试上限。
  function simulate(k, cap) {
    const hits = new Uint16Array(events);
    const chosen = new Uint16Array(events);
    let draws = 0;
    let missed = 0;
    let baseline = 0;
    let firstMiss = 0;
    const budget = Math.max(cap, originalCap);
    for (let i = 0; i < events; i++) {
      const start = i * stride;
      let attempt = 1;
      while (attempt <= budget &&
             Math.floor(candidates[start + attempt - 1] * positions) >= k) attempt++;
      draws += Math.min(attempt, cap);
      if (attempt <= cap) hits[i] = attempt;
      else missed++;
      // 可用位置编号为 1..k，0 表示空集。使用同一次刷新的首个随机数。
      if (k) chosen[i] = Math.floor(candidates[start] * k) + 1;
      if (attempt > originalCap) {
        if (!baseline) firstMiss = i;
        baseline++;
      }
    }
    return { hits, chosen, draws, missed, baseline, firstMiss };
  }

  // 用两条路径画一千个标记，窄屏换行，保持单个标记可辨。
  function plot(grid, hits) {
    const cols = columns();
    grid.setAttribute('viewBox', '0 0 ' + cols * 10 + ' ' + events / cols * 10);
    let dots = '';
    let crosses = '';
    for (let i = 0; i < events; i++) {
      const x = i % cols * 10 + 5;
      const y = Math.floor(i / cols) * 10 + 5;
      if (hits[i]) dots += 'M' + x + ' ' + y + 'h0';
      else crosses += 'M' + (x - 3) + ' ' + (y - 3) + 'l6 6m0 -6l-6 6';
    }
    grid.querySelector('.hit').setAttribute('d', dots);
    grid.querySelector('.miss').setAttribute('d', crosses);
  }

  // 默认定位原版第一次漏刷。访客选中格子后，调参也一直看同一次刷新。
  function inspect() {
    const i = selected ?? batch.firstMiss;
    const attempt = batch.hits[i];
    const point = batch.chosen[i];
    const trial = attempt ? '第 ' + attempt + ' 次命中' : limit.value + ' 次都落空';
    const picked = point ? '直接选中 ' + point + ' 号位置' : '无位置，跳过取点';
    const label = '第 ' + (i + 1) + ' 次刷新';
    byId('event-number').textContent = label;
    const remaining = batch.missed - (attempt ? 0 : 1);
    nextMiss.disabled = remaining === 0;
    nextMiss.textContent = remaining > 0 ? '左图下一处漏刷 →' :
      batch.missed ? '仅此一次漏刷' : '左图没有漏刷';
    byId('trial').textContent = trial;
    byId('picked').textContent = picked;
    for (const grid of grids) {
      const marker = grid.querySelector('.crosshair');
      marker.setAttribute('x', i % columns() * 10 - 5);
      marker.setAttribute('y', Math.floor(i / columns()) * 10 - 5);
      grid.setAttribute('aria-valuenow', i + 1);
      grid.setAttribute('aria-valuetext', label + '，全图随机试' + trial + '，先筛再选' + picked);
    }
  }

  // 手机不必精准点中小格。沿左图当前尝试上限找漏刷，保留同一批随机点。
  nextMiss.addEventListener('click',()=>{
    const start = selected ?? batch.firstMiss;
    for (let offset=1;offset<events;offset++) {
      const index = (start+offset)%events;
      if (!batch.hits[index]) {
        selected = index;
        inspect();
        return;
      }
    }
  });

  for (const grid of grids) {
    grid.addEventListener('click', e => {
      const rect = grid.getBoundingClientRect();
      const cols = columns();
      const cell = (v, count) => Math.max(0, Math.min(count - 1, Math.floor(v * count)));
      const x = cell((e.clientX - rect.left) / rect.width, cols);
      const y = cell((e.clientY - rect.top) / rect.height, events / cols);
      selected = y * cols + x;
      inspect();
    });
    grid.addEventListener('keydown', e => {
      const i = selected ?? batch.firstMiss;
      const target = {
        ArrowLeft: i - 1, ArrowRight: i + 1, ArrowUp: i - columns(), ArrowDown: i + columns(),
        Home: 0, End: events - 1
      }[e.key];
      if (typeof target !== 'number') return;
      e.preventDefault();
      selected = Math.max(0, Math.min(events - 1, target));
      inspect();
    });
  }

  function render() {
    const k = Math.round(area.valueAsNumber * positions / 100);
    if (k) lastArea = area.value;
    const cap = limit.valueAsNumber;
    batch = simulate(k, cap);
    const { hits, chosen, draws, missed, baseline } = batch;
    const share = area.valueAsNumber.toFixed(1) + '%';
    byId('area-value').textContent = share;
    byId('limit-value').textContent = cap + ' 次';
    area.setAttribute('aria-valuetext', share);
    limit.setAttribute('aria-valuetext', cap + ' 次');
    byId('positions').textContent = '可用 ' + k + ' / 1,000';
    byId('empty').textContent = k ? '清空位置' : '恢复 ' + Math.round(Number(lastArea) * positions / 100) + ' 个';
    byId('one-spot').setAttribute('aria-disabled', k === 1);
    byId('rejected').textContent = missed;
    byId('rejected').classList.toggle('miss', missed > 0);
    byId('draws').textContent = '平均取点 ' + (draws / events).toFixed(1) + ' 次';
    plot(byId('rejection-grid'), hits);

    const unavailable = chosen.reduce((count, point) => count + (point === 0), 0);
    byId('unavailable').textContent = unavailable;
    byId('unavailable').classList.toggle('miss', unavailable > 0);
    byId('direct').textContent = k ? '平均取点 1.0 次' : '无可用位置，跳过取点';
    plot(byId('construction-grid'), chosen);
    byId('sampling').dataset.method = direct.checked ? 'direct' : 'retry';
    const current = direct.checked ? unavailable : missed;
    const method = direct.checked ? '先筛再选' : '最多试 ' + cap + ' 次';
    byId('comparison').textContent = !k
      ? '没有可用位置。两边都漏刷 1,000 次，右边直接跳过取点。'
      : !direct.checked && cap === originalCap
        ? '原版刷新 1,000 次，漏刷 ' + baseline + ' 次。换方案时沿用这批点。'
        : '同一批 1,000 次刷新，原版漏刷 ' + baseline + ' 次。' + method + '，漏刷 ' + current + ' 次。';

    const delta = baseline-current;
    if (k && delta) {
      byId('comparison').textContent += (delta>0 ? '少' : '多') + '漏刷 ' + Math.abs(delta) + ' 次。';
    }

    const chance = 100 * (1 - k / positions) ** cap;
    const percent = chance < 0.1 ? '低于 0.1%' : '为 ' + chance.toFixed(1) + '%';
    byId('prediction').textContent = k
      ? '全图随机试 ' + cap + ' 次，全部落空的概率' + percent + '。先筛再选只从 ' + k + ' 个可用位置里抽。'
      : '左边每次都要试满 ' + cap + ' 次。右边筛完就知道没有位置可选。';
    inspect();
  }

  function rerun() {
    selected = null;
    byId('round').textContent = '第 ' + (++round) + ' 轮';
    for (let i = 0; i < candidates.length; i++) candidates[i] = Math.random();
    render();
  }

  for (const strategy of strategies) {
    strategy.addEventListener('change', () => {
      if (!direct.checked) limit.value = strategy.value;
      render();
    });
  }
  area.addEventListener('input', render);
  limit.addEventListener('input', () => {
    // 选中构造采样时也能独立调节左图，观察对照组的变化。
    if (!direct.checked) {
      for (const strategy of strategies) strategy.checked = strategy.value === limit.value;
    }
    render();
  });
  byId('one-spot').addEventListener('click', () => {
    if (area.valueAsNumber === 100 / positions) return;
    area.value = 100 / positions;
    render();
  });
  byId('empty').addEventListener('click', () => {
    area.value = area.valueAsNumber ? 0 : lastArea;
    render();
  });
  byId('sampling-reset').addEventListener('click', () => {
    selected = null;
    area.value = area.defaultValue;
    limit.value = limit.defaultValue;
    for (const strategy of strategies) strategy.checked = strategy.defaultChecked;
    for (const detail of document.querySelectorAll('#sampling details')) detail.open = false;
    render();
  });
  narrow.addEventListener('change', render);
  byId('rerun').addEventListener('click', rerun);
  rerun();
  byId('sampling').hidden = false;
})();
