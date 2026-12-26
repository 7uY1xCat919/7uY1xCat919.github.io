(() => {
  'use strict';
  const engine = window.TownStateEngine;
  const app = document.querySelector('#townStateApp');
  if (!engine || !app) return;
  let state = engine.createState();
  const $ = selector => app.querySelector(selector);
  const statusText = { locked: '未解锁', active: '处理中', done: '已完成', failed: '故障' };
  const laneText = { town: '小镇', server: '服务端', client: '客户端', planner: '策划' };

  function render() {
    const view = engine.view(state);
    $('#roundId').textContent = view.round.id;
    $('#roundTitle').textContent = view.round.title;
    $('#roundSummary').textContent = view.round.summary;
    $('#roundEvent').textContent = view.round.event;
    $('#checkpoint').textContent = view.checkpoint;
    $('#progress').style.setProperty('--progress', `${((view.index + 1) / view.total) * 100}%`);
    $('#advance').disabled = Boolean(view.fault) || view.index >= view.total - 1;
    $('#recover').disabled = !view.fault;
    $('#fault').disabled = Boolean(view.fault);
    $('#liveStatus').textContent = view.fault ? `故障停在${view.fault.station}，请恢复到检查点后继续。` : `当前轮次 ${view.round.id}，${view.round.title}。`;
    const map = $('#stationMap');
    map.replaceChildren(...view.stations.map(station => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `station station--${station.status}${station.id === view.selected.id ? ' is-selected' : ''}`;
      button.dataset.station = station.id;
      button.innerHTML = `<span class="station-lane">${laneText[station.lane]}</span><strong>${station.title}</strong><small>${statusText[station.status]}</small>`;
      button.addEventListener('click', () => { state = engine.select(state, station.id); render(); });
      return button;
    }));
    $('#selectedTitle').textContent = view.selected.title;
    $('#selectedLane').textContent = `${laneText[view.selected.lane]} · ${statusText[view.selected.status]}`;
    $('#selectedDescription').textContent = view.selected.description;
    $('#selectedRule').textContent = view.selected.status === 'locked' ? `完成至 ${engine.ROUNDS[view.selected.readyAt].checkpoint} 后解锁。` : `当前轮次会在 ${engine.ROUNDS[view.selected.readyAt].title} 处理。`;
    const timeline = $('#timeline');
    timeline.replaceChildren(...view.history.slice(0, 6).map(item => {
      const li = document.createElement('li');
      li.className = `timeline-item timeline-item--${item.type}`;
      li.innerHTML = `<span class="timeline-dot" aria-hidden="true"></span><div><b>${item.round}</b><p>${item.text}</p></div>`;
      return li;
    }));
  }

  $('#advance').addEventListener('click', () => { state = engine.advance(state); render(); });
  $('#fault').addEventListener('click', () => { state = engine.injectFault(state); render(); });
  $('#recover').addEventListener('click', () => { state = engine.recover(state); render(); });
  $('#reset').addEventListener('click', () => { state = engine.reset(); render(); });
  document.addEventListener('keydown', event => {
    if (event.target.matches('input, textarea, select')) return;
    if (event.key === 'ArrowRight' || event.key === 'n') { event.preventDefault(); state = engine.advance(state); render(); }
    if (event.key === 'r') { event.preventDefault(); state = engine.recover(state); render(); }
  });
  render();
  app.hidden = false;
  document.querySelector('#loading')?.setAttribute('hidden', '');
})();
