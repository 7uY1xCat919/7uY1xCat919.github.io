(() => {
  'use strict';
  const engine = window.RulesetEngine;
  const $ = id => document.getElementById(id);
  const session = engine.createSession();
  const stateLabels = {draft: '草稿', running: '运行中', paused: '已暂停', locked: '已锁定', 'rolled-back': '已回滚'};
  function pct(value) { return `${Math.round(value * 100)}%`; }
  function renderDiff() {
    const diff = session.compare();
    $('diff-reward').textContent = `${diff.reward >= 0 ? '+' : ''}${diff.reward}`;
    $('diff-rate').textContent = `${diff.successRate >= 0 ? '+' : ''}${Math.round(diff.successRate * 100)}%`;
    $('diff-risk').textContent = `${diff.risk >= 0 ? '+' : ''}${Math.round(diff.risk * 100)}%`;
    $('diff-pity').textContent = `${diff.pity >= 0 ? '+' : ''}${diff.pity}`;
    $('diff-reward-label').textContent = diff.labels.reward; $('diff-rate-label').textContent = diff.labels.successRate;
    $('diff-risk-label').textContent = diff.labels.risk; $('diff-pity-label').textContent = diff.labels.pity;
  }
  function renderTimeline(history) {
    const list = $('version-timeline');
    list.replaceChildren(...history.map(item => { const li = document.createElement('li'); li.innerHTML = `<b>${item.type}</b><span>${item.detail}</span>`; return li; }));
    if (!history.length) { const li = document.createElement('li'); li.innerHTML = '<b>草稿</b><span>先比较规则，再决定是否运行。</span>'; list.appendChild(li); }
  }
  function render() {
    const current = session.state; $('phase').textContent = stateLabels[current.phase] || current.phase; $('diff-state').textContent = current.sample ? '样本已运行' : '待运行';
    $('lock-state').textContent = `${current.locked === 'bold' ? '冒险规则' : '稳定版'} ${engine.ruleset(current.locked).version}`;
    if (current.sample) {
      const {baseline, candidate, delta} = current.sample;
      $('base-wins').textContent = `${baseline.wins}/${current.sample.rounds}`; $('candidate-wins').textContent = `${candidate.wins}/${current.sample.rounds}`;
      $('reward-delta').textContent = `${delta.reward >= 0 ? '+' : ''}${delta.reward}`; $('risk-delta').textContent = `${delta.risk >= 0 ? '+' : ''}${pct(delta.risk)}`;
      $('sample-rows').replaceChildren(...baseline.rows.map((row, index) => { const other = candidate.rows[index]; const tr = document.createElement('tr'); tr.innerHTML = `<td>${row.round}</td><td>${row.success ? '成功' : '失败'} · ${pct(row.roll)}</td><td>${other.success ? '成功' : '失败'} · ${pct(other.roll)}</td><td>${other.reward}</td><td>${other.pity ? '触发' : '—'}</td>`; return tr; }));
    }
    renderTimeline(current.history);
  }
  function run() { const seed = Math.max(1, Number($('seed').value) || 37); const rounds = Math.max(4, Math.min(12, Number($('rounds').value) || 8)); session.run(seed, rounds); $('live-status').textContent = `样本 ${seed} 已运行 ${rounds} 轮，可以暂停、锁定或回滚。`; render(); }
  $('run-sample').addEventListener('click', run);
  $('pause-run').addEventListener('click', () => { session.pause(); $('live-status').textContent = '样本已暂停，结果仍保留在当前页面。'; render(); });
  $('rollback').addEventListener('click', () => { session.rollback(); $('live-status').textContent = '已回滚到上一份稳定规则。'; render(); });
  $('lock-version').addEventListener('click', () => { session.lock(); $('live-status').textContent = '冒险规则已锁定为当前版本。'; render(); });
  $('reset-run').addEventListener('click', () => { session.reset(); $('live-status').textContent = '已重置，可以重新比较同一批样本。'; render(); });
  $('select-bold').addEventListener('click', () => { session.select('bold'); $('live-status').textContent = '已选用冒险规则，先运行样本看看影响。'; render(); });
  $('app').hidden = false; $('loading').hidden = true; renderDiff(); render();
})();
