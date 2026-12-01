/* 时间轴：把 88 页按诞生日分列。
   数据只读 scroll/data/vault-graph.js —— file:// 下 fetch JSON 会被 CORS 挡。 */
(function () {
  'use strict';

  var G = window.VAULT_GRAPH;
  if (!G || !G.nodes) return;

  var CLUSTER_VAR = {
    '00-收件箱': '--sand',
    '10-原始资料': '--clay',
    '20-事务': '--copper',
    '30-知识': '--sage',
    '40-产出': '--bone',
    '50-日志': '--steel',
    '90-系统': '--plum',
    '根': '--bone'
  };

  var NODES = G.nodes;
  var STAMP = (G.generatedAt || '').slice(0, 10);

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function colorOf(cluster) {
    return 'var(' + (CLUSTER_VAR[cluster] || '--bone') + ')';
  }
  function deg(n) {
    return (n.out || 0) + (n.in || 0);
  }

  // 度数 → 半径：5px 起，22 度以上封顶 12px
  function radiusOf(n) {
    var d = Math.min(deg(n), 22) / 22;
    return (5 + d * 7).toFixed(2);
  }

  if (STAMP) document.getElementById('stamp').textContent = STAMP;

  /* ---------- 图例 ---------- */
  var legend = document.getElementById('legend');
  (G.clusters || []).forEach(function (c) {
    if (!c.count) return;
    var s = document.createElement('span');
    s.innerHTML = '<i style="--c:' + colorOf(c.name) + '"></i>' + esc(c.name) + ' ' + c.count;
    legend.appendChild(s);
  });

  /* ---------- 按日分列 ---------- */
  var byDay = Object.create(null);
  NODES.forEach(function (n) {
    var key = n.d || '未标注';
    (byDay[key] = byDay[key] || []).push(n);
  });

  var dates = Object.keys(byDay).filter(function (k) { return k !== '未标注'; }).sort();
  if (byDay['未标注']) dates.push('未标注');

  var days = document.getElementById('days');
  dates.forEach(function (day) {
    var list = byDay[day].slice().sort(function (a, b) { return deg(b) - deg(a); });
    var li = document.createElement('li');

    var head = '<span class="day__d">' + esc(day === '未标注' ? '—' : day.slice(5)) + '</span>' +
      '<span class="day__n">' + (day === '未标注' ? '没有日期' : list.length + ' 页') + '</span>';

    // 不对外公开的页画成空心点：还在时间轴上，但点不进去、不给标题
    var dots = list.map(function (n) {
      var r = radiusOf(n) + 'px';
      if (!n.pub) {
        return '<li><span class="dot dot--hidden" style="--r:' + r + '"' +
          ' aria-label="未公开的一页"></span></li>';
      }
      var label = n.title + '，' + n.cluster + '，被链 ' + deg(n) + ' 次';
      return '<li data-t="' + esc(n.title) + '">' +
        '<a class="dot" href="./notes.html#' + n.id + '"' +
        ' style="--c:' + colorOf(n.cluster) + ';--r:' + r + '"' +
        ' aria-label="' + esc(label) + '"></a></li>';
    }).join('');

    li.innerHTML = head + '<ul class="dots">' + dots + '</ul>';
    days.appendChild(li);
  });

  /* ---------- 榜单 ---------- */
  function ranks(target, list, meta) {
    var ol = document.getElementById(target);
    list.forEach(function (n) {
      var li = document.createElement('li');
      li.innerHTML = '<a href="./notes.html#' + n.id + '">' + esc(n.title) + '</a>' +
        '<em>' + meta(n) + '</em>';
      ol.appendChild(li);
    });
  }

  ranks('peaks', NODES.slice().sort(function (a, b) {
    return deg(b) - deg(a) || (b.in || 0) - (a.in || 0);
  }).slice(0, 5), function (n) {
    return '入 ' + n.in + ' / 出 ' + n.out;
  });

  ranks('recent', NODES.filter(function (n) { return n.u; }).sort(function (a, b) {
    return a.u < b.u ? 1 : a.u > b.u ? -1 : 0;
  }).slice(0, 5), function (n) {
    return n.u + (n.u !== n.d ? ' · 生于 ' + (n.d || '—') : ' · 同日');
  });

  /* ---------- 尾巴：四个真数字 ---------- */
  var dated = NODES.filter(function (n) { return n.d; });
  var busiest = dates.filter(function (d) { return d !== '未标注'; })[0];
  dates.forEach(function (d) {
    if (d === '未标注') return;
    if (byDay[d].length > byDay[busiest].length) busiest = d;
  });
  var sameDay = dated.filter(function (n) { return n.u && n.u === n.d; }).length;
  var pct = dated.length ? Math.round((byDay[busiest].length / dated.length) * 100) : 0;

  document.getElementById('tail').innerHTML =
    esc(NODES.length + ' 页聚在 ' + dates.filter(function (d) { return d !== '未标注'; }).length + ' 天里；') +
    '<b>' + esc(busiest + ' 一天写了 ' + byDay[busiest].length + ' 页') + '</b>，占 ' + pct + '%。' +
    '对外公开 ' + (G.stats.publicPages || 0) + ' 页，其余 ' + ((G.stats.pages || 0) - (G.stats.publicPages || 0)) + ' 页是空心点。' +
    '有 ' + sameDay + ' 页从写下那天起没再改过，' +
    (NODES.length - dated.length) + ' 页连日期都还没有。';
})();
