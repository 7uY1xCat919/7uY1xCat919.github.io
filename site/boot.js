(() => {
  const get = selector => document.querySelector(selector);
  const hosts = [get('#v-hero'), get('#v-work'), get('#v-graph')];
  const [grass, work, study] = hosts;
  const names = ['阿猫的草地', '阿猫的工作台', '阿猫的书房'];
  const head = get('.site-head');
  const lab = head.querySelector('.lab');
  if (lab) {
    const filter=lab.querySelector('.lab-filter');
    const buttons=[...filter.querySelectorAll('button')];
    const shelves=buttons.map(button=>document.getElementById(button.getAttribute('aria-controls')));
    function switchShelf(active){
      buttons.forEach((button,i)=>{
        button.setAttribute('aria-pressed',String(active===i));
        shelves[i].hidden=active!==i;
      });
    }
    buttons.forEach((button,i)=>button.addEventListener('click',()=>switchShelf(i)));
    switchShelf(0);
    filter.hidden=false;
    const dismiss = event => {
      if (lab.open && !lab.contains(event.target)) lab.open = false;
    };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    lab.addEventListener('keydown', event => {
      if (lab.open && event.key === 'Escape') {
        lab.open = false;
        lab.querySelector('summary').focus();
      }
    });
    window.addEventListener('pageshow', () => { lab.open = false; });
  }
  const links = [...head.querySelectorAll('a[href^="#"]')];
  const live = get('#live');
  const progress = get('#pbar');
  const hero = window.mountKitten?.(grass);
  let active = -1;
  let queued = false;
  function update() {
    queued = false;
    const y = scrollY;
    const total = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    progress.style.transform = 'scaleX(' + Math.min(1, y / total) + ')';
    const mid = y + innerHeight / 2;
    const index = mid >= study.offsetTop ? 2 : mid >= work.offsetTop ? 1 : 0;
    if (index !== active) {
      active = index;
      links.forEach((link, i) => {
        link.classList.toggle('is-on', i === index);
        if (i === index) link.setAttribute('aria-current','location');
        else link.removeAttribute('aria-current');
      });
      live.textContent = names[index];
    }
    head.classList.toggle('on-grass', y < work.offsetTop - 65);
    head.classList.toggle('past-sky', y > .09 * grass.offsetHeight);
    head.classList.toggle('over-work', y >= work.offsetTop - 65 && y < study.offsetTop - 65);
    head.classList.toggle('over-study', y >= study.offsetTop - 65);
    const play = !document.hidden && y < grass.offsetHeight - .1 * innerHeight;
    if (hero && play !== hero.running) play ? hero.resume() : hero.pause();
  }
  function queueUpdate() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  }

  new ResizeObserver(queueUpdate).observe(work);
  window.addEventListener('resize', queueUpdate);
  window.addEventListener('scroll', queueUpdate, {passive:true});
  document.addEventListener('visibilitychange', update);
  window.addEventListener('pageshow', update);
  update();
  window.__SITE__ = {hero, get active(){return active;}};

  // 搜索范围只来自本页游戏菜单，不加载外部目录，也不把关键词写进网址。
  const input = get('#lookup'), form = get('.lookup');
  const wake = get('.wake'), panel = get('.matches'), results = panel.querySelector('nav');
  const menu = [...lab.querySelectorAll('.lab-list a')];
  const games = menu.map(a => ({
    href:a.getAttribute('href'), title:a.querySelector('b').textContent,
    keywords:[a.textContent, a.closest('.lab-shelf')?.getAttribute('aria-label'),
      a.classList.contains('campaign-link') ? '服务端' : '',
      a.closest('.lab-shelf')?.id.match(/^shelf-[1-4]$/) ? '服务端' : ''].join(' ').toLowerCase()
  }));
  function search() {
    const query = input.value.trim().toLowerCase();
    panel.hidden = !query;
    get('.volumes').hidden = !!query;
    results.replaceChildren();
    if (!query) return;
    const matches = games.filter(item => item.keywords.includes(query));
    get('#hits').textContent = matches.length ? '找到 ' + matches.length + ' 个入口' : '没找到，试试「开服」或「延迟」';
    for (const entry of matches) {
      const a = document.createElement('a');
      a.href = entry.href;
      a.textContent = entry.title;
      results.append(a);
    }
  }
  function focusSearch() {
    study.scrollIntoView({block:'center',behavior:'instant'});
    input.focus({preventScroll:true});
  }
  function clearSearch() {
    input.value = '';
    search();
    focusSearch();
  }
  form.hidden = wake.hidden = false;
  wake.addEventListener('click',focusSearch);
  get('#nav-search').addEventListener('click',e=>{ e.preventDefault(); focusSearch(); });
  document.addEventListener('keydown',e=>{
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase()==='k') {
      e.preventDefault();
      focusSearch();
    }
  });
  input.addEventListener('input',search);
  input.addEventListener('keydown',e=>{ if (e.key==='Escape') clearSearch(); });
  get('#clear-search').addEventListener('click',clearSearch);
  form.addEventListener('submit',e=>{
    e.preventDefault();
    search();
    if (!input.value.trim()) location.href = './lab.html';
    else if (results.childElementCount === 1) results.firstElementChild.click();
    else results.firstElementChild?.focus();
  });
  window.addEventListener('pageshow', search);
  search();
})();
