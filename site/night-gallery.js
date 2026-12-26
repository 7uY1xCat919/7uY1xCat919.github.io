(function () {
  'use strict';
  const node = (tag, className, text) => { const element = document.createElement(tag); if (className) element.className = className; if (text !== undefined) element.textContent = text; return element; };
  const button = (className, text) => { const element = node('button', className, text); element.type = 'button'; return element; };
  const starText = value => '★'.repeat(value) + '☆'.repeat(3 - value);
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  function mount(root, options) {
    if (!(root instanceof HTMLElement)) throw new TypeError('NightGallery.mount 需要一个 HTMLElement');
    const config = options || {};
    const model = window.NightGalleryEngine.create(config);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0;
    let frame = 0;
    let alive = true;
    let townCalled = false;

    root.replaceChildren();
    root.classList.add('ng-mount');
    const shell = node('section', 'ng-shell');
    shell.setAttribute('aria-label', '夜航终局展厅');
    const header = node('header', 'ng-header');
    const heading = node('div', 'ng-heading');
    heading.append(node('p', 'ng-kicker', 'AMAO / NIGHT GALLERY'), node('h1', 'ng-title', '夜航终局展厅'), node('p', 'ng-lede', '把终局结算变成一间可以回看的展厅。航点、事故和长期指标都留在同一张夜色里。'));
    const headerActions = node('div', 'ng-header-actions');
    const rerunButton = button('ng-button ng-button-primary', '重新演练');
    const townButton = button('ng-button ng-button-quiet', '回到小镇入口');
    headerActions.append(rerunButton, townButton);
    header.append(heading, headerActions);

    const hero = node('section', 'ng-hero');
    const mapFrame = node('div', 'ng-map-frame');
    const canvas = document.createElement('canvas');
    canvas.className = 'ng-canvas';
    canvas.width = 900;
    canvas.height = 262;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', '三关航图展厅');
    mapFrame.append(canvas);
    const mapNodes = node('div', 'ng-map-nodes');
    const mapButtons = [];
    [0, 1, 2].forEach(index => {
      const mapButton = button('ng-map-node', '');
      mapButton.dataset.chapter = String(index);
      mapButtons.push(mapButton);
      mapNodes.append(mapButton);
    });
    mapFrame.append(mapNodes);
    const heroAside = node('aside', 'ng-hero-aside');
    const totalStars = node('strong', 'ng-total-stars');
    const stability = node('strong', 'ng-stability');
    const heroLabel = node('span', 'ng-hero-label', '展厅稳定度');
    const heroNote = node('p', 'ng-hero-note');
    heroAside.append(totalStars, stability, heroLabel, heroNote);
    hero.append(mapFrame, heroAside);

    const tabs = node('nav', 'ng-tabs');
    const tabButtons = [
      ['map', '航图展柜'],
      ['incidents', '事故收口'],
      ['metrics', '长期指标']
    ].map(([id, label]) => { const item = button('ng-tab', label); item.dataset.tab = id; tabs.append(item); return item; });

    const content = node('section', 'ng-content');
    const mapView = node('div', 'ng-view ng-map-view');
    const chapterShelf = node('div', 'ng-chapter-shelf');
    const chapterDetail = node('article', 'ng-detail');
    mapView.append(chapterShelf, chapterDetail);
    const incidentView = node('div', 'ng-view ng-incident-view');
    const incidentList = node('div', 'ng-incident-list');
    const incidentDetail = node('article', 'ng-detail ng-incident-detail');
    incidentView.append(incidentList, incidentDetail);
    const metricsView = node('div', 'ng-view ng-metrics-view');
    const metricList = node('div', 'ng-metric-list');
    const routeHistory = node('aside', 'ng-route-history');
    metricsView.append(metricList, routeHistory);
    content.append(mapView, incidentView, metricsView);

    const footer = node('footer', 'ng-footer');
    const status = node('p', 'ng-status');
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    const routeShelf = node('div', 'ng-route-shelf');
    footer.append(status, routeShelf);
    shell.append(header, hero, tabs, content, footer);
    root.append(shell);

    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const colors = { bg: '#06102b', water: '#0b2b58', line: '#5376ad', text: '#e8f2ff', gold: '#ffd77a', red: '#f27f8a', mint: '#82efd1' };
    function current() { return model.get(); }
    function drawMap(view) {
      const reducedMotion = reduced.matches;
      const t = reducedMotion ? 0 : frame;
      ctx.fillStyle = colors.bg; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#102554'; ctx.fillRect(0, 122, 900, 140);
      ctx.fillStyle = colors.water; ctx.fillRect(0, 191, 900, 71);
      for (let index = 0; index < 44; index += 1) {
        const x = (index * 71 + view.seed * 9) % 880 + 10;
        const y = 10 + ((index * 39 + view.seed) % 96);
        ctx.globalAlpha = reducedMotion ? .8 : .5 + Math.sin(t * .045 + index) * .2;
        ctx.fillStyle = index % 4 === 0 ? colors.gold : '#93c9ff';
        ctx.fillRect(x, y, index % 3 === 0 ? 3 : 2, index % 3 === 0 ? 3 : 2);
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = colors.gold; ctx.beginPath(); ctx.arc(92, 49, 22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#102554'; ctx.beginPath(); ctx.arc(101, 42, 21, 0, Math.PI * 2); ctx.fill();
      const points = [142, 450, 758];
      ctx.strokeStyle = colors.line; ctx.lineWidth = 5; ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.moveTo(points[0], 160); ctx.lineTo(points[1], 126); ctx.lineTo(points[2], 160); ctx.stroke(); ctx.setLineDash([]);
      view.chapters.forEach((chapter, index) => {
        const x = points[index];
        const active = view.state.chapter === index && view.state.tab === 'map';
        ctx.fillStyle = active ? '#23427b' : '#152d5d'; ctx.fillRect(x - 92, 152, 184, 58);
        ctx.fillStyle = chapter.color; ctx.fillRect(x - 80, 143, 160, 6);
        ctx.fillStyle = colors.gold; ctx.fillRect(x - 62, 172, chapter.stars * 18, 7);
        ctx.fillStyle = '#6c8bb7'; ctx.fillRect(x - 62 + chapter.stars * 18, 172, (3 - chapter.stars) * 18, 7);
        ctx.fillStyle = colors.text; ctx.font = 'bold 14px monospace'; ctx.fillText(chapter.name, x - 70, 194);
        ctx.fillStyle = '#a7c6eb'; ctx.font = '12px monospace'; ctx.fillText(`${chapter.score} 分`, x + 46, 194);
        ctx.fillStyle = chapter.stars === 3 ? colors.mint : colors.red; ctx.fillRect(x - 8, 219, 16, 16);
      });
      view.incidents.forEach((incident, index) => {
        const x = points[index] + (index === 1 ? 36 : -36);
        const active = view.state.incident === index && view.state.tab === 'incidents';
        const resolved = incident.resolved;
        const pulse = reducedMotion ? 0 : Math.sin(t * .06 + index) * 2;
        ctx.save(); ctx.translate(x, 109 + pulse); ctx.rotate(Math.PI / 4); ctx.fillStyle = resolved ? colors.mint : active ? colors.gold : colors.red; ctx.fillRect(-9, -9, 18, 18); ctx.restore();
      });
      ctx.fillStyle = '#081532'; ctx.fillRect(0, 236, 900, 26);
      ctx.fillStyle = '#a4c1e9'; ctx.font = 'bold 12px monospace'; ctx.fillText('终局展厅 · 航图回看', 16, 253);
      ctx.fillStyle = colors.gold; ctx.fillText(`${starText(view.report.stars)}  ${view.report.stability} 稳定度`, 718, 253);
      frame = frame > 100000 ? 0 : frame + 1;
      if (!reducedMotion && !document.hidden) raf = requestAnimationFrame(drawFrame);
      else raf = 0;
    }
    function drawFrame() { raf = 0; drawMap(current()); }
    function renderMapButtons(view) {
      const positions = ['15.5%', '50%', '84.5%'];
      mapButtons.forEach((item, index) => {
        item.style.left = positions[index];
        item.style.top = '61%';
        item.textContent = `${index + 1} · ${view.chapters[index].name}`;
        item.classList.toggle('ng-selected', view.state.chapter === index && view.state.tab === 'map');
        item.setAttribute('aria-label', `打开${view.chapters[index].name}展柜`);
      });
    }
    function renderMapView(view) {
      chapterShelf.replaceChildren(...view.chapters.map((chapter, index) => {
        const item = button('ng-chapter-card', ''); item.dataset.chapter = String(index); item.classList.toggle('ng-selected', view.state.chapter === index);
        item.append(node('span', 'ng-chapter-index', `0${index + 1}`), node('strong', 'ng-chapter-name', chapter.name), node('span', 'ng-chapter-stars', starText(chapter.stars)), node('small', 'ng-chapter-note', `${chapter.subtitle} · ${chapter.score} 分`));
        item.addEventListener('click', () => { model.selectChapter(index); render(); }); return item;
      }));
      const chapter = view.chapters[view.state.chapter];
      chapterDetail.replaceChildren(node('h2', 'ng-detail-title', `${chapter.name} · ${starText(chapter.stars)}`), node('p', 'ng-detail-copy', `这张展柜记录了「${chapter.subtitle}」的终局结果。${chapter.stars === 3 ? '航路已稳定，可以把经验带到下一次演练。' : '可以回到事故收口处，重新对照失败原因。'}`), node('div', 'ng-detail-row', `得分 ${chapter.score} / 100`), node('div', 'ng-detail-row', `航图节点 ${indexLabel(view.state.chapter)} · 已挂入终局航线`));
    }
    function indexLabel(index) { return `0${Number(index) + 1}`; }
    function renderIncidents(view) {
      incidentList.replaceChildren(...view.incidents.map((incident, index) => {
        const item = button('ng-incident-card', ''); item.dataset.incident = String(index); item.classList.toggle('ng-selected', view.state.incident === index);
        item.classList.toggle('ng-resolved', incident.resolved);
        item.append(node('span', 'ng-incident-mark', incident.resolved ? '✓' : '!'), node('strong', 'ng-incident-name', incident.title), node('small', 'ng-incident-status', `${incident.severity} · ${incident.status}`));
        item.addEventListener('click', () => { model.selectIncident(index); render(); }); return item;
      }));
      const incident = view.incidents[view.state.incident];
      incidentDetail.replaceChildren(node('h2', 'ng-detail-title', incident.title), node('p', 'ng-detail-copy', incident.detail), node('div', 'ng-detail-row', `恢复点 · ${incident.point}`), node('div', 'ng-detail-row', `来源航段 · ${view.chapters.find(chapter => chapter.id === incident.chapter)?.name || '夜航'}`), node('span', 'ng-resolved-stamp', incident.resolved ? '✓ 已收口 · 可重新演练' : '! 待收口 · 需要恢复点'));
    }
    function renderMetrics(view) {
      metricList.replaceChildren(...view.metrics.map(metric => {
        const item = node('article', 'ng-metric');
        const line = node('div', 'ng-metric-line'); line.append(node('strong', 'ng-metric-name', metric.name), node('b', 'ng-metric-value', `${metric.value}${metric.unit}`));
        const track = node('div', 'ng-metric-track'); const fill = node('span', 'ng-metric-fill'); fill.style.width = `${clamp(metric.value, 0, 100)}%`; track.append(fill);
        item.append(line, track, node('small', 'ng-metric-note', metric.note)); return item;
      }));
      routeHistory.replaceChildren(node('h2', 'ng-history-title', '路线选择记录'), ...view.state.records.map(record => {
        const item = node('div', 'ng-history-item'); item.append(node('strong', 'ng-history-route', record.label), node('span', 'ng-history-at', record.at), node('small', 'ng-history-note', record.note)); return item;
      }));
    }
    function renderRoutes(view) {
      routeShelf.replaceChildren(...view.routes.map(route => {
        const item = button('ng-route-card', ''); item.dataset.route = route.id; item.classList.toggle('ng-selected', view.state.route === route.id); item.classList.add(`ng-tone-${route.color}`); item.append(node('strong', 'ng-route-name', route.name), node('small', 'ng-route-note', route.note)); item.addEventListener('click', () => { model.chooseRoute(route.id); model.recordRoute(); render(); }); return item;
      }));
    }
    function render() {
      if (!alive) return;
      const view = current();
      shell.dataset.tab = view.state.tab;
      totalStars.textContent = starText(view.report.stars);
      stability.textContent = `${view.report.stability}`;
      heroNote.textContent = `${view.report.resolved}/3 起事故已收口 · ${view.state.records.length} 条路线记录`;
      status.textContent = view.state.message;
      tabButtons.forEach(tab => { tab.classList.toggle('ng-selected', tab.dataset.tab === view.state.tab); tab.setAttribute('aria-pressed', String(tab.dataset.tab === view.state.tab)); });
      mapView.hidden = view.state.tab !== 'map'; incidentView.hidden = view.state.tab !== 'incidents'; metricsView.hidden = view.state.tab !== 'metrics';
      renderMapButtons(view); renderMapView(view); renderIncidents(view); renderMetrics(view); renderRoutes(view);
      if (!raf) drawMap(view);
    }
    tabButtons.forEach(tab => tab.addEventListener('click', () => { model.selectTab(tab.dataset.tab); render(); }));
    mapButtons.forEach(item => item.addEventListener('click', () => { model.selectChapter(Number(item.dataset.chapter)); render(); }));
    rerunButton.addEventListener('click', () => { model.rerun(); render(); });
    townButton.addEventListener('click', () => {
      model.backTown();
      render();
      if (townCalled) return;
      townCalled = true;
      if (typeof config.onTown === 'function') config.onTown();
      else if (config.townHref) window.location.href = config.townHref;
    });
    const onReducedChange = () => { if (reduced.matches && raf) { cancelAnimationFrame(raf); raf = 0; } render(); };
    reduced.addEventListener?.('change', onReducedChange);
    render();
    return function cleanup() { alive = false; if (raf) cancelAnimationFrame(raf); reduced.removeEventListener?.('change', onReducedChange); root.replaceChildren(); root.classList.remove('ng-mount'); };
  }
  window.NightGallery = { mount };
  if (document.currentScript && document.getElementById('galleryApp')) mount(document.getElementById('galleryApp'), { seed: 2407, townHref: './town.html' });
}());
