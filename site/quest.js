(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const E = window.QuestEngine;
  let plan = { main: [], side: [] };
  let history = [];
  let selected = null;
  let dragged = null;
  let lastReport = null;

  const glyphs = { camp: '营', scout: '察', herbs: '草', bridge: '桥', potion: '剂', escort: '护', gate: '门', tower: '塔' };
  const $task = id => E.byId.get(id);
  const allPlaced = () => [...plan.main, ...plan.side];
  const unplaced = () => E.tasks.filter(task => !allPlaced().includes(task.id));

  function announce(text, state = '') {
    $('selection').textContent = text;
    $('selection').dataset.state = state;
  }

  function remember(next) {
    history.push(E.copyPlan(plan));
    if (history.length > 30) history.shift();
    plan = E.copyPlan(next);
    selected = selected && allPlaced().includes(selected) ? selected : null;
    render();
  }

  function select(id) {
    selected = selected === id ? null : id;
    const task = selected && $task(selected);
    announce(task ? `已选「${task.title}」 · 用车道按钮安置，或拖到另一条车道。` : '点击或拖动节点开始安排。', task ? 'selected' : '');
    renderSelection();
  }

  function renderSelection() {
    document.querySelectorAll('.task-card').forEach(card => card.setAttribute('aria-selected', String(card.dataset.id === selected)));
    document.querySelectorAll('.task-card').forEach(card => {
      card.classList.toggle('is-dependency', selected && $task(selected)?.deps.includes(card.dataset.id));
    });
  }

  function card(task, lane, index) {
    const article = document.createElement('article');
    article.className = 'task-card';
    article.dataset.id = task.id;
    article.dataset.lane = lane || 'pool';
    article.setAttribute('role', 'listitem');
    article.setAttribute('tabindex', '0');
    article.setAttribute('aria-selected', String(task.id === selected));
    article.draggable = true;
    article.title = `${task.title} · ${task.days} 天 · 前置 ${task.deps.length ? task.deps.map(id => $task(id).short).join('、') : '无'}`;
    const glyph = document.createElement('span');
    glyph.className = 'task-glyph'; glyph.setAttribute('aria-hidden', 'true'); glyph.textContent = glyphs[task.id] || '·';
    const copy = document.createElement('span'); copy.className = 'task-copy';
    const strong = document.createElement('strong'); strong.textContent = task.title;
    const small = document.createElement('small'); small.textContent = `${task.days} 天 · ${task.role}${task.deps.length ? ' · 前置 ' + task.deps.map(id => $task(id).short).join('、') : ''}`;
    copy.append(strong, small);
    article.append(glyph, copy);
    if (lane) {
      const actions = document.createElement('span'); actions.className = 'task-actions';
      const up = document.createElement('button'); up.type = 'button'; up.textContent = '↑'; up.title = '上移'; up.disabled = index === 0;
      const down = document.createElement('button'); down.type = 'button'; down.textContent = '↓'; down.title = '下移'; down.disabled = index === plan[lane].length - 1;
      const moveOut = document.createElement('button'); moveOut.type = 'button'; moveOut.textContent = '池'; moveOut.title = '移回任务池';
      up.addEventListener('click', event => { event.stopPropagation(); remember(E.reorder(plan, lane, index, -1)); });
      down.addEventListener('click', event => { event.stopPropagation(); remember(E.reorder(plan, lane, index, 1)); });
      moveOut.addEventListener('click', event => { event.stopPropagation(); remember(E.remove(plan, task.id)); announce(`「${task.title}」已移回任务池。`); });
      actions.append(up, down, moveOut); article.append(actions);
    }
    article.addEventListener('click', event => { if (!event.target.closest('button')) select(task.id); });
    article.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); select(task.id); }
      if (lane && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
        event.preventDefault(); remember(E.reorder(plan, lane, index, event.key === 'ArrowUp' ? -1 : 1));
      }
    });
    article.addEventListener('dragstart', event => {
      dragged = task.id; event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', task.id);
      requestAnimationFrame(() => article.classList.add('dragging'));
    });
    article.addEventListener('dragend', () => { dragged = null; article.classList.remove('dragging'); document.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over')); });
    return article;
  }

  function render() {
    const pool = $('pool'); pool.replaceChildren();
    unplaced().forEach(task => pool.append(card(task, null, 0)));
    for (const lane of ['main', 'side']) {
      const list = document.querySelector(`.lane-list[data-lane="${lane}"]`);
      list.replaceChildren();
      plan[lane].forEach((id, index) => list.append(card($task(id), lane, index)));
    }
    $('undo').disabled = history.length === 0;
    renderSelection();
    installDropTargets();
  }

  function installDropTargets() {
    document.querySelectorAll('.lane,.lane-list').forEach(target => {
      target.ondragover = event => { event.preventDefault(); target.classList.add('drag-over'); };
      target.ondragleave = () => target.classList.remove('drag-over');
      target.ondrop = event => {
        event.preventDefault(); target.classList.remove('drag-over');
        const id = dragged || event.dataTransfer.getData('text/plain');
        if (!id) return;
        const lane = target.dataset.lane;
        const cardTarget = event.target.closest('.task-card');
        const index = cardTarget && cardTarget.dataset.lane === lane ? plan[lane].indexOf(cardTarget.dataset.id) : plan[lane].length;
        remember(E.move(plan, id, lane, index));
        announce(`「${$task(id).title}」已放入${E.laneNames[lane]}。`);
      };
    });
    $('pool').ondragover = event => { event.preventDefault(); $('pool').classList.add('drag-over'); };
    $('pool').ondragleave = () => $('pool').classList.remove('drag-over');
    $('pool').ondrop = event => {
      event.preventDefault(); $('pool').classList.remove('drag-over');
      const id = dragged || event.dataTransfer.getData('text/plain');
      if (id) { remember(E.remove(plan, id)); announce(`「${$task(id).title}」已移回任务池。`); }
    };
  }

  function place(lane) {
    if (!selected) { announce('先点选一个任务，再选择要放入的车道。'); return; }
    const task = $task(selected);
    remember(E.move(plan, selected, lane));
    announce(`「${task.title}」已放入${E.laneNames[lane]}，可以继续安排下一个节点。`);
  }

  function renderTimeline(report) {
    const timeline = $('timeline'); timeline.replaceChildren();
    if (!report.timeline.length) { timeline.innerHTML = '<p class="empty-result">任务尚未排完整，先根据诊断补齐节点。</p>'; return; }
    const days = Math.max(report.total || 1, 1);
    const grid = document.createElement('div'); grid.className = 'time-grid has-labels'; grid.style.setProperty('--days', days);
    for (let day = 0; day < days; day++) {
      const label = document.createElement('span'); label.className = 'day-label'; label.style.setProperty('--day', day); label.textContent = `第${day + 1}天`; grid.append(label);
    }
    for (const lane of ['main', 'side']) {
      const label = document.createElement('span'); label.className = `lane-label ${lane}`; label.textContent = E.laneNames[lane]; label.style.gridColumn = '1'; label.style.gridRow = lane === 'main' ? '2' : '3'; grid.append(label);
    }
    report.timeline.forEach(item => {
      const bar = document.createElement('div'); bar.className = `bar ${item.lane}`; bar.style.setProperty('--start', item.start); bar.style.setProperty('--span', item.task.days); bar.title = `${item.task.title} · 第 ${item.start + 1}–${item.end} 天`;
      const strong = document.createElement('strong'); strong.textContent = item.task.short;
      const small = document.createElement('small'); small.textContent = `${item.start + 1}–${item.end}天`;
      bar.append(strong, small); grid.append(bar);
    });
    timeline.append(grid);
  }

  function showReport(report) {
    lastReport = report;
    $('days').textContent = report.total ? `第 ${report.total} 天完成` : '存在冲突';
    $('report').className = report.success ? 'report-good' : 'report-bad';
    $('report').replaceChildren();
    const title = document.createElement('b'); title.textContent = report.success ? '这套排法跑通了' : '队伍还没法按时出发';
    const detail = document.createElement('span'); detail.textContent = report.success ? `两条车道在第 ${report.total} 天完成，期限还剩 ${E.deadline - report.total} 天。` : E.hint(plan);
    $('report').append(title, detail);
    const diagnostics = $('diagnostics'); diagnostics.replaceChildren();
    report.diagnostics.forEach(item => {
      const row = document.createElement('div'); row.className = `diagnostic ${item.tone}`;
      const heading = document.createElement('b'); heading.textContent = item.title; row.append(heading, item.detail); diagnostics.append(row);
    });
    renderTimeline(report);
    $('replay').hidden = !report.timeline.length;
    addAttempt(report);
  }

  function addAttempt(report) {
    $('attempts').hidden = false;
    const list = $('attempt-list'); const item = document.createElement('li'); item.className = report.success ? 'good' : 'bad';
    const path = ['main', 'side'].map(lane => `${E.laneNames[lane]} ${plan[lane].map(id => $task(id).short).join('→') || '—'}`).join('　');
    item.innerHTML = `<span>${report.success ? '✓' : '×'} ${report.total ? '第 ' + report.total + ' 天' : '未完成'}</span><span>${path}</span>`;
    list.prepend(item); while (list.children.length > 4) list.lastElementChild.remove();
    $('attempt-count').textContent = `最近 ${list.children.length} 次`;
  }

  function run() { if (!allPlaced().length) { announce('先把营火放进一条车道。'); return; } showReport(E.validate(plan)); }

  function reset() {
    plan = { main: [], side: [] }; history = []; selected = null; lastReport = null; $('attempts').hidden = true; $('attempt-list').replaceChildren(); $('days').textContent = '尚未运行';
    $('report').className = ''; $('report').replaceChildren(Object.assign(document.createElement('b'), { textContent: '等待你的第一步' }), Object.assign(document.createElement('span'), { textContent: '营火是所有任务的共同前置。先把它放进一条车道。' })); $('diagnostics').replaceChildren(); $('timeline').innerHTML = '<p class="empty-result">运行排法后，这里会显示两条车道的并行节奏。</p>'; $('replay').hidden = true; announce('点击或拖动节点开始安排。'); render();
  }

  function help() {
    $('dialog-title').textContent = '三步排出一支准时队伍'; $('dialog-content').replaceChildren();
    const lines = [
      ['① 放节点', '点击任务节点，再按「放到主线」或「放到支线」。桌面可直接拖拽，触屏用点选。'],
      ['② 看前置', '每个节点的卡片会写明前置条件。同一车道从上到下排队，两条车道可以并行。'],
      ['③ 跑一遍', '运行后看时间轴和诊断。红色会指出冲突边，撤销、重排，再运行即可。']
    ];
    lines.forEach(([title, text]) => { const p = document.createElement('p'); p.className = 'key'; const b = document.createElement('b'); b.textContent = title; p.append(b, document.createTextNode(' · ' + text)); $('dialog-content').append(p); });
    const p = document.createElement('p'); p.textContent = '这是一份离线模拟，不连接真实任务系统。目标是把依赖关系变成一眼能复核的节奏。'; $('dialog-content').append(p);
    $('dialog').showModal();
  }

  $('run').addEventListener('click', run); $('reset').addEventListener('click', reset); $('help').addEventListener('click', help); $('hint').addEventListener('click', () => announce(E.hint(plan), 'selected'));
  $('undo').addEventListener('click', () => { if (!history.length) return; plan = history.pop(); render(); announce('已撤销上一步安排。'); });
  $('replay').addEventListener('click', () => { if (lastReport) showReport(lastReport); });
  document.querySelectorAll('.lane-drop').forEach(button => button.addEventListener('click', () => place(button.dataset.lane)));
  reset(); $('loading').hidden = true; $('main'); document.querySelector('main').hidden = false;
})();
