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
  function update() {
    const bottom=grass.getBoundingClientRect().bottom;
    head.classList.toggle('on-grass',bottom>64);
    head.classList.toggle('past-sky',scrollY>grass.offsetHeight*.09);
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
