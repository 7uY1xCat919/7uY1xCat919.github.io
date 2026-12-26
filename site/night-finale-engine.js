(function () {
  'use strict';

  const CHAPTER_DEFS = [
    {
      id: 'fleet',
      label: '潮汐船闸',
      eyebrow: '01 · TIDE GATE',
      color: '#61d5c4',
      default: { stars: 2, score: 70 },
      good: '送达灯船，控制闸口拥堵',
      fail: '急潮时放行节奏偏快，闸口留下重复灯号。',
      recovery: '闸口日志'
    },
    {
      id: 'glide',
      label: '追光渡口',
      eyebrow: '02 · MOON FERRY',
      color: '#8cb9ff',
      default: { stars: 2, score: 72 },
      good: '避开暗礁，保持预测与确认一致',
      fail: '换道确认晚了一拍，预测缓存和实际航迹出现擦痕。',
      recovery: '预测缓存'
    },
    {
      id: 'fair',
      label: '星愿灯市',
      eyebrow: '03 · STAR FAIR',
      color: '#f2c16f',
      default: { stars: 3, score: 100 },
      good: '接住四张心愿票，灯油刚好用尽',
      fail: '灯油分配留下余量，部分猫居民的场次没有对齐。',
      recovery: '灯市排程'
    }
  ];

  const ROUTES = [
    { id: 'continue', label: '继续夜航', note: '保留现有星图，直接进入下一段夜色。', minResolved: 2, tone: 'mint' },
    { id: 'checkpoint', label: '回到恢复点', note: '先沿已确认的恢复点复盘，再重新出发。', minResolved: 0, tone: 'amber' },
    { id: 'archive', label: '归档后再开', note: '三起跨关事故全部收口后，生成一张干净的航行底稿。', minResolved: 3, tone: 'blue' }
  ];

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const positiveSeed = value => {
    const number = Number(value);
    return Number.isFinite(number) && number > 0 ? Math.floor(number) : 1;
  };
  const numberOr = (value, fallback) => Number.isFinite(Number(value)) ? Number(value) : fallback;
  const starsText = value => '★'.repeat(value) + '☆'.repeat(3 - value);

  function normalizeResult(value, fallback) {
    const source = value && typeof value === 'object' ? value : {};
    return {
      stars: clamp(Math.round(numberOr(source.stars, fallback.stars)), 0, 3),
      score: clamp(Math.round(numberOr(source.score, fallback.score)), 0, 100),
      status: source.status || '',
      reason: source.reason || ''
    };
  }

  function create(options) {
    const config = options || {};
    const seed = positiveSeed(config.seed);
    const incoming = config.results || config.previous || {};
    const chapters = CHAPTER_DEFS.map(definition => ({
      ...definition,
      result: normalizeResult(incoming[definition.id], definition.default)
    }));
    const rhythm = (seed * 17 + 11) % 7;
    const incidents = [
      {
        id: 'duplicate-lamp',
        chapter: 'fleet',
        title: '闸口重复灯号',
        severity: chapters[0].result.stars < 3 ? '高' : '低',
        cause: chapters[0].result.reason || chapters[0].fail,
        recovery: chapters[0].recovery,
        impact: '可能让上游补给被重复扣除',
        options: [
          { id: 'gate-log', label: '闸口日志', note: '按序号核对放行记录', good: true },
          { id: 'supply-ledger', label: '补给账本', note: '只能看到结果，找不到重复来源', good: false }
        ]
      },
      {
        id: 'reef-shadow',
        chapter: 'glide',
        title: '暗礁擦痕未归档',
        severity: chapters[1].result.score < 80 ? '中' : '低',
        cause: chapters[1].result.reason || chapters[1].fail,
        recovery: chapters[1].recovery,
        impact: '下一次换道可能沿用旧预测',
        options: [
          { id: 'prediction-cache', label: '预测缓存', note: '把预测帧和确认帧并排复盘', good: true },
          { id: 'reef-map', label: '暗礁地图', note: '只记录位置，不能解释延迟', good: false }
        ]
      },
      {
        id: 'oil-drift',
        chapter: 'fair',
        title: '灯油余量漂移',
        severity: chapters[2].result.stars < 3 ? '中' : '低',
        cause: chapters[2].result.reason || chapters[2].fail,
        recovery: chapters[2].recovery,
        impact: '猫居民的场次反馈会被旧排程遮住',
        options: [
          { id: 'fair-plan', label: '灯市排程', note: '逐张心愿票核对灯区和场次', good: true },
          { id: 'oil-counter', label: '灯油计数器', note: '只有总量，无法回看取舍', good: false }
        ]
      }
    ];
    const state = {
      selectedChapter: 0,
      selectedIncident: 0,
      choices: {},
      resolved: [],
      route: '',
      phase: 'review',
      resetCount: 0,
      finished: false,
      notice: '先看三关星图，再沿事故恢复点向下一段路线。'
    };

    function summary() {
      const totalStars = chapters.reduce((sum, chapter) => sum + chapter.result.stars, 0);
      const score = Math.round(chapters.reduce((sum, chapter) => sum + chapter.result.score, 0) / chapters.length);
      const resolved = state.resolved.length;
      const unresolved = incidents.length - resolved;
      const stability = clamp(Math.round(score * .62 + (totalStars / 9) * 38 - unresolved * 4), 0, 100);
      return { totalStars, score, resolved, unresolved, stability, stars: clamp(Math.round(totalStars / 3), 0, 3), starsText: starsText(clamp(Math.round(totalStars / 3), 0, 3)) };
    }
    function snapshot() {
      const selectedIncident = incidents[state.selectedIncident];
      return {
        seed,
        chapters,
        incidents,
        metrics: metrics(),
        routes: ROUTES,
        state: {
          selectedChapter: state.selectedChapter,
          selectedIncident: state.selectedIncident,
          choices: { ...state.choices },
          resolved: [...state.resolved],
          route: state.route,
          phase: state.phase,
          resetCount: state.resetCount,
          finished: state.finished,
          notice: state.notice,
          selectedIncidentId: selectedIncident?.id || ''
        },
        summary: summary()
      };
    }
    function metrics() {
      const report = summary();
      const retryLoad = chapters.reduce((sum, chapter) => sum + (chapter.result.stars < 3 ? 1 : 0), 0);
      return [
        { id: 'starlight', label: '星光完成率', value: Math.round(report.totalStars / 9 * 100), unit: '%', note: '三关星级的合计投影' },
        { id: 'stability', label: '航路稳定度', value: report.stability, unit: '%', note: `${report.resolved}/3 起跨关事故已收口` },
        { id: 'retry', label: '重试负担', value: retryLoad, unit: ' 关', note: retryLoad ? '仍有一关值得回放' : '三关都已稳定' },
        { id: 'rhythm', label: '夜航节奏', value: 70 + rhythm, unit: ' / 100', note: '根据本次演练种子生成的合成指标' }
      ];
    }
    function selectChapter(index) {
      state.selectedChapter = clamp(Number(index), 0, chapters.length - 1);
      state.notice = `已打开「${chapters[state.selectedChapter].label}」的结算卡。`;
      return snapshot();
    }
    function selectIncident(index) {
      state.selectedIncident = clamp(Number(index), 0, incidents.length - 1);
      state.notice = `已定位事故「${incidents[state.selectedIncident].title}」。请选择恢复点。`;
      return snapshot();
    }
    function chooseRecovery(choiceId) {
      const incident = incidents[state.selectedIncident];
      if (!incident) return snapshot();
      state.choices[incident.id] = choiceId;
      const option = incident.options.find(item => item.id === choiceId);
      state.notice = option ? `恢复点预览：${option.label}。确认后才会写入本次演练。` : '恢复点不存在，请重新选择。';
      return snapshot();
    }
    function resolveIncident() {
      const incident = incidents[state.selectedIncident];
      const choice = incident && incident.options.find(item => item.id === state.choices[incident.id]);
      if (!incident || !choice) {
        state.notice = '先选择一个恢复点，再确认恢复。';
        return { ok: false, snapshot: snapshot() };
      }
      if (!choice.good) {
        state.notice = `${choice.label}只能保留结果，无法解释事故来源。换到${incident.recovery}再确认。`;
        return { ok: false, snapshot: snapshot() };
      }
      if (!state.resolved.includes(incident.id)) state.resolved.push(incident.id);
      state.notice = `事故「${incident.title}」已回到${incident.recovery}，可以继续看下一条。`;
      return { ok: true, snapshot: snapshot() };
    }
    function chooseRoute(routeId) {
      if (!ROUTES.some(route => route.id === routeId)) return snapshot();
      state.route = routeId;
      const route = ROUTES.find(item => item.id === routeId);
      state.notice = `下一步预览：${route.label}。${route.note}`;
      return snapshot();
    }
    function settleRoute() {
      const route = ROUTES.find(item => item.id === state.route);
      const report = summary();
      if (!route) {
        state.notice = '先选择一条下一步路线。';
        return { ok: false, snapshot: snapshot() };
      }
      if (report.resolved < route.minResolved) {
        state.notice = `「${route.label}」需要先收口 ${route.minResolved} 起事故，目前只有 ${report.resolved} 起。`;
        return { ok: false, snapshot: snapshot() };
      }
      state.phase = 'settled';
      state.notice = `路线已确认：${route.label}。这张终局结算台可以带回小镇。`;
      return { ok: true, result: { stars: report.stars, score: report.stability, route: route.id, resolved: report.resolved }, snapshot: snapshot() };
    }
    function reset() {
      state.selectedChapter = 0;
      state.selectedIncident = 0;
      state.choices = {};
      state.resolved = [];
      state.route = '';
      state.phase = 'review';
      state.resetCount += 1;
      state.finished = false;
      state.notice = `演练已重置第 ${state.resetCount} 次。三关结果保留，事故恢复点重新选择。`;
      return snapshot();
    }
    return { chapters, incidents, routes: ROUTES, get: snapshot, selectChapter, selectIncident, chooseRecovery, resolveIncident, chooseRoute, settleRoute, reset, metrics };
  }

  window.NightFinaleEngine = { create, chapters: CHAPTER_DEFS, routes: ROUTES };
}());
