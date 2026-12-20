(() => {
  // 兼容过去的站内收藏。只转发已知的案例编号，不带入旧搜索词。
  function legacyRoute() {
    const hash=location.hash;
    if (/^#case-0[1-4](?:-story|-replay)?$/.test(hash) || hash==='#v-work') {
      location.replace('./workshop.html'+hash);
      return true;
    }
    if (/^#(?:lookup|v-graph|v-zones)(?:[?&]|$)/.test(hash)) {
      location.replace('./lab.html#search');
      return true;
    }
    return false;
  }
  if (legacyRoute()) return;
  window.addEventListener('hashchange',legacyRoute);
  const grass=document.getElementById('v-hero');
  const head=document.querySelector('.site-head');
  const hero=window.mountKitten?.(grass);
  const recent=document.querySelector('.recent-games');
  const list=recent.querySelector('div');

  // 使用大厅的目录和续玩链接。恢复页面时保留仍在列表里的键盘焦点。
  function updateRecent() {
    const shelf=window.AmaoShelf;
    if (!shelf) return;
    const links=[];
    for (const id of shelf.recent()) {
      const game=shelf.info(id);
      if (!game) continue;
      const href=shelf.resume(id);
      if (!href) continue;
      const a=document.createElement('a');
      a.href=href;
      a.textContent=game.title;
      a.dataset.game=id;
      const progress=shelf.progress?.(id);
      const action=progress ? '回到'+progress : '重新进入';
      a.title=action;
      a.setAttribute('aria-label',game.title+'，'+action);
      links.push(a);
      if (links.length===3) break;
    }
    if (links.length===list.children.length &&
        links.every((a,i)=>a.isEqualNode(list.children[i]))) return;
    const focused=list.contains(document.activeElement) && document.activeElement.dataset.game;
    list.replaceChildren(...links);
    recent.hidden=!links.length;
    if (focused) {
      const target=links.find(a=>a.dataset.game===focused) || links[0] || document.querySelector('.all-games');
      target.focus({preventScroll:true});
    }
  }
  window.addEventListener('amao:shelf-change',updateRecent);
  window.addEventListener('pageshow',updateRecent);
  updateRecent();
  function update() {
    const {bottom,height}=grass.getBoundingClientRect();
    head.classList.toggle('on-grass',bottom>height*.48);
    head.classList.toggle('past-sky',scrollY>height*.025);
    const play=!document.hidden && bottom>0;
    if (hero && play!==hero.running) play ? hero.resume() : hero.pause();
  }
  window.addEventListener('scroll',update,{passive:true});
  window.addEventListener('resize',update);
  window.addEventListener('pageshow',update);
  document.addEventListener('visibilitychange',update);
  document.addEventListener('keydown',e=>{
    if ((e.ctrlKey||e.metaKey) && e.key.toLowerCase()==='k') {
      e.preventDefault();
      location.href='./lab.html#search';
    }
  });
  update();
  window.__SITE__={hero,get active(){return scrollY+innerHeight/2>=grass.offsetHeight ? 1 : 0}};
})();
