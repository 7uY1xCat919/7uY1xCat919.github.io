// 共用速览只装在本次打开的玩法页。选关、提示、战报可能复用同一个 dialog。
(() => {
  'use strict';
  const bar = document.querySelector('body > header');
  bar?.classList.add('game-bar');
  const help = bar?.querySelector('nav :is(#help, #guide)') || bar?.querySelector('nav #book');
  if (!help) return;
  const data = document.body.dataset;
  const shelf = window.AmaoShelf;
  const id = location.pathname.match(/\/([a-z]+)\.html$/)?.[1];
  const canSave = shelf?.info?.(id);
  const create = (tag, cls, text) => {
    const node = document.createElement(tag);
    node.className = cls;
    if (text) node.textContent = text;
    return node;
  };

  // 用标题与导航之间的余量。没有足够空间时，原先的按钮与游戏区保持原位。
  const first = create('div', 'game-first');
  const instruction = create('span', 'game-instruction');
  first.append(instruction);
  bar.querySelector('h1')?.after(first);
  help.classList.add('game-help');
  help.setAttribute('aria-haspopup', 'dialog');
  const brief = create('div', 'game-brief');
  const facts = create('dl', 'game-facts');
  const save = create('button', 'game-favorite');
  save.type = 'button';
  save.setAttribute('aria-label', '收藏本游戏');
  const warning = create('span', 'game-unsaved', '本页关闭后，收藏不会保留');
  warning.setAttribute('role', 'status');
  function syncFavorite() {
    if (!canSave) return;
    const on = shelf.isFavorite(id);
    help.classList.toggle('game-saved', on);
    save.setAttribute('aria-pressed', String(on));
    save.textContent = on ? '已收藏' : '收藏';
    warning.hidden = shelf.persistent?.() !== false || !on;
  }
  if (canSave) {
    save.addEventListener('click', () => shelf.toggle(id));
    window.addEventListener('amao:shelf-change', syncFavorite);
    syncFavorite();
    brief.append(save, warning);
  }
  function update() {
    first.hidden = !data.start;
    instruction.textContent = data.start || '';
    facts.replaceChildren();
    for (const [title, value] of [['目标', data.goal], ['第一步', data.start], ['成功', data.win]]) {
      if (value) facts.append(create('dt', 'game-label', title), create('dd', 'game-value', value));
    }
    if (facts.childElementCount) brief.prepend(facts);
    else facts.remove();
  }
  update();
  new MutationObserver(update).observe(document.body, {
    attributes: true, attributeFilter: ['data-goal', 'data-start', 'data-win']
  });

  // 由游戏先完成计时暂停、内容更新、showModal。保留原生 Esc 与焦点返回。
  bar.addEventListener('click', event => {
    if (!help.contains(event.target) || !brief.childElementCount) return;
    const dialog = document.querySelector('dialog[open]');
    if (!dialog?.firstElementChild) return;
    const top = dialog.firstElementChild;
    top.after(brief);
    // 老版规则页只有底部确认，补上首屏关闭入口。
    if (top.matches('h2')) {
      const close = create('button', 'game-dismiss', '返回');
      close.type = 'button';
      close.setAttribute('aria-keyshortcuts', 'Escape');
      close.onclick = () => dialog.close();
      brief.prepend(close);
      close.focus({preventScroll: true});
    }
    dialog.scrollTop = 0;
    const observer = new MutationObserver(() => {
      observer.disconnect();
      brief.querySelector('.game-dismiss')?.remove();
      brief.remove();
    });
    observer.observe(dialog, {attributes: true, attributeFilter: ['open']});
  });
})();
