/* ============================================================
   第三屏的数据：一次真实的 kb-agent 问答
   ------------------------------------------------------------
   问句、答案正文、轮次、工具调用次数、token 数，全部来自
   kb-agent 的 ask_vault 工具在 2026-12-01 01:10 的实际返回。
   分页数（pages）取自 tools/export-vault-graph.mjs 扫库结果。
   一个字都没编 —— 拆成条目只是为了排版。
   ============================================================ */

window.VAULT_ANSWER = {
  askedAt: '2026-12-01T01:10+08:00',

  question: '这个知识库分成哪几个区？每个区是干什么用的？',

  // 答案的第一句，也是整屏的"脊柱"
  intro: '知识库按编号分七个区，职责写在规范里。',

  // kb-agent 自己报的用量
  meta: {
    rounds: 6,
    toolCalls: 5,
    tokensIn: 17842,
    tokensOut: 848,
  },

  // 全库口径，取自 tools/export-vault-graph.mjs 的扫描结果
  stats: {
    pages: 86,
    links: 361,
  },

  sources: [
    { title: '规范（schema）', note: '七个区的职责' },
    { title: '🐱 阿猫的知识库', note: '首页分区入口' },
  ],

  // 七个区。pages = 该区当前的实际页数（0 = 还没有页）
  zones: [
    {
      num: '00',
      name: '收件箱',
      pages: 0,
      color: 'var(--sand)',
      text: '还没归位的一切——新念头、临时剪藏、截图，你写。拿不准放哪的东西先扔这里，周复盘时一起分诊。',
    },
    {
      num: '10',
      name: '原始资料',
      pages: 3,
      color: 'var(--clay)',
      text: '不可变原文（网页剪藏、B站字幕、PDF、录音转写、截图），只读区，AI 不写不改不删；assets/ 放图片附件。',
    },
    {
      num: '20',
      name: '事务',
      pages: 23,
      color: 'var(--copper)',
      text: '分三个子目录：',
      items: [
        { name: '项目/', desc: '有截止、有交付、会结束的事' },
        { name: '领域/', desc: '长期守着、没有终点的事，如健康/财务/职业/家庭/学习' },
        { name: '归档/', desc: '做完的项目和不活跃条目，AI 移入' },
      ],
    },
    {
      num: '30',
      name: '知识',
      pages: 23,
      color: 'var(--sage)',
      text: 'AI 全权维护的知识层，每页必须带 status。六个子目录：',
      items: [
        { name: '实体/', desc: '人、公司、产品、工具、书、地点、组织' },
        { name: '概念/', desc: '方法、术语、原理、思维模型' },
        { name: '对比/', desc: 'A vs B、选型、方案取舍' },
        { name: '综述/', desc: '主题总览页' },
        { name: '问题/', desc: '现在答不了的先存着' },
        { name: '来源/', desc: '每份原始资料对应一张摘要页' },
      ],
    },
    {
      num: '40',
      name: '产出',
      pages: 16,
      color: 'var(--bone)',
      text: '沉淀的报告、方案、清单、分享稿。',
    },
    {
      num: '50',
      name: '日志',
      pages: 15,
      color: 'var(--steel)',
      items: [
        { name: '日记/', desc: '每天一页' },
        { name: '日报/', desc: '工作日一页' },
        { name: '周记/', desc: '每周一页含复盘' },
        { name: '决策/', desc: '重大选择留档' },
        { name: '账目/', desc: '每月一页，只记到收入/支出分类/结余/资产/安全垫这个粒度' },
        { name: '迭代/', desc: '一次多轮做完的事一页' },
      ],
    },
    {
      num: '90',
      name: '系统',
      pages: 4,
      color: 'var(--plum)',
      text: '规范、索引、操作日志、议事会、模板。',
    },
  ],

  // 收尾那一屏
  closing: {
    kicker: '七个区之上，还有三层',
    layers: [
      { name: '原始层', zone: '10-原始资料', note: '你拥有、不可变', color: 'var(--clay)' },
      { name: '知识层', zone: '30-知识', note: 'AI 维护、你只读', color: 'var(--sage)' },
      { name: '规则层', zone: '90-系统', note: '规范文件本身', color: 'var(--plum)' },
    ],
    tail: '首页也按这个分区挂了各区的 dataview 入口。',
  },
};
