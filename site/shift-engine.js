// Fictional tickets. Times, IDs and inventory counts belong to this simulation only.
(function (root) {
  'use strict';
  const tickets = [
    {
      title: '消失的月光石', player: '棉花兔', item: '月光石', time: '22:10',
      quote: '我刚捡到一颗月光石就掉线了。再上线，背包里怎么一颗也没有了？',
      goal: '让月光石重新出现在背包里。',
      logs: [
        ['22:08:51','连接中断，玩家离线','22:09:03','重新登录，进入月影森林','22:09:05','组队频道恢复连接'],
        ['22:08:40','拾取银币 × 5，已保存','22:08:49','月光石 × 1 已写入背包 v18','22:09:04','银币余额核对通过'],
        ['22:08:39','自动存档 v16，月光石 × 0','22:08:46','缓存背包 v17，月光石 × 0','22:09:03','重连读到 v17，月光石 × 0']
      ],
      prompt: '找出入包记录和重连读到的版本',
      proof: [4,8], hint: '找月光石最后一次写入的版本，再看重连时读到了哪个版本。',
      why: '月光石已经写入 v18，重连却读了旧缓存 v17。物品还在，玩家看到的背包过期了。',
      start: {bag:1,cache:0}, bins: [['bag','背包存档'],['cache','登录缓存'],['shown','玩家看到']],
      actions: [['give','再补发一颗'],['sync','用存档刷新缓存'],['paint','只改背包画面']],
      retry: '模拟再次登录', destination: '背包',
      reply: '月光石回来啦！我又登了一次，还是一颗。',
      lesson: '读到旧版本时，先让缓存追上存档。直接补发会凭空多出一颗。'
    },
    {
      title: '没到账的风铃', player: '豆豆企鹅', item: '风铃', time: '23:26',
      quote: '我点了领取活动奖励，风铃却没进背包。活动已经结束了，还能拿回来吗？',
      goal: '把这份奖励领进背包，保留其他物品。',
      logs: [
        ['23:23:08','进入夏夜集市','23:24:30','提交领取请求 R7','23:25:00','活动关闭，不再接受新申请'],
        ['23:24:30','R7 发奖失败，背包已满','23:24:31','R7 风铃转到邮件 M6，待领','23:24:35','系统公告已读'],
        ['23:24:29','背包已占 8 / 8 格','23:24:32','风铃 × 0，空位 0 / 8 格','23:24:37','仓库还有 4 格空位']
      ],
      prompt: '找出发奖失败原因和转寄记录',
      proof: [3,4], hint: '在物品流水里找到 R7，再看同一笔奖励接下来去了哪里。',
      why: '风铃在邮件 M6 里，背包仍然满着。领取时需要一个空格，还要记住这封信是否已经领过。',
      start: {bag:0,mail:1,free:0}, bins: [['free','背包空格'],['mail','邮件附件'],['bag','背包风铃']],
      actions: [['copy','另发一只风铃'],['claim','领取原邮件 M6']],
      retry: '模拟重复领取', destination: '背包',
      reply: '收到了！我把信又点了一次，也只有一只风铃。',
      lesson: '按邮件编号记下领取结果。转移原附件和标记已领取要一起完成，重试才能安全。'
    },
    {
      title: '星砂去了哪里', player: '小栗狐', item: '星砂', time: '00:42',
      quote: '存星砂时一直在转圈。我关了仓库再打开，两边都找不到那瓶星砂了！',
      goal: '完成这次存入，让仓库里有一瓶星砂。',
      logs: [
        ['00:39:54','打开仓库','00:40:13','存入 T9 超时，任务暂停','00:41:28','重新打开仓库，连接正常'],
        ['00:40:10','T8 铁矿入库完成','00:40:11','T9 星砂已从背包转出，暂存中','00:40:12','T9 等待仓库接收'],
        ['00:40:10','仓库铁矿 × 2','00:40:11','背包星砂 × 0','00:41:28','仓库星砂 × 0，未登记 T9']
      ],
      prompt: '找齐转出、超时和最新仓库快照',
      proof: [1,4,8], hint: '在三组记录里各找一条。转出时要有物品名称，超时要有单号，仓库要看重开后的数量。',
      why: 'T9 已从背包转出一瓶星砂，仓库还没有收货记录。原件停在中途，旧任务仍会重试。',
      start: {bag:0,transit:1,vault:0,receipt:false},
      bins: [['bag','背包'],['transit','途中暂存'],['vault','仓库']],
      actions: [['finish','续办原单 T9'],['replace','另开一单补发'],['close','只标记已收货']],
      retry: '模拟旧单重试', destination: '仓库',
      reply: '找到啦！仓库里一瓶，背包里没有多出来。',
      lesson: '用原单号核对转出和入库。仓库在写入物品时一起登记单号，重复到达的请求就能安全跳过。'
    }
  ];

  function check(ticket, pins) {
    if (pins.length !== ticket.proof.length) return '还缺线索，继续标记。';
    const hits = ticket.proof.filter(id => pins.includes(id)).length;
    if (hits === ticket.proof.length) return '';
    if (ticket.proof.length === 3 && new Set(pins.map(id=>Math.floor(id/3))).size !== 3)
      return '三组记录各有一条关键线索。按单号核对这瓶星砂的去向。';
    if (pins.every(id => id < 3)) return '连接记录只能说明发生时间。看看物品最后去了哪里。';
    if (pins.every(id => id >= 6)) return '两条快照都在描述数量。还需要知道物品去了哪里。';
    return '对上了 '+hits+' 条。'+ticket.hint;
  }
  function initial(ticket, stashed=false) {
    const s={...ticket.start, shown:ticket.start.cache ?? 0};
    if ('free' in s && stashed) s.free++;
    return s;
  }
  function claim(s) {
    if (s.free && s.mail) { s.mail--; s.bag++; s.free--; }
  }
  function finish(s) {
    if (!s.receipt && s.transit) { s.vault++; s.transit--; s.receipt=true; }
  }
  function apply(ticket, action, stashed=false) {
    const s = initial(ticket,stashed);
    if (!ticket.actions.some(([key]) => key === action)) throw Error('工单中没有此操作');
    switch (action) {
      case 'give': s.cache = s.shown = ++s.bag; break;
      case 'paint': s.shown = 1; break;
      case 'sync': s.cache = s.shown = s.bag; break;
      case 'claim': claim(s); break;
      case 'copy': if(s.free){ s.bag++; s.free--; } break;
      case 'finish': finish(s); break;
      case 'replace': s.vault++; break;
      case 'close': s.receipt = true; break;
    }
    return s;
  }
  function retry(state) {
    const s = {...state};
    if ('cache' in s) s.shown = s.cache;
    if ('mail' in s) claim(s);
    if ('transit' in s) finish(s);
    return s;
  }
  // Views of the same object are not extra copies.
  function count(s) { return s.bag + (s.mail || 0) + (s.transit || 0) + (s.vault || 0); }
  function problem(s) {
    if (count(s) !== 1) {
      if (s.mail) return '背包和邮件里各有一份。原附件还可以领，奖励翻倍了。';
      if (s.vault) return '旧单 T9 重试时又存入一瓶。现在仓库有两瓶了。';
      return '存档里原本就有一颗。补发之后，背包里多了一颗。';
    }
    if ('cache' in s && s.shown !== 1) return '重登后又消失了。只改画面并没有更新登录时读到的缓存。';
    if ('mail' in s && !s.bag) return '背包仍然没有空格，原附件还在邮件里。先把别的物品存到仓库。';
    if ('transit' in s && !s.vault) return '旧单看到已收货标记就跳过了，星砂还卡在途中。';
    return '';
  }

  const game = {tickets, check, initial, apply, retry, count, problem};
  if (typeof module === 'object' && module.exports) module.exports = game;
  else root.Shift = game;
})(globalThis);
