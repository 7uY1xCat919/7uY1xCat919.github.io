/* ============================================================
   双链生长 · VaultGraph.mount(shell, opts)

   原来写在 scroll/main.js 里，只认 document。为了能挂到站点的一个
   <section>（shadow root）里，改成 mount(shell)：
   shell 可以是 document、ShadowRoot 或任意 Element，内部所有查找
   都走 shell.querySelector('#id')。

   数据：window.VAULT_GRAPH（由 tools/export-vault-graph.mjs 生成）
   做法：零依赖。不用 GSAP，不用 ScrollTrigger。
   滚动怎么驱动：不监听 scroll 事件，改成 rAF 里读一次 scrollY 算目标
   进度，再向后插值逼近；离屏时调用 pause() 直接停掉循环。
   ============================================================ */

(function () {
  'use strict';

  var ns = (window.VaultGraph = window.VaultGraph || {});

  ns.mount = function (shell, opts) {
    opts = opts || {};
    if (!shell) shell = document;

    var G = opts.data || window.VAULT_GRAPH;
    if (!G) return null;

    var q = function (sel) { return shell.querySelector(sel); };

    var stage = q('#stage');
    var track = q('#track');
    var canvas = q('#graph');
    if (!stage || !track || !canvas) return null;

    var hudP = q('#hud-p');
    var hudMs = q('#hud-ms');
    var hudLinks = q('#hud-links');
    var beats = Array.prototype.slice.call(shell.querySelectorAll('.beat'));
    var coda = q('#coda');
    var hint = q('#scrollhint');
    var stageHint = q('#stage-hint');
    var live = q('#live');

    /* ---------- 文案里的数字：只有一个来源 ----------
       模板里写死的 86 / 361 / 25 / 7 只是兜底 —— 库每天都在长，
       让作者记得回来手改是不现实的。凡是带 data-stat 的元素，
       一律用此刻的图数据覆盖。工具链只管重生成 vault-graph.json。 */
    function stat(key) {
      var s = G.stats || {};
      var out = 0;
      if (key === 'pages') out = s.pages;
      else if (key === 'links') out = s.links;
      else if (key === 'dangling') out = s.dangling;
      else if (key === 'isolated') out = s.isolated;
      else if (key === 'hubOut') out = G.hub ? G.hub.out : 0;
      else if (key === 'root') {
        (G.clusters || []).forEach(function (c) { if (c.name === '根') out = c.count; });
      } else if (key === 'logOut') {
        (G.nodes || []).forEach(function (n) { if (n.title === '操作日志') out = n.out; });
      }
      return out || 0;
    }

    function fillStats() {
      var list = shell.querySelectorAll('[data-stat]');
      for (var i = 0; i < list.length; i += 1) {
        var v = stat(list[i].getAttribute('data-stat'));
        if (v) list[i].textContent = String(v);
      }
    }

    fillStats();

    var TAU = Math.PI * 2;
    var ctx = canvas.getContext('2d', { alpha: true, desynchronized: true });
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------- 节奏：所有动画只由这一个进度值决定 ---------- */
    var PH = {
      layout: [0.13, 0.46],
      edges: [0.36, 0.80],
      hub: [0.74, 0.92],
      coda: [0.87, 0.97],
    };
    var BEAT_AT = [0, 0.22, 0.48, 0.76];
    var CODA_AT = 0.87;

    var DPR = Math.min(window.devicePixelRatio || 1, 2);
    var W = 0;
    var H = 0;

    var clusters = [];
    var palette = [];
    var nodes = [];
    var edges = [];
    var stubs = [];
    var hubId = -1;

    var CLUSTER_VAR = {
      '00-收件箱': '--sand',
      '20-事务': '--copper',
      '30-知识': '--sage',
      '40-产出': '--bone',
      '50-日志': '--steel',
      '90-系统': '--plum',
      '10-原始资料': '--clay',
      '根': '--sage',
    };

    /* ---------- 工具 ---------- */
    function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
    function easeOut(p) { return 1 - Math.pow(1 - p, 3); }
    function phase(p, range) { return clamp((p - range[0]) / (range[1] - range[0]), 0, 1); }

    function rnd(seed) {
      var x = Math.sin(seed * 12.9898) * 43758.5453;
      return x - Math.floor(x);
    }

    function cssVar(name) {
      return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    }

    var fontStack = '';
    function cssFontStack() {
      if (!fontStack) fontStack = cssVar('--font-sans') || 'sans-serif';
      return fontStack;
    }

    /* ---------- 布局 ---------- */
    function layout() {
      var rect = stage.getBoundingClientRect();
      W = Math.round(rect.width);
      H = Math.round(rect.height);
      canvas.width = Math.round(W * DPR);
      canvas.height = Math.round(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

      var isNarrow = W < 860;
      var cx = isNarrow ? W * 0.5 : W * 0.60;
      var cy = isNarrow ? H * 0.40 : H * 0.44;
      var rx = isNarrow ? Math.min(W * 0.34, 210) : Math.min(W * 0.29, 460);
      var ry = isNarrow ? Math.min(H * 0.21, 200) : Math.min(H * 0.31, 380);

      var ring = G.clusters.filter(function (c) { return c.name !== '根'; });
      var hasRoot = G.clusters.some(function (c) { return c.name === '根'; });
      var ringCount = ring.length + (hasRoot ? 1 : 0);

      clusters = G.clusters.map(function (c, i) {
        var idx = ring.indexOf(c);
        var isRoot = c.name === '根';
        var ang = -Math.PI / 2 + (isRoot ? ring.length : idx) * (TAU / ringCount);
        var spread = isNarrow ? Math.min(W, H * 0.5) * 0.10 : Math.min(W, H) * 0.075;
        return {
          name: c.name,
          count: c.count,
          x: isRoot ? cx : cx + Math.cos(ang) * rx,
          y: isRoot ? cy : cy + Math.sin(ang) * ry,
          cr: spread * (0.85 + 0.3 * rnd(i + 3)),
          color: cssVar(CLUSTER_VAR[c.name] || '--bone'),
        };
      });

      var byName = {};
      clusters.forEach(function (c) { byName[c.name] = c; });

      palette = [];
      clusters.forEach(function (c) {
        if (palette.indexOf(c.color) === -1) palette.push(c.color);
      });

      nodes = G.nodes.map(function (n) {
        var cl = byName[n.cluster] || clusters[0];
        var a = rnd(n.id * 1.7 + 1) * TAU;
        var d = Math.sqrt(rnd(n.id * 3.1 + 7)) * cl.cr;
        var deg = n.in + n.out;
        return {
          x: 0, y: 0,
          tx: cl.x + Math.cos(a) * d,
          ty: cl.y + Math.sin(a) * d,
          sx: cx + (rnd(n.id * 5.3) - 0.5) * 84,
          sy: cy + (rnd(n.id * 7.9) - 0.5) * 84,
          r: 1.55 + Math.sqrt(deg) * 0.62,
          color: cl.color,
          deg: deg,
          // 布局节点要带上可见性，绘制与命中测试都靠它
          pub: n.pub !== false,
        };
      });

      edges = G.links.map(function (e, i) {
        return { s: e.s, t: e.t, order: rnd(i * 2.3 + 5.5) };
      }).sort(function (a, b) { return a.order - b.order; });

      hubId = G.hub ? G.hub.id : -1;

      stubs = (G.danglingLinks || []).map(function (d, i) {
        return { s: d.s, angle: rnd(i * 4.7 + 2) * TAU, len: 9 + rnd(i * 1.3) * 14 };
      });

      draw(progressFromScroll());
    }

    /* ---------- 进度 ---------- */
    var trackTop = 0;
    var trackSpan = 1;

    function measureScroll() {
      var r = track.getBoundingClientRect();
      trackTop = r.top + window.scrollY;
      trackSpan = Math.max(1, r.height - (opts.viewport || window.innerHeight));
    }

    function progressFromScroll() {
      return clamp((window.scrollY - trackTop) / trackSpan, 0, 1);
    }

    /* ---------- 画 ---------- */
    var lastBeat = -1;
    var lastCoda = false;
    var lastStageHint = false;
    var hoverIdx = -1;

    function draw(p) {
      ctx.clearRect(0, 0, W, H);

      var eLayout = easeOut(phase(p, PH.layout));
      var eEdges = phase(p, PH.edges);
      var eHub = easeOut(phase(p, PH.hub));
      var eCoda = phase(p, PH.coda);

      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        n.x = n.sx + (n.tx - n.sx) * eLayout;
        n.y = n.sy + (n.ty - n.sy) * eLayout;
      }

      /* --- 链 --- */
      if (eEdges > 0) {
        var N = edges.length;
        var lead = 46;
        var cursor = eEdges * (N + lead);
        var buckets = 5;
        var i2, e, a, k;
        for (k = 0; k < buckets; k++) {
          var lo = k / buckets;
          var hi = (k + 1) / buckets;
          var mid = (lo + hi) / 2;
          var any = false;
          ctx.beginPath();
          for (i2 = 0; i2 < N; i2++) {
            a = clamp((cursor - i2) / lead, 0, 1);
            if (a <= 0) continue;
            var lvl = a > 1 ? 1 : a;
            if (lvl <= lo || lvl > hi) continue;
            e = edges[i2];
            var s = nodes[e.s];
            var t = nodes[e.t];
            if (!s || !t) continue;
            ctx.moveTo(s.x, s.y);
            ctx.lineTo(t.x, t.y);
            any = true;
          }
          if (!any) continue;
          ctx.strokeStyle = 'rgb(239 231 218 / ' + (0.10 + mid * 0.16).toFixed(3) + ')';
          ctx.lineWidth = 0.7;
          ctx.stroke();
        }
      }

      /* --- 索引页的链：亮成铜色 --- */
      if (eHub > 0 && hubId >= 0) {
        ctx.beginPath();
        for (var j = 0; j < edges.length; j++) {
          var ed = edges[j];
          if (ed.s !== hubId && ed.t !== hubId) continue;
          var sn = nodes[ed.s];
          var tn = nodes[ed.t];
          if (!sn || !tn) continue;
          ctx.moveTo(sn.x, sn.y);
          ctx.lineTo(tn.x, tn.y);
        }
        ctx.strokeStyle = 'rgb(210 112 63 / ' + (0.55 * eHub).toFixed(3) + ')';
        ctx.lineWidth = 1.15;
        ctx.stroke();
      }

      /* --- 死链指针 --- */
      if (eCoda > 0) {
        ctx.beginPath();
        for (var q2 = 0; q2 < stubs.length; q2++) {
          var st = stubs[q2];
          var src = nodes[st.s];
          if (!src) continue;
          var ex = src.x + Math.cos(st.angle) * st.len;
          var ey = src.y + Math.sin(st.angle) * st.len;
          ctx.moveTo(src.x, src.y);
          ctx.lineTo(ex, ey);
        }
        ctx.strokeStyle = 'rgb(210 112 63 / ' + (0.5 * eCoda).toFixed(3) + ')';
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }

      /* --- 点 --- */
      // 不对外公开的页不消失，画成暗色空心点：访客看得出「这里有东西，但没给他看」
      var nodeAlpha = clamp(0.42 + eLayout * 0.58, 0, 1);
      if (nodeAlpha > 0) {
        for (var c = 0; c < palette.length; c++) {
          var col = palette[c];
          ctx.beginPath();
          var drew = false;
          for (var m = 0; m < nodes.length; m++) {
            var nn = nodes[m];
            if (!nn.pub || nn.color !== col) continue;
            ctx.moveTo(nn.x + nn.r, nn.y);
            ctx.arc(nn.x, nn.y, nn.r, 0, TAU);
            drew = true;
          }
          if (!drew) continue;
          ctx.fillStyle = col;
          ctx.globalAlpha = nodeAlpha;
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        ctx.beginPath();
        var hollow = false;
        for (var q2 = 0; q2 < nodes.length; q2++) {
          var nh = nodes[q2];
          if (nh.pub) continue;
          ctx.moveTo(nh.x + nh.r, nh.y);
          ctx.arc(nh.x, nh.y, nh.r, 0, TAU);
          hollow = true;
        }
        if (hollow) {
          ctx.strokeStyle = 'rgb(239 231 218 / 0.24)';
          ctx.lineWidth = 0.9;
          ctx.globalAlpha = nodeAlpha;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }

      /* --- 索引页自身加一圈光 --- */
      if (eHub > 0 && hubId >= 0) {
        var h = nodes[hubId];
        var pulse = 8 + eHub * 10 + Math.sin(performance.now() / 620) * 1.6 * eHub;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.r + pulse, 0, TAU);
        ctx.strokeStyle = 'rgb(210 112 63 / ' + (0.42 * eHub).toFixed(3) + ')';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      /* --- 分区标签 --- */
      if (eLayout > 0.55) {
        ctx.globalAlpha = clamp((eLayout - 0.55) / 0.3, 0, 1) * 0.5;
        ctx.fillStyle = '#efe7da';
        ctx.font = '500 10px ' + cssFontStack();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        for (var g = 0; g < clusters.length; g++) {
          var cc = clusters[g];
          ctx.fillText(cc.name, cc.x, cc.y + cc.cr + 12);
        }
        ctx.globalAlpha = 1;
      }

      /* --- 悬停：圈一下 + 报出它是什么 --- */
      if (hoverIdx >= 0 && eLayout > 0.5) {
        var hn = nodes[hoverIdx];
        if (hn) {
          ctx.beginPath();
          ctx.arc(hn.x, hn.y, hn.r + 5.5, 0, TAU);
          ctx.strokeStyle = 'rgb(239 231 218 / .75)';
          ctx.lineWidth = 1;
          ctx.stroke();
          drawHoverCard(hoverIdx, hn);
        }
      }

      /* --- 文案与读数（只在跨过阈值时动 DOM） --- */
      var bi = 0;
      for (var b = 0; b < BEAT_AT.length; b++) if (p >= BEAT_AT[b] - 0.02) bi = b;
      if (bi !== lastBeat) {
        lastBeat = bi;
        for (var x = 0; x < beats.length; x++) {
          beats[x].classList.toggle('is-on', x === bi);
        }
        if (live) live.textContent = beats[bi] ? beats[bi].querySelector('.beat__h').textContent.replace(/\s+/g, ' ') : '';
      }

      var showCoda = p >= CODA_AT - 0.02;
      if (showCoda !== lastCoda) {
        lastCoda = showCoda;
        if (coda) coda.classList.toggle('is-on', showCoda);
        if (live && showCoda) live.textContent = '还有 ' + stat('dangling') + ' 条链指向不存在的页，' + stat('isolated') + ' 页没有任何链。';
      }

      if (hint) hint.classList.toggle('is-gone', p > 0.02);
      if (stageHint) {
        var showHint = eLayout > 0.72 && !showCoda;
        if (showHint !== lastStageHint) {
          lastStageHint = showHint;
          stageHint.classList.toggle('is-on', showHint);
        }
      }

      if (hudP) {
        hudP.textContent = Math.round(p * 100) + '%';
        if (hudLinks) hudLinks.textContent = String(Math.round(eEdges * edges.length));
      }
    }

    /* ---------- 循环 ---------- */
    var cur = 0;
    var target = 0;
    var frames = 0;
    var frameMs = 0;
    var msAcc = 0;
    var msN = 0;
    var rafId = 0;
    var running = false;

    function tick() {
      var t0 = performance.now();
      target = progressFromScroll();
      cur += (target - cur) * 0.16;
      if (Math.abs(target - cur) < 0.0004) cur = target;

      draw(cur);

      var dt = performance.now() - t0;
      msAcc += dt;
      msN++;
      if (msN >= 20) {
        frameMs = msAcc / msN;
        msAcc = 0;
        msN = 0;
        if (hudMs) hudMs.textContent = frameMs.toFixed(2) + ' ms';
      }
      frames++;
      rafId = requestAnimationFrame(tick);
    }

    function play() {
      if (running || reduce) return;
      running = true;
      rafId = requestAnimationFrame(tick);
    }

    function pause() {
      if (!running) return;
      running = false;
      cancelAnimationFrame(rafId);
    }

    /* ---------- 悬停与点击：图上第一次能点进去 ---------- */
    var notesHref = opts.notesHref || '../site/notes.html';

    function pointOf(e) {
      var r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }

    function nodeAt(x, y) {
    // 隐藏页不给命中：不许悬停看标题，也不许点进目录
      var best = -1;
      var bestD = 1e9;
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        if (!n || !n.pub) continue;
        var dx = n.x - x;
        var dy = n.y - y;
        var d = Math.sqrt(dx * dx + dy * dy);
        if (d <= Math.max(9, n.r + 7) && d < bestD) { best = i; bestD = d; }
      }
      return best;
    }

    function drawHoverCard(i, n) {
      var src = G.nodes[i];
      if (!src) return;
      var title = src.title.length > 24 ? src.title.slice(0, 23) + '…' : src.title;
      var sub = src.cluster + ' · 出 ' + src.out + ' / 入 ' + src.in;

      ctx.font = '600 11.5px ' + cssFontStack();
      var w1 = ctx.measureText(title).width;
      ctx.font = '500 10px ' + cssFontStack();
      var w2 = ctx.measureText(sub).width;
      var pad = 10;
      var boxW = Math.max(w1, w2) + pad * 2;
      var boxH = 38;
      var bx = clamp(n.x - boxW / 2, 12, W - boxW - 12);
      var by = n.y - boxH - 12;
      if (by < 12) by = n.y + 14;

      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(bx, by, boxW, boxH, 5);
      else ctx.rect(bx, by, boxW, boxH);
      ctx.fillStyle = 'rgb(7 12 15 / .93)';
      ctx.fill();
      ctx.strokeStyle = 'rgb(239 231 218 / .16)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = '600 11.5px ' + cssFontStack();
      ctx.fillStyle = '#efe7da';
      ctx.fillText(title, bx + pad, by + 7);
      ctx.font = '500 10px ' + cssFontStack();
      ctx.fillStyle = 'rgb(239 231 218 / .55)';
      ctx.fillText(sub, bx + pad, by + 23);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
    }

    function onPointerMove(e) {
      if (reduce) return;
      var pt = pointOf(e);
      var hit = nodeAt(pt.x, pt.y);
      if (hit === hoverIdx) return;
      hoverIdx = hit;
      canvas.style.cursor = hit >= 0 ? 'pointer' : '';
      if (!running) draw(cur);
    }

    function onPointerLeave() {
      if (hoverIdx === -1) return;
      hoverIdx = -1;
      canvas.style.cursor = '';
      if (!running) draw(cur);
    }

    function onClick(e) {
      // 触屏没有 hover，所以这里重新测一次，而不是依赖 hoverIdx
      var pt = pointOf(e);
      var hit = nodeAt(pt.x, pt.y);
      if (hit < 0) return;
      var h = G.nodes[hit];
      if (h) window.location.href = notesHref + '#' + h.id;
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    canvas.addEventListener('pointerleave', onPointerLeave);
    canvas.addEventListener('click', onClick);

    /* ---------- 出口 ---------- */
    var api = {
      get progress() { return cur; },
      get frames() { return frames; },
      get frameMs() { return frameMs; },
      get nodes() { return nodes.length; },
      get edges() { return edges.length; },
      get beaten() { return lastBeat; },
      get hovered() { return hoverIdx; },
      get reducedMotion() { return reduce; },
      get running() { return running; },
      set: function (p) {
        var v = clamp(p, 0, 1);
        // 落到真实滚动位置，否则下一帧插值会把它吸回去
        var r = track.getBoundingClientRect();
        var span = Math.max(1, r.height - window.innerHeight);
        var top = window.scrollY + r.top;
        window.scrollTo(0, Math.round(top + span * v));
        cur = target = v;
        draw(cur);
      },
      benchmark: function (n) {
        n = n || 120;
        var p = cur;
        var t0 = performance.now();
        for (var i = 0; i < n; i++) draw(p);
        return (performance.now() - t0) / n;
      },
      relayout: function () { measureScroll(); layout(); },
      // 探针用：给定画布坐标问「这儿有节点吗」
      hitTest: function (x, y) { return nodeAt(x, y); },
      pause: pause,
      resume: function () {
        measureScroll();
        if (reduce) { cur = target = 0.9; draw(cur); return; }
        cur = target = progressFromScroll();
        play();
      },
      destroy: function () {
        pause();
        window.removeEventListener('resize', relayout);
        window.removeEventListener('pointermove', onPointerMove);
        canvas.removeEventListener('pointerleave', onPointerLeave);
        canvas.removeEventListener('click', onClick);
      },
    };

    function relayout() {
      measureScroll();
      layout();
    }

    measureScroll();
    layout();
    play();

    if (reduce) {
      cur = target = 0.9;
      draw(cur);
      if (hudMs) hudMs.textContent = '静止';
      if (live) live.textContent = '系统要求减少动态，已停在最长线的那一帧。';
      if (hint) hint.classList.add('is-gone');
    }

    window.addEventListener('resize', relayout);
    window.addEventListener('load', function () {
      measureScroll();
      if (reduce) return;
      cur = target = progressFromScroll();
      draw(cur);
    });

    if (!opts.noGlobal) window.__SCROLL__ = api;
    return api;
  };

  ns.version = '1.0.0';
})();
