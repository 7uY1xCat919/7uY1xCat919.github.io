(() => {
  'use strict';

  const reportWords = /audit|log|proof|metric|timeline|history|journal|report|结算|日志|审计|证明|指标|时间线|记录|报告|快照与下一批次/i;
  const summaryWords = /summary|status|hud/i;
  const essentialWords = /action|control|button|sample|strategy|choice|workflow|plan|mode|node|lineage|route|station|input|track|frame|canvas|arena|dialog/i;

  const textOf = node => (node?.textContent || '').replace(/\s+/g, ' ').trim();
  const labelOf = node => `${node.id || ''} ${node.className || ''} ${textOf(node)}`;

  function headingOf(node) {
    return node?.querySelector('h1,h2,h3,h4')?.textContent?.trim() || textOf(node).slice(0, 56);
  }

  function isSummary(node) {
    return summaryWords.test(String(node.className || ''));
  }

  function isReport(node) {
    const label = labelOf(node);
    if (!reportWords.test(label)) return false;
    if (essentialWords.test(label) && node.querySelector('button:not([disabled]), input, canvas')) return false;
    return true;
  }

  function createStageBar(main, stages, report) {
    const bar = document.createElement('div');
    bar.className = 'pixel-loop-stagebar';
    bar.innerHTML = '<strong>关卡流程</strong><span data-pixel-stage-label></span><div class="pixel-loop-nav"><button type="button" data-pixel-prev>上一段</button><button type="button" data-pixel-next>下一段</button></div>';
    const reportButton = document.createElement('button');
    reportButton.type = 'button';
    reportButton.className = 'pixel-loop-report-button';
    reportButton.textContent = '查看战报';
    reportButton.addEventListener('click', () => report.showModal());
    bar.querySelector('.pixel-loop-nav').append(reportButton);
    main.parentNode.insertBefore(bar, main);
    return bar;
  }

  function createReport(bodyNodes) {
    const dialog = document.createElement('dialog');
    dialog.className = 'pixel-loop-report';
    dialog.setAttribute('aria-labelledby', 'pixel-report-title');
    const head = document.createElement('div');
    head.className = 'pixel-loop-report-head';
    head.innerHTML = '<h2 id="pixel-report-title">战报与审计</h2>';
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = '返回关卡';
    close.addEventListener('click', () => dialog.close());
    head.append(close);
    const body = document.createElement('div');
    body.className = 'pixel-loop-report-body';
    bodyNodes.forEach(node => {
      node.classList.add('pixel-loop-report-section');
      body.append(node);
    });
    dialog.append(head, body);
    document.body.append(dialog);
    return dialog;
  }

  function enhance(main) {
    if (main.dataset.pixelLoopReady === 'true') return;
    main.dataset.pixelLoopReady = 'true';
    main.classList.add('pixel-loop-main');

    const direct = [...main.children].filter(node => node.nodeType === 1);
    const summary = direct.filter(isSummary);
    const candidates = direct.filter(node => !summary.includes(node));
    const reportNodes = [];

    candidates.forEach(node => {
      const nested = [...node.querySelectorAll('section,aside')].filter(isReport);
      nested.forEach(child => {
        if (!reportNodes.includes(child)) reportNodes.push(child);
      });
      if (isReport(node)) reportNodes.push(node);
    });

    const uniqueReport = [...new Set(reportNodes)].filter(node => node.parentNode);
    const stages = candidates.filter(node => !uniqueReport.includes(node));

    // The older playable labs already have a complete arena, controls and
    // feedback loop in one main element. Keep that loop intact. The deck is
    // reserved for the newer document-shaped labs that need short stages.
    const compactGame = document.body.hasAttribute('data-goal') ||
      (main.querySelector('canvas') && main.querySelector('button') && main.querySelector('.game-wait'));
    if (compactGame) {
      candidates.forEach(node => { node.hidden = false; });
      if (uniqueReport.length) createReport(uniqueReport);
      return;
    }

    const report = createReport(uniqueReport);

    // Pages with one large workspace should stay a single playable scene.
    // Multi-panel labs become a short sequence of stages instead of a document.
    if (!stages.length) {
      candidates.forEach(node => node.hidden = false);
      report.remove();
      main.dataset.pixelLoopReady = 'false';
      return;
    }

    stages.forEach((node, index) => {
      node.classList.add('pixel-loop-stage-node');
      node.dataset.pixelStage = String(index + 1);
      node.hidden = index !== 0;
    });
    summary.forEach(node => node.classList.add('pixel-loop-summary'));
    const bar = createStageBar(main, stages, report);
    const label = bar.querySelector('[data-pixel-stage-label]');
    const prev = bar.querySelector('[data-pixel-prev]');
    const next = bar.querySelector('[data-pixel-next]');
    let index = 0;
    const setStage = nextIndex => {
      index = Math.max(0, Math.min(stages.length - 1, nextIndex));
      stages.forEach((node, i) => { node.hidden = i !== index; });
      label.textContent = `${index + 1} / ${stages.length} · ${headingOf(stages[index])}`;
      prev.disabled = index === 0;
      next.disabled = index === stages.length - 1;
      if (index > 0) stages[index].scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    };
    prev.addEventListener('click', () => setStage(index - 1));
    next.addEventListener('click', () => setStage(index + 1));
    setStage(0);
  }

  function boot() {
    document.querySelectorAll('body.pixel-loop main').forEach(main => enhance(main));
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
