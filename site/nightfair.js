(function () {
  'use strict';

  const ZONES = [
    { id: 'moon', name: '月湾水灯', short: '月湾', cost: 2, color: '#67e8ff', note: '把月光铺到水面' },
    { id: 'roof', name: '屋脊星桥', short: '屋脊', cost: 3, color: '#ffc86b', note: '让星星落在瓦片上' },
    { id: 'crane', name: '纸鹤巷', short: '纸鹤', cost: 2, color: '#f39ad2', note: '风一吹就会起飞' },
    { id: 'bridge', name: '糖果桥', short: '糖桥', cost: 1, color: '#a4f7a0', note: '给夜班猫留一盏暖灯' },
    { id: 'tower', name: '雾灯台', short: '雾台', cost: 3, color: '#bda7ff', note: '远处船只的回声' }
  ];
  const SESSIONS = [
    { id: 0, name: '初更', time: '20:10', sky: '月升' },
    { id: 1, name: '子夜', time: '22:00', sky: '潮汐' },
    { id: 2, name: '末更', time: '23:40', sky: '收帆' }
  ];
  const CAT_NAMES = ['煤球', '桂圆', '小雨', '橘灯', '栗子', '乌龙'];
  const CAT_COLORS = ['#f2c07e', '#e68d67', '#96d8df', '#f0a7d2', '#d6aa72', '#abb8ec'];

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const positiveSeed = value => {
    const number = Number(value);
    return Number.isFinite(number) && number > 0 ? Math.floor(number) : 1;
  };
  const pick = (seed, max) => ((seed * 9301 + 49297) % 233280) % max;
  const node = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  };
  const button = (className, text) => {
    const element = node('button', className, text);
    element.type = 'button';
    return element;
  };
  const stars = value => '★'.repeat(value) + '☆'.repeat(3 - value);

  function makeRequests(seed) {
    const offset = pick(seed, CAT_NAMES.length);
    const fourthSession = seed % 2 ? 1 : 2;
    const requests = [
      { cat: CAT_NAMES[offset], zone: 'moon', session: 0, wish: '想看水里的第二个月亮' },
      { cat: CAT_NAMES[(offset + 2) % CAT_NAMES.length], zone: 'roof', session: 1, wish: '想在屋脊数到七颗星' },
      { cat: CAT_NAMES[(offset + 4) % CAT_NAMES.length], zone: 'crane', session: 2, wish: '想把纸鹤送到海风里' },
      { cat: CAT_NAMES[(offset + 1) % CAT_NAMES.length], zone: 'bridge', session: fourthSession, wish: '想和夜班朋友喝一杯热茶' }
    ];
    return requests.map((request, index) => ({ ...request, id: 'wish-' + index, color: CAT_COLORS[(offset + index) % CAT_COLORS.length] }));
  }

  function mount(root, options) {
    if (!(root instanceof HTMLElement)) throw new TypeError('NightFair.mount 需要一个空的 HTMLElement');
    const config = options || {};
    const seed = positiveSeed(config.seed);
    const previousStars = clamp(Number(config.previous?.glide?.stars) || 0, 0, 3);
    const extraOil = previousStars;
    const oilTotal = 8 + extraOil;
    const requests = makeRequests(seed);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let phase = 'planning';
    let selected = [];
    let history = [];
    let preview = false;
    let result = null;
    let finishCalled = false;
    let raf = 0;
    let started = performance.now();

    root.replaceChildren();
    root.classList.add('ny-mount');

    const shell = node('section', 'ny-shell');
    shell.setAttribute('aria-label', '星愿灯市');
    const header = node('header', 'ny-header');
    const heading = node('div', 'ny-heading');
    heading.append(node('p', 'ny-kicker', '03 · 星灯夜航'), node('h1', 'ny-title', '星愿灯市'));
    const oil = node('div', 'ny-oil');
    const oilLabel = node('span', 'ny-oil-label', '灯油');
    const oilValue = node('strong', 'ny-oil-value');
    oil.append(oilLabel, oilValue);
    header.append(heading, oil);

    const sceneFrame = node('div', 'ny-scene-frame');
    const canvas = document.createElement('canvas');
    canvas.className = 'ny-canvas';
    canvas.width = 900;
    canvas.height = 258;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', '深蓝夜色里的星灯夜市');
    sceneFrame.append(canvas);

    const intro = node('div', 'ny-intro');
    const brief = node('p', 'ny-brief', '把猫居民的心愿安排进三段夜航，再点亮一盏雾灯台，今晚就会有满天星。');
    const carry = node('span', 'ny-carry');
    carry.textContent = previousStars ? `上一关滑翔 ${stars(previousStars)} · 带来 ${extraOil} 滴灯油` : '上一关没有带回灯油 · 先用好八滴基础灯油';
    intro.append(brief, carry);

    const wishRail = node('div', 'ny-wish-rail');
    const wishTitle = node('div', 'ny-section-title');
    wishTitle.append(node('span', 'ny-section-mark', '✦'), node('h2', 'ny-section-heading', '猫居民的星愿'));
    wishRail.append(wishTitle);
    const wishCards = requests.map(request => {
      const card = node('article', 'ny-wish-card');
      card.dataset.wish = request.id;
      const cat = node('span', 'ny-cat-badge', '●');
      cat.style.color = request.color;
      const copy = node('div', 'ny-wish-copy');
      copy.append(node('strong', 'ny-wish-name', request.cat), node('span', 'ny-wish-line', request.wish));
      const target = node('small', 'ny-wish-target', `${SESSIONS[request.session].name} · ${ZONES.find(zone => zone.id === request.zone).short}`);
      card.append(cat, copy, target);
      return card;
    });
    wishCards.forEach(card => wishRail.append(card));

    const planner = node('div', 'ny-planner');
    const plannerTitle = node('div', 'ny-section-title');
    plannerTitle.append(node('span', 'ny-section-mark', '☾'), node('h2', 'ny-section-heading', '排一条会发光的夜路'));
    const plannerHint = node('span', 'ny-planner-hint', '点格子开灯，再点一次撤下');
    plannerTitle.append(plannerHint);
    planner.append(plannerTitle);
    const grid = node('div', 'ny-grid');
    const corner = node('div', 'ny-grid-corner', '灯区 / 场次');
    grid.append(corner);
    const sessionHeads = SESSIONS.map(session => {
      const head = node('div', 'ny-session-head');
      head.dataset.session = String(session.id);
      head.append(node('strong', 'ny-session-name', session.name), node('span', 'ny-session-time', session.time));
      grid.append(head);
      return head;
    });
    const cells = new Map();
    ZONES.forEach(zone => {
      const label = node('div', 'ny-zone-label');
      label.append(node('strong', 'ny-zone-name', zone.short), node('span', 'ny-zone-cost', `${zone.cost} 油`));
      grid.append(label);
      SESSIONS.forEach(session => {
        const cell = button('ny-cell', '＋');
        cell.dataset.zone = zone.id;
        cell.dataset.session = String(session.id);
        cell.setAttribute('aria-label', `${zone.name} · ${session.name}，未点亮，${zone.cost} 滴灯油`);
        cell.setAttribute('aria-pressed', 'false');
        grid.append(cell);
        cells.set(`${zone.id}:${session.id}`, cell);
      });
    });
    planner.append(grid);

    const controls = node('div', 'ny-controls');
    const previewButton = button('ny-button ny-button-quiet', '预览巡灯');
    previewButton.setAttribute('aria-pressed', 'false');
    const undoButton = button('ny-button ny-button-quiet', '撤回一步');
    const settleButton = button('ny-button ny-button-primary', '点灯结算');
    controls.append(previewButton, undoButton, settleButton);
    planner.append(controls);

    const status = node('p', 'ny-status', '还没有点灯。先看心愿票，再决定哪一段夜色值得用油。');
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    const resultPanel = node('div', 'ny-result', '');
    resultPanel.hidden = true;
    const resultStars = node('strong', 'ny-result-stars');
    const resultTitle = node('h2', 'ny-result-title');
    const resultText = node('p', 'ny-result-text');
    const resultScore = node('span', 'ny-result-score');
    const retryButton = button('ny-button ny-button-primary ny-retry', '重排这一晚');
    resultPanel.append(resultStars, resultTitle, resultText, resultScore, retryButton);
    shell.append(header, sceneFrame, intro, wishRail, planner, status, resultPanel);
    root.append(shell);

    const context = canvas.getContext('2d');
    context.imageSmoothingEnabled = false;

    function zoneById(id) {
      return ZONES.find(zone => zone.id === id);
    }
    function costOf(item) {
      return zoneById(item.zone).cost;
    }
    function usedOil() {
      return selected.reduce((sum, item) => sum + costOf(item), 0);
    }
    function hasCell(zone, session) {
      return selected.some(item => item.zone === zone && item.session === session);
    }
    function matches(request) {
      return hasCell(request.zone, request.session);
    }
    function snapshot() {
      return selected.map(item => ({ ...item }));
    }
    function pushHistory() {
      history.push(snapshot());
      if (history.length > 24) history.shift();
    }
    function setStatus(text) {
      status.textContent = text;
    }
    function labelFor(zone, session, active) {
      const zoneData = zoneById(zone);
      return `${zoneData.name} · ${SESSIONS[session].name}，${active ? '已点亮，点按撤下' : `未点亮，${zoneData.cost} 滴灯油`}`;
    }
    function scoreRun() {
      const matched = requests.filter(matches).length;
      const scenic = hasCell('tower', 2) || hasCell('tower', 1) || hasCell('tower', 0);
      const wrong = selected.filter(item => item.zone !== 'tower' && !requests.some(request => request.zone === item.zone && request.session === item.session)).length;
      const distinct = new Set(selected.map(item => item.zone)).size;
      const left = oilTotal - usedOil();
      let score = 36 + matched * 8 + (distinct >= 4 ? 8 : distinct * 2) + (scenic ? 12 : 0) - wrong * 8;
      if (matched === requests.length && left === 0) score += 12;
      else if (matched === requests.length) score -= Math.min(8, left * 2);
      score = clamp(Math.round(score), 0, 100);
      let starCount = 0;
      if (matched === requests.length) {
        starCount = score >= 91 ? 3 : score >= 70 ? 2 : 1;
      }
      return { matched, scenic, wrong, distinct, left, score, stars: starCount };
    }
    function updateResult(run) {
      resultPanel.hidden = false;
      resultStars.textContent = stars(run.stars);
      resultStars.dataset.stars = String(run.stars);
      resultTitle.textContent = run.stars ? (run.stars === 3 ? '整座灯市都醒了' : '星愿接住了') : '潮雾把灯吹灭了';
      resultText.textContent = run.stars
        ? `接住 ${run.matched}/4 张星愿票${run.scenic ? '，雾灯台也亮起' : ''}。${run.left ? `还剩 ${run.left} 滴灯油。` : '灯油刚好用尽。'}`
        : `只接住 ${run.matched}/4 张星愿票。把心愿和场次对齐，再试一次。`;
      resultScore.textContent = `本晚 ${run.score} 分 · ${run.stars ? '结算已送回小镇' : '尚未通关'}`;
      retryButton.hidden = Boolean(run.stars);
      retryButton.textContent = run.stars ? '已结算' : '重排这一晚';
    }
    function settle() {
      if (phase === 'won') return;
      const run = scoreRun();
      result = run;
      phase = run.stars ? 'won' : 'failed';
      updateResult(run);
      if (run.stars) {
        setStatus(`结算完成 · ${stars(run.stars)} · ${run.score} 分。你主动把这晚的星光带回了小镇。`);
        if (!finishCalled && typeof config.finish === 'function') {
          finishCalled = true;
          config.finish({ stars: run.stars, score: run.score });
        }
      } else {
        setStatus('这次没有通关。可以点「重排这一晚」保留经验，重新取舍灯油。');
      }
      render();
    }
    function retry() {
      phase = 'planning';
      selected = [];
      history = [];
      result = null;
      resultPanel.hidden = true;
      setStatus('夜市重新开张。先排四张星愿票，再考虑雾灯台。');
      render();
    }
    function toggleCell(zone, session) {
      if (phase !== 'planning') return;
      const existing = selected.findIndex(item => item.zone === zone && item.session === session);
      if (existing >= 0) {
        pushHistory();
        selected.splice(existing, 1);
        setStatus(`撤下${zoneById(zone).name} · ${SESSIONS[session].name}。灯油回到手里。`);
        render();
        return;
      }
      const zoneData = zoneById(zone);
      if (usedOil() + zoneData.cost > oilTotal) {
        setStatus(`灯油不够点亮${zoneData.name}。先撤下一盏，或用撤回一步。`);
        return;
      }
      pushHistory();
      selected.push({ zone, session });
      const request = requests.find(item => item.zone === zone && item.session === session);
      setStatus(request ? `${request.cat} 的星愿被照到了。${zoneData.name} · ${SESSIONS[session].name}` : `${zoneData.name} · ${SESSIONS[session].name}亮起。还可以预览巡灯路线。`);
      render();
    }
    function undo() {
      if (!history.length || phase !== 'planning') return;
      selected = history.pop();
      setStatus('撤回一步。夜色回到上一个分岔口。');
      render();
    }
    function render() {
      const spent = usedOil();
      oilValue.textContent = `${oilTotal - spent} / ${oilTotal}`;
      oil.classList.toggle('ny-low', oilTotal - spent <= 2);
      undoButton.disabled = !history.length || phase !== 'planning';
      settleButton.disabled = phase !== 'planning';
      previewButton.disabled = phase !== 'planning';
      previewButton.setAttribute('aria-pressed', String(preview));
      previewButton.textContent = preview ? '收起巡灯' : '预览巡灯';
      shell.dataset.phase = phase;
      cells.forEach((cell, key) => {
        const [zone, sessionValue] = key.split(':');
        const session = Number(sessionValue);
        const active = hasCell(zone, session);
        const zoneData = zoneById(zone);
        cell.classList.toggle('ny-cell-on', active);
        cell.classList.toggle('ny-cell-wish', requests.some(request => request.zone === zone && request.session === session));
        cell.setAttribute('aria-pressed', String(active));
        cell.setAttribute('aria-label', labelFor(zone, session, active));
        cell.textContent = active ? '✦' : '＋';
        cell.disabled = phase !== 'planning' || (!active && spent + zoneData.cost > oilTotal);
      });
      wishCards.forEach((card, index) => {
        const request = requests[index];
        const met = matches(request);
        card.classList.toggle('ny-wish-met', met);
        card.classList.toggle('ny-wish-miss', phase === 'failed' && !met);
        card.setAttribute('aria-label', `${request.cat}，${request.wish}，${met ? '已接住' : '待安排'}`);
      });
      if (phase === 'planning' && preview) setStatus('巡灯预览中。金色小猫表示已接住心愿，虚线是心愿要求的场次。');
      drawScene();
    }
    function drawPixelCat(x, y, color, happy, scale) {
      const size = scale || 4;
      context.fillStyle = '#08102c';
      context.fillRect(x - 4 * size, y + 8 * size, 11 * size, 4 * size);
      context.fillStyle = color;
      context.fillRect(x - 3 * size, y - 2 * size, 7 * size, 10 * size);
      context.fillRect(x - 4 * size, y - 6 * size, 9 * size, 5 * size);
      context.fillRect(x - 3 * size, y - 8 * size, 2 * size, 3 * size);
      context.fillRect(x + 2 * size, y - 8 * size, 2 * size, 3 * size);
      context.fillStyle = '#131735';
      context.fillRect(x - 2 * size, y - 3 * size, size, size);
      context.fillRect(x + 2 * size, y - 3 * size, size, size);
      context.fillStyle = happy ? '#ffe68b' : '#7c8ab7';
      context.fillRect(x - size, y + 2 * size, 2 * size, size);
    }
    function drawScene() {
      const now = performance.now();
      const t = (now - started) / 1000;
      context.fillStyle = '#07102d';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = '#101c4b';
      context.fillRect(0, 94, canvas.width, 164);
      context.fillStyle = '#1c2c66';
      context.fillRect(0, 151, canvas.width, 107);
      context.fillStyle = '#29447d';
      context.fillRect(0, 211, canvas.width, 47);
      context.fillStyle = '#ffd97c';
      context.beginPath();
      context.arc(90, 54, 21, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#101c4b';
      context.beginPath();
      context.arc(99, 47, 20, 0, Math.PI * 2);
      context.fill();
      for (let index = 0; index < 34; index += 1) {
        const x = (index * 83 + seed * 7) % 880 + 10;
        const y = 15 + ((index * 41 + seed) % 96);
        const glow = reduced.matches ? 0.85 : 0.5 + Math.sin(t * 2 + index) * 0.3;
        context.globalAlpha = glow;
        context.fillStyle = index % 4 === 0 ? '#ffd984' : '#9be8ff';
        context.fillRect(x, y, index % 3 === 0 ? 3 : 2, index % 3 === 0 ? 3 : 2);
      }
      context.globalAlpha = 1;
      const baseX = [100, 280, 460, 640, 790];
      ZONES.forEach((zone, index) => {
        const x = baseX[index];
        const active = selected.some(item => item.zone === zone.id);
        const wish = requests.some(request => request.zone === zone.id);
        const dim = preview && wish && !active;
        context.fillStyle = dim ? '#2a315e' : active ? '#233c72' : '#172653';
        context.fillRect(x - 52, 168, 104, 47);
        context.fillStyle = '#090f2b';
        context.fillRect(x - 59, 215, 118, 9);
        context.fillStyle = zone.color;
        context.globalAlpha = active ? 0.95 : dim ? 0.25 : 0.5;
        context.fillRect(x - 39, 153, 78, 7);
        context.fillRect(x - 47, 160, 94, 5);
        context.fillRect(x - 45, 176, 6, 21);
        context.fillRect(x + 39, 176, 6, 21);
        context.globalAlpha = 1;
        if (active) {
          const pulse = reduced.matches ? 0 : Math.sin(t * 3 + index) * 2;
          context.fillStyle = zone.color;
          context.fillRect(x - 22, 185 + pulse, 9, 12);
          context.fillRect(x + 13, 185 - pulse, 9, 12);
          context.fillStyle = '#fff1b0';
          context.fillRect(x - 19, 188 + pulse, 3, 5);
          context.fillRect(x + 16, 188 - pulse, 3, 5);
        }
        if (preview && wish) {
          context.strokeStyle = zone.color;
          context.setLineDash([5, 5]);
          context.strokeRect(x - 54, 145, 108, 81);
          context.setLineDash([]);
        }
      });
      requests.forEach((request, index) => {
        const x = baseX[ZONES.findIndex(zone => zone.id === request.zone)] + (index % 2 ? 18 : -18);
        const happy = matches(request);
        drawPixelCat(x, 137 - (index % 2) * 8, request.color, happy, 3);
        if (happy) {
          context.fillStyle = '#ffe68b';
          context.fillRect(x + 19, 118 - (index % 2) * 8, 4, 4);
          context.fillRect(x + 25, 113 - (index % 2) * 8, 3, 3);
        }
      });
      context.fillStyle = '#101735';
      context.fillRect(0, 227, 900, 31);
      context.fillStyle = '#8aa8d5';
      context.font = 'bold 14px monospace';
      context.fillText('星灯夜航 · 三段夜路', 18, 247);
      context.fillStyle = '#ffd984';
      context.fillText(phase === 'planning' ? '把愿望放进正确的灯区与场次' : result ? `${stars(result.stars)}  ${result.score} 分` : '', 650, 247);
      if (!reduced.matches && !document.hidden && !raf) raf = requestAnimationFrame(animateScene);
    }
    function animateScene() {
      raf = 0;
      drawScene();
    }

    cells.forEach((cell, key) => {
      const [zone, session] = key.split(':');
      cell.addEventListener('click', () => toggleCell(zone, Number(session)));
    });
    previewButton.addEventListener('click', () => {
      if (phase !== 'planning') return;
      preview = !preview;
      setStatus(preview ? '巡灯预览中。金色小猫表示已接住心愿，虚线是心愿要求的场次。' : '收起预览。仍可继续调整夜路。');
      render();
    });
    undoButton.addEventListener('click', undo);
    settleButton.addEventListener('click', settle);
    retryButton.addEventListener('click', retry);
    const onReducedChange = () => {
      if (reduced.matches && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      render();
    };
    reduced.addEventListener?.('change', onReducedChange);
    render();

    return function cleanup() {
      if (raf) cancelAnimationFrame(raf);
      reduced.removeEventListener?.('change', onReducedChange);
      root.replaceChildren();
      root.classList.remove('ny-mount');
    };
  }

  window.NightFair = { mount };
}());
