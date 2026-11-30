/* ============================================================
   IronFilings · 铁屑场
   ------------------------------------------------------------
   一屏全幅的 Canvas 2D 效果：粒子是被抹过的一盘铁粉，
   指针是磁铁 —— 靠近时铁粉被吸成放射状磁场线、变暖变长，
   走开后弹簧把它们拉回原位。没人碰的时候它自己慢慢巡游。

   零依赖、不打包、file:// 双击能跑。

   用法
   -----
     var fx = IronFilings.mount('#stage', {
       keyboard: true,                       // 允许方向键移动磁铁
       onReady: function (info) { ... },     // { particles, radius, static }
       onStats: function (s) { ... },        // { fps, ms, particles, frames }
     });
     fx.setOptions({ pull: 1.4 });           // 改手感
     var r = fx.benchmark(180);              // 真实单帧成本
     fx.destroy();                           // 卸载（会摘掉自己造的 canvas）

   API
   ---
   mount(elOrSelector, options) -> instance
   instance = {
     canvas, host, config,
     stats(),                 // 当前读数
     benchmark(frames),       // 连跑 n 帧 step+render 的平均耗时
     sample(ms),              // 采样帧间隔 p50/p95/max
     setOptions(patch),       // 合并配置并重建（间距/色板/力都能改）
     pause(), resume(),
     destroy(),
     get pointer()            // { x, y, auto }
   }
   IronFilings.instances      // 已挂载实例
   IronFilings.version
   ============================================================ */

(function (global) {
  'use strict';

  var VERSION = '1.0.0';

  var DEFAULTS = {
    /* 粒子网格 */
    gap: 20,             // 桌面端网格间距 px
    gapNarrow: 22,       // 窄屏放宽，保住帧率
    narrowWidth: 760,    // 小于这个宽度用 gapNarrow
    maxParticles: 12000, // 分辨率再高也不超过这个数
    maxDpr: 2,           // 高分屏别超过 2 倍，否则白烧算力

    /* 磁铁 */
    radiusFactor: 0.42,  // 磁铁半径 = min(w,h) * 这个系数
    radiusMin: 170,
    radiusMax: 520,

    /* 力（改手感主要动这几行） */
    pull: 1.1,           // 向心吸力（每帧给的速度增量）
    trail: 0.26,         // 指针自身运动带着铁屑走（拖尾感）
    spring: 0.055,       // 回位弹簧
    damping: 0.9,        // 每帧阻尼
    pointerLerp: 0.18,   // 指针平滑

    /* 外观 */
    restLen: 3.6,        // 远离磁铁时的长度
    growLen: 11,         // 靠近磁铁时多长出来多少
    swirlPerPx: 0.022,   // 指针速度 → 旋涡角
    swirlMax: 0.52,
    swirlIdle: 0.15,     // 静止时也有一点涡旋
    buckets: 5,          // 色桶数量 = draw call 数量
    colors: [[239, 231, 218], [210, 112, 63]], // 骨白 → 铜
    glowColor: [210, 112, 63],
    glowAlpha: 0.4,
    // 'lighter'（深色底，叠加发光）| 'source-over'（浅色底，正常叠）
    composite: 'lighter',

    /* 行为 */
    auto: true,          // 没人碰时自己巡游
    autoSpeed: 1,        // 巡游速度倍率
    keyboard: false,     // 方向键移动磁铁（会 preventDefault，宿主页慎开）
    pointerTarget: 'window', // 'window' | 'self'
    startPointer: [0.62, 0.44], // 初始位置（占宽高比例）
    reducedMotion: 'auto',  // 'auto' | 'on' | 'off'
    onReady: null,
    onStats: null,       // 每 ~240ms 一次
    onStatic: null,      // 进入静止降级时
  };

  var instances = [];

  function assign(target) {
    for (var i = 1; i < arguments.length; i++) {
      var src = arguments[i];
      if (!src) continue;
      for (var k in src) {
        if (Object.prototype.hasOwnProperty.call(src, k)) target[k] = src[k];
      }
    }
    return target;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function create(host, options) {
    var CFG = assign({}, DEFAULTS, options || {});

    var reduceMq = global.matchMedia
      ? global.matchMedia('(prefers-reduced-motion: reduce)')
      : { matches: false, addEventListener: null, addListener: null };

    function wantReduced() {
      if (CFG.reducedMotion === 'on') return true;
      if (CFG.reducedMotion === 'off') return false;
      return !!reduceMq.matches;
    }

    /* ---------- 宿主与画布 ---------- */
    host.classList.add('iron-filings');
    var canvas = document.createElement('canvas');
    canvas.className = 'iron-filings__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    assign(canvas.style, {
      position: 'absolute',
      top: '0',
      right: '0',
      bottom: '0',
      left: '0',
      width: '100%',
      height: '100%',
      display: 'block',
      pointerEvents: 'none',
    });
    // 放在第一个子节点：宿主的其它覆盖层（网格、文字）自然盖在它上面
    if (host.firstChild) host.insertBefore(canvas, host.firstChild);
    else host.appendChild(canvas);

    var ctx = canvas.getContext('2d', { alpha: true, desynchronized: true });

    /* ---------- 状态 ---------- */
    var st = {
      w: 0, h: 0, dpr: 1, n: 0,
      R: 200, R2: 40000,
      hx: null, hy: null, px: null, py: null, vx: null, vy: null,
      offX: null, offY: null, rdx: null, rdy: null, bucket: null,
      time: 0,
      auto: CFG.auto,
      ptr: { x: 0, y: 0, tx: 0, ty: 0, init: false, mvx: 0, mvy: 0 },
      glow: null,
      destroyed: false,
    };

    var bucketColor = [];
    var bucketAlpha = [];
    var bucketWidth = [];

    function buildPalette() {
      bucketColor.length = 0;
      bucketAlpha.length = 0;
      bucketWidth.length = 0;
      var from = CFG.colors[0];
      var to = CFG.colors[CFG.colors.length - 1];
      for (var b = 0; b < CFG.buckets; b++) {
        var t = CFG.buckets > 1 ? b / (CFG.buckets - 1) : 0;
        bucketColor.push(
          'rgb(' +
            Math.round(from[0] + (to[0] - from[0]) * t) + ' ' +
            Math.round(from[1] + (to[1] - from[1]) * t) + ' ' +
            Math.round(from[2] + (to[2] - from[2]) * t) + ')'
        );
        bucketAlpha.push(0.5 + t * 0.46);
        bucketWidth.push(1.05 + t * 0.85);
      }
    }

    /* ---------- 磁铁辉光精灵（只渲一次） ---------- */
    function makeGlow() {
      var S = 256;
      var c = document.createElement('canvas');
      c.width = S;
      c.height = S;
      var g = c.getContext('2d');
      var col = CFG.glowColor;
      var a = CFG.glowAlpha;
      var grd = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
      grd.addColorStop(0, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + a + ')');
      grd.addColorStop(0.3, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + a * 0.3 + ')');
      grd.addColorStop(1, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',0)');
      g.fillStyle = grd;
      g.fillRect(0, 0, S, S);
      return c;
    }

    /* ---------- 建粒子 ---------- */
    function build() {
      var w = st.w;
      var h = st.h;

      var gap = w < CFG.narrowWidth ? CFG.gapNarrow : CFG.gap;
      var cols = 0;
      var rows = 0;

      // 超过上限就拉开间距重算，保证 4K 屏也不会爆
      for (var guard = 0; guard < 40; guard++) {
        cols = Math.ceil(w / gap) + 1;
        rows = Math.ceil(h / gap) + 1;
        if (cols * rows <= CFG.maxParticles) break;
        gap += 2;
      }

      var n = cols * rows;
      var ox = (w - (cols - 1) * gap) / 2;
      var oy = (h - (rows - 1) * gap) / 2;
      var cx = w / 2;
      var cy = h / 2;

      var hx = new Float32Array(n);
      var hy = new Float32Array(n);
      var px = new Float32Array(n);
      var py = new Float32Array(n);
      var vx = new Float32Array(n);
      var vy = new Float32Array(n);
      var offX = new Float32Array(n);
      var offY = new Float32Array(n);
      var rdx = new Float32Array(n);
      var rdy = new Float32Array(n);
      var bucket = new Uint8Array(n);

      var i = 0;
      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++, i++) {
          // 原位 = 网格 + 抖动，看上去才像一盘铁粉而不是矩阵
          var ax = ox + c * gap + (Math.random() - 0.5) * gap * 0.34;
          var ay = oy + r * gap + (Math.random() - 0.5) * gap * 0.34;
          hx[i] = ax;
          hy[i] = ay;

          // 开场：从原位往外拉开一段，靠弹簧吸回来，形成一次收束
          var s = Math.random();
          px[i] = ax + (ax - cx) * s * 0.9;
          py[i] = ay + (ay - cy) * s * 0.9;

          // 静止朝向：几组中频正弦叠一点随机。
          // 频率太低会连成一片「下斜的雨」，太随机又像噪点，
          // 这个组合大约 100px 一个朝向团，读起来像被抹过的铁粉。
          var a =
            Math.sin(ax * 0.031) * 1.9 +
            Math.cos(ay * 0.027) * 1.7 +
            Math.sin((ax - ay) * 0.019) * 0.9 +
            (Math.random() - 0.5) * 0.9;
          rdx[i] = Math.cos(a);
          rdy[i] = Math.sin(a);
          offX[i] = rdx[i] * CFG.restLen;
          offY[i] = rdy[i] * CFG.restLen;
          bucket[i] = 0;
        }
      }

      st.offX = offX;
      st.offY = offY;
      st.rdx = rdx;
      st.rdy = rdy;
      st.bucket = bucket;
      st.n = n;
      st.hx = hx;
      st.hy = hy;
      st.px = px;
      st.py = py;
      st.vx = vx;
      st.vy = vy;

      st.R = Math.max(CFG.radiusMin, Math.min(CFG.radiusMax, Math.min(w, h) * CFG.radiusFactor));
      st.R2 = st.R * st.R;

      if (typeof CFG.onReady === 'function') {
        CFG.onReady({ particles: n, radius: st.R, static: wantReduced() });
      }
    }

    /* ---------- 尺寸 ---------- */
    function resize() {
      if (st.destroyed) return;
      var rect = host.getBoundingClientRect();
      var dpr = Math.min(global.devicePixelRatio || 1, CFG.maxDpr);
      st.w = Math.max(1, Math.round(rect.width));
      st.h = Math.max(1, Math.round(rect.height));
      st.dpr = dpr;

      canvas.width = Math.round(st.w * dpr);
      canvas.height = Math.round(st.h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = 'round';

      build();

      if (!st.ptr.init) {
        st.ptr.x = st.w * CFG.startPointer[0];
        st.ptr.y = st.h * CFG.startPointer[1];
        st.ptr.tx = st.ptr.x;
        st.ptr.ty = st.ptr.y;
        st.ptr.init = true;
      }

      if (wantReduced()) drawStatic();
    }

    /* ---------- 每帧物理（只管位置） ---------- */
    function step(dtMs) {
      var k = Math.min(dtMs / 16.667, 2.5);
      var n = st.n, hx = st.hx, hy = st.hy, px = st.px, py = st.py;
      var vx = st.vx, vy = st.vy, R = st.R, R2 = st.R2;
      var sp = st.ptr;

      var prevX = sp.x;
      var prevY = sp.y;

      var lerp = Math.min(1, CFG.pointerLerp * k);
      sp.x += (sp.tx - sp.x) * lerp;
      sp.y += (sp.ty - sp.y) * lerp;

      // 指针自身速度（给拖尾力用），限幅防止甩太狠
      var mvx = (sp.x - prevX) / k;
      var mvy = (sp.y - prevY) / k;
      if (mvx > 14) mvx = 14; else if (mvx < -14) mvx = -14;
      if (mvy > 14) mvy = 14; else if (mvy < -14) mvy = -14;
      sp.mvx = mvx;
      sp.mvy = mvy;

      var damp = Math.pow(CFG.damping, k);
      var spring = CFG.spring * k;
      var pull = CFG.pull * k;
      var trail = CFG.trail * k;
      var mx = sp.x;
      var my = sp.y;

      for (var i = 0; i < n; i++) {
        var x = px[i];
        var y = py[i];
        var vxi = vx[i];
        var vyi = vy[i];

        var dx = mx - x;
        var dy = my - y;
        var d2 = dx * dx + dy * dy;

        if (d2 < R2) {
          var d = Math.sqrt(d2) + 1e-4;
          var t = d / R;
          var f = 1 - t;
          var ff = f * f;
          var nx = dx / d;
          var ny = dy / d;

          // 向心吸力
          vxi += nx * ff * pull;
          vyi += ny * ff * pull;

          // 指针甩动时带着铁屑走
          vxi += mvx * ff * trail;
          vyi += mvy * ff * trail;
        }

        // 回位弹簧 + 阻尼
        vxi += (hx[i] - x) * spring;
        vyi += (hy[i] - y) * spring;
        vxi *= damp;
        vyi *= damp;

        vx[i] = vxi;
        vy[i] = vyi;
        px[i] = x + vxi;
        py[i] = y + vyi;
      }
    }

    /* ---------- 每帧渲染（朝向 + 长度 + 配色） ---------- */
    function render() {
      var w = st.w;
      var h = st.h;
      var n = st.n, px = st.px, py = st.py;
      var offX = st.offX, offY = st.offY, rdx = st.rdx, rdy = st.rdy, bucket = st.bucket;
      var ptr = st.ptr, R = st.R, R2 = st.R2;

      ctx.clearRect(0, 0, w, h);
      // 深色底用 'lighter'（叠加发光）；浅色底必须用 'source-over'，
      // 不然骨白/石墨色叠在纸上会越叠越白，什么都看不见。
      ctx.globalCompositeOperation = CFG.composite === 'source-over' ? 'source-over' : 'lighter';

      // 磁铁辉光（glowAlpha 为 0 时整块跳过：浅底上那团光是个污渍）
      if (CFG.glowAlpha > 0) {
        var glowSize = R * 1.5;
        ctx.globalAlpha = 1;
        ctx.drawImage(st.glow, ptr.x - glowSize / 2, ptr.y - glowSize / 2, glowSize, glowSize);
      }

      // 全盘共用一个旋涡角：指针往哪甩，磁场就往哪边绕
      var swirl = ptr.mvx * CFG.swirlPerPx;
      if (swirl > CFG.swirlMax) swirl = CFG.swirlMax;
      else if (swirl < -CFG.swirlMax) swirl = -CFG.swirlMax;
      swirl += Math.sin(st.time * 0.0004) * CFG.swirlIdle;

      var cs = Math.cos(swirl);
      var sn = Math.sin(swirl);
      var mx = ptr.x;
      var my = ptr.y;
      var restLen = CFG.restLen;
      var growLen = CFG.growLen;
      var B = CFG.buckets - 1;

      for (var i = 0; i < n; i++) {
        var dx = mx - px[i];
        var dy = my - py[i];
        var d2 = dx * dx + dy * dy;

        var f = 0;
        var tgx = 0;
        var tgy = 0;

        if (d2 < R2) {
          var d = Math.sqrt(d2) + 1e-4;
          var t = d / R;
          var g = 1 - t;
          f = g * g;
          var nx = dx / d;
          var ny = dy / d;
          // 目标方向 = 指向磁铁，再整体转一个旋涡角
          tgx = nx * cs - ny * sn;
          tgy = nx * sn + ny * cs;
        }

        // 静止朝向 → 目标方向，按远近插值
        var dirx = rdx[i] + (tgx - rdx[i]) * f;
        var diry = rdy[i] + (tgy - rdy[i]) * f;

        // 归一化（两个单位向量插值后长度会短，不补会把线画没）
        var dl = Math.sqrt(dirx * dirx + diry * diry);
        if (dl > 1e-4) {
          var inv = 1 / dl;
          dirx *= inv;
          diry *= inv;
        } else {
          dirx = rdx[i];
          diry = rdy[i];
        }

        var len = restLen + f * growLen;
        offX[i] = dirx * len;
        offY[i] = diry * len;

        // 色桶：越靠近磁铁越暖
        bucket[i] = f > 0.8 ? B : f > 0.55 ? B - 1 : f > 0.3 ? B - 2 : f > 0.1 ? 1 : 0;
      }

      // 按色桶批量 stroke
      for (var b = 0; b < CFG.buckets; b++) {
        ctx.beginPath();
        for (var j = 0; j < n; j++) {
          if (bucket[j] !== b) continue;
          var x = px[j];
          var y = py[j];
          ctx.moveTo(x, y);
          ctx.lineTo(x - offX[j], y - offY[j]);
        }
        ctx.strokeStyle = bucketColor[b];
        ctx.globalAlpha = bucketAlpha[b];
        ctx.lineWidth = bucketWidth[b];
        ctx.stroke();
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }

    /* ---------- 静止降级（prefers-reduced-motion） ---------- */
    function drawStatic() {
      ctx.clearRect(0, 0, st.w, st.h);
      ctx.lineCap = 'round';
      ctx.globalCompositeOperation = 'source-over';

      for (var b = 0; b < 2; b++) {
        ctx.beginPath();
        ctx.strokeStyle = b === 0 ? bucketColor[0] : bucketColor[CFG.buckets - 1];
        ctx.globalAlpha = b === 0 ? 0.55 : 0.3;
        ctx.lineWidth = b === 0 ? 1.05 : 0.9;

        for (var i = b; i < st.n; i += 2) {
          ctx.moveTo(st.hx[i], st.hy[i]);
          ctx.lineTo(st.hx[i] - st.rdx[i] * 3.6, st.hy[i] - st.rdy[i] * 3.6);
        }
        ctx.stroke();
      }

      ctx.globalAlpha = 1;
      if (typeof CFG.onStatic === 'function') CFG.onStatic({ particles: st.n });
    }

    /* ---------- 帧率记录 ---------- */
    var perf = {
      buf: new Float32Array(60),
      i: 0,
      filled: 0,
      fps: 0,
      ms: 0,
      frames: 0,
      start: 0,
      lastHud: 0,
    };

    function track(dt, now) {
      perf.buf[perf.i] = dt;
      perf.i = (perf.i + 1) % perf.buf.length;
      if (perf.filled < perf.buf.length) perf.filled++;
      perf.frames++;

      if (now - perf.lastHud < 240) return;
      perf.lastHud = now;

      var sum = 0;
      for (var j = 0; j < perf.filled; j++) sum += perf.buf[j];
      perf.ms = sum / perf.filled;
      perf.fps = perf.ms > 0 ? 1000 / perf.ms : 0;

      if (typeof CFG.onStats === 'function') {
        CFG.onStats({
          fps: Math.round(perf.fps),
          ms: Math.round(perf.ms * 10) / 10,
          particles: st.n,
          frames: perf.frames,
        });
      }
    }

    /* ---------- 自动巡游（没人碰的时候） ---------- */
    function autoTarget(t) {
      var tt = t * 0.00021 * CFG.autoSpeed;
      return {
        x:
          st.w * 0.62 +
          Math.cos(tt * 1.63) * st.w * 0.19 +
          Math.sin(tt * 0.87) * st.w * 0.07,
        y: st.h * 0.44 + Math.sin(tt * 1.21) * st.h * 0.2,
      };
    }

    /* ---------- 主循环 ---------- */
    var raf = 0;
    var last = 0;

    function loop(now) {
      if (!last) {
        last = now;
        perf.start = now;
      }
      var dt = now - last;
      last = now;
      if (dt > 64) dt = 64; // 标签页切回来别炸
      st.time += dt;

      if (st.auto) {
        var a = autoTarget(st.time);
        st.ptr.tx = a.x;
        st.ptr.ty = a.y;
      }

      step(dt);
      render();
      track(dt, now);

      raf = global.requestAnimationFrame(loop);
    }

    function stop() {
      if (raf) global.cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
    }

    function start() {
      stop();
      last = 0;
      raf = global.requestAnimationFrame(loop);
    }

    /* ---------- 交互 ---------- */
    function wake() {
      if (st.auto) {
        // 从自动巡游切到跟手：目标对齐当前位置，避免瞬移
        st.ptr.tx = st.ptr.x;
        st.ptr.ty = st.ptr.y;
        st.auto = false;
      }
    }

    function localPoint(e) {
      var rect = host.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }

    function onPointer(e) {
      wake();
      var p = localPoint(e);
      st.ptr.tx = p.x;
      st.ptr.ty = p.y;
    }

    function onKey(e) {
      var KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
      if (KEYS.indexOf(e.key) === -1) return;
      wake();
      var stepPx = e.shiftKey ? 64 : 28;
      if (e.key === 'ArrowUp') st.ptr.ty -= stepPx;
      if (e.key === 'ArrowDown') st.ptr.ty += stepPx;
      if (e.key === 'ArrowLeft') st.ptr.tx -= stepPx;
      if (e.key === 'ArrowRight') st.ptr.tx += stepPx;
      st.ptr.tx = clamp(st.ptr.tx, 0, st.w);
      st.ptr.ty = clamp(st.ptr.ty, 0, st.h);
      e.preventDefault();
    }

    var pointerHost = CFG.pointerTarget === 'self' ? host : global;
    pointerHost.addEventListener('pointermove', onPointer, { passive: true });
    pointerHost.addEventListener('pointerdown', onPointer, { passive: true });
    if (CFG.keyboard) global.addEventListener('keydown', onKey);

    /* ---------- 尺寸变化（防抖） ---------- */
    var resizeTimer = 0;
    var ro = null;
    if (global.ResizeObserver) {
      ro = new global.ResizeObserver(function () {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(resize, 120);
      });
      ro.observe(host);
    } else {
      global.addEventListener('resize', resize);
    }

    /* ---------- 标签页隐藏时停渲染 ---------- */
    function onVisibility() {
      if (st.destroyed) return;
      if (document.hidden) stop();
      else if (!wantReduced()) start();
    }
    document.addEventListener('visibilitychange', onVisibility);

    /* ---------- 降级开关联动 ---------- */
    function onReduceChange() {
      if (st.destroyed) return;
      if (wantReduced()) {
        stop();
        drawStatic();
      } else {
        start();
      }
    }
    if (reduceMq.addEventListener) reduceMq.addEventListener('change', onReduceChange);
    else if (reduceMq.addListener) reduceMq.addListener(onReduceChange);

    /* ---------- 实例 API ---------- */
    var api = {
      version: VERSION,
      host: host,
      canvas: canvas,
      config: CFG,

      // 和 VaultGraph / SevenZones 保持同名，站点那边好统一处理
      get reducedMotion() { return wantReduced(); },
      get running() { return !!raf; },

      stats: function () {
        return {
          fps: Math.round(perf.fps * 10) / 10,
          ms: Math.round(perf.ms * 100) / 100,
          particles: st.n,
          frames: perf.frames,
          radius: Math.round(st.R),
          reduced: wantReduced(),
        };
      },

      // 真实单帧成本：连续跑 n 帧 step+render，取平均。
      // 浏览器里 rAF 被垂直同步卡在 60/120，只能看出「够不够」，
      // 这个数才是「还剩多少余量」。
      benchmark: function (frames) {
        var count = Math.max(1, (frames || 120) | 0);
        var t0 = performance.now();
        for (var i = 0; i < count; i++) {
          step(16.667);
          render();
        }
        var ms = (performance.now() - t0) / count;
        return {
          particles: st.n,
          msPerFrame: Math.round(ms * 1000) / 1000,
          frameBudget60: Math.round((ms / 16.667) * 1000) / 10, // 占 60Hz 一帧的百分比
        };
      },

      // 连续采样帧间隔。headless 里 rAF 没锁垂直同步，这个分布是「算力上界」；
      // 真机上就算锁到 60Hz，p95 远小于 16.7ms 就说明不会掉帧。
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
              global.requestAnimationFrame(tick);
              return;
            }
            if (!arr.length) {
              resolve({ frames: 0 });
              return;
            }
            arr.sort(function (a, b) { return a - b; });
            var q = function (p) { return arr[Math.min(arr.length - 1, Math.floor(p * arr.length))]; };
            resolve({
              frames: arr.length,
              windowMs: Math.round(now - t0),
              p50: Math.round(q(0.5) * 100) / 100,
              p95: Math.round(q(0.95) * 100) / 100,
              max: Math.round(arr[arr.length - 1] * 100) / 100,
              over16ms: arr.filter(function (v) { return v > 16.7; }).length,
            });
          };
          global.requestAnimationFrame(tick);
        });
      },

      setOptions: function (patch) {
        if (st.destroyed) return api;
        var colorsChanged = patch && (patch.colors || patch.glowColor || patch.glowAlpha || patch.buckets);
        var gridChanged = patch && (
          'gap' in patch || 'gapNarrow' in patch || 'maxParticles' in patch ||
          'radiusFactor' in patch || 'radiusMin' in patch || 'radiusMax' in patch
        );
        assign(CFG, patch || {});

        if (colorsChanged || patch.buckets) {
          buildPalette();
          st.glow = makeGlow();
        }
        if (!gridChanged) {
          // 只改力/长度这类参数不必重建粒子
          if (wantReduced()) drawStatic(); else if (!raf) start();
          return api;
        }

        stop();
        resize();
        if (!wantReduced()) start();
        return api;
      },

      pause: stop,
      resume: function () {
        if (!st.destroyed && !wantReduced()) start();
      },

      destroy: function () {
        if (st.destroyed) return;
        st.destroyed = true;
        stop();
        clearTimeout(resizeTimer);
        if (ro) ro.disconnect();
        else global.removeEventListener('resize', resize);
        pointerHost.removeEventListener('pointermove', onPointer);
        pointerHost.removeEventListener('pointerdown', onPointer);
        if (CFG.keyboard) global.removeEventListener('keydown', onKey);
        document.removeEventListener('visibilitychange', onVisibility);
        if (reduceMq.removeEventListener) reduceMq.removeEventListener('change', onReduceChange);
        else if (reduceMq.removeListener) reduceMq.removeListener(onReduceChange);
        if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
        var at = instances.indexOf(api);
        if (at >= 0) instances.splice(at, 1);
      },
    };

    Object.defineProperty(api, 'pointer', {
      enumerable: true,
      get: function () {
        return {
          x: Math.round(st.ptr.x),
          y: Math.round(st.ptr.y),
          auto: st.auto,
        };
      },
    });

    /* ---------- 起 ---------- */
    buildPalette();
    st.glow = makeGlow();
    resize();

    if (wantReduced()) drawStatic();
    else start();

    instances.push(api);
    return api;
  }

  function mount(target, options) {
    var host = typeof target === 'string' ? document.querySelector(target) : target;
    if (!host) throw new Error('IronFilings.mount: 找不到宿主容器');
    // 宿主得是定位元素，否则 canvas 的 absolute 会跑到别处去。
    // 只在真是 static 时才动手，别把 .stage 的 fixed 覆盖成 relative。
    var pos = global.getComputedStyle ? global.getComputedStyle(host).position : 'static';
    if (!pos || pos === 'static') host.style.position = 'relative';
    return create(host, options);
  }

  global.IronFilings = {
    version: VERSION,
    mount: mount,
    instances: instances,
    defaults: DEFAULTS,
  };
})(window);
