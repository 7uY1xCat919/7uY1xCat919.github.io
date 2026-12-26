(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  let state = window.CheckpointEngine.createRound();

  function sourceLabel(source) {
    return {server: '服务端', client: '客户端', design: '策划', recovery: '恢复'}[source] || source;
  }

  function renderTimeline() {
    const list = $('event-timeline');
    list.replaceChildren();
    const events = state.events;
    const gap = window.CheckpointEngine.expectedGap(state.events);
    events.forEach((event, index) => {
      const previous = events[index - 1];
      if (previous && event.seq - previous.seq > 1) {
        const gapRow = document.createElement('li');
        gapRow.className = 'gap-row';
        gapRow.textContent = `序号缺口 ${previous.seq + 1} → ${event.seq - 1}，等待恢复摘要`;
        list.append(gapRow);
      }
      const row = document.createElement('li');
      row.dataset.source = event.source;
      row.innerHTML = `<span class="event-seq">#${event.seq}</span><i class="event-node" aria-hidden="true"></i><div class="event-main"><strong>${event.summary}</strong><small>${event.type} · ${sourceLabel(event.source)} · ${event.work} → ${event.target}</small></div><span class="event-badge" data-state="${event.state}">${event.state === 'pending' ? '待处理' : event.state === 'recovered' ? '已恢复' : '已确认'}</span>`;
      list.append(row);
    });
    $('event-count').textContent = `${events.length} 条`;
    $('metric-gap').textContent = gap.length ? gap.join(', ') : '无';
    $('metric-gap-note').textContent = gap.length ? '先补齐再恢复' : '序号连续';
  }

  function renderSummary() {
    const summary = window.CheckpointEngine.summarize(state);
    $('head-round').textContent = summary.round;
    $('round-id').textContent = summary.round;
    $('round-status').textContent = summary.status === 'gap' ? '发现缺口' : summary.status === 'recovered' ? '已恢复' : '可继续';
    $('metric-highest').textContent = summary.highest;
    $('metric-total').textContent = summary.total;
    $('metric-checkpoint').textContent = summary.checkpoint;
    $('metric-checkpoint-note').textContent = state.checkpoint?.label || '尚未创建';
    $('metric-replay').textContent = summary.replayable;
    $('checkpoint-label').textContent = state.checkpoint?.label || '尚未创建';
    $('checkpoint-time').textContent = state.checkpoint?.at || '—';
    $('action-copy').textContent = summary.gap.length
      ? `当前缺少 ${summary.gap.join('、')}。检查点仍停在 ${summary.checkpoint}，可以先补齐缺口。`
      : summary.status === 'recovered'
        ? '轮次已经恢复。可以回放检查点之后的事件，核对下一站是否收到结果。'
        : '序号连续，可以创建新的检查点并交给下一条工作流。';
    $('recovery-summary').innerHTML = `<div class="summary-block"><span>轮次状态</span><strong>${summary.recovery}</strong></div><div class="summary-block"><span>缺口数量</span><strong>${summary.gap.length}</strong></div><div class="summary-block"><span>待处理事件</span><strong>${summary.pending}</strong></div>`;
    $('history-count').textContent = `${state.history.length} 步`;
    const history = $('recovery-history');
    history.replaceChildren();
    state.history.slice(-8).forEach(item => {
      const li = document.createElement('li');
      li.innerHTML = `<strong>${item.label}</strong><span>#${item.seq} · ${item.kind}</span>`;
      history.append(li);
    });
  }

  function render() {
    window.CheckpointEngine.assertInvariants(state);
    renderTimeline();
    renderSummary();
  }

  function announce(message) {
    $('live-status').textContent = message;
  }

  $('fill-gap').addEventListener('click', () => {
    const before = window.CheckpointEngine.expectedGap(state.events);
    if (!before.length) return announce('当前没有缺口，可以直接创建检查点。');
    state = window.CheckpointEngine.fillGap(state);
    render();
    announce(`已补齐序号 ${before[0]}。检查点仍然保持在 ${state.checkpoint.seq}。`);
  });
  $('make-checkpoint').addEventListener('click', () => {
    const summary = window.CheckpointEngine.summarize(state);
    state = window.CheckpointEngine.makeCheckpoint(state, summary.gap.length ? '缺口前检查点' : '轮次检查点已确认');
    render();
    announce(`检查点已记录在 ${window.CheckpointEngine.summarize(state).checkpoint}。`);
  });
  $('recover-round').addEventListener('click', () => {
    state = window.CheckpointEngine.recover(state);
    render();
    announce('缺口已经补齐，待处理事件转为已恢复，轮次可以继续。');
  });
  $('replay-round').addEventListener('click', () => {
    const replay = window.CheckpointEngine.replay(state);
    render();
    announce(replay.length ? `从检查点 ${state.checkpoint.seq} 回放了 ${replay.length} 条事件。` : '检查点之后没有可回放事件。');
  });
  $('reset-round').addEventListener('click', () => {
    state = window.CheckpointEngine.createRound();
    render();
    announce('已重置到本轮初始状态。');
  });

  $('checkpoint-app').hidden = false;
  $('loading').hidden = true;
  render();
})();
