(function () {
  'use strict';

  const engine = window.ReleaseEngine;
  if (!engine) return;

  const $ = (id) => document.getElementById(id);
  const fields = Array.from(document.querySelectorAll('[data-path]'));
  let latest = null;
  let toastTimer = null;

  const outputFormatters = {
    'server-health': (value) => `${value}%`,
    'server-error': (value) => `${Number(value).toFixed(1)}%`,
    'server-latency': (value) => `${value}ms`,
    'server-backlog': (value) => `${value}%`,
    'client-crash': (value) => `${Number(value).toFixed(1)}%`,
    'client-sync': (value) => `${Number(value).toFixed(1)}%`,
    'client-sessions': (value) => Number(value).toLocaleString('zh-CN'),
    'risk-tolerance': (value) => `${Number(value).toFixed(1)} 分`,
    observation: (value) => `${value} 分钟`,
    'rollback-window': (value) => `${value} 分钟`,
    'max-gray': (value) => `${value}%`,
    'health-floor': (value) => `${value}%`,
    'error-ceiling': (value) => `${Number(value).toFixed(1)}%`,
    'latency-ceiling': (value) => `${value}ms`,
    'sync-floor': (value) => `${Number(value).toFixed(1)}%`,
    'crash-floor': (value) => `${Number(value).toFixed(1)}%`,
    'gray-step': (value) => `${value}%`,
  };

  const statusLabels = { ready: '可继续', watch: '观察后继续', hold: '暂停修复' };
  const gateGroupNames = { server: '服务端', client: '客户端', budget: '预算' };

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function setPath(target, path, value) {
    const parts = path.split('.');
    let cursor = target;
    for (let index = 0; index < parts.length - 1; index += 1) {
      cursor = cursor[parts[index]];
    }
    cursor[parts[parts.length - 1]] = value;
  }

  function readModel() {
    const model = clone(engine.DEFAULT_INPUTS);
    fields.forEach((field) => {
      const value = field.type === 'checkbox' ? field.checked : field.value;
      setPath(model, field.dataset.path, value);
    });
    return model;
  }

  function syncFieldOutput(field) {
    if (field.type === 'range') {
      const percent = ((Number(field.value) - Number(field.min)) / (Number(field.max) - Number(field.min))) * 100;
      field.style.setProperty('--fill', `${Math.max(0, Math.min(100, percent))}%`);
      const output = $(`${field.id}-output`);
      if (output) {
        const formatter = outputFormatters[field.id] || ((value) => value);
        output.textContent = formatter(field.value);
      }
    }
  }

  function syncAllFieldOutputs() {
    fields.forEach(syncFieldOutput);
  }

  function markCardState(id, pass) {
    const element = $(id);
    element.textContent = pass ? '门槛已过' : '需要修复';
    element.classList.toggle('pass', pass);
    element.classList.toggle('hold', !pass);
  }

  function renderDecision(result) {
    const decision = $('decision');
    const firstGray = result.path.find((step) => step.kind === 'gray');
    const failedCount = result.gates.failed.length;
    const watchOnly = result.gates.pass && !result.ready;
    decision.classList.remove('watch', 'hold');
    if (result.ready) {
      $('decision-title').textContent = `可以进入 ${firstGray ? firstGray.ratio : 5}% 灰度`;
      $('decision-copy').textContent = '三类输入均通过门槛，按路径逐段放大并保留回滚窗口。';
    } else if (watchOnly) {
      decision.classList.add('watch');
      $('decision-title').textContent = '先观察，再决定是否放大';
      $('decision-copy').textContent = '门槛已过，但风险余量较窄。每段观测完成后再进入下一比例。';
    } else {
      decision.classList.add('hold');
      $('decision-title').textContent = `暂停放大，先处理 ${failedCount} 项门槛`;
      $('decision-copy').textContent = '路径保留了修复和回滚分支，条件改变后会重新生成。';
    }
  }

  function renderMetrics(result) {
    $('risk-score').textContent = `${result.risk.score} 分`;
    $('risk-band').textContent = result.risk.band === 'low' ? '低风险' : result.risk.band === 'medium' ? '中风险' : '高风险';
    $('risk-margin').textContent = `${result.margin >= 0 ? '+' : ''}${result.margin} 分`;
    $('gray-cap').textContent = `${result.inputs.budget.maxGray}%`;
    $('observe-window').textContent = `${result.inputs.budget.observation} 分钟`;
    $('fingerprint').textContent = result.fingerprint;
  }

  function renderPath(result) {
    $('path-list').innerHTML = result.path.map((step) => `
      <li class="path-step ${step.status}">
        <span class="step-index">${step.number}</span>
        <div class="step-copy">
          <h3>${step.title}</h3>
          <p>${step.evidence}</p>
          <em>${step.ratio ? `比例 ${step.ratio}% · ` : ''}${step.duration} 分钟 · ${step.decision === 'continue' ? '继续' : step.decision === 'observe' ? '守护' : '修复'}</em>
        </div>
        <span class="step-status">${statusLabels[step.status]}</span>
      </li>
    `).join('');
  }

  function renderGates(result) {
    const groupById = {};
    Object.entries(result.gates.groups).forEach(([group, checks]) => checks.forEach((check) => { groupById[check.id] = group; }));
    const passed = result.gates.checks.filter((check) => check.pass).length;
    $('gate-count').textContent = `${passed}/${result.gates.checks.length} 通过`;
    $('gate-list').innerHTML = result.gates.checks.map((check) => `
      <li class="gate-item ${check.pass ? '' : 'hold'}" title="${check.detail}">
        <span>${gateGroupNames[groupById[check.id]]} · ${check.label}</span>
        <b>${check.pass ? '通过' : '暂停'}</b>
      </li>
    `).join('');
    markCardState('server-state', result.gates.groups.server.every((check) => check.pass));
    markCardState('client-state', result.gates.groups.client.every((check) => check.pass));
    markCardState('budget-state', result.gates.groups.budget.every((check) => check.pass));
  }

  function renderRollback(result) {
    $('rollback-window-readout').textContent = `${result.rollback.window} 分钟窗口`;
    $('rollback-trigger-readout').textContent = `${result.rollback.triggerLabel}。${result.rollback.modeLabel}。`;
    $('rollback-list').innerHTML = result.rollback.steps.map((step) => `<li>${step}</li>`).join('');
  }

  function render() {
    syncAllFieldOutputs();
    latest = engine.buildReleasePath(readModel());
    renderDecision(latest);
    renderMetrics(latest);
    renderPath(latest);
    renderGates(latest);
    renderRollback(latest);
    $('summary').textContent = latest.summary;
  }

  function showToast(message) {
    const toast = $('toast');
    toast.textContent = message;
    toast.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('show'), 2600);
  }

  function summaryText(result) {
    const lines = [
      `跨系统发布编排 · ${result.fingerprint}`,
      result.summary,
      `综合风险 ${result.risk.score} 分，风险余量 ${result.margin >= 0 ? '+' : ''}${result.margin} 分，最大灰度 ${result.inputs.budget.maxGray}%。`,
      '',
      '发布路径',
      ...result.path.map((step) => `${step.number}. ${step.title}｜${statusLabels[step.status]}｜${step.evidence}`),
      '',
      `回滚触发｜${result.rollback.triggerLabel}`,
      `回滚执行｜${result.rollback.modeLabel}`,
      `回滚窗口｜${result.rollback.window} 分钟`,
    ];
    return lines.join('\n');
  }

  async function copySummary() {
    if (!latest) return;
    const text = summaryText(latest);
    try {
      await navigator.clipboard.writeText(text);
      showToast('复核摘要已复制');
    } catch (error) {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const copied = document.execCommand('copy');
      area.remove();
      showToast(copied ? '复核摘要已复制' : '复制失败，请手动选择路径文本');
    }
  }

  function downloadJson() {
    if (!latest) return;
    const blob = new Blob([JSON.stringify(latest, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `release-path-${latest.fingerprint}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast('路径 JSON 已生成');
  }

  function restoreDefaults() {
    fields.forEach((field) => {
      const [group, key] = field.dataset.path.split('.');
      const value = engine.DEFAULT_INPUTS[group][key];
      if (field.type === 'checkbox') field.checked = Boolean(value);
      else field.value = value;
    });
    render();
    showToast('已恢复默认条件');
  }

  fields.forEach((field) => field.addEventListener(field.type === 'range' ? 'input' : 'change', render));
  $('copy-summary').addEventListener('click', copySummary);
  $('download-json').addEventListener('click', downloadJson);
  $('reset-plan').addEventListener('click', restoreDefaults);
  render();
})();
