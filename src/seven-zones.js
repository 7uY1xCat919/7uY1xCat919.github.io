/* ============================================================
   七个区 · SevenZones.mount(shell, opts)

   原来写在 ask/main.js 里，只认 document。为了挂进站点的
   <section>（shadow root），改成 mount(shell)：内部查找走
   shell.querySelector('#id')，静态模式的类挂在 shell 里的 .ask 上，
   而不是 documentElement —— 这样 shadow 里 CSS 也能匹配到。

   滚动 = 翻页。八个步骤（七个区 + 一个收尾）均分轨道高度。
   零依赖。用到的浏览器 API：
     requestAnimationFrame / performance.now   帧循环与计时
     getBoundingClientRect                     每帧一次滚动位置读取
     matchMedia('(prefers-reduced-motion)')    降级开关
     CSS transition + color-mix()              卡片进出与光的颜色
   ============================================================ */

(function () {
  'use strict';

  var ns = (window.SevenZones = window.SevenZones || {});

  ns.mount = function (shell, opts) {
    opts = opts || {};
    if (!shell) shell = document;

    var data = opts.data || window.VAULT_ANSWER;
    if (!data) return null;

    var q = function (sel) { return shell.querySelector(sel); };

    var track = q('#track');
    var cardsBox = q('#cards');
    var rail = q('#rail');
    var glowBox = q('#glow');
    if (!track || !cardsBox || !rail || !glowBox) return null;

    var hudP = q('#hud-p');
    var hudMs = q('#hud-ms');
    var hudStep = q('#hud-step');
    var live = q('#live');
    var bar = q('#progress-bar');

    // 静态模式挂哪个元素：独立页挂 html，shadow 里挂 .ask
    var modeHost = opts.modeHost
      || (shell.nodeType === 1 && shell.classList ? shell : (q('.ask') || null))
      || document.documentElement;

    var ZONES = data.zones;

    /* ---------- 页数只有一个来源 ----------
       answer.js 里那串数字是上一次问话时的快照，库每天都在长。
       这里用 vault-graph 的簇计数覆盖掉，第二屏和第三屏就永远对得上，
       工具链只需要重生成 vault-graph.json 这一份。 */
    var GRAPH = opts.graph || window.VAULT_GRAPH;
    var TOTAL_PAGES = (data.stats && data.stats.pages) || 0;
    if (GRAPH) {
      if (GRAPH.clusters) {
        GRAPH.clusters.forEach(function (c) {
          var prefix = String(c.name).split('-')[0];
          ZONES.forEach(function (z) {
            if (z.num === prefix) z.pages = c.count;
          });
        });
      }
      if (GRAPH.stats && GRAPH.stats.pages) TOTAL_PAGES = GRAPH.stats.pages;
    }

    var STEPS = ZONES.length + 1;
    var CLOSING_COLOR = 'var(--copper)';
    var CLOSING_INDEX = ZONES.length;

    var ghost = q('#ghost');
    var ghostNum = q('#ghost-num');
    var ghostToken = 0;

    var reduceMq = window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : { matches: false, addEventListener: null, addListener: null };

    /* ---------- 建 DOM ---------- */

    function escapeHtml(s) {
      return String(s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    }

    var glows = [];
    var cards = [];

    ZONES.forEach(function (z, i) {
      var g = document.createElement('i');
      g.style.setProperty('--c', z.color);
      glowBox.appendChild(g);
      glows.push(g);

      var li = document.createElement('li');
      li.textContent = z.num;
      li.style.setProperty('--accent', z.color);
      rail.appendChild(li);

      var card = document.createElement('article');
      card.className = 'card';
      card.dataset.i = String(i);
      card.style.setProperty('--accent', z.color);

      var html =
        '<header class="card__head">' +
        '<span class="card__num">' + escapeHtml(z.num) + '</span>' +
        '<h2 class="card__name">' + escapeHtml(z.name) + '</h2>' +
        '<span class="card__pages">' + z.pages + ' 页</span>' +
        '</header>';

      if (z.text) html += '<p class="card__text">' + escapeHtml(z.text) + '</p>';

      if (z.items) {
        html += '<dl class="card__items">';
        z.items.forEach(function (it) {
          html +=
            '<div><dt>' + escapeHtml(it.name) + '</dt>' +
            '<dd>' + escapeHtml(it.desc) + '</dd></div>';
        });
        html += '</dl>';
      }

      card.innerHTML = html;
      cardsBox.appendChild(card);
      cards.push(card);
    });

    /* 收尾：三层结构 */
    (function buildClosing() {
      var c = data.closing;
      var g = document.createElement('i');
      g.style.setProperty('--c', CLOSING_COLOR);
      glowBox.appendChild(g);
      glows.push(g);

      var card = document.createElement('article');
      card.className = 'card card--closing';
      card.dataset.i = String(CLOSING_INDEX);
      card.style.setProperty('--accent', CLOSING_COLOR);

      var html = '<p class="card__kicker">' + escapeHtml(c.kicker) + '</p><dl class="layers">';
      c.layers.forEach(function (l) {
        html +=
          '<div><dt>' + escapeHtml(l.name) + '</dt>' +
          '<dd><b style="color:' + l.color + '">' + escapeHtml(l.zone) + '</b>' +
          '<span>' + escapeHtml(l.note) + '</span></dd></div>';
      });
      html += '</dl><p class="card__text">' + escapeHtml(c.tail) + '</p>';

      card.innerHTML = html;
      cardsBox.appendChild(card);
      cards.push(card);
    })();

    var railItems = Array.prototype.slice.call(rail.children);

    /* ---------- 进度 ---------- */

    function clamp(v, lo, hi) {
      return v < lo ? lo : v > hi ? hi : v;
    }

    function progressFromScroll() {
      var r = track.getBoundingClientRect();
      var span = r.height - window.innerHeight;
      if (span <= 0) return 0;
      return clamp(-r.top / span, 0, 1);
    }

    var cur = 0;
    var shown = -1;
    var glowWeight = new Array(STEPS).fill(-1);

    function setStep(i) {
      if (i === shown) return;
      shown = i;

      for (var k = 0; k < cards.length; k++) {
        cards[k].classList.toggle('is-on', k === i);
      }
      for (var j = 0; j < railItems.length; j++) {
        railItems[j].classList.toggle('is-on', j === i);
        railItems[j].classList.toggle('is-done', j < i);
      }

      if (hudStep) {
        hudStep.textContent = i === CLOSING_INDEX ? '收尾' : i + 1 + ' / ' + ZONES.length;
      }

      // 右半边的巨型区号：先淡出、换字、再淡入
      if (ghost && ghostNum) {
        var token = ++ghostToken;
        ghost.classList.add('is-fading');
        window.setTimeout(function () {
          if (token !== ghostToken) return;
          var gz = ZONES[i];
          ghostNum.textContent = gz ? gz.num : String(TOTAL_PAGES || '');
          ghost.style.setProperty('--accent', gz ? gz.color : CLOSING_COLOR);
          ghost.classList.remove('is-fading');
        }, 200);
      }
      if (live) {
        var z = ZONES[i];
        live.textContent = z
          ? '第 ' + (i + 1) + ' 个区：' + z.name + '，' + z.pages + ' 页'
          : '收尾：三层结构';
      }
    }

    function paint(s) {
      var s2 = clamp(s, 0.5, STEPS - 0.5);
      for (var j = 0; j < glows.length; j++) {
        var w = Math.max(0, 1 - Math.abs(s2 - (j + 0.5)));
        w = Math.round(w * 100) / 100;
        if (w !== glowWeight[j]) {
          glows[j].style.opacity = w;
          glowWeight[j] = w;
        }
      }
    }

    /* ---------- 帧率记录 ---------- */

    var perf = { buf: new Float32Array(60), i: 0, filled: 0, ms: 0, frames: 0, lastHud: 0 };

    function trackPerf(dt, now) {
      perf.buf[perf.i] = dt;
      perf.i = (perf.i + 1) % perf.buf.length;
      if (perf.filled < perf.buf.length) perf.filled++;
      perf.frames++;
      if (now - perf.lastHud < 240) return;
      perf.lastHud = now;
      var sum = 0;
      for (var j = 0; j < perf.filled; j++) sum += perf.buf[j];
      perf.ms = sum / perf.filled;
      if (hudMs) hudMs.textContent = perf.ms.toFixed(1);
    }

    /* ---------- 主循环 ---------- */

    var raf = 0;
    var last = 0;

    function frame(now) {
      if (!last) last = now;
      var dt = now - last;
      last = now;
      if (dt > 64) dt = 64;

      var target = progressFromScroll();
      cur += (target - cur) * 0.16;
      if (Math.abs(target - cur) < 0.0005) cur = target;

      var s = cur * STEPS;
      setStep(Math.min(STEPS - 1, Math.max(0, Math.floor(s))));
      paint(s);

      if (bar) bar.style.transform = 'scaleX(' + cur.toFixed(4) + ')';
      if (hudP) hudP.textContent = Math.round(cur * 100) + '%';

      trackPerf(dt, now);
      raf = window.requestAnimationFrame(frame);
    }

    function stop() {
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
    }

    function start() {
      stop();
      raf = window.requestAnimationFrame(frame);
    }

    /* ---------- 降级：不玩滚动动画，直接把七个区竖着排开 ---------- */

    function isReduced() {
      return !!reduceMq.matches;
    }

    function applyMode() {
      if (isReduced()) {
        stop();
        modeHost.classList.add('is-static');
        for (var k = 0; k < cards.length; k++) cards[k].classList.remove('is-on');
        for (var j = 0; j < railItems.length; j++) {
          railItems[j].classList.remove('is-on', 'is-done');
        }
        if (hudP) hudP.textContent = '静止';
        if (hudMs) hudMs.textContent = '—';
        if (hudStep) hudStep.textContent = ZONES.length + ' 区';
        if (bar) bar.style.transform = 'scaleX(1)';
        if (live) live.textContent = '系统要求减少动态，七个区已改为静态列表。';
      } else {
        modeHost.classList.remove('is-static');
        start();
      }
    }

    if (reduceMq.addEventListener) reduceMq.addEventListener('change', applyMode);
    else if (reduceMq.addListener) reduceMq.addListener(applyMode);

    /* ---------- 出口 ---------- */

    var api = {
      get progress() { return Math.round(cur * 1000) / 1000; },
      get step() { return shown; },
      get steps() { return STEPS; },
      get frames() { return perf.frames; },
      get ms() { return Math.round(perf.ms * 100) / 100; },
      get reducedMotion() { return isReduced(); },
      get running() { return !!raf; },
      set: function (p) {
        var target = clamp(p, 0, 1);
        var r = track.getBoundingClientRect();
        var span = r.height - window.innerHeight;
        var top = window.scrollY + r.top;
        window.scrollTo(0, Math.round(top + span * target));
        cur = target;
        var s = target * STEPS;
        setStep(Math.min(STEPS - 1, Math.max(0, Math.floor(s))));
        paint(s);
        if (bar) bar.style.transform = 'scaleX(' + cur.toFixed(4) + ')';
        if (hudP) hudP.textContent = Math.round(cur * 100) + '%';
        return cur;
      },
      benchmark: function (n) {
        var count = Math.max(1, (n || 120) | 0);
        var saved = cur;
        var t0 = performance.now();
        for (var i = 0; i < count; i++) {
          var p = i / count;
          cur = p;
          var s = p * STEPS;
          setStep(Math.min(STEPS - 1, Math.max(0, Math.floor(s))));
          paint(s);
        }
        var ms = (performance.now() - t0) / count;
        cur = saved;
        var s2 = saved * STEPS;
        setStep(Math.min(STEPS - 1, Math.max(0, Math.floor(s2))));
        paint(s2);
        return {
          msPerFrame: Math.round(ms * 1000) / 1000,
          frameBudget60: Math.round((ms / 16.667) * 1000) / 10,
          steps: STEPS,
        };
      },
      sample: function (ms) {
        var span = ms || 2000;
        return new Promise(function (resolve) {
          var arr = [];
          var t0 = 0;
          var prev = 0;
          var tick = function (now) {
            if (!t0) {
              t0 = now;
              prev = now;
            } else {
              arr.push(now - prev);
              prev = now;
            }
            if (now - t0 < span) {
              window.requestAnimationFrame(tick);
              return;
            }
            if (!arr.length) {
              resolve({ frames: 0 });
              return;
            }
            arr.sort(function (a, b) { return a - b; });
            var qq = function (p) {
              return arr[Math.min(arr.length - 1, Math.floor(p * arr.length))];
            };
            resolve({
              frames: arr.length,
              windowMs: Math.round(now - t0),
              p50: Math.round(qq(0.5) * 100) / 100,
              p95: Math.round(qq(0.95) * 100) / 100,
              max: Math.round(arr[arr.length - 1] * 100) / 100,
              over16ms: arr.filter(function (v) { return v > 16.7; }).length,
            });
          };
          window.requestAnimationFrame(tick);
        });
      },
      pause: stop,
      resume: function () {
        cur = progressFromScroll();
        applyMode();
      },
      destroy: function () {
        stop();
        if (reduceMq.removeEventListener) reduceMq.removeEventListener('change', applyMode);
        else if (reduceMq.removeListener) reduceMq.removeListener(applyMode);
      },
    };

    /* ---------- 起 ---------- */

    cur = progressFromScroll();
    applyMode();

    if (!opts.noGlobal) window.__ASK__ = api;
    return api;
  };

  ns.version = '1.0.0';
})();
