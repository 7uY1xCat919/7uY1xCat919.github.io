/* ============================================================
   站点装配
   ------------------------------------------------------------
   三屏各自进一个 shadow root，各自 <link> 自己那份 CSS：
     hero/style.css · scroll/style.css · ask/style.css
   这样不用把 1000 多行 CSS 复制一遍，也不会出现 .stage / .plate /
   .hud 这些同名类互相打架。

   外壳（品牌 / 导航 / 读数 / 进度条）只在这里，三屏内部不再有角标和
   读数 —— 四套仪表同时出现就变成噪音了。
   ============================================================ */

(function () {
  'use strict';

  /* ---------- 三屏的 DOM ---------- */
  /* 和三个独立页里的一模一样，去掉角标、读数、页脚链接
     （那些交给站点外壳），保留真正要动的东西。 */

  var HERO_HTML =
    '<main class="stage" id="stage">' +
      '<div class="plate" aria-hidden="true"></div>' +
      '<section class="copy">' +
        '<h1 class="copy__title">鼠标是磁铁<br>粒子是铁屑</h1>' +
        '<p class="copy__lede">移动指针，铁屑被拉成磁场线；走开就自己归位。' +
        '纯 Canvas 2D —— 没装 GSAP，也没装 three.js。</p>' +
        '<p class="copy__meta"><span id="hero-count">—</span> 个粒子' +
        '<span class="copy__dot" aria-hidden="true">/</span>往下滚</p>' +
      '</section>' +
      '<p class="sr-only" id="live" aria-live="polite"></p>' +
    '</main>';

  var GRAPH_HTML =
    '<main class="scrolly" id="scrolly">' +
      '<div class="track" id="track">' +
        '<div class="stage" id="stage">' +
          '<canvas class="field" id="graph" aria-hidden="true"></canvas>' +
          '<div class="plate" aria-hidden="true"></div>' +
          '<div class="beats" id="beats">' +
            '<article class="beat" data-at="0">' +
              '<p class="beat__k">我的知识库</p>' +
              '<h1 class="beat__h">它不是文件夹<br>是一张网</h1>' +
              '<p class="beat__p"><span data-stat="pages">86</span> 页笔记，<span data-stat="links">361</span> 条双链。<br>下面这些点就是它们。</p>' +
            '</article>' +
            '<article class="beat" data-at="0.22">' +
              '<p class="beat__k">先归位</p>' +
              '<h2 class="beat__h">先聚成七团<br>再各就各位</h2>' +
              '<p class="beat__p">七个区：事务、知识、产出、日志、系统、原始资料，' +
              '<br>还有 <span data-stat="root">2</span> 页没归属地躺在根目录。</p>' +
            '</article>' +
            '<article class="beat" data-at="0.48">' +
              '<p class="beat__k">再连线</p>' +
              '<h2 class="beat__h"><span data-stat="links">361</span> 条链<br>一条条长出来</h2>' +
              '<p class="beat__p">链是我自己写的 <code>[[双链]]</code>，<br>不是我事后画的图。</p>' +
            '</article>' +
            '<article class="beat" data-at="0.76">' +
              '<p class="beat__k">然后你会看见它</p>' +
              '<h2 class="beat__h">一个索引页<br>吃掉 <span data-stat="hubOut">66</span> 条链</h2>' +
              '<p class="beat__p">索引用 <span data-stat="hubOut">66</span> 条链串起全库，操作日志 <span data-stat="logOut">49</span> 条。<br>去掉这两页，网会散掉一半。</p>' +
            '</article>' +
          '</div>' +
          '<div class="coda" id="coda">' +
            '<p class="coda__k">还有</p>' +
            '<p class="coda__h"><span data-stat="dangling">25</span> 条链<br>指向不存在的页</p>' +
            '<p class="coda__p"><span data-stat="isolated">7</span> 页一条链都没有。<br>这就是我接下来要补的。</p>' +
          '</div>' +
          '<p class="stage-hint" id="stage-hint" aria-hidden="true">悬停看点名，点一下打开目录</p>' +
          '<p class="sr-only" id="live" aria-live="polite"></p>' +
        '</div>' +
      '</div>' +
    '</main>';

  var ZONES_HTML =
    '<main class="ask">' +
      '<div class="track" id="track">' +
        '<div class="stage" id="stage">' +
          '<div class="glow" id="glow" aria-hidden="true"></div>' +
          '<div class="plate" aria-hidden="true"></div>' +
          '<div class="ghost" id="ghost" aria-hidden="true"><b id="ghost-num">00</b></div>' +
          '<p class="ask__q"><b>问</b>' +
            '<span>这个知识库分成哪几个区？每个区是干什么用的？</span></p>' +
          '<ol class="rail" id="rail" aria-hidden="true"></ol>' +
          '<div class="cards" id="cards"></div>' +
          '<p class="sr-only" id="live" aria-live="polite"></p>' +
        '</div>' +
      '</div>' +
    '</main>';

  /* ---------- 装配 ---------- */

  var reduce = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;

  function build(host, cssHref, html, override) {
    var root = host.attachShadow({ mode: 'open' });
    root.innerHTML =
      '<link rel="stylesheet" href="' + cssHref + '">' +
      (override ? '<style>' + override + '</style>' : '') +
      html;
    return root;
  }

  /* shadow 里的 <link> 是异步的：样式落地前 layout() 量到的是 0×0，
     所以等它 load 完（或超时）再挂组件 */
  function afterCss(root, cb) {
    var link = root.querySelector('link[rel="stylesheet"]');
    var done = false;
    function go() {
      if (done) return;
      done = true;
      cb();
    }
    if (!link || link.sheet) { go(); return; }
    link.addEventListener('load', go);
    link.addEventListener('error', go);
    window.setTimeout(go, 1500);
  }

  var heroHost = document.getElementById('v-hero');
  var graphHost = document.getElementById('v-graph');
  var zonesHost = document.getElementById('v-zones');

  var heroRoot = build(
    heroHost,
    '../hero/style.css',
    HERO_HTML,
    // 独立页里 .stage 是 position:fixed 的全屏舞台；站点里它就是一屏高的块
    '.stage{position:relative;inset:auto;height:100dvh}'
  );
  var graphRoot = build(graphHost, '../scroll/style.css', GRAPH_HTML);
  var zonesRoot = build(zonesHost, '../ask/style.css', ZONES_HTML);

  var hero = null;
  var graph = null;
  var zones = null;

  afterCss(heroRoot, function () {
    if (!window.IronFilings) return;
    hero = window.IronFilings.mount(heroRoot.getElementById('stage'), {
      // 站点里方向键要留给页面滚动，所以不接管键盘
      keyboard: false,
      onReady: function (s) {
        var c = heroRoot.getElementById('hero-count');
        if (c) c.textContent = s.particles.toLocaleString();
      },
    });
    if (hero && reduce) {
      var live = heroRoot.getElementById('live');
      if (live) live.textContent = '系统要求减少动态，铁屑场已切换为静止画面。';
    }
  });

  afterCss(graphRoot, function () {
    if (!window.VaultGraph) return;
    graph = window.VaultGraph.mount(graphRoot, { noGlobal: true, notesHref: './notes.html' });
  });

  afterCss(zonesRoot, function () {
    if (!window.SevenZones) return;
    zones = window.SevenZones.mount(zonesRoot, { noGlobal: true });
  });

  /* ---------- 离屏就停：三个循环不该同时在跑 ---------- */

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var on = en.isIntersecting;
        var inst = en.target === heroHost ? hero : en.target === graphHost ? graph : zones;
        if (!inst) return;
        if (on) inst.resume();
        else inst.pause();
      });
    }, { threshold: 0, rootMargin: '-10% 0px -10% 0px' });

    // 组件是异步挂上的，稍等一下再观察
    window.setTimeout(function () {
      io.observe(heroHost);
      io.observe(graphHost);
      io.observe(zonesHost);
    }, 1600);
  }

  /* ---------- 外壳：读数 / 导航 / 进度条 ---------- */

  var fpsEl = document.getElementById('hud-fps');
  var msEl = document.getElementById('hud-ms');
  var pbar = document.getElementById('pbar');
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.site-nav a'));
  var liveOut = document.getElementById('live');
  var head = document.querySelector('.site-head');
  var foot = document.querySelector('.site-foot');

  var hosts = [heroHost, graphHost, zonesHost];
  var names = ['铁屑场', '双链生长', '七个区'];
  var tops = [0, 0, 0];
  var active = -1;

  function measureTops() {
    for (var i = 0; i < hosts.length; i++) {
      tops[i] = hosts[i].offsetTop;
    }
  }

  function chrome() {
    var y = window.scrollY;
    var docH = document.documentElement.scrollHeight;
    var max = Math.max(1, docH - window.innerHeight);

    if (pbar) pbar.style.transform = 'scaleX(' + Math.min(1, y / max).toFixed(4) + ')';

    // 视口中线落在哪一屏
    var mid = y + window.innerHeight * 0.5;
    var idx = 0;
    for (var i = 0; i < tops.length; i++) if (mid >= tops[i]) idx = i;

    if (idx !== active) {
      active = idx;
      for (var k = 0; k < navLinks.length; k++) {
        navLinks[k].classList.toggle('is-on', k === idx);
      }
      if (liveOut) liveOut.textContent = '第 ' + (idx + 1) + ' 屏：' + names[idx];
    }

    // 到底了就把外壳收掉：固定在顶上的导航压着页脚文字太脏
    if (head && foot) {
      head.classList.toggle('is-gone', y + window.innerHeight > foot.offsetTop + 140);
    }
  }

  /* 读数：只在这一层量，量的是整页的合成节奏 */
  var last = 0;
  var acc = 0;
  var n = 0;
  var lastHud = 0;

  // 首帧之后 1.2 秒内的样本不算：那一段还在铺字体、建 DOM，
  // 把它算进平均值，右上角会先闪出一个吓人的 29ms。
  var warmUntil = 0;
  function tick(now) {
    if (!warmUntil) warmUntil = now + 1200;
    if (now < warmUntil) { last = now; window.requestAnimationFrame(tick); return; }
    if (last) {
      var dt = now - last;
      acc += dt;
      n++;
      if (now - lastHud > 500) {
        var ms = acc / n;
        if (fpsEl) fpsEl.textContent = String(Math.round(1000 / ms));
        if (msEl) msEl.textContent = ms.toFixed(1);
        acc = 0;
        n = 0;
        lastHud = now;
      }
    }
    last = now;
    window.requestAnimationFrame(tick);
  }

  measureTops();
  chrome();

  // 降级模式下不跑读数循环：给一个假的 260fps 只会误导
  if (reduce) {
    if (fpsEl) fpsEl.textContent = '静止';
    if (msEl) msEl.textContent = '—';
  } else {
    window.requestAnimationFrame(tick);
  }

  window.addEventListener('resize', function () {
    measureTops();
    chrome();
  });

  var queued = false;
  window.addEventListener('scroll', function () {
    if (queued) return;
    queued = true;
    window.requestAnimationFrame(function () {
      queued = false;
      chrome();
    });
  }, { passive: true });

  window.addEventListener('load', function () {
    measureTops();
    chrome();
  });

  // 页脚那行数据新鲜度：扫描时刻 vs 库里最后一页的改动时刻。
  // 这里是「真数据」站，那就得让访客能看出它是不是已经旧了。
  (function () {
    var fresh = document.getElementById('fresh');
    var G = window.VAULT_GRAPH;
    if (!fresh || !G) return;
    var fmt = function (iso) {
      var d = new Date(iso);
      if (!iso || isNaN(d.getTime())) return '';
      var p = function (n) { return n < 10 ? '0' + n : String(n); };
      return p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
    };
    var stale = !!(G.vaultLatest && G.exportedAt && G.vaultLatest > G.exportedAt);
    fresh.textContent = '数据扫描于 ' + fmt(G.exportedAt || G.generatedAt) + ' · ' +
      '公开 ' + (G.stats.publicPages || 0) + ' / 共 ' + G.stats.pages + ' 页 · ' + G.stats.links + ' 条链' +
      (stale ? ' · 库里有更新的内容，跑一次 npm run refresh' : '');
    if (stale) fresh.classList.add('is-stale');
  })();

  // 任何一屏按 Ctrl/Cmd+K 直接去目录页并聚焦搜索框。
  // 目录页在 notes.js 里认 #focus，所以不用带参数也能落到输入框上。
  var SEARCH = './notes.html#focus';
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
      e.preventDefault();
      window.location.href = SEARCH;
    }
  });

  /* 给探针 */
  window.__SITE__ = {
    get hero() { return hero; },
    get graph() { return graph; },
    get zones() { return zones; },
    get active() { return active; },
    measureTops: measureTops,
    chrome: chrome,
  };
})();
