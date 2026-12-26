(function bootSyncBridge() {
  'use strict';

  const Engine = window.SyncBridgeEngine;
  if (!Engine) return;

  const $ = (id) => document.getElementById(id);
  const refs = {
    start: $('start-replay'),
    advance: $('advance-replay'),
    auto: $('auto-replay'),
    retry: $('retry-resource'),
    reset: $('reset-replay'),
    failFirst: $('fail-first'),
    status: $('live-status'),
    timeline: $('bridge-timeline'),
    stepMap: $('step-map'),
    clientCard: $('client-card'),
    serverCard: $('server-card'),
    resourceCard: $('resource-card'),
    eventCard: $('event-card'),
    clientMarker: $('client-marker'),
    clientRevision: $('client-revision'),
    clientScore: $('client-score'),
    clientInventory: $('client-inventory'),
    serverRevision: $('server-revision'),
    serverScore: $('server-score'),
    serverInventory: $('server-inventory'),
    resourceStatus: $('resource-status'),
    resourceKey: $('resource-key'),
    resourceAttempts: $('resource-attempts'),
    eventStatus: $('event-status'),
    eventLabel: $('event-label'),
    eventId: $('event-id'),
    phaseBadge: $('phase-badge'),
    predictions: $('metric-predictions'),
    rollbacks: $('metric-rollbacks'),
    retries: $('metric-retries')
  };

  const PHASE_LABELS = {
    idle: '等待',
    predicted: '预测中',
    rollback: '回滚中',
    loading: '加载中',
    failed: '资源失败',
    converged: '已收敛'
  };
  const PHASE_TONES = {
    idle: 'neutral',
    predicted: 'prediction',
    rollback: 'rollback',
    loading: 'loading',
    failed: 'failure',
    converged: 'success'
  };
  const PHASE_STATUS = {
    idle: '等待 bus 事件进入。',
    predicted: '客户端已先行显示奖励，点击「下一步」接收权威校正。',
    rollback: '版本不一致，客户端正在撤回预测并覆盖为权威快照。',
    loading: '权威快照已保留，正在请求缺失资源。',
    failed: '资源请求失败，权威快照仍在桥上。点击「重试资源」继续。',
    converged: '资源就绪，客户端与权威快照已完全一致。'
  };

  const engine = new Engine({ failFirstResource: refs.failFirst.checked });
  let autoTimer = 0;

  function formatInventory(items) {
    return items.length ? items.join('、') : '空';
  }

  function stopAuto() {
    if (autoTimer) {
      window.clearTimeout(autoTimer);
      autoTimer = 0;
    }
    refs.auto.textContent = '自动播放';
  }

  function canAdvance(phase) {
    return phase === 'predicted' || phase === 'rollback' || phase === 'loading';
  }

  function renderTimeline(timeline) {
    const fragment = document.createDocumentFragment();
    timeline.forEach((item) => {
      const li = document.createElement('li');
      li.dataset.tone = item.tone || 'neutral';
      li.innerHTML = '<span class="dot" aria-hidden="true"></span><time></time><article><strong></strong><p></p></article>';
      li.querySelector('time').textContent = item.tick;
      li.querySelector('strong').textContent = item.code;
      li.querySelector('p').textContent = item.detail;
      fragment.appendChild(li);
    });
    refs.timeline.replaceChildren(fragment);
  }

  function render(state) {
    const tone = PHASE_TONES[state.phase] || 'neutral';
    refs.status.textContent = PHASE_STATUS[state.phase] || '等待下一步。';
    refs.start.disabled = state.phase !== 'idle';
    refs.advance.disabled = !canAdvance(state.phase);
    refs.retry.disabled = state.phase !== 'failed';
    refs.auto.disabled = !canAdvance(state.phase);
    refs.failFirst.disabled = state.phase !== 'idle';
    refs.phaseBadge.textContent = PHASE_LABELS[state.phase] || state.phase;
    refs.phaseBadge.dataset.phase = state.phase;

    refs.clientMarker.textContent = state.client.marker;
    refs.clientRevision.textContent = String(state.client.revision);
    refs.clientScore.textContent = String(state.client.score);
    refs.clientInventory.textContent = formatInventory(state.client.inventory);
    refs.serverRevision.textContent = String(state.server.revision);
    refs.serverScore.textContent = String(state.server.score);
    refs.serverInventory.textContent = formatInventory(state.server.inventory);
    refs.resourceStatus.textContent = state.resource.status;
    refs.resourceKey.textContent = state.resource.key;
    refs.resourceAttempts.textContent = String(state.resource.attempts);
    refs.eventStatus.textContent = state.event.status;
    refs.eventLabel.textContent = state.event.label;
    refs.eventId.textContent = state.event.id;
    refs.predictions.textContent = String(state.stats.predictions);
    refs.rollbacks.textContent = String(state.stats.rollbacks);
    refs.retries.textContent = String(state.stats.retries);

    [refs.clientCard, refs.serverCard, refs.resourceCard, refs.eventCard].forEach((card) => {
      card.dataset.tone = tone;
    });

    Array.from(refs.stepMap.children).forEach((step) => {
      const stepPhase = step.dataset.phase;
      step.classList.toggle('is-current', stepPhase === state.phase);
      step.classList.toggle('is-failed', state.phase === 'failed' && stepPhase === 'loading');
      step.classList.toggle('is-done', state.phase === 'converged' || (state.phase === 'failed' && stepPhase === 'rollback')) ||
        (state.phase === 'loading' && stepPhase === 'rollback') ||
        (state.phase === 'rollback' && stepPhase === 'predicted');
    });

    renderTimeline(state.timeline);
  }

  function runAuto() {
    const state = engine.snapshot();
    if (!canAdvance(state.phase)) {
      stopAuto();
      return;
    }
    engine.advance();
    if (engine.snapshot().phase === 'failed') {
      stopAuto();
      return;
    }
    autoTimer = window.setTimeout(runAuto, 760);
  }

  refs.start.addEventListener('click', () => {
    stopAuto();
    engine.startReplay();
  });
  refs.advance.addEventListener('click', () => {
    stopAuto();
    engine.advance();
  });
  refs.auto.addEventListener('click', () => {
    if (autoTimer) {
      stopAuto();
      return;
    }
    refs.auto.textContent = '暂停播放';
    runAuto();
  });
  refs.retry.addEventListener('click', () => {
    stopAuto();
    engine.retryResource();
  });
  refs.reset.addEventListener('click', () => {
    stopAuto();
    engine.setFailFirstResource(refs.failFirst.checked);
    engine.reset();
  });
  refs.failFirst.addEventListener('change', () => {
    engine.setFailFirstResource(refs.failFirst.checked);
    refs.status.textContent = refs.failFirst.checked ? '已开启第一次资源失败。开始回放即可复现。' : '已关闭资源失败注入。开始回放即可直接加载成功。';
  });

  engine.subscribe(render);
}());
