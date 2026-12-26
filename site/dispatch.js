(function (root) {
  'use strict';

  function boot() {
    const E = root.DispatchEngine;
    if (!E) return;
    const $ = selector => document.querySelector(selector);
    const $$ = selector => [...document.querySelectorAll(selector)];
    let state = E.createState();

    const workGrid = $('#workGrid');
    const eventCards = $('#eventCards');
    const selectionNote = $('#selectionNote');
    const dispatchNote = $('#dispatchNote');
    const impactType = $('#impactType');
    const impactTitle = $('#impact-title');
    const impactDetail = $('#impactDetail');
    const impactChain = $('#impactChain');
    const impactRecovery = $('#impactRecovery');
    const recoveryLabel = $('#recoveryLabel');
    const recoveryCheckpoint = $('#recoveryCheckpoint');
    const recoveryDetail = $('#recoveryDetail');
    const recoveryNext = $('#recoveryNext');
    const confirmedCount = $('#confirmedCount');

    const escapeHTML = value => String(value).replace(/[&<>'"]/g, char => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
    }[char]));

    function workCard(work, index) {
      const lane = E.laneById(work.lane);
      const dependency = work.dependsOn.length ? `接在 ${work.dependsOn.join('、')} 之后` : '工作流起点';
      return `<button class="work-card" type="button" data-work="${work.id}" aria-pressed="false">
        <span class="work-index">${String(index + 1).padStart(2, '0')}</span><span class="work-lane">${escapeHTML(lane.label)}</span>
        <strong>${escapeHTML(work.title)}</strong><small>${escapeHTML(work.goal)} · ${escapeHTML(dependency)}</small>
      </button>`;
    }

    function eventCard(event) {
      return `<button class="event-card${event.tone === 'warn' ? ' is-warning' : ''}" type="button" data-event="${event.id}" aria-pressed="false">
        <span class="event-seq">${String(event.seq).padStart(2, '0')}</span><span class="event-type">${escapeHTML(event.type)}</span>
        <strong>${escapeHTML(event.title)}</strong><small>${escapeHTML(event.detail)}</small>
      </button>`;
    }

    function setState(next) {
      state = next;
      render();
    }

    function choose(action) {
      setState(E.reduce(state, action));
    }

    function renderWorks() {
      if (workGrid) workGrid.innerHTML = E.works.map(workCard).join('');
      $$('.work-card').forEach(card => {
        const selected = card.dataset.work === state.selectedWork;
        card.classList.toggle('is-selected', selected);
        card.setAttribute('aria-pressed', String(selected));
      });
      const selected = E.workById(state.selectedWork);
      if (selectionNote) selectionNote.textContent = state.notice || `已聚焦「${selected.title}」。`;
    }

    function renderLanes() {
      const event = E.eventById(state.selectedEvent);
      $$('.lane').forEach(lane => {
        const focus = lane.dataset.lane === event.source || lane.dataset.lane === E.workById(state.selectedWork).lane;
        lane.classList.toggle('is-focus', focus);
      });
    }

    function renderEvents() {
      if (!eventCards) return;
      const selectedEvent = E.eventById(state.selectedEvent);
      eventCards.innerHTML = E.visibleEvents(state).map(eventCard).join('');
      $$('.event-card').forEach(card => {
        const selected = card.dataset.event === selectedEvent.id;
        card.classList.toggle('is-selected', selected);
        card.setAttribute('aria-pressed', String(selected));
      });
      $$('.filter').forEach(button => {
        const active = button.dataset.filter === state.filter;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed', String(active));
      });
      impactType.textContent = selectedEvent.type;
      impactTitle.textContent = selectedEvent.title;
      impactDetail.textContent = selectedEvent.detail;
      impactRecovery.textContent = selectedEvent.recovery;
      impactChain.innerHTML = selectedEvent.impact.map(item => `<li>${escapeHTML(item)}</li>`).join('');
    }

    function renderRecovery() {
      const summary = E.recoverySummary(state);
      recoveryLabel.textContent = summary.label;
      recoveryCheckpoint.textContent = summary.checkpoint;
      recoveryDetail.textContent = summary.detail;
      recoveryNext.textContent = summary.next;
      const recoveryStatusCard = recoveryLabel.closest('.recovery-card');
      if (recoveryStatusCard) {
        if (summary.tone === 'good') recoveryStatusCard.dataset.tone = 'good';
        else recoveryStatusCard.removeAttribute('data-tone');
      }
      if (confirmedCount) confirmedCount.textContent = state.recovered ? '06' : '05';
      document.body.dataset.phase = state.phase;
    }

    function render() {
      renderWorks();
      renderLanes();
      renderEvents();
      renderRecovery();
      if (dispatchNote) dispatchNote.textContent = state.recovered
        ? state.notice + ' 原型仍只保留在当前页面。'
        : '原型只在当前页面内演示状态转换，不写入游戏存档。';
    }

    function onAction(event) {
      const work = event.target.closest('[data-work]');
      if (work && workGrid?.contains(work)) {
        choose({ type: 'select-work', id: work.dataset.work });
        return;
      }
      const eventCardNode = event.target.closest('[data-event]');
      if (eventCardNode && eventCards?.contains(eventCardNode)) {
        choose({ type: 'select-event', id: eventCardNode.dataset.event });
        return;
      }
      const filter = event.target.closest('[data-filter]');
      if (filter) {
        const next = E.reduce(state, { type: 'filter', value: filter.dataset.filter });
        const visible = E.visibleEvents(next);
        state = visible.some(item => item.id === next.selectedEvent)
          ? next
          : E.reduce(next, { type: 'select-event', id: visible[0]?.id || E.events[0].id });
        render();
        return;
      }
      if (event.target.closest('#advanceEvent')) { choose({ type: 'advance' }); return; }
      if (event.target.closest('#recover')) { choose({ type: 'recover' }); return; }
      if (event.target.closest('#reset')) { choose({ type: 'reset' }); }
    }

    function onKeyboard(event) {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target;
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
      const digit = Number(event.key);
      if (digit >= 1 && digit <= E.works.length) {
        event.preventDefault();
        choose({ type: 'select-work', id: E.works[digit - 1].id });
        $(`[data-work="${E.works[digit - 1].id}"]`)?.focus();
        return;
      }
      if (event.key.toLowerCase() === 'r') { choose({ type: 'recover' }); return; }
      if (event.key.toLowerCase() === 'n' || event.key === 'ArrowRight') {
        if (target?.closest('#eventCards')) {
          event.preventDefault();
          choose({ type: 'advance' });
          $(`[data-event="${state.selectedEvent}"]`)?.focus();
        }
      }
    }

    function onPointer(event) {
      const card = event.target.closest('.work-card, .event-card, .filter, .advance, .primary, .quiet');
      if (!card) return;
      if (event.type === 'pointerdown') card.classList.add('is-pressing');
      else card.classList.remove('is-pressing');
    }

    document.addEventListener('click', onAction);
    document.addEventListener('keydown', onKeyboard);
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('pointerup', onPointer);
    document.addEventListener('pointercancel', onPointer);
    root.dispatchStation = Object.freeze({ getState: () => ({ ...state }), selectWork: id => choose({ type: 'select-work', id }), selectEvent: id => choose({ type: 'select-event', id }), recover: () => choose({ type: 'recover' }) });
    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})(globalThis);
