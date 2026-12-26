(() => {
  'use strict';
  const board = document.getElementById('incident-board');
  if (!board) return;
  const ctx = board.getContext('2d');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const W = 900, H = 320;
  const ink = '#161226', night = '#242042', panel = '#352b57', cream = '#fff2c7';
  const gold = '#ffd567', mint = '#79efd0', red = '#ff806f', violet = '#c58bff';
  let frame = 0, scene = null;
  const layout = sample => {
    const nodes = sample.nodes, result = new Map();
    const root = nodes.find(n => n.kind === 'root') || nodes[0];
    result.set(root.id, { x: 145, y: 158, w: 186, h: 92 });
    const children = nodes.filter(n => n.id !== root.id);
    if (children.length === 1) result.set(children[0].id, { x: 455, y: 158, w: 186, h: 92 });
    else children.forEach((n, i) => result.set(n.id, { x: 455, y: i % 2 ? 218 : 98, w: 186, h: 92 }));
    if (children.length > 2) {
      const last = children[children.length - 1];
      result.set(last.id, { x: 735, y: 158, w: 150, h: 92 });
      children.slice(0, -1).forEach((n, i) => result.set(n.id, { x: 455, y: i % 2 ? 218 : 98, w: 186, h: 92 }));
    }
    return result;
  };
  const fit = () => { const r = board.getBoundingClientRect(); const scale = Math.min(r.width / W, r.height / H) || 1; return { scale, ox: (r.width - W * scale) / 2, oy: (r.height - H * scale) / 2 }; };
  const px = (x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  const text = (v, x, y, size, color, font = '700 14px ui-monospace, monospace') => { ctx.fillStyle = color; ctx.font = font.replace(/\d+px/, `${size}px`); ctx.fillText(String(v), Math.round(x), Math.round(y)); };
  const wrap = (v, x, y, max) => { let line = '', yy = y; ctx.font = '12px "Microsoft YaHei", sans-serif'; for (const ch of String(v)) { const next = line + ch; if (ctx.measureText(next).width > max && line) { text(line, x, yy, 12, '#b9aecf', '400 12px "Microsoft YaHei", sans-serif'); line = ch; yy += 17; } else line = next; } if (line) text(line, x, yy, 12, '#b9aecf', '400 12px "Microsoft YaHei", sans-serif'); };
  const statusColor = status => /故障|复发|放大|分叉/.test(status) ? red : /恢复|收束|晚到/.test(status) ? mint : gold;
  const nodeColor = (node, state) => state.resolved ? mint : node.id === state.nodeId ? gold : statusColor(node.status);
  const drawBackground = () => {
    px(0, 0, W, H, night);
    for (let x = 0; x < W; x += 30) px(x, 53 + ((x / 30) % 3) * 4, 18, 2, '#3c3564');
    for (let i = 0; i < 42; i++) { const x = (i * 83) % W, y = 15 + ((i * 37) % 42); px(x, y, i % 3 ? 2 : 4, 2, i % 4 ? '#7466a1' : '#ffe7a5'); }
    px(0, 260, W, 60, '#1d1935');
    for (let x = 0; x < W; x += 24) { px(x, 264, 13, 3, '#4d3d6e'); px(x + 4, 270, 5, 24, '#2c2748'); px(x + 7, 272, 2, 17, '#66507c'); }
    px(0, 260, W, 4, ink); px(0, 260, W, 2, '#a56b8c');
  };
  const drawServer = (x, y, color) => {
    px(x - 31, y - 25, 62, 49, ink); px(x - 27, y - 21, 54, 41, panel); px(x - 23, y - 17, 46, 5, color);
    px(x - 23, y - 7, 31, 4, '#625582'); px(x - 23, y + 2, 38, 4, '#625582'); px(x - 23, y + 11, 25, 4, '#625582');
    px(x + 18, y - 7, 5, 5, color); px(x + 18, y + 2, 5, 5, color); px(x + 18, y + 11, 5, 5, color);
  };
  const drawCat = (x, floor, walking, alert) => {
    const bob = walking ? Math.round(Math.sin(performance.now() / 130) * 2) : 0;
    const y = floor + bob;
    const fur = '#ffad5d', shade = '#e9693e', white = '#fff1d0';
    px(x + 8, y - 35, 10, 10, ink); px(x + 33, y - 35, 10, 10, ink);
    px(x + 10, y - 33, 7, 8, fur); px(x + 34, y - 33, 7, 8, fur);
    px(x + 12, y - 31, 4, 4, '#f18b8e'); px(x + 35, y - 31, 4, 4, '#f18b8e');
    px(x + 8, y - 28, 36, 25, ink); px(x + 12, y - 26, 28, 20, fur); px(x + 15, y - 25, 22, 15, fur);
    px(x + 15, y - 10, 23, 7, white); px(x + 23, y - 18, 5, 5, ink); px(x + 31, y - 18, 5, 5, ink);
    px(x + 24, y - 17, 2, 2, white); px(x + 32, y - 17, 2, 2, white); px(x + 26, y - 11, 5, 3, '#853448');
    px(x + 15, y - 8, 5, 2, '#fa8584'); px(x + 36, y - 8, 5, 2, '#fa8584');
    px(x + 13, y - 4, 27, 24, ink); px(x + 16, y - 2, 21, 18, shade); px(x + 19, y + 1, 15, 14, white);
    px(x + 15, y + 3, 4, 5, '#ffca57'); px(x + 34, y + 3, 4, 5, '#ffca57');
    const leg = walking ? Math.round(Math.sin(performance.now() / 110) * 3) : 0;
    px(x + 18, y + 14, 7, 8 + leg, ink); px(x + 31, y + 14, 7, 8 - leg, ink);
    px(x + 19, y + 15, 4, 5 + leg, white); px(x + 32, y + 15, 4, 5 - leg, white);
    px(x + 37, y + 1, 18, 5, ink); px(x + 48, y - 7, 8, 12, ink); px(x + 50, y - 7, 5, 8, fur);
    px(x + 51, y - 7, 3, 4, white);
    if (alert) { px(x + 4, y - 45, 52, 3, gold); px(x + 7, y - 54, 4, 8, gold); px(x + 48, y - 54, 4, 8, gold); px(x + 9, y - 58, 42, 3, gold); }
  };
  const drawEdge = (from, to, color, active, offset) => {
    const sx = from.x + from.w, sy = from.y + from.h / 2, tx = to.x, ty = to.y + to.h / 2, mid = sx + Math.max(22, (tx - sx) / 2);
    ctx.strokeStyle = color; ctx.lineWidth = active ? 4 : 2; ctx.setLineDash(active ? [] : [5, 5]); ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(mid, sy); ctx.lineTo(mid, ty); ctx.lineTo(tx, ty); ctx.stroke(); ctx.setLineDash([]);
    if (active) { const t = reduced.matches ? .65 : ((performance.now() / 850 + offset) % 1), phase = t < .5 ? t * 2 : 2 - t * 2; const cx = phase < .5 ? sx + (mid - sx) * phase * 2 : mid + (tx - mid) * (phase - .5) * 2; const cy = phase < .5 ? sy + (ty - sy) * phase * 2 : ty; px(cx - 4, cy - 4, 8, 8, ink); px(cx - 2, cy - 2, 4, 4, color); }
  };
  const drawNode = (node, r, state) => {
    const color = nodeColor(node, state), selected = node.id === state.nodeId;
    px(r.x, r.y, r.w, r.h, ink); px(r.x + 4, r.y + 4, r.w - 8, r.h - 8, '#2c2449'); px(r.x + 4, r.y + 4, r.w - 8, 4, color);
    text(node.kind === 'root' ? 'ROOT CAUSE' : 'CHAIN EVENT', r.x + 12, r.y + 23, 10, color);
    text(node.title, r.x + 12, r.y + 45, 16, cream, '800 16px "Microsoft YaHei", sans-serif');
    text(node.status, r.x + r.w - 55, r.y + 22, 11, color, '700 11px "Microsoft YaHei", sans-serif');
    wrap(node.detail, r.x + 12, r.y + 65, r.w - 24); drawServer(r.x + r.w - 28, r.y + r.h - 24, color);
    if (selected) { px(r.x - 5, r.y + 16, 5, 24, gold); px(r.x + r.w, r.y + 16, 5, 24, gold); }
    if (state.rootCause && node.id === state.nodeId) { px(r.x + r.w - 76, r.y + r.h - 24, 38, 15, red); text('LOCK', r.x + r.w - 70, r.y + r.h - 13, 9, cream); }
    if (state.resolved && node.id === state.nodeId) { px(r.x + 10, r.y + r.h - 24, 40, 15, mint); text('CLEAR', r.x + 15, r.y + r.h - 13, 9, ink); }
  };
  const draw = () => {
    if (!scene) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2), rect = board.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width * dpr)), height = Math.max(1, Math.round(rect.height * dpr));
    if (board.width !== width || board.height !== height) { board.width = width; board.height = height; }
    const { scale, ox, oy } = fit(); ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * ox, dpr * oy); drawBackground();
    const { state, sample, positions } = scene;
    text('阿猫的事故追踪 // LIVE REPLAY', 24, 28, 12, mint); text(state.resolved ? 'RECOVERY CONFIRMED' : state.phase.toUpperCase(), 24, 50, 18, state.resolved ? mint : gold, '800 18px "Microsoft YaHei", sans-serif');
    text(`${sample.label} · ${state.step}/3`, 740, 28, 11, cream, '700 11px "Microsoft YaHei", sans-serif'); text(state.secondary ? 'SECONDARY INCIDENT ACTIVE' : 'PRIMARY INCIDENT STREAM', 650, 50, 10, state.secondary ? red : '#b9aecf', '700 10px ui-monospace, monospace');
    drawServer(73, 153, state.secondary ? red : violet); drawServer(840, 153, state.resolved ? mint : gold);
    sample.nodes.forEach((node, index) => { const parent = node.parent ? sample.nodes.find(n => n.id === node.parent) : null; if (parent) drawEdge(positions.get(parent.id), positions.get(node.id), nodeColor(node, state), state.step >= Math.min(3, index + 1), index); });
    if (state.secondary) { const p = positions.get(sample.nodes[0].id), b = { x: 455, y: 30, w: 186, h: 54 }; drawEdge(p, b, red, true, 3); px(b.x, b.y, b.w, b.h, ink); px(b.x + 4, b.y + 4, b.w - 8, b.h - 8, '#472943'); px(b.x + 4, b.y + 4, b.w - 8, 4, red); text('SECONDARY', b.x + 12, b.y + 24, 10, red); text('二次事故分支', b.x + 12, b.y + 43, 14, cream, '800 14px "Microsoft YaHei", sans-serif'); }
    sample.nodes.forEach(node => drawNode(node, positions.get(node.id), state));
    const root = sample.nodes.find(n => n.kind === 'root') || sample.nodes[0];
    const route = [root, ...sample.nodes.filter(n => n.id !== root.id)];
    const actorNode = route[Math.min(state.step, route.length - 1)] || root;
    const actorRect = positions.get(actorNode.id) || positions.get(root.id);
    const actorX = Math.max(24, Math.min(W - 72, actorRect.x + 8));
    drawCat(actorX, 253, !state.resolved && state.step > 0, state.secondary && !state.rootCause);
    text('阿猫', actorX + 17, 268, 10, cream, '800 10px "Microsoft YaHei", sans-serif');
    px(24, 281, 12, 12, state.secondary ? red : mint); text(state.secondary ? '二次事故已进入链路' : '点击节点或使用下方操作推进事故链', 42, 291, 11, cream, '700 11px "Microsoft YaHei", sans-serif');
    if (state.rootCause) { px(665, 281, 12, 12, gold); text('根因已锁定', 683, 291, 11, gold, '700 11px "Microsoft YaHei", sans-serif'); }
    if (state.resolved) { px(770, 281, 12, 12, mint); text('恢复完成', 788, 291, 11, mint, '700 11px "Microsoft YaHei", sans-serif'); }
    ctx.setTransform(1, 0, 0, 1, 0, 0); if (!reduced.matches) frame = requestAnimationFrame(draw);
  };
  board.addEventListener('click', event => {
    if (!scene) return; const r = board.getBoundingClientRect(), { scale, ox, oy } = fit(); const x = (event.clientX - r.left - ox) / scale, y = (event.clientY - r.top - oy) / scale;
    for (const node of scene.sample.nodes) { const p = scene.positions.get(node.id); if (x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h) { window.dispatchEvent(new CustomEvent('incident-node-select', { detail: node.id })); break; } }
  });
  window.addEventListener('resize', () => { if (scene && reduced.matches) draw(); }); reduced.addEventListener?.('change', () => { cancelAnimationFrame(frame); draw(); });
  window.incidentChainScene = (state, sample) => { cancelAnimationFrame(frame); scene = { state, sample, positions: layout(sample) }; draw(); };
})();
