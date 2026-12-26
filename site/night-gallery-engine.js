(function () {
  'use strict';

  const CHAPTERS = [
    { id: 'fleet', name: '潮汐船闸', subtitle: '送达与拥堵', color: '#69d9c2', fallback: { stars: 2, score: 70 } },
    { id: 'glide', name: '追光渡口', subtitle: '预测与确认', color: '#91bdff', fallback: { stars: 2, score: 72 } },
    { id: 'fair', name: '星愿灯市', subtitle: '心愿与灯油', color: '#ffd779', fallback: { stars: 3, score: 100 } }
  ];
  const ROUTES = [
    { id: 'continue', name: '继续夜航', note: '沿现有航图进入下一段夜色', color: 'mint' },
    { id: 'checkpoint', name: '回到恢复点', note: '带着事故记录回到可解释的位置', color: 'amber' },
    { id: 'archive', name: '归档后再开', note: '把这张航图作为下一次演练底稿', color: 'blue' }
  ];
  const DEFAULT_INCIDENTS = [
    { id: 'duplicate-lamp', title: '闸口重复灯号', chapter: 'fleet', status: '已收口', point: '闸口日志', detail: '按序号核对放行记录，避免补给重复扣除。', severity: '低' },
    { id: 'reef-shadow', title: '暗礁擦痕未归档', chapter: 'glide', status: '已收口', point: '预测缓存', detail: '把预测帧和确认帧并排复盘，保留延迟证据。', severity: '中' },
    { id: 'oil-drift', title: '灯油余量漂移', chapter: 'fair', status: '已收口', point: '灯市排程', detail: '逐张核对心愿票，保留灯区与场次的取舍。', severity: '低' }
  ];
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const numberOr = (value, fallback) => Number.isFinite(Number(value)) ? Number(value) : fallback;
  const stars = value => clamp(Math.round(numberOr(value, 0)), 0, 3);

  function normalizeChapters(input) {
    const source = input && typeof input === 'object' ? input : {};
    return CHAPTERS.map(definition => ({
      ...definition,
      stars: stars(source[definition.id]?.stars ?? definition.fallback.stars),
      score: clamp(Math.round(numberOr(source[definition.id]?.score, definition.fallback.score)), 0, 100)
    }));
  }
  function normalizeIncidents(input) {
    const source = Array.isArray(input) ? input : [];
    return DEFAULT_INCIDENTS.map((fallback, index) => {
      const value = source.find(item => item?.id === fallback.id) || source[index] || {};
      return { ...fallback, ...value, resolved: value.resolved !== false };
    });
  }
  function create(options) {
    const config = options || {};
    const chapters = normalizeChapters(config.results || config.previous);
    const incidents = normalizeIncidents(config.incidents);
    const metricDefaults = [
      { id: 'starlight', name: '星光完成率', value: Math.round(chapters.reduce((sum, item) => sum + item.stars, 0) / 9 * 100), unit: '%', note: '三关星级合计投影' },
      { id: 'stability', name: '航路稳定度', value: Math.round(chapters.reduce((sum, item) => sum + item.score, 0) / 3), unit: '%', note: '以三关得分的平均值表示' },
      { id: 'recovery', name: '事故收口率', value: Math.round(incidents.filter(item => item.resolved).length / incidents.length * 100), unit: '%', note: '恢复点是否已经被确认' },
      { id: 'rhythm', name: '夜航节奏', value: 77, unit: ' / 100', note: '合成的长期观察指标' }
    ];
    const state = {
      tab: 'map',
      chapter: 0,
      incident: 0,
      route: config.route || 'archive',
      records: Array.isArray(config.routeHistory) && config.routeHistory.length ? config.routeHistory.map(item => ({ ...item })) : [
        { route: config.route || 'archive', label: '归档后再开', at: '本轮终局', note: '三起事故已收口' }
      ],
      reruns: 0,
      message: '展厅已点亮。点击航点查看一关的收束记录。'
    };
    function report() {
      const totalStars = chapters.reduce((sum, chapter) => sum + chapter.stars, 0);
      const score = Math.round(chapters.reduce((sum, chapter) => sum + chapter.score, 0) / chapters.length);
      const resolved = incidents.filter(item => item.resolved).length;
      return { totalStars, score, resolved, stars: clamp(Math.round(totalStars / 3), 0, 3), stability: clamp(Math.round(score * .7 + resolved / incidents.length * 30), 0, 100) };
    }
    function snapshot() {
      return { seed: numberOr(config.seed, 1), chapters, incidents, metrics: metricDefaults, routes: ROUTES, state: { ...state, records: state.records.map(item => ({ ...item })) }, report: report() };
    }
    function selectTab(tab) {
      if (!['map', 'incidents', 'metrics'].includes(tab)) return snapshot();
      state.tab = tab;
      state.message = tab === 'map' ? '航图视图已打开。' : tab === 'incidents' ? '事故收口视图已打开。' : '长期指标视图已打开。';
      return snapshot();
    }
    function selectChapter(index) {
      state.chapter = clamp(Number(index), 0, chapters.length - 1);
      state.tab = 'map';
      state.message = `已定位「${chapters[state.chapter].name}」的展厅卡片。`;
      return snapshot();
    }
    function selectIncident(index) {
      state.incident = clamp(Number(index), 0, incidents.length - 1);
      state.tab = 'incidents';
      state.message = `已打开事故「${incidents[state.incident].title}」的收口记录。`;
      return snapshot();
    }
    function chooseRoute(id) {
      if (!ROUTES.some(route => route.id === id)) return snapshot();
      state.route = id;
      const route = ROUTES.find(item => item.id === id);
      state.message = `路线预览：${route.name}。确认后会写入展厅记录。`;
      return snapshot();
    }
    function recordRoute() {
      const route = ROUTES.find(item => item.id === state.route) || ROUTES[0];
      state.records.unshift({ route: route.id, label: route.name, at: `第 ${state.reruns + 1} 次展演`, note: route.note });
      state.message = `已记录「${route.name}」。展厅保留这次路线选择，方便下一次演练对照。`;
      return snapshot();
    }
    function rerun() {
      state.reruns += 1;
      state.tab = 'map';
      state.chapter = 0;
      state.incident = 0;
      state.route = 'checkpoint';
      state.message = `重新演练第 ${state.reruns} 次。事故收口状态保留，路线选择回到恢复点。`;
      return snapshot();
    }
    function backTown() {
      state.message = '准备回到小镇入口。展厅记录仍保留在当前页面。';
      return snapshot();
    }
    return { chapters, incidents, routes: ROUTES, get: snapshot, selectTab, selectChapter, selectIncident, chooseRoute, recordRoute, rerun, backTown };
  }
  window.NightGalleryEngine = { create, chapters: CHAPTERS, routes: ROUTES };
}());
