(() => {
  // 每个案例第一次打开时才装入。切换时保留原来的页面、参数和采样结果。
  const workHost = document.getElementById('v-work');
  const replay=location.hash.match(/^#(case-0[14])-replay$/)?.[1];
  if (replay) history.replaceState(history.state,'','#'+replay);
  const cases = [...workHost.querySelectorAll('nav a')].map(tab => {
    const id = tab.dataset.case;
    const url = tab.getAttribute('href');
    tab.href = '#' + id;
    return { id, url, tab, frame: null };
  });
  const shortcuts = document.querySelectorAll('.site-nav a[href="#v-work"], .invite a[href="#v-work"]');
  const story = workHost.querySelector('.story');
  const back = workHost.querySelector('.resume-case');
  const trail = workHost.querySelector('.trail');
  const more = trail.querySelector('.more');
  const next = trail.querySelector('.next-case');
  const library = workHost.querySelector('.library');
  const fallback = workHost.querySelector('.case-fallback');
  const labels = workHost.querySelector('nav');
  const sign = workHost.querySelector('#work-title');
  const binding = workHost.querySelector('.binding');
  let resume = null;
  const panel = workHost.querySelector('#experiments');
  let current = cases[0];
  let reading = false;

  // 视线跟着窗台上的物件。预览只移动眼睛，不切换实验。
  function watch(item) {
    sign.style.setProperty('--gaze',cases.indexOf(item)*25+'%');
  }

  function setView() {
    current.frame.contentWindow.postMessage({ type: 'case-view', reading }, '*');
  }

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  function revealBench(fromGrass) {
    const glide = fromGrass && !reduceMotion.matches && workHost.getBoundingClientRect().top > 120;
    workHost.scrollIntoView({behavior: glide ? 'smooth' : 'instant'});
  }

  function displayStatus() {
    const failed = current.failed === true;
    fallback.hidden = !failed;
    panel.hidden = failed;
    trail.hidden = story.hidden = failed;
    more.hidden = reading;
    back.hidden = failed || !reading;
    fallback.querySelector('a').href = current.url + '#story';
  }

  function showCase(event) {
    const hash = location.hash;
    const match = cases.find(item => hash === '#' + item.id || hash === '#' + item.id + '-story');
    const returning = reading && (hash === '#' + current.id || hash === '#v-work' || !hash);
    if (!match && !returning && hash !== '#v-work' && current.frame) return;
    if (match) current = match;
    watch(current);
    resume = null;
    reading = hash === '#' + current.id + '-story';
    const { id, tab, url } = current;
    shortcuts.forEach(link => { link.href = '#' + id; });
    for (const item of cases) {
      if (item === current) item.tab.setAttribute('aria-current', 'true');
      else item.tab.removeAttribute('aria-current');
      if (item.frame) item.frame.hidden = item !== current;
    }
    if (!current.frame) {
      const frame = document.createElement('iframe');
      frame.dataset.case = id;
      const item = current;
      item.timeout = setTimeout(() => {
        item.failed = true;
        if (item === current) displayStatus();
      }, 5500);
      const source = document.getElementById(id + '-source');
      if (source) frame.srcdoc = JSON.parse(source.textContent);
      else frame.src = url + (id===replay ? '?play#replay' : '?play');
      frame.addEventListener('load', () => {
        if (frame === current.frame) setView();
      });
      current.frame = frame;
      panel.append(frame);
    } else {
      setView();
    }
    current.frame.title = tab.textContent + (reading ? ' · 原文' : ' · 互动实验');
    story.href = '#' + id + (reading ? '' : '-story');
    binding.querySelector('span').textContent = tab.dataset.story ? '游戏后端 · 虚构场景' : '游戏后端 · 互动案例';
    more.textContent = tab.dataset.story || '读完整案例';
    story.textContent = reading ? '← 返回实验' : more.textContent + ' →';
    more.href = '#' + id + '-story';
    const following = cases[cases.indexOf(current)+1] || (library ? null : cases[0]);
    next.href = following ? '#' + following.id : library.hash;
    next.querySelector('span').textContent = following ? following.tab.textContent : '去书房';
    displayStatus();
    back.href = '#' + id;
    workHost.classList.toggle('reading', reading);
    if (returning && current.spot) {
      // 等正文切换回实验的真实高度后再还原位置。
      resume = current.spot;
      current.spot = null;
    } else if (reading) {
      binding.scrollIntoView({block:'start',behavior:'instant'});
      story.focus({preventScroll:true});
    } else if (match) {
      if (document.activeElement === next) tab.focus({preventScroll:true});
      if (replay && !event && innerHeight<760) binding.scrollIntoView({block:'start',behavior:'instant'});
      else revealBench(event?.type === 'hashchange');
    }
  }

  window.addEventListener('message', function (e) {
    const item = cases.find(c => c.frame && c.frame.contentWindow === e.source);
    if (!item) return;
    if (e.data?.type === 'case-ready') {
      clearTimeout(item.timeout);
      item.failed = !e.data.ready;
      if (item === current) displayStatus();
      return;
    }
    if (item !== current || !e.data || !!e.data.reading !== reading) return;
    if (e.data?.type === 'case-result') {
      // 结果被屏幕下缘裁掉时，只滚到能同时看见按钮和结果的位置。
      const {top,bottom,policyTop} = e.data;
      const y = item.frame.getBoundingClientRect().top;
      const start = labels.getBoundingClientRect().bottom + 12;
      const limit = y + top - start;
      const overflow = y + bottom + 16 - innerHeight;
      // 切勿让吸顶栏挡住下一次要点的方案。矮屏仍优先保留操作和结果。
      const reveal = y + policyTop - start;
      const delta = reveal<0 && reveal>=overflow ? reveal : Math.max(0,Math.min(limit,overflow));
      if (Number.isFinite(delta) && Math.abs(delta)>1 && Math.abs(delta)<innerHeight) {
        scrollBy({top:Math.ceil(delta),behavior:reduceMotion.matches ? 'instant' : 'smooth'});
      }
      return;
    }
    if (e.data?.type !== 'case-height') return;
    const height = e.data.height;
    if (Number.isFinite(height) && height > 100 && height < 6000) {
      current.frame.style.height = Math.ceil(height) + 'px';
      if (resume) {
        scrollTo({top:workHost.offsetTop+resume.y,behavior:'instant'});
        resume.trigger.focus({preventScroll:true});
        resume = null;
      }
    }
  });
  for (const trigger of [story,more]) {
    trigger.addEventListener('click',event=>{
      if (reading || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      current.spot = {trigger,y:Math.max(0,scrollY-workHost.offsetTop)};
    });
  }
  // 物件和铭牌是同一条原生链接。方向键移动焦点，回车打开，不拦截常规 Tab 导航。
  cases.forEach((item, index) => {
    const {tab} = item;
    tab.addEventListener('pointerenter',()=>watch(item));
    tab.addEventListener('focus',()=>watch(item));
    tab.addEventListener('pointerleave',()=>watch(current));
    tab.addEventListener('blur',()=>watch(current));
    tab.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const target = {
        ArrowLeft: (index + cases.length - 1) % cases.length,
        ArrowRight: (index + 1) % cases.length,
        Home: 0, End: cases.length - 1
      }[event.key];
      if (typeof target !== 'number') return;
      event.preventDefault();
      cases[target].tab.focus({preventScroll:true});
    });
  });
  // 手动滚回草地或读到下方后，再点同一锚点不会触发 hashchange。
  [...shortcuts, ...cases.map(item => item.tab)].forEach(link => link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    if (link.hash === location.hash) revealBench(true);
  }));
  // 草地停留期间不请求案例。直达链接和键盘导航仍然立即响应。
  function route(event) {
    if ((reading && !location.hash) || location.hash === '#v-work' ||
        cases.some(({id})=>location.hash === '#'+id || location.hash === '#'+id+'-story')) showCase(event);
  }
  window.addEventListener('hashchange',route);
  route();
  if (!current.frame) {
    const observer = new IntersectionObserver(entries=>{
      if (!entries.some(e=>e.isIntersecting && e.intersectionRect.height > 0)) return;
      observer.disconnect();
      if (!current.frame) showCase();
    },{threshold:0.001});
    observer.observe(workHost);
  }
})();
