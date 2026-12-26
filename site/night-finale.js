(function () {
  'use strict';

  const mark = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  };
  const actionButton = (className, text) => {
    const element = mark('button', className, text);
    element.type = 'button';
    return element;
  };
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const stars = value => '★'.repeat(value) + '☆'.repeat(3 - value);

  function mount(root, options) {
    if (!(root instanceof HTMLElement)) throw new TypeError('NightFinale.mount 需要一个 HTMLElement');
    const model = window.NightFinaleEngine.create(options || {});
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0;
    let alive = true;
    let frame = 0;
    let finishCalled = false;

    root.replaceChildren();
    root.classList.add('nfinale-mount');
    const shell = mark('section', 'nfinale-shell');
    shell.setAttribute('aria-label', '夜航终局结算台');

    const header = mark('header', 'nfinale-header');
    const heading = mark('div', 'nfinale-heading');
    heading.append(mark('p', 'nfinale-kicker', 'AMAO / NIGHT VOYAGE'), mark('h1', 'nfinale-title', '夜航终局结算'), mark('p', 'nfinale-lede', '把三关结果、跨关事故和长期指标叠在同一张像素航图上，决定下一步把哪一盏灯带回小镇。'));
    const headerMeta = mark('div', 'nfinale-header-meta');
    headerMeta.append(mark('span', 'nfinale-header-chip', '离线演练'), mark('small', 'nfinale-header-note', '合成数据 · 不连接远端服务'));
    header.append(heading, headerMeta);

    const hero = mark('section', 'nfinale-hero');
    const canvas = document.createElement('canvas');
    canvas.className = 'nfinale-canvas';
    canvas.width = 900;
    canvas.height = 244;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', '三关航路和跨关事故的像素结算航图');
    const heroAside = mark('div', 'nfinale-hero-aside');
    const finalStars = mark('strong', 'nfinale-final-stars');
    const finalScore = mark('strong', 'nfinale-final-score');
    const finalLabel = mark('span', 'nfinale-final-label', '终局稳定度');
    const heroHint = mark('p', 'nfinale-hero-hint', '金色航点是三关结算，红色闪点是还没有收口的跨关事故。');
    heroAside.append(finalStars, finalScore, finalLabel, heroHint);
    hero.append(canvas, heroAside);

    const chapters = mark('section', 'nfinale-panel nfinale-chapters');
    const chaptersHead = mark('div', 'nfinale-panel-head');
    chaptersHead.append(mark('div', 'nfinale-panel-title', '三关航迹'), mark('span', 'nfinale-panel-tip', '点击一张卡，查看失败原因与恢复建议'));
    const chapterList = mark('div', 'nfinale-chapter-list');
    const chapterDetail = mark('article', 'nfinale-chapter-detail');
    chapters.append(chaptersHead, chapterList, chapterDetail);

    const incidents = mark('section', 'nfinale-panel nfinale-incidents');
    const incidentsHead = mark('div', 'nfinale-panel-head');
    incidentsHead.append(mark('div', 'nfinale-panel-title', '跨关事故'), mark('span', 'nfinale-panel-tip', '选择恢复点后确认收口'));
    const incidentGrid = mark('div', 'nfinale-incident-grid');
    const incidentDetail = mark('article', 'nfinale-incident-detail');
    incidents.append(incidentsHead, incidentGrid, incidentDetail);

    const lower = mark('section', 'nfinale-lower');
    const metrics = mark('section', 'nfinale-panel nfinale-metrics');
    const metricsHead = mark('div', 'nfinale-panel-head');
    metricsHead.append(mark('div', 'nfinale-panel-title', '长期指标'), mark('span', 'nfinale-panel-tip', '只读投影 · 便于下一轮复盘'));
    const metricList = mark('div', 'nfinale-metric-list');
    metrics.append(metricsHead, metricList);
    const routes = mark('section', 'nfinale-panel nfinale-routes');
    const routesHead = mark('div', 'nfinale-panel-head');
    routesHead.append(mark('div', 'nfinale-panel-title', '下一步路线'), mark('span', 'nfinale-panel-tip', '先预览，再确认'));
    const routeList = mark('div', 'nfinale-route-list');
    const routeActions = mark('div', 'nfinale-route-actions');
    const settleButton = actionButton('nfinale-button nfinale-button-primary', '确认下一步');
    const resetButton = actionButton('nfinale-button nfinale-button-quiet', '重置演练');
    routeActions.append(settleButton, resetButton);
    routes.append(routesHead, routeList, routeActions);
    lower.append(metrics, routes);

    const status = mark('p', 'nfinale-status', '');
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    shell.append(header, hero, chapters, incidents, lower, status);
    root.append(shell);

    const context = canvas.getContext('2d');
    context.imageSmoothingEnabled = false;
    const palette = { bg: '#06112e', deep: '#0b1c43', line: '#456aa3', text: '#eaf2ff', gold: '#ffd879', red: '#f27c83', mint: '#80efd1', blue: '#9bc7ff' };

    function current() { return model.get(); }
    function selectedChapter() { return current().chapters[current().state.selectedChapter]; }
    function selectedIncident() { return current().incidents[current().state.selectedIncident]; }
    function drawScene() {
      if (!alive) return;
      const view = current();
      const reducedMotion = reduced.matches;
      const t = reducedMotion ? 0 : frame;
      const ctx = context;
      ctx.fillStyle = palette.bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#0d2250';
      ctx.fillRect(0, 132, canvas.width, 112);
      ctx.fillStyle = '#183c6d';
      ctx.fillRect(0, 195, canvas.width, 49);
      for (let index = 0; index < 40; index += 1) {
        const x = (index * 73 + view.seed * 11) % 880 + 8;
        const y = 13 + ((index * 37 + view.seed) % 102);
        const alpha = reducedMotion ? .75 : .48 + Math.sin(t * .04 + index) * .2;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = index % 4 === 0 ? palette.gold : '#95d1ff';
        ctx.fillRect(x, y, index % 3 === 0 ? 3 : 2, index % 3 === 0 ? 3 : 2);
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffd879';
      ctx.beginPath();
      ctx.arc(90, 55, 23, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0d2250';
      ctx.beginPath();
      ctx.arc(100, 48, 22, 0, Math.PI * 2);
      ctx.fill();
      const points = [130, 450, 770];
      ctx.strokeStyle = palette.line;
      ctx.lineWidth = 4;
      ctx.setLineDash([9, 8]);
      ctx.beginPath();
      ctx.moveTo(points[0], 157);
      ctx.lineTo(points[1], 129);
      ctx.lineTo(points[2], 157);
      ctx.stroke();
      ctx.setLineDash([]);
      view.chapters.forEach((chapter, index) => {
        const x = points[index];
        const active = view.state.selectedChapter === index;
        ctx.fillStyle = active ? '#203b73' : '#142b58';
        ctx.fillRect(x - 92, 149, 184, 55);
        ctx.fillStyle = chapter.color;
        ctx.fillRect(x - 78, 142, 156, 6);
        ctx.fillStyle = palette.gold;
        ctx.fillRect(x - 64, 164, Math.max(4, chapter.result.stars * 19), 7);
        ctx.fillStyle = '#6689be';
        ctx.fillRect(x - 64 + chapter.result.stars * 19, 164, Math.max(4, (3 - chapter.result.stars) * 19), 7);
        ctx.fillStyle = palette.text;
        ctx.font = 'bold 14px monospace';
        ctx.fillText(chapter.label, x - 72, 186);
        ctx.fillStyle = '#a8c9ee';
        ctx.font = '12px monospace';
        ctx.fillText(`${chapter.result.score} 分`, x + 45, 186);
        ctx.fillStyle = chapter.result.stars === 3 ? palette.mint : palette.red;
        ctx.fillRect(x - 8, 214, 16, 16);
        ctx.fillStyle = chapter.result.stars === 3 ? '#153f54' : '#4a233f';
        ctx.fillRect(x - 4, 218, 8, 8);
      });
      view.incidents.forEach((incident, index) => {
        const x = points[index] + (index === 1 ? 36 : -34);
        const resolved = view.state.resolved.includes(incident.id);
        const selected = view.state.selectedIncident === index;
        const pulse = reducedMotion ? 0 : Math.sin(t * .06 + index) * 2;
        ctx.save();
        ctx.translate(x, 117 + pulse);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = resolved ? palette.mint : selected ? palette.gold : palette.red;
        ctx.fillRect(-9, -9, 18, 18);
        ctx.fillStyle = '#132447';
        ctx.fillRect(-3, -3, 6, 6);
        ctx.restore();
      });
      ctx.fillStyle = '#08142f';
      ctx.fillRect(0, 218, 900, 26);
      ctx.fillStyle = '#9bbde8';
      ctx.font = 'bold 12px monospace';
      ctx.fillText('三关航迹', 18, 235);
      ctx.fillStyle = palette.gold;
      ctx.fillText(view.summary.starsText + '  ' + view.summary.stability + ' 稳定度', 720, 235);
      frame = frame > 100000 ? 0 : frame + 1;
      if (!reducedMotion && !document.hidden) raf = requestAnimationFrame(drawScene);
      else raf = 0;
    }

    function renderChapters(view) {
      chapterList.replaceChildren(...view.chapters.map((chapter, index) => {
        const card = actionButton('nfinale-chapter-card', '');
        card.dataset.chapter = String(index);
        card.classList.toggle('nfinale-selected', view.state.selectedChapter === index);
        const top = mark('div', 'nfinale-card-top');
        top.append(mark('span', 'nfinale-card-index', `0${index + 1}`), mark('strong', 'nfinale-card-title', chapter.label));
        const score = mark('span', 'nfinale-card-score', `${chapter.result.score} 分`);
        const starLine = mark('span', 'nfinale-card-stars', stars(chapter.result.stars));
        const note = mark('small', 'nfinale-card-note', chapter.good);
        top.append(score);
        card.append(top, starLine, note);
        card.addEventListener('click', () => { model.selectChapter(index); render(); });
        return card;
      }));
      const chapter = selectedChapter();
      const detailTitle = mark('h3', 'nfinale-detail-title', `${chapter.label} · ${stars(chapter.result.stars)}`);
      const detailScore = mark('strong', 'nfinale-detail-score', `${chapter.result.score} / 100`);
      const reason = mark('p', 'nfinale-detail-reason', chapter.result.stars === 3 ? '这关已经稳定，可以把经验送进终局航图。' : chapter.reason || chapter.fail);
      const recovery = mark('p', 'nfinale-detail-recovery');
      recovery.append(mark('span', 'nfinale-detail-label', '建议恢复点'), mark('b', 'nfinale-detail-value', chapter.recovery));
      chapterDetail.replaceChildren(detailTitle, detailScore, reason, recovery);
    }

    function renderIncidents(view) {
      incidentGrid.replaceChildren(...view.incidents.map((incident, index) => {
        const card = actionButton('nfinale-incident-card', '');
        card.dataset.incident = String(index);
        const resolved = view.state.resolved.includes(incident.id);
        card.classList.toggle('nfinale-selected', view.state.selectedIncident === index);
        card.classList.toggle('nfinale-resolved', resolved);
        card.append(mark('span', 'nfinale-incident-mark', resolved ? '✓' : '!'), mark('strong', 'nfinale-incident-title', incident.title), mark('small', 'nfinale-incident-severity', `${incident.severity} · ${resolved ? '已收口' : '待恢复'}`));
        card.addEventListener('click', () => { model.selectIncident(index); render(); });
        return card;
      }));
      const incident = selectedIncident();
      const choiceId = view.state.choices[incident.id];
      const detailTitle = mark('h3', 'nfinale-detail-title', incident.title);
      const detailCause = mark('p', 'nfinale-incident-cause', incident.cause);
      const impact = mark('p', 'nfinale-incident-impact', `影响 · ${incident.impact}`);
      const options = mark('div', 'nfinale-recovery-options');
      incident.options.forEach(option => {
        const optionButton = actionButton('nfinale-recovery-option', '');
        optionButton.dataset.recovery = option.id;
        optionButton.classList.toggle('nfinale-selected', choiceId === option.id);
        optionButton.append(mark('strong', 'nfinale-recovery-label', option.label), mark('small', 'nfinale-recovery-note', option.note));
        optionButton.addEventListener('click', () => { model.chooseRecovery(option.id); render(); });
        options.append(optionButton);
      });
      const recoveryAction = actionButton('nfinale-button nfinale-button-small', view.state.resolved.includes(incident.id) ? '已确认恢复' : '确认恢复点');
      recoveryAction.disabled = view.state.resolved.includes(incident.id);
      recoveryAction.addEventListener('click', () => { model.resolveIncident(); render(); });
      incidentDetail.replaceChildren(detailTitle, detailCause, impact, options, recoveryAction);
    }

    function renderMetrics(view) {
      metricList.replaceChildren(...view.metrics.map(metric => {
        const item = mark('div', 'nfinale-metric');
        const title = mark('div', 'nfinale-metric-title');
        title.append(mark('strong', '', metric.label), mark('b', 'nfinale-metric-value', `${metric.value}${metric.unit}`));
        const track = mark('div', 'nfinale-metric-track');
        const fill = mark('span', 'nfinale-metric-fill');
        fill.style.width = `${clamp(metric.id === 'retry' ? 30 + metric.value * 20 : metric.value, 0, 100)}%`;
        track.append(fill);
        item.append(title, track, mark('small', 'nfinale-metric-note', metric.note));
        return item;
      }));
    }

    function renderRoutes(view) {
      routeList.replaceChildren(...view.routes.map(route => {
        const card = actionButton('nfinale-route-card', '');
        card.dataset.route = route.id;
        card.classList.toggle('nfinale-selected', view.state.route === route.id);
        card.classList.add(`nfinale-tone-${route.tone}`);
        card.append(mark('strong', 'nfinale-route-title', route.label), mark('span', 'nfinale-route-note', route.note), mark('small', 'nfinale-route-requirement', route.minResolved ? `需先收口 ${route.minResolved} 起事故` : '随时可回看'));
        card.addEventListener('click', () => { model.chooseRoute(route.id); render(); });
        return card;
      }));
      settleButton.disabled = view.state.phase === 'settled';
      settleButton.textContent = view.state.phase === 'settled' ? '路线已确认' : '确认下一步';
    }

    function render() {
      if (!alive) return;
      const view = current();
      shell.dataset.phase = view.state.phase;
      finalStars.textContent = view.summary.starsText;
      finalScore.textContent = `${view.summary.stability}`;
      status.textContent = view.state.notice;
      renderChapters(view);
      renderIncidents(view);
      renderMetrics(view);
      renderRoutes(view);
      if (!raf) drawScene();
    }
    function animate() {
      raf = 0;
      drawScene();
    }
    const onReducedChange = () => {
      if (reduced.matches && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      render();
    };
    settleButton.addEventListener('click', () => {
      const outcome = model.settleRoute();
      if (outcome.ok && !finishCalled && typeof options?.finish === 'function') {
        finishCalled = true;
        options.finish(outcome.result);
      }
      render();
    });
    resetButton.addEventListener('click', () => { model.reset(); render(); });
    reduced.addEventListener?.('change', onReducedChange);
    render();

    return function cleanup() {
      alive = false;
      if (raf) cancelAnimationFrame(raf);
      reduced.removeEventListener?.('change', onReducedChange);
      root.replaceChildren();
      root.classList.remove('nfinale-mount');
    };
  }

  window.NightFinale = { mount };
  if (document.currentScript && document.getElementById('finaleApp')) {
    mount(document.getElementById('finaleApp'), {
      seed: 2407,
      results: {
        fleet: { stars: 2, score: 70 },
        glide: { stars: 2, score: 72 },
        fair: { stars: 3, score: 100 }
      }
    });
  }
}());
