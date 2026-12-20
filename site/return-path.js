// 入口状态只属于这一条浏览记录。小镇和夜班的内嵌游戏由各自的宿主管理。
(() => {
  'use strict';
  if (window !== window.top) return;
  const history = window.history, nav = window.navigation;
  const page = location.pathname.split('/').pop() || 'index.html';
  const directory = new URL('.', location.href).href;
  const source = ['index.html','lab.html','about.html','post.html'].includes(page);
  const routes = {
    home:  ['index.html', './index.html#v-hero', '回首页'],
    picks: ['index.html', './index.html#games', '回推荐'],
    hall:  ['lab.html', './lab.html', '回大厅'],
    cases: ['about.html', './about.html#cases', '返回案例目录'],
    post:  ['post.html', './post.html', '回邮局']
  };
  const pending = 'amao:return:pending';
  function localPage(href) {
    if (!href) return;
    const url = new URL(href);
    if (!url.href.startsWith(directory)) return;
    const file = url.pathname.split('/').pop() || 'index.html';
    if (/^[a-z-]+\.html$/.test(file) && new URL('.', url).href === directory) return file;
  }
  function save(data) {
    try { history.replaceState({...history.state, ...data}, ''); } catch {}
  }
  function plain(event) {
    return !event.defaultPrevented && !event.button && !event.ctrlKey &&
      !event.metaKey && !event.shiftKey && !event.altKey;
  }

  // 只有实际点击的同目录页面才可作为历史返回目标。地址参数不能指定目标。
  function previous() {
    if (!nav?.currentEntry) {
      // 旧浏览器仅交接本标签内一次点击，不保留搜索词。file: 页面没有来源头。
      try {
        const raw = sessionStorage.getItem(pending);
        sessionStorage.removeItem(pending);
        const exit = JSON.parse(raw);
        if (exit?.to !== page || !Object.hasOwn(routes, exit.via) || history.length < 2 || !Number.isSafeInteger(exit.at) ||
            Date.now() - exit.at > 30000 || exit.at > Date.now()) return;
        if (localPage(document.referrer) !== routes[exit.via][0] &&
            !(location.protocol === 'file:' && !document.referrer)) return;
        return {via:exit.via, depth:history.length};
      } catch { return; }
    }
    const entry = nav?.entries()[nav.currentEntry?.index - 1];
    const exit = entry?.getState()?.amaoExit;
    if (exit?.to !== page || !Object.hasOwn(routes, exit.via)) return;
    if (routes[exit.via][0] !== localPage(entry.url)) return;
    return {via:exit.via, key:entry.key};
  }
  function wireBack() {
    let origin = previous() || history.state?.amaoOrigin;
    // 新标签没有上一条记录。只从同目录来源推断固定回链，绝不盲退。
    if (!origin && localPage(document.referrer) === 'lab.html' && page !== 'lab.html') {
      origin = {via:'hall'};
    }
    if (!origin || !Object.hasOwn(routes, origin.via)) return;
    const [file, href, label] = routes[origin.via];
    if (file === page) return;
    let link = document.querySelector(origin.via === 'cases' ? 'a.library' :
      origin.via === 'post' ? 'a#post' : 'a#home, a.home, a.back-home');
    if (page === 'island.html' && origin.via === 'hall') {
      link = document.createElement('a');
      link.id = 'home';
      link.className = 'home';
      link.textContent = label;
      document.getElementById('post')?.before(link);
    }
    if (!link) return;
    save({amaoOrigin:origin});
    if (page === 'night.html' || page === 'workshop.html') {
      window.addEventListener('hashchange', () => save({amaoOrigin:origin}));
    }
    link.setAttribute('href', href);
    for (const node of link.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) node.data = node.data.replace('回首页', label);
    }
    link.addEventListener('click', event => {
      if (!plain(event)) return;
      if (!nav?.currentEntry && origin.depth > 1 && origin.depth === history.length) {
        event.preventDefault();
        history.back();
        return;
      }
      if (!origin.key) return;
      const target = nav?.entries().find(entry => entry.key === origin.key);
      if (!target || target.index >= nav.currentEntry.index || localPage(target.url) !== file) return;
      event.preventDefault();
      nav.traverseTo(target.key);
    });
  }
  wireBack();
  if (page === 'town.html' && history.state?.room) {
    // 刷新后仍在房间内时，原小镇记录要等退回地图才会重新可用。
    window.addEventListener('popstate', wireBack, {once:true});
  }
  if (!source) return;

  let leaving, ready = false;
  // 只改当前记录。搜索词不进入链接，也不写进跨页面通用的游戏存档。
  function remember(link) {
    const hall = window.AmaoHall?.snapshot();
    const current = {
      hash:location.hash, y:scrollY, hall,
      focus:link?.id, game:link?.dataset.game, tab:link?.dataset.tab, href:link?.getAttribute('href'),
      pick:link?.matches('a.pick'), top:link?.getBoundingClientRect().top
    };
    save({amaoEntry:current});
  }
  document.addEventListener('click', event => {
    const tab = event.target.closest('#groups button');
    if (tab) remember(tab);
    const link = event.target.closest('a[href]');
    if (!link || !plain(event) || link.hasAttribute('download') ||
        (link.target && link.target !== '_self')) return;
    const to = localPage(link.href);
    if (!to || to === page) return;
    if (page === 'post.html' && to !== 'island.html') return;
    leaving = link;
    remember(link);
    if (page === 'about.html' && to !== 'workshop.html') return;
    const via = page === 'lab.html' ? 'hall' : page === 'about.html' ? 'cases' :
      page === 'post.html' ? 'post' : link.closest('#games') ? 'picks' : 'home';
    if (nav?.currentEntry) {
      nav.updateCurrentEntry({state:{...nav.currentEntry.getState(), amaoExit:{to, via}}});
    } else {
      try { sessionStorage.setItem(pending, JSON.stringify({via, to, at:Date.now()})); } catch {}
    }
  });
  document.addEventListener('input', event => {
    if (event.target.id === 'gameSearch') remember(event.target);
  });
  document.addEventListener('keydown', event => {
    if (event.target.id === 'gameSearch' && event.key === 'Escape') remember(event.target);
  });
  document.addEventListener('focusin', event => {
    if (ready && !leaving && event.target.matches('a[href], #gameSearch, #groups button')) remember(event.target);
  });
  window.addEventListener('pageshow', () => {
    leaving = null;
    ready = true;
    if (nav?.currentEntry?.getState()?.amaoExit) {
      nav.updateCurrentEntry({state:{...nav.currentEntry.getState(), amaoExit:null}});
    }
    const entry = history.state?.amaoEntry;
    if (!entry || entry.hash !== location.hash) return;
    ready = false;
    if (entry.hall) window.AmaoHall?.restore(entry.hall);
    requestAnimationFrame(() => {
      ready = true;
      const links = [...document.links].filter(a => a.getClientRects().length);
      const target = (entry.focus && document.getElementById(entry.focus)) ||
        (entry.tab && [...document.querySelectorAll('#groups button')].find(b => b.dataset.tab === entry.tab)) ||
        (entry.game && links.find(a => a.dataset.game === entry.game)) ||
        (entry.href && links.find(a => a.getAttribute('href') === entry.href &&
          a.matches('a.pick') === entry.pick));
      // 如已在游戏中取消收藏，原卡片可能消失。把焦点留在原列表的操作区。
      if (!target && entry.game) {
        const fallback = document.querySelector('#groups [aria-pressed="true"], .all-games') ||
          document.getElementById('gameSearch');
        fallback?.focus();
        return;
      }
      // 最近玩过的卡片可能已换位。忽略鼠标悬停上移的几像素。
      if (target && entry.href) {
        const top = target.getBoundingClientRect().top;
        const y = scrollY + top - entry.top;
        scrollTo({top:Math.abs(y - entry.y) < 6 ? entry.y : y, behavior:'instant'});
        const box = target.getBoundingClientRect();
        if (box.top < 0 || box.bottom > innerHeight) {
          target.scrollIntoView({block:'center', behavior:'instant'});
        }
      }
      target?.focus({preventScroll:true});
    });
  });
})();
