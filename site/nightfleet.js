(function () {
  'use strict';
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const uniq = values => [...new Set(values)];
  const num = value => Number.isFinite(Number(value)) ? Number(value) : 0;

  function makeRounds(seed) {
    const patterns = [
      ['白鹭', '白鹭', '灯笼'],
      ['琥珀', '潮汐', '月桂'],
      ['灯笼', '青鲤', '月桂'],
      ['青鲤', '月桂', '月桂']
    ];
    const shift = Math.abs(Math.trunc(seed)) % 4;
    const tides = ['缓潮', '急潮', '回潮', '星潮'];
    const notes = [
      '两盏白鹭灯擦肩而过，先认灯号再开闸。',
      '急潮会把主闸的等待推成拥堵，月汊有余量。',
      '星潮给月汊补一盏备用灯，留意补给。',
      '回潮会把重复船带回上游，压住拥堵才能收尾。'
    ];
    return patterns.map((pattern, index) => ({
      tide: tides[(shift + index) % 4],
      boats: pattern.map(name => name + ((seed + index) % 3 + 1)),
      note: notes[index]
    }));
  }

  function mount(root, options) {
    if (!root || !root.appendChild) return () => {};
    const opts = options || {};
    const seed = Math.max(1, Math.trunc(num(opts.seed)) || 1);
    const previous = opts.previous && typeof opts.previous === 'object' ? opts.previous : {};
    const finish = typeof opts.finish === 'function' ? opts.finish : () => {};
    const rounds = makeRounds(seed);
    const priorStars = Object.values(previous).reduce((sum, value) =>
      sum + clamp(Math.trunc(num(value && value.stars)), 0, 3), 0);
    const startSupply = 6 + Math.min(2, Math.floor(priorStars / 2));
    const state = {
      round: 0, supply: startSupply, delivered: 0, congestion: 0, retries: 0,
      actions: [], selected: 'dedup', phase: 'ready', settled: false, score: 0, stars: 0
    };
    let frame = 0;
    let alive = true;
    const markup = [
      '<section class="nf-shell" aria-labelledby="nf-title">',
      '<header class="nf-header"><div><p class="nf-kicker">小镇夜航 · 潮汐船闸</p><h2 class="nf-title" id="nf-title">把每一盏灯送过夜潮</h2></div>',
      '<div class="nf-header-meta"><span class="nf-seed">航标 ' + seed + '</span><span class="nf-prior" aria-label="前关灯火">前关灯火 ' + priorStars + '★</span></div></header>',
      '<div class="nf-board"><canvas class="nf-canvas" width="980" height="300" role="img" aria-label="深蓝夜色中的河道、船闸和带灯小船动画"></canvas>',
      '<div class="nf-canvas-caption"><span class="nf-tide">第一轮 · 缓潮</span><span class="nf-canvas-tip">选择哪条水路先开，观察灯火和水压。</span></div></div>',
      '<div class="nf-stats" aria-live="polite"><div class="nf-stat"><span>已送达</span><strong class="nf-delivered">0</strong><small>盏灯</small></div>',
      '<div class="nf-stat"><span>上游补给</span><strong class="nf-supply">0</strong><small>份余量</small></div><div class="nf-stat"><span>闸口拥堵</span><strong class="nf-congestion">0</strong><small>格压力</small></div>',
      '<div class="nf-stat"><span>潮汐轮次</span><strong class="nf-round">1/4</strong><small class="nf-status">等待放行</small></div></div>',
      '<div class="nf-console"><div class="nf-brief"><span class="nf-boat-count">上游 3 艘带灯船</span><p class="nf-message">先选调度策略，再按「放行一轮」。去重会消掉重复灯号，并从上游补给换来一盏备用灯。</p></div>',
      '<div class="nf-actions" aria-label="调度策略"><button type="button" class="nf-button nf-route" data-route="main">主闸快放<span>省补给，增加拥堵</span></button>',
      '<button type="button" class="nf-button nf-route" data-route="detour">月汊分流<span>少拥堵，多耗补给</span></button>',
      '<button type="button" class="nf-button nf-route nf-route-selected" data-route="dedup">去重灯号<span>净化重复，补回一盏</span></button></div>',
      '<div class="nf-footer-actions"><button type="button" class="nf-button nf-primary nf-release">放行一轮</button><button type="button" class="nf-button nf-retry" hidden>重试本轮</button><button type="button" class="nf-button nf-settle" hidden>结算航程</button></div>',
      '<details class="nf-help"><summary>第一次夜航怎么做</summary><ol><li>每轮先点一种策略，金色边框代表当前选择。</li><li>去重灯号适合重复船，月汊分流会多花一份补给但几乎不堵。</li><li>四轮后主动结算。拥堵低、送达多、补给有余量，才会拿到三颗星。</li></ol></details></div></section>'
    ].join('');
    root.innerHTML = markup;

    const shell = root.querySelector('.nf-shell');
    const canvas = root.querySelector('.nf-canvas');
    const ctx = canvas.getContext('2d');
    const message = shell.querySelector('.nf-message');
    const tide = shell.querySelector('.nf-tide');
    const delivered = shell.querySelector('.nf-delivered');
    const supply = shell.querySelector('.nf-supply');
    const congestion = shell.querySelector('.nf-congestion');
    const round = shell.querySelector('.nf-round');
    const status = shell.querySelector('.nf-status');
    const release = shell.querySelector('.nf-release');
    const retry = shell.querySelector('.nf-retry');
    const settle = shell.querySelector('.nf-settle');
    const routes = [...shell.querySelectorAll('.nf-route')];

    function announce(text, tone) {
      message.textContent = text;
      message.dataset.tone = tone || '';
    }
    function renderStats() {
      const current = rounds[Math.min(state.round, 3)];
      delivered.textContent = state.delivered;
      supply.textContent = state.supply;
      congestion.textContent = state.congestion;
      round.textContent = Math.min(state.round + 1, 4) + '/4';
      tide.textContent = state.round < 4 ? '第' + (state.round + 1) + '轮 · ' + current.tide : '航程完成';
      shell.querySelector('.nf-boat-count').textContent =
        state.round < 4 ? '上游 ' + current.boats.length + ' 艘带灯船' : '四轮灯火已过闸';
      status.textContent = state.phase === 'ready' ? '等待放行' :
        state.phase === 'failed' ? '闸口超载' : state.phase === 'won' ? state.stars + ' 星航程' : '已放行';
      release.hidden = state.phase !== 'ready';
      retry.hidden = state.phase !== 'failed';
      settle.hidden = state.phase !== 'won' || state.settled;
      routes.forEach(button => {
        const active = button.dataset.route === state.selected && state.phase === 'ready';
        button.classList.toggle('nf-route-selected', active);
        button.setAttribute('aria-pressed', String(active));
        button.disabled = state.phase !== 'ready';
      });
      shell.classList.toggle('nf-failed', state.phase === 'failed');
      shell.classList.toggle('nf-won', state.phase === 'won');
    }
    function computeScore() {
      const light = clamp(state.delivered / 12, 0, 1);
      const traffic = clamp(1 - state.congestion / 8, 0, 1);
      const reserve = clamp(state.supply / 8, 0, 1);
      const retryCost = clamp(1 - state.retries * 0.12, 0.5, 1);
      state.score = Math.round((light * 58 + traffic * 28 + reserve * 14) * retryCost);
      state.stars = state.score >= 88 ? 3 : state.score >= 68 ? 2 : 1;
    }
    function resetRun() {
      state.round = 0; state.supply = startSupply; state.delivered = 0; state.congestion = 0;
      state.retries += 1; state.actions = []; state.phase = 'ready'; state.settled = false;
      state.score = 0; state.stars = 0; state.selected = 'dedup';
      announce('上游把船队推回起点。先去重，再观察补给和拥堵。', 'retry');
      renderStats();
    }
    function resolveRound() {
      if (state.phase !== 'ready' || state.round >= 4) return;
      const current = rounds[state.round];
      const unique = uniq(current.boats).length;
      const duplicate = current.boats.length - unique;
      let gained = unique; let cost = 1; let jam = 0;
      if (state.selected === 'main') {
        gained = unique; jam = current.tide === '急潮' ? 3 : 2;
        announce('主闸快放了 ' + gained + ' 盏灯，' + jam + ' 格水压留在闸口。', 'main');
      } else if (state.selected === 'detour') {
        gained = unique + (state.round === 2 ? 1 : 0); cost = 2;
        announce('月汊接住 ' + gained + ' 盏灯，消耗 ' + cost + ' 份补给换来清爽水路。', 'detour');
      } else {
        gained = unique + 1; jam = Math.max(0, duplicate - 1);
        announce('去掉 ' + duplicate + ' 个重复灯号，备用灯补回队尾，送达 ' + gained + ' 盏。', 'dedup');
      }
      state.delivered += gained; state.supply -= cost; state.congestion += jam;
      state.actions.push(state.selected); state.round += 1;
      if (state.supply < 0 || state.congestion > 8) {
        state.phase = 'failed';
        announce(state.supply < 0 ? '补给见底，下一艘船没有灯芯。回到起点重试这一趟。' :
          '潮门超过安全压力，船队在上游排成一线。回到起点重试这一趟。', 'fail');
      } else if (state.round >= 4) {
        state.phase = 'won'; computeScore();
        announce('四轮完成，' + state.delivered + ' 盏灯抵达小镇。整理航程后再结算。', 'win');
      } else {
        state.phase = 'ready'; state.selected = state.round === 1 ? 'detour' : 'dedup';
        announce(current.note + ' 下一轮可用月汊分流，点策略后继续。', 'next');
      }
      renderStats();
    }
    function settleRun() {
      if (state.phase !== 'won' || state.settled) return;
      computeScore(); state.settled = true; settle.hidden = true;
      announce('航程已登记：' + state.stars + ' 星 · ' + state.score + ' 分。灯火正在小镇上岸。', 'settled');
      finish({stars: state.stars, score: state.score});
    }
    routes.forEach(button => button.addEventListener('click', () => {
      if (state.phase !== 'ready') return;
      state.selected = button.dataset.route;
      announce(button.dataset.route === 'main' ? '主闸快放已选，四轮都走它会更堵。' :
        button.dataset.route === 'detour' ? '月汊分流已选，记得它要消耗两份补给。' :
          '去重灯号已选，重复船只会留下一个灯号并补回一盏。', 'choice');
      renderStats();
    }));
    release.addEventListener('click', resolveRound);
    retry.addEventListener('click', resetRun);
    settle.addEventListener('click', settleRun);

    const rect = (x, y, width, height, color) => { ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height)); };
    function drawBoat(x, y, color, light, index) {
      rect(x, y + 13, 42, 8, '#071b3c'); rect(x + 5, y + 9, 31, 10, color);
      rect(x + 10, y + 5, 14, 5, '#9ce4ef'); rect(x + 17, y - 5, 3, 11, '#d7f8eb');
      rect(x + 16, y - 10, 7, 6, light ? '#ffe98a' : '#6378ae');
      if (light) { ctx.globalAlpha = 0.22 + 0.07 * Math.sin((frame + index * 8) * 0.05); rect(x + 10, y - 16, 20, 22, '#ffd86e'); ctx.globalAlpha = 1; }
    }
    function drawScene() {
      if (!alive) return;
      const w = canvas.width; const h = canvas.height;
      const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const t = reduced ? 0 : frame;
      rect(0, 0, w, h, '#071633');
      for (let i = 0; i < 42; i += 1) rect((i * 83 + seed * 17) % w, 12 + ((i * 47 + seed) % 126), i % 3 === 0 ? 3 : 2, i % 4 === 0 ? 3 : 2, i % 5 === 0 ? '#ffe89b' : '#668cc9');
      rect(0, 145, w, 155, '#09325a');
      for (let y = 156; y < 292; y += 21) for (let x = ((y / 21) % 2) * -30; x < w; x += 72) {
        const wave = reduced ? 0 : Math.sin((frame + x + y) * 0.025) * 4;
        rect(x + wave, y, 42, 3, '#14517a'); rect(x + 23 + wave, y + 5, 18, 2, '#1d6790');
      }
      rect(0, 129, 215, 18, '#10294c'); rect(18, 105, 128, 24, '#10294c'); rect(42, 84, 50, 21, '#10294c');
      rect(766, 111, 214, 36, '#10294c'); rect(812, 90, 92, 21, '#10294c'); rect(845, 69, 38, 21, '#10294c');
      rect(370, 132, 240, 23, '#1e304c'); rect(370, 151, 240, 135, '#142440'); rect(384, 159, 212, 9, '#6da4a9'); rect(384, 271, 212, 9, '#6da4a9');
      for (let y = 177; y < 263; y += 24) { rect(382, y, 12, 6, '#d6b975'); rect(586, y, 12, 6, '#d6b975'); }
      rect(474, 154, 8, 125, '#385977'); rect(502, 154, 8, 125, '#385977');
      ctx.fillStyle = '#dff8d4'; ctx.font = 'bold 13px monospace'; ctx.fillText('上游', 40, 51); ctx.fillText('月汊', 810, 51); ctx.fillText('潮汐船闸', 438, 119);
      ctx.fillStyle = '#89c7dc'; ctx.font = '12px monospace'; ctx.fillText(state.round < 4 ? rounds[state.round].note : '灯火已过闸，等待小镇收灯', 310, 294);
      const colors = ['#d26f6a', '#5db4a9', '#d8a44a']; const offset = reduced ? 0 : Math.sin(t * 0.03) * 4;
      rounds[Math.min(state.round, 3)].boats.forEach((_, index) => drawBoat(90 + index * 80 + offset, 175 + index * 26, colors[index], state.phase !== 'failed', index));
      drawBoat((state.round < 4 ? 655 : 660) + offset, 188, '#b96baf', state.phase === 'won', 7);
      if (state.phase === 'failed') { ctx.fillStyle = '#ffad9e'; ctx.font = 'bold 16px monospace'; ctx.fillText('闸口超载 · 点击重试本轮', 350, 207); }
      frame = frame > 100000 ? 0 : frame + 1;
      requestAnimationFrame(drawScene);
    }
    renderStats();
    drawScene();
    return function cleanup() { alive = false; root.innerHTML = ''; };
  }
  window.NightFleet = {mount};
}());
