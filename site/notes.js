// 目录页：把 vault-graph.js 里的节点铺成一张能搜、能筛的清单。
// 数据只有一个来源 —— 就是第二屏那张网用的同一份 JSON。
(function () {
  var G = window.VAULT_GRAPH;
  var list = document.getElementById('list');
  var dang = document.getElementById('dang');
  var iso = document.getElementById('iso');
  var chips = document.getElementById('chips');
  var q = document.getElementById('q');
  var count = document.getElementById('count');
  var empty = document.getElementById('empty');
  var stamp = document.getElementById('stamp');
  if (!G || !list) return;

  var CLUSTER_VAR = {
    '00-收件箱': '--sand',
    '10-原始资料': '--clay',
    '20-事务': '--copper',
    '30-知识': '--sage',
    '40-产出': '--bone',
    '50-日志': '--steel',
    '90-系统': '--plum',
    '根': '--sage',
  };
  var ORDER = ['00-收件箱', '10-原始资料', '20-事务', '30-知识', '40-产出', '50-日志', '90-系统', '根'];

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function colorOf(id) {
    return 'var(' + (CLUSTER_VAR[id] || '--bone') + ')';
  }
  function orderOf(cluster) {
    var i = ORDER.indexOf(cluster);
    return i < 0 ? ORDER.length : i;
  }

  // 只列对外可见的页；frontmatter 里 public: false 的（钱 / 求职 / 简历 / 日报）不进目录
  var rows = G.nodes.filter(function (n) { return n.pub; }).sort(function (a, b) {
    var d = orderOf(a.cluster) - orderOf(b.cluster);
    if (d) return d;
    var deg = (b.in + b.out) - (a.in + a.out);
    if (deg) return deg;
    return a.title.localeCompare(b.title, 'zh');
  });

  /* ---------- 主清单 ---------- */
  var active = '*';
  var frag = document.createDocumentFragment();
  rows.forEach(function (n) {
    var li = document.createElement('li');
    li.dataset.id = String(n.id);
    li.dataset.cluster = n.cluster;
    li.dataset.key = (n.title + ' ' + n.cluster + ' ' + (n.type || '') + ' ' + (n.rel || '')).toLowerCase();
    li.innerHTML =
      '<div class="row">' +
        '<span class="dot" style="--c:' + colorOf(n.cluster) + '"></span>' +
        '<span class="t">' + esc(n.title) + '</span>' +
        '<span class="m">' + esc(n.type || n.cluster) + ' · 出 <em>' + n.out + '</em> / 入 <em>' + n.in + '</em></span>' +
      '</div>';
    frag.appendChild(li);
  });
  list.appendChild(frag);

  /* ---------- 筛选片 ---------- */
  var byCluster = {};
  G.nodes.forEach(function (n) { byCluster[n.cluster] = (byCluster[n.cluster] || 0) + 1; });

  function addChip(id, label, total, color) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.dataset.id = id;
    b.setAttribute('aria-pressed', id === active ? 'true' : 'false');
    b.innerHTML = (color ? '<i style="--c:' + color + '"></i>' : '') +
      esc(label) + ' <b>' + total + '</b>';
    b.addEventListener('click', function () {
      active = id;
      Array.prototype.forEach.call(chips.children, function (c) {
        c.setAttribute('aria-pressed', c.dataset.id === active ? 'true' : 'false');
      });
      apply();
    });
    chips.appendChild(b);
  }

  var totalPages = G.stats.publicPages || rows.length;
  addChip('*', '全部', totalPages, null);
  ORDER.forEach(function (name) {
    if (!byCluster[name]) return;
    addChip(name, name.replace(/^\d+-/, ''), byCluster[name], colorOf(name));
  });

  /* ---------- 过滤 ---------- */
  function apply() {
    var terms = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    var shown = 0;
    var kids = list.children;
    for (var i = 0; i < kids.length; i++) {
      var li = kids[i];
      var okCluster = active === '*' || li.dataset.cluster === active;
      var okTerm = true;
      for (var k = 0; k < terms.length; k++) {
        if (li.dataset.key.indexOf(terms[k]) === -1) { okTerm = false; break; }
      }
      var show = okCluster && okTerm;
      li.hidden = !show;
      if (show) shown++;
    }
    empty.hidden = shown > 0;
    count.textContent = shown === totalPages
      ? '公开 ' + totalPages + ' / 共 ' + G.stats.pages + ' 页 · ' + G.stats.links + ' 条链 · 目录里 ' + dangling.length + ' 条指向不存在的页'
      : '筛出 ' + shown + ' / ' + totalPages + ' 页';
  }

  q.addEventListener('input', apply);
  q.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { q.value = ''; apply(); q.blur(); }
  });
  document.addEventListener('keydown', function (e) {
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    if (e.key === '/' && !typing) { e.preventDefault(); q.focus(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); q.focus(); }
  });

  /* ---------- 欠着的链 ---------- */
  var dangling = (G.danglingLinks || []).filter(function (d) { return G.nodes[d.s] && G.nodes[d.s].pub; }).slice().sort(function (a, b) {
    var na = G.nodes[a.s], nb = G.nodes[b.s];
    var d = orderOf(na ? na.cluster : '') - orderOf(nb ? nb.cluster : '');
    if (d) return d;
    return String(a.target).localeCompare(String(b.target), 'zh');
  });
  var dfrag = document.createDocumentFragment();
  dangling.forEach(function (d) {
    var src = G.nodes[d.s];
    var li = document.createElement('li');
    li.innerHTML =
      '<div class="row">' +
        '<span class="dot" style="--c:' + colorOf(src ? src.cluster : '') + '"></span>' +
        '<span class="t">' + esc(src ? src.title : '?') + ' → [[' + esc(d.target) + ']]</span>' +
        '<span class="m">' + esc(src ? src.cluster : '') + '</span>' +
      '</div>';
    dfrag.appendChild(li);
  });
  dang.appendChild(dfrag);

  /* ---------- 孤岛 ---------- */
  var lonely = G.nodes.filter(function (n) { return n.out + n.in === 0; })
    .sort(function (a, b) { return orderOf(a.cluster) - orderOf(b.cluster); });
  var ifrag = document.createDocumentFragment();
  lonely.forEach(function (n) {
    var li = document.createElement('li');
    li.innerHTML =
      '<div class="row">' +
        '<span class="dot" style="--c:' + colorOf(n.cluster) + '"></span>' +
        '<span class="t">' + esc(n.title) + '</span>' +
        '<span class="m">' + esc(n.cluster) + '</span>' +
      '</div>';
    ifrag.appendChild(li);
  });
  iso.appendChild(ifrag);
  if (!lonely.length) iso.innerHTML = '<li><div class="row"><span class="t">没有孤岛。</span></div></li>';

  // 数据新鲜度：扫描时刻 vs 库里最后一页的改动时刻。
  // 页面上写着「真数据」，那就得能看出它是不是已经旧了。
  function fmtTime(iso) {
    var d = new Date(iso);
    if (!iso || isNaN(d.getTime())) return '';
    var p = function (n) { return n < 10 ? '0' + n : String(n); };
    return p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  var stale = !!(G.vaultLatest && G.exportedAt && G.vaultLatest > G.exportedAt);
  stamp.textContent = '目录 · 公开 ' + totalPages + ' 页 · 数据 ' + fmtTime(G.exportedAt || G.generatedAt) +
    (stale ? ' · 库里有更新的内容（npm run refresh）' : '');
  if (stale) stamp.classList.add('is-stale');

  /* ---------- 从图谱点进来的：定位并高亮那一行 ---------- */
  var hitTimer = 0;
  function focusHash() {
    var m = /^#(\d+)$/.exec(location.hash || '');
    if (!m) return;
    var li = list.querySelector('li[data-id="' + m[1] + '"]');
    if (!li) return;
    if (active !== '*' || q.value) { active = '*'; q.value = ''; apply();
      Array.prototype.forEach.call(chips.children, function (c) {
        c.setAttribute('aria-pressed', c.dataset.id === active ? 'true' : 'false');
      });
    }
    li.scrollIntoView({ block: 'center' });
    var row = li.querySelector('.row');
    row.classList.add('is-hit');
    clearTimeout(hitTimer);
    hitTimer = setTimeout(function () { row.classList.remove('is-hit'); }, 2600);
  }
  window.addEventListener('hashchange', focusHash);

  // 从站里按 Ctrl+K 过来：hash 是 #focus 而不是 #<数字>，直接把焦点给搜索框
  function focusFromLanding() {
    if (location.hash !== '#focus') return;
    q.focus();
    q.scrollIntoView({ block: 'center' });
  }

  apply();
  if (location.hash) focusHash();
  focusFromLanding();
  window.addEventListener('hashchange', focusFromLanding);
})();
