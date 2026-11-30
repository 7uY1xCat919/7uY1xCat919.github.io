/* ============================================================
   实验 01 的页面接线
   ------------------------------------------------------------
   动效本体在 ../src/iron-filings.js（可复用的组件），
   这个文件只管这一页的 DOM：HUD 读数、F 键开关、无障碍播报，
   以及给 tools\*.mjs 探针用的 window.__HERO__ 接口。
   ============================================================ */

(function () {
  'use strict';

  var stage = document.getElementById('stage');
  var hud = document.getElementById('hud');
  var hudFps = document.getElementById('hud-fps');
  var hudMs = document.getElementById('hud-ms');
  var hudParticles = document.getElementById('hud-particles');
  var count = document.getElementById('hero-count');
  var toggle = document.getElementById('toggle-hud');
  var live = document.getElementById('live');

  var hudOn = true;

  function setHud(on) {
    hudOn = !!on;
    if (hud) hud.classList.toggle('is-off', !hudOn);
    if (toggle) {
      toggle.setAttribute('aria-pressed', hudOn ? 'true' : 'false');
      toggle.textContent = hudOn ? '隐藏读数' : '显示读数';
    }
  }

  function say(msg) {
    if (!live || live.textContent === msg) return;
    live.textContent = msg;
  }

  function writeCount(n) {
    var s = n.toLocaleString();
    if (count) count.textContent = s;
    if (hudParticles) hudParticles.textContent = s;
  }

  var fx = IronFilings.mount(stage, {
    keyboard: true,

    onReady: function (info) {
      writeCount(info.particles);
      if (info.static) {
        hudFps.textContent = '静止';
        hudMs.textContent = '—';
        say('系统要求减少动态，铁屑场已切换为静止画面。');
      }
    },

    onStats: function (s) {
      if (hudFps) hudFps.textContent = s.fps;
      if (hudMs) hudMs.textContent = s.ms.toFixed(1);
    },

    onStatic: function (info) {
      writeCount(info.particles);
      if (hudFps) hudFps.textContent = '静止';
      if (hudMs) hudMs.textContent = '—';
      say('系统要求减少动态，铁屑场已切换为静止画面。');
    },
  });

  /* ---------- F 键 / 按钮开关读数 ---------- */
  document.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key !== 'f' && e.key !== 'F') return;
    setHud(!hudOn);
  });

  if (toggle) {
    toggle.addEventListener('click', function () {
      setHud(!hudOn);
    });
  }

  /* ---------- 给探针用的接口（字段与旧的 main.js 保持一致） ---------- */
  Object.defineProperty(window, '__HERO__', {
    value: {
      get fps() {
        return Math.round(fx.stats().fps * 10) / 10;
      },
      get frameMs() {
        return fx.stats().ms;
      },
      get particles() {
        return fx.stats().particles;
      },
      get frames() {
        return fx.stats().frames;
      },
      get radius() {
        return fx.stats().radius;
      },
      get reducedMotion() {
        return fx.stats().reduced;
      },
      get pointer() {
        return fx.pointer;
      },
      benchmark: function (n) {
        return fx.benchmark(n);
      },
      sample: function (ms) {
        return fx.sample(ms);
      },
      fx: fx,
    },
  });
})();
