// 本机游玩记录。只存目录编号和选关序号，不收集个人资料、输入内容或时间戳。
(() => {
  'use strict';
  if (window.AmaoShelf) return;

  // 与 tools/build-lab.mjs 同序。难度和分钟数是首次体验的估计值。
  const catalog = new Map([
    ['campaign', '合服首战', '挑战', 8],
    ['balance', '职业平衡实验室', '进阶', 5],
    ['economy', '猫币经济模拟器', '入门', 3],
    ['growth', '冒险者成长之路', '入门', 3],
    ['festival', '节日活动策划室', '进阶', 5],
    ['combo', '连招训练场', '入门', 2],
    ['impact', '打击感实验室', '入门', 2],
    ['arena', '延迟竞技场', '进阶', 3],
    ['replay', '战斗回放侦探', '进阶', 5],
    ['crowd', '百怪同屏', '入门', 2],
    ['world', '无缝大世界', '入门', 3],
    ['merge', '合服搬家局', '入门', 3],
    ['tick', '战斗服过载夜', '挑战', 5],
    ['rescue', '掉线救援船', '进阶', 4],
    ['auction', '拍卖行最后一秒', '进阶', 4],
    ['mine', '迷雾矿洞', '挑战', 5],
    ['gate', '百人开服夜', '入门', 2],
    ['radio', '世界频道风暴', '进阶', 4],
    ['rail', '灰度发布列车', '进阶', 4],
    ['pantry', '缓存雪崩食堂', '进阶', 4],
    ['clock', '公会钟楼', '进阶', 4],
    ['snow', '雪原观测站', '入门', 3],
    ['expedition', '跨区组队远征', '入门', 3],
    ['tavern', '匹配酒馆', '入门', 3],
    ['dock', '副本调度港', '进阶', 4],
    ['raid', '跨服首领战', '挑战', 5],
    ['repair', '存档修复工坊', '进阶', 4],
    ['ferry', '跨服迁移大作战', '挑战', 6],
    ['season', '赛季结榜夜', '挑战', 6],
    ['market', '双人交易所', '进阶', 4],
    ['shift', '阿猫值班室', '入门', 3],
    ['circuit', '熔断值班台', '挑战', 5],
    ['queue', '消息队列守夜', '进阶', 4],
    ['predict', '输入预测工坊', '进阶', 4],
    ['stream', '场景流式加载站', '进阶', 4],
    ['quest', '任务链编排局', '进阶', 5],
    ['pacing', '节奏预算工坊', '进阶', 4],
    ['bus', '跨系统事件总线', '挑战', 5],
    ['bridge', '同步回放桥', '进阶', 4],
    ['release', '跨系统发布编排', '挑战', 6],
    ['dispatch', '小镇调度台', '进阶', 5],
    ['handoff', '跨服交接台', '挑战', 6],
    ['snapshot', '状态快照实验室', '进阶', 5],
    ['ruleset', '规则集发布台', '进阶', 5],
    ['checkpoint', '轮次检查点', '挑战', 5],
    ['incident', '事故回放台', '挑战', 5],
    ['interpolation', '插值观测台', '进阶', 4],
    ['metrics', '实验指标台', '进阶', 4],
    ['statebridge', '状态桥接台', '挑战', 5],
    ['contract', '事件契约台', '进阶', 4],
    ['longmetrics', '长期指标台', '进阶', 5],
    ['devicereplay', '跨设备回放台', '进阶', 4],
    ['crossincident', '跨关事故复盘台', '挑战', 6],
    ['migration', '进度迁移台', '挑战', 5],
    ['opsplanner', '夜航长期运营策划台', '进阶', 5],
    ['inputdiagnostics', '输入诊断台', '进阶', 4],
    ['eventmigration', '跨版本事件迁移台', '挑战', 5],
    ['servertimeline', '跨关事件时间轴', '挑战', 6],
    ['nightfinale', '夜航终局结算', '挑战', 6]
    ,['planreview', '夜航方案评审台', '进阶', 5]
    ,['versionedreplay', '跨版本输入回放台', '进阶', 5]
    ,['faultarchive', '多轮故障归档台', '挑战', 6]
    ,['compatmatrix', '事件流兼容性矩阵', '挑战', 5]
    ,['budgetaudit', '长期运营预算审计台', '进阶', 5]
    ,['rollbackrehearsal', '回滚重演诊断台', '挑战', 5]
    ,['releasefreeze', '发布冻结演练台', '挑战', 6]
    ,['capacityforecast', '容量规划台', '进阶', 5]
    ,['frameobserver', '帧观测器', '进阶', 4]
    ,['maintenancewindow', '维护窗口演练台', '挑战', 6]
    ,['releasequality', '发布质量台', '进阶', 5]
    ,['replayconsole', '回放观察台', '进阶', 5]
    ,['statecontract', '共享状态契约台', '挑战', 6]
    ,['releasebrief', '版本路线评审台', '进阶', 5]
    ,['authoritycompare', '权威对照台', '进阶', 5]
    ,['sessionlink', '跨作品会话联动台', '挑战', 6]
    ,['sessionrecovery', '公开会话恢复台', '挑战', 5]
    ,['dualtrackreplay', '双轨回放台', '挑战', 6]
    ,['demoacceptance', '公开演示验收台', '进阶', 5]
    ,['eventreconcile', '事件冲突仲裁台', '挑战', 6]
    ,['inputtimeline', '输入时间轴实验台', '挑战', 6]
    ,['nextrelease', '下一版本演练台', '进阶', 5]
    ,['migrationdrill', '跨服迁移恢复台', '挑战', 6]
    ,['predictionlab', '预测回滚实验台', '挑战', 6]
    ,['releasematrix', '多版本发布矩阵台', '进阶', 6]
    ,['releasecockpit', '发布驾驶舱', '挑战', 6]
    ,['renderaudit', '渲染一致性审计台', '挑战', 6]
    ,['checkpointlineage', '检查点谱系追踪台', '挑战', 6]
    ,['incidentchain', '事故链复盘台', '挑战', 6]
    ,['framebudget', '帧预算诊断台', '挑战', 6]
    ,['releasewarroom', '发布战情室', '挑战', 6]
    ,['recoverywindow', '恢复窗口压测台', '挑战', 6]
    ,['inputheat', '输入热力回放台', '挑战', 6]
    ,['changecommand', '变更指挥台', '进阶', 5]
    ,['faultinjection', '故障注入演练台', '挑战', 6]
    ,['gesturereplay', '触控手势回放台', '进阶', 5]
    ,['releasedecisiontree', '发布决策树', '挑战', 6]
  ].map(([id, title, difficulty, minutes]) => [id, Object.freeze({
    title, difficulty, minutes, href: './' + id + '.html' + (id === 'replay' ? '#client' : '')
  })]));

  const key = 'amao:shelf:v1';
  const clean = list => Array.isArray(list) ? [...new Set(list.filter(id => catalog.has(id)))] : [];
  const valid = (id, n) => Number.isInteger(n) && n > 0 && n <= routes.get(id)?.count;
  const front = (list, id) => [id, ...list.filter(other => other !== id)];
  const emit = () => window.dispatchEvent(new Event('amao:shelf-change'));
  let persistent = true;

  // 只通过游戏已有的选关入口恢复。保持游戏自有的本标签页存档和成绩逻辑。
  function menu(count, unit = '关', watch = 'title', opener = 'levels', choices = 'button[id^="level"]') {
    return { count, unit, watch, opener, choices };
  }
  const routes = new Map([
    ...['balance', 'economy', 'growth', 'festival', 'crowd'].map(id => [id, menu(3)]),
    ...['combo', 'impact', 'merge', 'tick', 'rescue', 'auction'].map(id => [id, menu(4)]),
    ['mine', menu(4, '班', 'title', 'levels', '#content > button')],
    ['radio', menu(4, '场', 'title', 'shows', '#content > button')],
    ['clock', menu(4, '班', 'title', 'chapters', '#content > button')],
    ['gate', menu(3, '夜', 'choose', 'choose', '#nights button[data-night]')],
    ['pantry', menu(4, '班', 'name', 'menu')],
    ['expedition', menu(4, '关', 'chapter')],
    ['dock', menu(4, '关', 'level')],
    ['tavern', menu(4, '夜', 'night', 'night', '#levels > button')],
    ['raid', menu(4, '战', 'round', 'choose', '#detail > button')],
    ['repair', menu(4, '单', 'title', 'cases', 'button[id^="case"]')],
    ['ferry', menu(4, '航', 'name', 'flights', 'button[id^="flight"]')],
    ['season', menu(4, '季', 'season', 'book', '#detail > button')],
    ['shift', menu(3, '单', 'paper', 'book', '#tickets button[data-index]')],
    ['rail', menu(3, '条线路', 'title', 'journeys', 'button[id^="run"]')],
    ['snow', menu(3, '条巡线', 'route', 'routes', 'button[id^="route"]')],
    ['replay', menu(7, '案', 'name', 'cases')],
    ['arena', {count: 3, watch: 'objective', unit: '题'}]
  ]);

  function read() {
    const empty = {version: 1, favorites: [], recent: [], levels: {}};
    let raw;
    try { raw = localStorage.getItem(key); }
    catch { persistent = false; return empty; }
    if (!raw) return empty;
    let value;
    try { value = JSON.parse(raw); }
    catch { return empty; }
    if (value?.version !== 1) {
      if (value?.version > 1) persistent = false;
      return empty;
    }
    empty.recent = clean(value.recent);
    empty.favorites = clean(value.favorites);
    for (const id of routes.keys()) {
      const n = value.levels?.[id];
      if (valid(id, n)) empty.levels[id] = n;
    }
    return empty;
  }

  let state = read();
  function update(change) {
    if (persistent) state = read();
    if (!change(state)) return;
    if (persistent) {
      try { localStorage.setItem(key, JSON.stringify(state)); }
      catch { persistent = false; }
    }
    emit();
  }
  function refresh() {
    if (!persistent) return;
    const previous = state;
    state = read();
    if (JSON.stringify(previous) !== JSON.stringify(state)) emit();
  }
  window.addEventListener('storage', e => { if (e.key === key || e.key === null) refresh(); });
  window.addEventListener('pageshow', e => { if (e.persisted) refresh(); });

  const isFavorite = id => state.favorites.includes(id);
  window.AmaoShelf = Object.freeze({
    info: id => catalog.get(id) || null,
    favorites: () => state.favorites.slice(),
    recent: () => state.recent.slice(),
    persistent: () => persistent,
    isFavorite,
    toggle(id) {
      if (!catalog.has(id)) return false;
      update(s => {
        s.favorites = isFavorite(id) ? s.favorites.filter(item => item !== id) : front(s.favorites, id);
        return true;
      });
      return isFavorite(id);
    },
    progress(id) {
      const n = state.levels[id];
      if (!valid(id, n)) return '';
      if (id === 'replay') return (n > 3 ? '服务端第 ' + (n - 3) : '客户端第 ' + n) + ' 案';
      return (id === 'arena' ? '纠正挑战' : '') + '第 ' + n + ' ' + routes.get(id).unit;
    },
    resume(id) {
      const info = catalog.get(id);
      if (!info) return './lab.html';
      const n = state.levels[id];
      if (!valid(id, n)) return info.href;
      return './' + id + '.html?shelf=resume' + (id === 'replay' && n <= 3 ? '#client' : '');
    }
  });

  // 小镇、预览框、夜班等嵌入页面不写入最近游玩。
  const id = location.pathname.match(/\/([a-z]+)\.html$/)?.[1];
  if (window !== window.top || !catalog.has(id)) return;
  update(s => {
    if (s.recent[0] === id) return false;
    s.recent = front(s.recent, id);
    return true;
  });
  const route = routes.get(id);
  if (!route) return;
  const byId = name => document.getElementById(name);
  const watch = byId(route.watch);
  if (!watch) return;

  function current() {
    const title = watch.textContent.trim();
    if (id === 'arena') return byId('drill').hidden ? 0 : Number(byId('lesson').value) + 1;
    if (id === 'shift') {
      const number = watch.querySelector('.eyebrow')?.firstChild?.textContent.match(/#(\d+)/)?.[1];
      return Number(number) || window.Shift.tickets.findIndex(t => t.title === byId('title').textContent) + 1;
    }
    if (id === 'rail') return window.Rail.runs.findIndex(r => r.name === title) + 1;
    if (id === 'snow') return window.Snow.routes.findIndex(r => r.name === title) + 1;
    const marker = title.match(/^(?:第\s*)?(\d+|[一二三四])/u)?.[1];
    const n = Number(marker) || '一二三四'.indexOf(marker) + 1;
    if (id === 'replay' && n && byId('serverMode').getAttribute('aria-pressed') === 'true') return n + 3;
    return n;
  }

  function restore(n) {
    if (!valid(id, n) || current() === n || document.querySelector('dialog[open]')) return;
    if (id === 'arena') {
      byId('lab').click();
      const lesson = byId('lesson');
      lesson.value = String(n - 1);
      lesson.dispatchEvent(new Event('change'));
      return;
    }
    let {choices, count} = route;
    if (id === 'replay') {
      const client = byId('clientMode').getAttribute('aria-pressed') === 'true';
      if (client !== (n <= 3)) return;
      choices = client ? 'button[id^="tape"]' : 'button[id^="case"]';
      count = client ? 3 : 4;
      if (!client) n -= 3;
    }
    const opener = byId(route.opener);
    if (!opener || opener.disabled || opener.hidden) return;
    opener.click();
    const dialog = document.querySelector('dialog[open]');
    if (!dialog) return;
    const buttons = dialog.querySelectorAll(choices);
    if (buttons.length === count && !buttons[n - 1]?.disabled) buttons[n - 1]?.click();
    if (dialog.open) dialog.close();
  }

  function record() {
    const n = current();
    // 竞技场的自录回放和飞艇的自由挑战需要额外的操作记录，不能误回到旧题目。
    const noRoute = (id === 'arena' && (n === 0 || n === 4)) ||
      (id === 'ferry' && watch.textContent.startsWith('自由挑战'));
    if (noRoute ? !state.levels[id] : !valid(id, n) || n === state.levels[id]) return;
    update(s => {
      if (noRoute) delete s.levels[id];
      else s.levels[id] = n;
      return true;
    });
  }
  function attach() {
    if (new URLSearchParams(location.search).get('shelf') === 'resume') restore(state.levels[id]);
    // 监视标题，覆盖手动选关和游戏内“下一关”，不记录逐帧操作。
    const observer = new MutationObserver(record);
    observer.observe(watch, {childList: true, subtree: true, characterData: true});
    if (id === 'arena') observer.observe(byId('drill'), {attributes: true, attributeFilter: ['hidden']});
    if (!state.levels[id]) record();
    // 普通入口只浏览不覆盖旧关卡。开始操作或明确重选本关时采用当前画面。
    else if (current() !== state.levels[id]) {
      main.addEventListener('click', record, {once: true});
      if (id === 'merge' || id === 'rescue') {
        document.addEventListener('click', event => {
          if (event.target.closest('dialog button[id^="level"]')) record();
        });
      }
    }
  }
  // 部分游戏待场景资源就绪才开放选关。仅在首次显示时尝试一次。
  const main = document.querySelector('main');
  if (main?.hidden) {
    const ready = new MutationObserver(() => {
      if (main.hidden) return;
      ready.disconnect();
      attach();
    });
    ready.observe(main, {attributes: true, attributeFilter: ['hidden']});
  } else attach();
})();
