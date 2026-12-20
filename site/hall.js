// 网页版的检索与分类共用游戏大厅的清单，独立版和远征夜班保留各自的选关流程。
(() => {
  const input=$('gameSearch'), tabs=$('groups'), games=$('games'), extras=$('activities');
  const status=$('matchStatus');
  const allTab=document.createElement('button'), routes=document.createElement('button');
  allTab.textContent='全部'; routes.textContent='特别玩法';
  const regular=[...tabs.children];
  tabs.prepend(allTab);
  tabs.append(routes);
  const special=[...extras.querySelectorAll('a')];
  const entries=shelves.flatMap(([name,items],i)=>items.map(item=>({
    item,tags:[name,...item.slice(0,3),i===0||i>2?'服务端 后端':''].join(' ').toLowerCase()
  })));
  const key='amao:hall:category';
  function render(active,query=''){
    const searching=!!query;
    const extra=active===routes && !searching;
    const hits=entries.filter(({tags})=>tags.includes(query));
    const shown=special.filter(a=>{
      a.hidden=searching && (a.id==='premiere' || !a.textContent.toLowerCase().includes(query));
      return !a.hidden;
    });
    extras.hidden=!(extra || (searching && shown.length));
    games.hidden=extra;
    if(extra||active===allTab||searching){
      journal.display('');
      $('shelf').classList.toggle('wide',!extra && hits.length>4);
      games.replaceChildren(...(extra ? [] : hits.map(({item})=>gameCard(item))));
    } else select(regular.indexOf(active));
    [...tabs.children].forEach(b=>b.setAttribute('aria-pressed',String(!searching && b===active)));
    const count=hits.length+shown.length;
    status.hidden=!searching;
    status.textContent=searching ? (count?'找到 '+count+' 个结果':'没找到，试试「开服」或「延迟」。') : '';
  }
  let currentTab=allTab;
  try{currentTab=tabs.children[Number(sessionStorage.getItem(key))]||allTab}catch{}
  if(location.hash==='#all'||location.hash==='#search')currentTab=allTab;
  if(location.hash==='#journal')currentTab=regular[0];
  if(location.hash==='#calls')currentTab=routes;
  [...tabs.children].forEach((tab,i)=>{
    tab.onclick=()=>{
      input.value='';
      currentTab=tab;
      render(tab);
      if(['#all','#search','#journal'].includes(location.hash))history.replaceState(null,'',location.href.split('#')[0]);
      try{sessionStorage.setItem(key,String(i))}catch{}
    };
  });
  function search(){render(currentTab,input.value.trim().toLowerCase())}
  input.addEventListener('input',search);
  input.addEventListener('keydown',e=>{
    if(e.key==='Escape'){input.value='';search()}
    if(e.key==='Enter'){
      const links=[...$('shelf').querySelectorAll('#games a, #activities a')].filter(a=>a.offsetWidth);
      if(links.length===1)links[0].click();else links[0]?.focus();
    }
  });
  document.addEventListener('keydown',e=>{
    if(!$('shelf').hidden && (e.ctrlKey||e.metaKey) && e.key.toLowerCase()==='k'){
      e.preventDefault();input.focus();input.select();
    }
  });
  function route(){
    if(location.hash==='#search')input.focus();
    if(location.hash==='#all'){input.value='';currentTab=allTab;render(currentTab)}
    if(location.hash==='#journal'){
      input.value='';currentTab=regular[0];render(currentTab);$('journal').open=true;
    }
  }
  window.addEventListener('hashchange',route);
  window.addEventListener('pageshow',search);
  search();route();
})();