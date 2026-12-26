(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ProgressMigrationEngine = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const FROM = '0.46';
  const TO = '0.47';
  const SOURCE_SCHEMA = 'starlight.night.result/0.46';
  const TARGET_SCHEMA = 'starlight.night.result/0.47';
  const OLD_CHECKPOINT = Object.freeze({
    id: 'cp-night-046-03',
    version: FROM,
    seq: 3,
    savedAt: '2026-12-26T09:42:00.000Z',
    status: 'legacy'
  });
  const SOURCE_RESULT = Object.freeze({
    schema: SOURCE_SCHEMA,
    version: FROM,
    voyageId: 'night-voyage-07',
    status: 'landed',
    score: 88,
    starsLit: 3,
    route: 'north-arc',
    reward: 'moon-seed',
    crew: ['cotton-rabbit', 'bean-penguin'],
    checkpoint: OLD_CHECKPOINT
  });
  const REQUIRED_FIELDS = Object.freeze([
    { path: 'schema', label: '记录 schema', source: 'schema' },
    { path: 'voyageId', label: '航次编号', source: 'voyageId' },
    { path: 'status', label: '结果状态', source: 'status' },
    { path: 'outcome.score', label: '结算分数', source: 'score' },
    { path: 'outcome.starsLit', label: '点亮星灯', source: 'starsLit' },
    { path: 'outcome.rank', label: '结果等级', derive: 'rank' },
    { path: 'route.id', label: '航线编号', source: 'route' },
    { path: 'route.waypointsCompleted', label: '完成航标', derive: 'waypointsCompleted' },
    { path: 'route.waypointTotal', label: '航标总数', derive: 'waypointTotal' },
    { path: 'migration.from', label: '迁移来源', derive: 'migration.from' },
    { path: 'migration.id', label: '迁移批次', derive: 'migration.id' }
  ]);
  const labels = Object.freeze({
    source: '读取 V0.46',
    needsCompletion: '补全缺失字段',
    checkpointRejected: '拒绝旧检查点',
    ready: '迁移可交付',
    rolledBack: '已回滚'
  });
  const descriptions = Object.freeze({
    source: '保留原始结果，先建立回滚快照。',
    needsCompletion: '目标结构已生成，三个 V0.47 字段还需要补全。',
    checkpointRejected: '旧检查点被隔离，不能写入 V0.47 结果。',
    ready: '字段完整，旧检查点已拒绝，可以交给下一阶段。',
    rolledBack: '恢复到 V0.46 原始结果，迁移目标已撤销。'
  });

  const clone = value => JSON.parse(JSON.stringify(value));
  const stable = value => JSON.stringify(value);
  const hasPath = (value, path) => path.split('.').every(key => {
    if (!value || typeof value !== 'object' || !(key in value)) return false;
    value = value[key];
    return value !== undefined && value !== null && value !== '';
  });
  const getPath = (value, path) => path.split('.').reduce((current, key) => current == null ? undefined : current[key], value);
  const rankFor = score => Number(score) >= 90 ? 'A' : Number(score) >= 80 ? 'B' : 'C';

  function makeTarget(source) {
    return {
      schema: TARGET_SCHEMA,
      version: TO,
      voyageId: source.voyageId,
      status: source.status,
      outcome: {
        score: source.score,
        starsLit: source.starsLit,
        reward: source.reward
      },
      route: {
        id: source.route,
        heading: 'north'
      },
      checkpoint: clone(source.checkpoint),
      migration: {
        from: FROM,
        to: TO,
        id: `mig-${source.voyageId}`,
        sourceChecksum: 'sha1:night-046-7c2a'
      }
    };
  }

  function initial() {
    return {
      phase: 'source',
      source: clone(SOURCE_RESULT),
      target: null,
      checkpoint: clone(OLD_CHECKPOINT),
      backup: null,
      selectedField: 'schema',
      history: [{ id: 'source', label: labels.source, state: 'done', time: '09:42' }],
      notice: descriptions.source
    };
  }

  function appendHistory(state, id, label, stateName, time) {
    state.history.push({ id, label, state: stateName, time: time || '09:44' });
  }

  function createState() { return initial(); }

  function fieldRows(state) {
    const source = state.source || {};
    const target = state.target || {};
    return REQUIRED_FIELDS.map(field => {
      const sourceValue = field.source ? getPath(source, field.source) : undefined;
      const targetValue = getPath(target, field.path);
      const present = hasPath(target, field.path);
      return {
        ...field,
        sourceValue,
        targetValue,
        present,
        status: !state.target ? 'waiting' : present ? 'ready' : 'missing'
      };
    });
  }

  function missingFields(state) {
    return fieldRows(state).filter(field => field.status === 'missing');
  }

  function validate(state) {
    const current = state || initial();
    const fields = fieldRows(current);
    const missing = fields.filter(field => field.status === 'missing');
    const targetOk = Boolean(current.target && current.target.schema === TARGET_SCHEMA && current.target.version === TO);
    const sourceOk = Boolean(current.source && current.source.schema === SOURCE_SCHEMA && current.source.version === FROM);
    const checkpoint = current.checkpoint || {};
    const checkpointRejected = checkpoint.status === 'rejected';
    const checks = [
      { id: 'source', label: 'V0.46 原始结果保留', ok: sourceOk, detail: sourceOk ? `${SOURCE_SCHEMA} · ${current.source.voyageId}` : '原始结果缺少版本或航次编号' },
      { id: 'target', label: 'V0.47 目标结构已生成', ok: targetOk, detail: targetOk ? `${TARGET_SCHEMA} · ${current.target.voyageId}` : '先生成一份 V0.47 目标记录' },
      { id: 'fields', label: '缺失字段已补全', ok: Boolean(current.target && missing.length === 0), detail: !current.target ? '等待迁移后再检查字段' : missing.length ? `还缺 ${missing.map(item => item.label).join('、')}` : '必填字段均已落入目标记录' },
      { id: 'checkpoint', label: '旧检查点已拒绝', ok: checkpointRejected, detail: checkpointRejected ? `${checkpoint.id} 已隔离，版本 ${checkpoint.version} 不会写入 V0.47` : `${checkpoint.id || '旧检查点'} 仍处于 ${checkpoint.status || '待检查'} 状态` },
      { id: 'rollback', label: '回滚快照可用', ok: Boolean(current.backup) || current.phase === 'rolledBack', detail: current.backup ? 'V0.46 快照已锁定，迁移失败时可恢复' : current.phase === 'rolledBack' ? '回滚已完成，原始快照恢复' : '迁移前创建快照即可回滚' }
    ];
    const passed = checks.filter(item => item.ok).length;
    return { ok: passed === checks.length, checks, passed, failed: checks.length - passed, missing, fields, targetOk, sourceOk, checkpointRejected };
  }

  function migrate(state) {
    const next = clone(state || initial());
    if (next.target) return next;
    next.backup = clone(next.source);
    next.target = makeTarget(next.source);
    next.phase = 'needsCompletion';
    next.notice = descriptions.needsCompletion;
    appendHistory(next, 'migrated', '生成 V0.47 草稿', 'active');
    return next;
  }

  function completeMissing(state) {
    const next = clone(state || initial());
    if (!next.target) return next;
    const score = next.target.outcome.score;
    next.target.outcome.rank = rankFor(score);
    next.target.route.waypointsCompleted = Math.min(next.target.route.waypointTotal || 6, 3 + Number(next.target.outcome.starsLit || 0));
    next.target.route.waypointTotal = 6;
    next.target.migration.completedAt = '2026-12-26T09:44:30.000Z';
    next.phase = next.checkpoint.status === 'rejected' ? 'checkpointRejected' : 'needsCompletion';
    next.notice = next.checkpoint.status === 'rejected' ? '字段已补全。旧检查点仍被拒绝，目标记录可以继续走新检查点流程。' : '已根据 V0.46 结果补全 V0.47 必填字段。现在检查旧检查点。';
    appendHistory(next, 'completed', '补全 V0.47 字段', 'active');
    return next;
  }

  function rejectCheckpoint(state) {
    const next = clone(state || initial());
    next.checkpoint.status = 'rejected';
    next.checkpoint.rejectedAt = '2026-12-26T09:45:00.000Z';
    next.checkpoint.reason = `checkpoint version ${FROM} cannot hydrate ${TO}`;
    if (next.target) next.target.checkpoint = { ...clone(next.target.checkpoint), status: 'rejected', rejection: 'legacy-version' };
    const fieldsReady = next.target && missingFields(next).length === 0;
    next.phase = fieldsReady ? 'ready' : 'checkpointRejected';
    next.notice = '已拒绝旧检查点。它只保留作审计证据，不会被当成 V0.47 进度。';
    appendHistory(next, 'checkpoint', '拒绝 V0.46 检查点', 'active');
    return next;
  }

  function rollback(state) {
    const next = clone(state || initial());
    if (!next.backup) return next;
    next.source = clone(next.backup);
    next.target = null;
    next.checkpoint = clone(OLD_CHECKPOINT);
    next.backup = null;
    next.phase = 'rolledBack';
    next.notice = descriptions.rolledBack;
    appendHistory(next, 'rollback', '恢复 V0.46 快照', 'done');
    return next;
  }

  function selectField(state, path) {
    const next = clone(state || initial());
    if (REQUIRED_FIELDS.some(field => field.path === path)) next.selectedField = path;
    next.notice = `正在查看字段 ${path}。`;
    return next;
  }

  function reduce(state, action) {
    const current = state || initial();
    if (!action || !action.type) return current;
    if (action.type === 'migrate') return migrate(current);
    if (action.type === 'complete') return completeMissing(current);
    if (action.type === 'reject-checkpoint') return rejectCheckpoint(current);
    if (action.type === 'rollback') return rollback(current);
    if (action.type === 'field') return selectField(current, action.path);
    if (action.type === 'validate') {
      const next = clone(current);
      next.notice = validate(next).ok ? '迁移检查通过，可以交给 V0.47 消费者。' : '仍有迁移检查未通过，请按步骤处理。';
      return next;
    }
    if (action.type === 'reset') return initial();
    return current;
  }

  return Object.freeze({
    FROM, TO, SOURCE_SCHEMA, TARGET_SCHEMA, SOURCE_RESULT, OLD_CHECKPOINT, REQUIRED_FIELDS,
    labels, descriptions, clone, createState, fieldRows, missingFields, validate,
    migrate, completeMissing, rejectCheckpoint, rollback, reduce
  });
}));
