(function () {
  'use strict';

  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const prefersReducedMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function randomizer(seed) {
    let value = (Number(seed) >>> 0) || 1;
    return function next() {
      value = (value * 1664525 + 1013904223) >>> 0;
      return value / 4294967296;
    };
  }

  function safeShieldCount(previous) {
    const stars = Number(previous && previous.fleet && previous.fleet.stars);
    return clamp(Number.isFinite(stars) ? Math.round(stars) : 1, 1, 3);
  }

  function pixelBoat(ctx, x, y, alpha, facing) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(Math.round(x), Math.round(y));
    if (facing < 0) ctx.scale(-1, 1);
    const rect = (px, py, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(px, py, w, h); };
    rect(-25, 13, 49, 7, '#0c1734');
    rect(-20, 20, 39, 4, '#081129');
    rect(-18, 10, 35, 5, '#b85662');
    rect(-13, 6, 24, 6, '#e98867');
    rect(-9, 2, 11, 5, '#f6b168');
    rect(-5, -2, 5, 5, '#fff2bd');
    rect(-3, 1, 3, 2, '#27345d');
    rect(15, 6, 8, 5, '#ffcb61');
    rect(22, 10, 6, 2, '#ffe7a3');
    rect(-20, 15, 10, 2, '#6bd4cf');
    rect(-12, 23, 30, 2, '#1b6d8d');
    ctx.restore();
  }

  function pixelCat(ctx, x, y, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(Math.round(x), Math.round(y));
    const rect = (px, py, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(px, py, w, h); };
    rect(-6, -21, 12, 11, '#e7b66f');
    rect(-9, -18, 4, 5, '#e7b66f');
    rect(5, -18, 4, 5, '#e7b66f');
    rect(-4, -16, 2, 2, '#18213f');
    rect(3, -16, 2, 2, '#18213f');
    rect(-6, -11, 13, 7, '#c77b63');
    rect(-9, -5, 5, 14, '#e3a66b');
    rect(4, -5, 5, 14, '#e3a66b');
    rect(-12, 5, 7, 3, '#f3bd73');
    rect(6, 5, 7, 3, '#f3bd73');
    ctx.restore();
  }

  function createRoute(seed) {
    const random = randomizer(seed);
    const stars = [];
    const reefs = [];
    const totalDistance = 2720;
    let cursor = 300;
    let starIndex = 0;
    while (cursor < totalDistance - 80) {
      const lane = Math.floor(random() * 5);
      stars.push({ world: cursor, lane, collected: false, index: starIndex++ });
      if (random() > 0.37) {
        const reefLane = random() < 0.68 ? lane : Math.floor(random() * 5);
        reefs.push({ world: cursor + 116 + Math.floor(random() * 86), lane: reefLane, hit: false });
      }
      cursor += 145 + Math.floor(random() * 135);
    }
    // A quiet opening gives a new player time to read the two-line tutorial.
    reefs.splice(0, 1);
    return { totalDistance, stars, reefs };
  }

  function mount(root, options) {
    if (!root || typeof root.appendChild !== 'function') throw new TypeError('NightGlide.mount requires an empty root element');
    const config = options || {};
    const reducedMotion = prefersReducedMotion();
    const seed = Number.isInteger(config.seed) && config.seed > 0 ? config.seed : 1;
    const finish = typeof config.finish === 'function' ? config.finish : function () {};
    const route = createRoute(seed);
    const shieldMax = safeShieldCount(config.previous);
    let clean = false;
    let raf = 0;
    let last = 0;
    let startTime = 0;
    let elapsed = 0;
    let distance = 0;
    let lane = 2;
    let targetLane = 2;
    let commandQueue = [];
    let predictionOn = true;
    let delayedOn = true;
    let paused = false;
    let status = 'ready';
    let shields = shieldMax;
    let collected = 0;
    let hits = 0;
    let score = 0;
    let settled = false;
    let lastConfirmed = 2;
    let confirmation = '等待出港';
    let confirmationAge = 999;
    let flash = 0;

    root.innerHTML = '';
    const shell = document.createElement('section');
    shell.className = 'ng-shell';
    shell.setAttribute('aria-label', '追光渡口');
    shell.innerHTML = [
      '<div class="ng-heading"><div><p class="ng-kicker">阿猫小镇 · 星灯夜航</p><h2 class="ng-title">追光渡口</h2></div><div class="ng-heading-note">滑行猫船 · 五道夜航</div></div>',
      '<div class="ng-statusbar"><span class="ng-status" data-ng-status>准备出港</span><span class="ng-progress" data-ng-progress>航程 0%</span><span class="ng-shields" data-ng-shields aria-label="护盾"></span><span class="ng-stars" data-ng-stars>星灯 0 / 0</span></div>',
      '<div class="ng-stage"><canvas class="ng-canvas" width="640" height="300" aria-label="追光渡口横向夜海画面"></canvas><div class="ng-paused" data-ng-paused hidden>页面暂停中 · 回来继续夜航</div></div>',
      '<div class="ng-panel"><div class="ng-panel-copy"><strong data-ng-confirm>等待确认</strong><span data-ng-help>↑ ↓ 换道，收集星灯并避开礁石</span></div><div class="ng-switches"><button type="button" class="ng-toggle" data-ng-delay aria-pressed="true">延迟确认：开</button><button type="button" class="ng-toggle" data-ng-predict aria-pressed="true">预测位置：开</button></div></div>',
      '<div class="ng-controls"><button type="button" class="ng-lane" data-ng-up aria-label="驶向上一道">▲<small>上道</small></button><button type="button" class="ng-lane ng-lane-main" data-ng-action>点击换道<small>或按 W / S</small></button><button type="button" class="ng-lane" data-ng-down aria-label="驶向下一道">▼<small>下道</small></button></div>',
      '<div class="ng-result" data-ng-result hidden></div>'
    ].join('');
    root.appendChild(shell);
    const canvas = shell.querySelector('.ng-canvas');
    const ctx = canvas.getContext('2d');
    const ui = {
      status: shell.querySelector('[data-ng-status]'),
      progress: shell.querySelector('[data-ng-progress]'),
      shields: shell.querySelector('[data-ng-shields]'),
      stars: shell.querySelector('[data-ng-stars]'),
      confirm: shell.querySelector('[data-ng-confirm]'),
      help: shell.querySelector('[data-ng-help]'),
      delay: shell.querySelector('[data-ng-delay]'),
      predict: shell.querySelector('[data-ng-predict]'),
      up: shell.querySelector('[data-ng-up]'),
      down: shell.querySelector('[data-ng-down]'),
      action: shell.querySelector('[data-ng-action]'),
      result: shell.querySelector('[data-ng-result]'),
      paused: shell.querySelector('[data-ng-paused]')
    };
    const laneY = index => 110 + index * 32;
    const now = () => performance.now();

    function setConfirmation(message, danger) {
      confirmation = message;
      confirmationAge = 0;
      ui.confirm.textContent = message;
      ui.confirm.classList.toggle('ng-confirm-danger', Boolean(danger));
    }

    function setStatus(message, danger) {
      ui.status.textContent = message;
      ui.status.classList.toggle('ng-status-danger', Boolean(danger));
    }

    function updateUi() {
      const percent = Math.round(clamp(distance / route.totalDistance, 0, 1) * 100);
      ui.progress.textContent = `航程 ${percent}%`;
      ui.stars.textContent = `星灯 ${collected} / ${route.stars.length}`;
      ui.shields.innerHTML = Array.from({ length: shieldMax }, (_, index) => `<i class="ng-shield${index < shields ? '' : ' ng-shield-empty'}" aria-hidden="true">✦</i>`).join('');
      ui.delay.textContent = `延迟确认：${delayedOn ? '开' : '关'}`;
      ui.delay.setAttribute('aria-pressed', String(delayedOn));
      ui.predict.textContent = `预测位置：${predictionOn ? '开' : '关'}`;
      ui.predict.setAttribute('aria-pressed', String(predictionOn));
      ui.action.textContent = delayedOn ? '换道 · 等确认' : '换道';
      ui.action.disabled = status === 'failed' || status === 'cleared' || status === 'settled';
      ui.up.disabled = ui.action.disabled;
      ui.down.disabled = ui.action.disabled;
      if (status === 'running') setStatus(paused ? '已暂停' : '夜航中', false);
    }

    function predictedLane() {
      if (!predictionOn) return lane;
      let next = lane;
      const pending = commandQueue.slice().sort((a, b) => a.applyAt - b.applyAt);
      for (const command of pending) next = command.lane;
      return next;
    }

    function requestLane(nextLane) {
      if (status === 'ready') start();
      if (status !== 'running') return;
      const basisLane = commandQueue.length ? targetLane : lane;
      targetLane = clamp(nextLane === lane - 1 || nextLane === lane + 1 ? basisLane + (nextLane > lane ? 1 : -1) : nextLane, 0, 4);
      const delay = delayedOn ? 320 : 0;
      commandQueue.push({ lane: targetLane, applyAt: elapsed + delay });
      setConfirmation(delay ? `已发送 · 第 ${targetLane + 1} 道待确认` : `已确认 · 第 ${targetLane + 1} 道`, false);
      updateUi();
    }

    function applyCommands() {
      if (!commandQueue.length) return;
      const ready = commandQueue.filter(command => command.applyAt <= elapsed);
      commandQueue = commandQueue.filter(command => command.applyAt > elapsed);
      for (const command of ready) {
        lane = command.lane;
        lastConfirmed = lane;
        setConfirmation(`已确认 · 第 ${lane + 1} 道`, false);
      }
    }

    function resetRoute() {
      route.stars.forEach(item => { item.collected = false; });
      route.reefs.forEach(item => { item.hit = false; });
      shields = shieldMax;
      collected = 0;
      hits = 0;
      score = 0;
      distance = 0;
      elapsed = 0;
      lane = 2;
      targetLane = 2;
      lastConfirmed = 2;
      commandQueue = [];
      confirmation = '等待出港';
      confirmationAge = 999;
      status = 'ready';
      settled = false;
      ui.result.hidden = true;
      ui.result.innerHTML = '';
      ui.help.textContent = '↑ ↓ 换道，收集星灯并避开礁石';
      updateUi();
      draw(0);
    }

    function start() {
      if (status !== 'ready') return;
      status = 'running';
      startTime = now();
      setConfirmation('夜航开始 · 看准预测影子', false);
      setStatus('夜航中', false);
      updateUi();
    }

    function restart() {
      resetRoute();
      start();
    }

    function finishRun() {
      if (status !== 'running') return;
      status = 'cleared';
      distance = route.totalDistance;
      const ratio = route.stars.length ? collected / route.stars.length : 0;
      score = clamp(Math.round(56 + ratio * 34 + Math.max(0, shields - 1) * 3 - hits * 5), 0, 100);
      setStatus('抵达星灯码头', false);
      setConfirmation('航程完成 · 请主动结算', false);
      ui.help.textContent = '船已靠岸，确认成绩后带回小镇';
      ui.result.hidden = false;
      ui.result.innerHTML = `<div class="ng-result-card"><strong>追光成功</strong><span>${collected} 盏星灯 · ${hits ? `擦伤 ${hits} 次` : '零擦伤'}</span><button type="button" class="ng-settle" data-ng-settle>结算航程 · ${score} 分</button></div>`;
      ui.result.querySelector('[data-ng-settle]').addEventListener('click', settle, { once: true });
      updateUi();
    }

    function failRun(reason) {
      if (status !== 'running') return;
      status = 'failed';
      setStatus('撞上暗礁', true);
      setConfirmation(reason || '护盾耗尽 · 再试一次', true);
      ui.help.textContent = '按重试重新出港，预测位置可帮助提前换道';
      ui.result.hidden = false;
      ui.result.innerHTML = '<div class="ng-result-card ng-result-fail"><strong>船头进了水</strong><span>保留了航线经验，下一次会更快</span><button type="button" class="ng-retry" data-ng-retry>重试这一关</button></div>';
      ui.result.querySelector('[data-ng-retry]').addEventListener('click', restart, { once: true });
      updateUi();
    }

    function settle() {
      if (settled || status !== 'cleared') return;
      settled = true;
      status = 'settled';
      setStatus('成绩已带回小镇', false);
      setConfirmation(`已结算 · ${score} 分 · ${score >= 88 ? '满星航线' : score >= 68 ? '双星航线' : '一星航线'}`, false);
      const stars = score >= 88 ? 3 : score >= 68 ? 2 : 1;
      ui.result.querySelector('[data-ng-settle]').disabled = true;
      ui.result.querySelector('[data-ng-settle]').textContent = `已带回小镇 · ${stars} 星`;
      finish({ stars, score });
      updateUi();
    }

    function testCollision() {
      for (const item of route.stars) {
        if (!item.collected && Math.abs(item.world - distance) < 27 && item.lane === lane) {
          item.collected = true;
          collected += 1;
          flash = 1;
          setConfirmation(`收星成功 · ${collected} 盏`, false);
        }
      }
      for (const item of route.reefs) {
        if (!item.hit && Math.abs(item.world - distance) < 24 && item.lane === lane) {
          item.hit = true;
          hits += 1;
          shields -= 1;
          flash = 1;
          setConfirmation(shields ? `擦礁 · 护盾剩 ${shields} 层` : '护盾耗尽 · 船停在雾里', true);
          if (shields <= 0) {
            failRun('护盾耗尽 · 记住红色礁影的位置');
            return;
          }
        }
      }
    }

    function drawBackground(time) {
      const width = canvas.width;
      const height = canvas.height;
      const rect = (x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
      rect(0, 0, width, height, '#09152f');
      rect(0, 0, width, 122, '#111d4a');
      rect(0, 72, width, 50, '#172860');
      for (let i = 0; i < 88; i += 1) {
        const x = (i * 83 + seed * 17) % width;
        const y = (i * 47 + seed * 5) % 103;
        const twinkle = ((Math.floor(time / 420) + i) % 5 === 0) ? '#fff2b8' : '#7fa4c9';
        rect(x, y, i % 7 === 0 ? 3 : 2, i % 9 === 0 ? 2 : 1, twinkle);
      }
      // Pixel moon with a blocky bite.
      rect(505, 35, 54, 54, '#ffdc83'); rect(514, 28, 34, 8, '#ffdc83'); rect(514, 89, 35, 7, '#ffdc83');
      rect(536, 30, 25, 62, '#111d4a'); rect(548, 43, 16, 17, '#111d4a');
      // Distant village and lighthouse.
      rect(0, 84, width, 16, '#0c1835');
      for (let i = 0; i < 14; i += 1) {
        const x = (i * 67 + 12) % width;
        const h = 10 + (i * 13) % 28;
        rect(x, 104 - h, 28, h, i % 3 ? '#142148' : '#1c2856');
        rect(x + 8, 110 - h, 4, 4, '#ffbc68');
      }
      rect(74, 65, 5, 69, '#e9b271'); rect(68, 66, 17, 6, '#ffda81'); rect(70, 60, 13, 6, '#ffda81');
      // Water strips with moving pixel highlights.
      rect(0, 100, width, 174, '#0a3156');
      for (let band = 0; band < 8; band += 1) {
        const y = 112 + band * 21;
        for (let i = 0; i < 18; i += 1) {
          const x = ((i * 97 + band * 41 - distance * (0.14 + band * 0.018)) % (width + 80)) - 40;
          rect(x, y + ((i + band) % 3), 16 + (i % 5) * 4, 2, band % 2 ? '#155077' : '#0e4268');
        }
      }
      rect(0, 274, width, 26, '#08223f');
    }

    function draw(time) {
      drawBackground(time);
      const laneTop = laneY(0) - 24;
      const laneBottom = laneY(4) + 25;
      const rect = (x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
      // Lane guides are intentionally quiet so the boat remains the focal point.
      for (let i = 0; i < 5; i += 1) {
        const y = laneY(i);
        rect(88, y + 20, 520, 1, i === lane ? '#3b8ea0' : '#1b5874');
        rect(88, y + 21, 520, 1, '#0b274b');
      }
      const screenX = world => 126 + world - distance;
      for (const item of route.stars) {
        const x = screenX(item.world);
        if (x < 70 || x > 620 || item.collected) continue;
        const y = laneY(item.lane) - 9;
        const shine = (Math.sin(time / 130 + item.index) + 1) * 0.5;
        rect(x - 5, y, 11, 2, `rgba(255,225,115,${0.35 + shine * 0.45})`);
        rect(x - 2, y - 4, 5, 10, '#ffdf70'); rect(x, y - 7, 1, 16, '#fff3b7');
      }
      for (const item of route.reefs) {
        const x = screenX(item.world);
        if (x < 70 || x > 630 || item.hit) continue;
        const y = laneY(item.lane) + 7;
        rect(x - 18, y + 14, 38, 5, '#091a32'); rect(x - 14, y + 7, 30, 9, '#a84d5b');
        rect(x - 8, y, 20, 8, '#d76562'); rect(x - 2, y - 7, 8, 8, '#ee8a63'); rect(x + 8, y + 3, 7, 5, '#ffac6d');
        rect(x - 16, y + 20, 7, 3, '#4a9b9c'); rect(x + 9, y + 21, 9, 2, '#4a9b9c');
      }
      const prediction = predictedLane();
      if (predictionOn) {
        const ghostX = 126 + (delayedOn ? 40 : 22);
        pixelBoat(ctx, ghostX, laneY(prediction), 0.27, 1);
        rect(ghostX - 29, laneY(prediction) - 39, 57, 1, '#8adbd2');
        rect(ghostX - 21, laneY(prediction) - 47, 42, 7, '#173e64');
        ctx.fillStyle = '#b6f8df'; ctx.font = 'bold 10px monospace'; ctx.textAlign = 'center'; ctx.fillText('预测', ghostX, laneY(prediction) - 41);
      }
      pixelBoat(ctx, 126, laneY(lane), flash > 0 ? 0.72 + flash * 0.28 : 1, 1);
      pixelCat(ctx, 126, laneY(lane) - 5, 1);
      rect(101, laneY(lane) + 29, 50, 2, '#2aa1a2');
      rect(105, laneY(lane) + 33, 42, 1, '#63d5be');
      // Current lane marker and an arrival buoy.
      rect(87, laneY(lane) - 22, 3, 45, '#ffd77a'); rect(91, laneY(lane) - 22, 9, 2, '#ffd77a');
      rect(606, laneTop, 3, laneBottom - laneTop, '#3b8490');
      rect(606, laneTop, 20, 5, '#ffcf70'); rect(606, laneBottom - 5, 20, 5, '#ffcf70');
      ctx.fillStyle = '#a5ece0'; ctx.font = 'bold 10px monospace'; ctx.textAlign = 'right'; ctx.fillText('星灯码头', 632, laneTop - 7);
      if (flash > 0) flash = Math.max(0, flash - 0.035);
    }

    function frame(timestamp) {
      if (clean) return;
      if (!last) last = timestamp;
      const delta = Math.min(48, timestamp - last);
      last = timestamp;
      if (!document.hidden && !paused && status === 'running') {
        elapsed += delta;
        distance += delta * 0.22;
        confirmationAge += delta;
        applyCommands();
        testCollision();
        if (distance >= route.totalDistance && status === 'running') finishRun();
      }
      if (confirmationAge > 1700 && status === 'running') ui.confirm.textContent = confirmation;
      draw(reducedMotion ? 0 : timestamp);
      updateUi();
      raf = window.requestAnimationFrame(frame);
    }

    function keydown(event) {
      if (event.key === 'ArrowUp' || event.key.toLowerCase() === 'w') { event.preventDefault(); requestLane(lane - 1); }
      else if (event.key === 'ArrowDown' || event.key.toLowerCase() === 's') { event.preventDefault(); requestLane(lane + 1); }
      else if (event.key === ' ' && status === 'ready') { event.preventDefault(); start(); }
    }
    function visibility() {
      paused = document.hidden;
      ui.paused.hidden = !paused || status !== 'running';
      if (!paused) last = now();
    }
    ui.up.addEventListener('click', () => requestLane(lane - 1));
    ui.down.addEventListener('click', () => requestLane(lane + 1));
    ui.action.addEventListener('click', () => start());
    ui.delay.addEventListener('click', () => { delayedOn = !delayedOn; updateUi(); });
    ui.predict.addEventListener('click', () => { predictionOn = !predictionOn; updateUi(); });
    document.addEventListener('keydown', keydown);
    document.addEventListener('visibilitychange', visibility);
    resetRoute();
    visibility();
    raf = window.requestAnimationFrame(frame);

    return function cleanup() {
      if (clean) return;
      clean = true;
      window.cancelAnimationFrame(raf);
      document.removeEventListener('keydown', keydown);
      document.removeEventListener('visibilitychange', visibility);
      root.replaceChildren();
    };
  }

  window.NightGlide = { mount };
}());
