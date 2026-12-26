// Site only. The standalone player still owns its groups, iframe and progress.
(() => {
  const input=$('gameSearch'), groups=$('groups'), games=$('games'), activities=$('activities');
  const status=$('matchStatus'), resume=$('resume'), shelf=window.AmaoShelf;
  const labels={
    recommended:'推荐', server:'服务端', client:'客户端',
    special:'特别玩法', all:'全部', recent:'最近', favorites:'收藏'
  };
  const familyLabels={
    client:'客户端手感', data:'跨服数据', ops:'运维调度',
    party:'组队对战', archive:'资产存档', special:'合服首战', server:'服务端现场'
  };
  const familyMap={
    '客户端':'client','跨服与数据':'data','运维调度':'ops',
    '组队对战':'party','资产存档':'archive','合服首战':'special'
  };
  const playVerbs={client:'▶ 立即试玩',data:'▶ 处理一条事件',ops:'▶ 值一班',party:'▶ 组一队',archive:'▶ 修一份存档',special:'▶ 开一场合服',server:'▶ 观察一轮'};
  const posterFor=(entry)=>{
    const id=entry.item[0];
    // Every public card gets an explicit scene. A category-wide dashboard
    // fallback makes otherwise different experiments look interchangeable.
    const unique={
      campaign:'./pixels/cover-launchcelebration.png',
      merge:'./pixels/cover-merge.png',
      tick:'./pixels/cover-tick.png',
      rescue:'./pixels/cover-rescue.png',
      auction:'./pixels/cover-auction.png',
      mine:'./pixels/cover-mine.png',
      handoff:'./pixels/cover-handoff.png',
      incident:'./pixels/cover-incident.png',
      crossincident:'./pixels/cover-crossincident.png',
      migration:'./pixels/cover-migration.png',
      eventmigration:'./pixels/cover-eventmigration.png',
      servertimeline:'./pixels/cover-servertimeline.png',
      nightfinale:'./pixels/cover-nightfinale.png',
      faultarchive:'./pixels/cover-faultarchive.png',
      compatmatrix:'./pixels/cover-compatmatrix.png',
      releasefreeze:'./pixels/cover-releasefreeze.png',
      maintenancewindow:'./pixels/cover-maintenancewindow.png',
      statecontract:'./pixels/cover-statecontract.png',
      sessionlink:'./pixels/cover-sessionlink.png',
      sessionrecovery:'./pixels/cover-sessionrecovery.png',
      eventreconcile:'./pixels/cover-eventreconcile.png',
      migrationdrill:'./pixels/cover-migrationdrill.png',
      checkpointlineage:'./pixels/cover-checkpointlineage.png',
      incidentchain:'./pixels/cover-incidentchain.png',
      recoverywindow:'./pixels/cover-recoverywindow.png',
      faultinjection:'./pixels/cover-faultinjection.png',
      gate:'./pixels/cover-gate.png',
      radio:'./pixels/cover-radio.png',
      rail:'./pixels/cover-rail.png',
      pantry:'./pixels/cover-pantry.png',
      clock:'./pixels/cover-clock.png',
      snow:'./pixels/cover-snow.png',
      circuit:'./pixels/cover-circuit.png',
      queue:'./pixels/cover-queue.png',
      bus:'./pixels/cover-bus.png',
      dispatch:'./pixels/cover-dispatch.png',
      checkpoint:'./pixels/cover-checkpoint.png',
      statebridge:'./pixels/cover-statebridge.png',
      contract:'./pixels/cover-contract.png',
      expedition:'./pixels/cover-expedition.png',
      tavern:'./pixels/cover-tavern.png',
      dock:'./pixels/cover-dock.png',
      raid:'./pixels/cover-raid.png',
      repair:'./pixels/cover-repair.png',
      ferry:'./pixels/cover-ferry.png',
      season:'./pixels/cover-season.png',
      market:'./pixels/cover-market.png',
      shift:'./pixels/cover-shift.png',
      snapshot:'./pixels/cover-snapshot.png',
      interpolation:'./pixels/cover-interpolation.png',
      devicereplay:'./pixels/cover-devicereplay.png',
      inputdiagnostics:'./pixels/cover-inputdiagnostics.png',
      versionedreplay:'./pixels/cover-versionedreplay.png',
      rollbackrehearsal:'./pixels/cover-rollbackrehearsal.png',
      predict:'./pixels/cover-predict.png',
      stream:'./pixels/cover-stream.png',
      bridge:'./pixels/cover-bridge.png',
      frameobserver:'./pixels/cover-frameobserver.png',
      replayconsole:'./pixels/cover-replayconsole.png',
      authoritycompare:'./pixels/cover-authoritycompare.png',
      dualtrackreplay:'./pixels/cover-dualtrackreplay.png',
      inputtimeline:'./pixels/cover-inputtimeline.png',
      predictionlab:'./pixels/cover-predictionlab.png',
      renderaudit:'./pixels/cover-renderaudit.png',
      framebudget:'./pixels/cover-framebudget.png',
      inputheat:'./pixels/cover-inputheat.png',
      gesturereplay:'./pixels/cover-gesturereplay.png'
    };
    // Bump the asset URL when a cover is regenerated so deployed browsers do
    // not keep an older, stretched PNG from their cache.
    return unique[id]?unique[id]+'?v=ratio-2':'';
  };
  const titles={recommended:'初玩精选',special:'联动挑战',recent:'最近玩过',favorites:'我的收藏'};
  const picks=['gate','combo','economy','arena','growth','shift'];
  const entries=new Map();
  for(const [group,items] of shelves){
    const tab=group==='策划工坊'?'design':group==='客户端'?'client':group==='合服首战'?'special':'server';
    const family=familyMap[group]||'server';
    const genre={server:'服务端 后端',client:'客户端',design:'策划 策划手册',special:'特别玩法 联动挑战'}[tab];
    for(const item of items){
      entries.set(item[0],{item,tab,family,group,familyLabel:familyLabels[family]||'服务端现场',tags:[genre,group,...item.slice(0,3)].join(' ').toLowerCase()});
    }
  }
  const extras=[...activities.querySelectorAll('a')].map(link=>{
    const casual=['postDoor','islandDoor'].includes(link.id);
    const kind=casual?'休闲玩法':'联动挑战';
    return {link,casual,tags:'特别玩法 '+kind+' '+link.textContent.trim().toLowerCase()};
  });
  let tab='recommended';
  const create=(tag,text,cls)=>{
    const node=document.createElement(tag);
    node.textContent=text;
    if(cls)node.className=cls;
    return node;
  };
  const storageHint=create('p','','storage-hint');
  status.after(storageHint);
  groups.replaceChildren(...Object.entries(labels).map(([key,name])=>{
    const button=create('button',name);
    button.dataset.tab=key;
    if(key==='all')button.append(create('span',entries.size));
    button.addEventListener('click',()=>{
      history.replaceState(history.state,'','#'+key);
      restore({tab:key,query:''});
    });
    return button;
  }));

  function card(entry){
    const [id,title]=entry.item;
    const node=create('div','','cartridge');
    node.dataset.family=entry.family;
    node.dataset.familyLabel=entry.familyLabel;
    node.dataset.group=entry.group;
    const link=gameCard(entry.item);
    link.dataset.game=id;
    link.querySelector('em')?.remove();
    const poster=posterFor(entry),image=link.querySelector('img');
    if(poster&&image){image.src=poster;image.alt=entry.familyLabel+'场景封面'}
    const detail=link.querySelector('.strip small');
    if(detail){const verb=create('span',playVerbs[entry.family]||playVerbs.server,'play-verb');detail.before(verb)}
    node.append(link);
    const info=shelf?.info(id);
    if(info){
      const meta=create('span',info.difficulty,'game-meta');
      meta.append(create('span','约 '+info.minutes+' 分钟'));
      link.querySelector('.strip>span').append(meta);
      const favorite=create('button','','favorite');
      favorite.dataset.id=id;
      favorite.setAttribute('aria-label','收藏《'+title+'》');
      favorite.addEventListener('click',()=>shelf.toggle(id));
      node.append(favorite);
    }
    return node;
  }
  function updateFavorite(button){
    const saved=shelf.isFavorite(button.dataset.id);
    button.setAttribute('aria-pressed',String(saved));
    button.textContent=saved?'已收藏':'收藏';
    button.title=saved?'取消收藏':'加入收藏';
  }
  function render(){
    const query=input.value.trim().toLowerCase(), searching=!!query;
    const recent=shelf?.recent()||[], first=recent[0];
    const inSpecial=!searching&&tab==='special';
    let list;
    if(searching)list=[...entries.values()].filter(e=>e.tags.includes(query));
    else if(tab==='favorites'||tab==='recent'||tab==='recommended'){
      const ids=tab==='recent'?recent:tab==='recommended'?picks:shelf?.favorites()||[];
      list=ids.map(id=>entries.get(id)).filter(Boolean);
    } else list=inSpecial?[]:[...entries.values()].filter(e=>tab==='all'||e.tab===tab);

    for(const button of groups.children){
      button.setAttribute('aria-pressed',String(!searching&&button.dataset.tab===tab));
    }
    const shown=extras.filter(({link,tags})=>{
      // Campaign is already included as a regular, collectible game in search.
      link.hidden=!(inSpecial||searching&&link.id!=='premiere'&&tags.includes(query));
      return !link.hidden;
    });
    activities.hidden=!shown.length;
    $('casualTitle').hidden=!inSpecial;
    const showJournal=searching?'策划手册'.includes(query):tab==='design';
    journal?.display(showJournal?'策划工坊':'');
    $('collectionTitle').textContent=searching?'搜索结果':titles[tab]||labels[tab]+' · '+list.length+' 款';
    resume.hidden=!(first&&!searching&&(tab==='recommended'||tab==='recent'));
    if(!resume.hidden){
      resume.href=shelf.resume(first);
      const progress=shelf.progress?.(first);
      resume.textContent=(progress?'继续上次':'再玩一次')+' · '+shelf.info(first).title;
      resume.title=progress?'回到'+progress:'重新打开游戏';
    }
    const total=list.length+shown.length;
    status.hidden=!!total&&!searching;
    status.textContent=searching ? (total?'找到 '+total+' 个结果':'没找到，试试「开服」或「延迟」。')
      :total?'':tab==='favorites'?'还没收藏游戏。点游戏旁的星星，就能收在这里。':'玩过的游戏会出现在这里。';
    const temporary=shelf?.persistent?.()===false;
    storageHint.hidden=!temporary&&(searching||!['recent','favorites'].includes(tab));
    storageHint.textContent=temporary?'浏览器存储不可用，记录只在本页有效。':'收藏与最近游玩只保存在这个浏览器中。';
    games.hidden=!list.length;
    // Keep the exact link and favorite nodes on pageshow and when a save changes.
    const cards=list.map(entry=>{
      const node=entry.card??=card(entry);
      const [id]=entry.item;
      const link=node.querySelector('.game');
      const progress=tab==='recent'&&!searching?shelf.progress?.(id):'';
      link.href=progress?shelf.resume(id):shelf?.info(id)?.href||link.getAttribute('href');
      link.querySelector('small').textContent=progress?'继续上次 · '+progress:entry.item[2];
      return node;
    });
    const focused=document.activeElement;
    const index=focused.matches('.favorite')?[...games.children].indexOf(focused.parentElement):-1;
    if(cards.length!==games.children.length||cards.some((node,i)=>node!==games.children[i])){
      games.replaceChildren(...cards);
      if(index>=0){
        const target=focused.isConnected?focused:cards[Math.min(index,cards.length-1)]?.querySelector('.favorite');
        (target||groups.querySelector('[aria-pressed="true"]')||input).focus({preventScroll:true});
      }
    }
    games.querySelectorAll('.favorite').forEach(updateFavorite);
  }
  function restore(state){
    tab=Object.hasOwn(labels,state?.tab)?state.tab:'recommended';
    input.value=typeof state?.query==='string'?state.query:'';
    render();
    if(location.hash==='#journal'&&tab==='design')$('journal').open=true;
  }
  window.AmaoHall={snapshot:()=>({tab,query:input.value}),restore};
  function route(){
    const hash=location.hash.slice(1);
    // The shared phone desk hides the shelf, then returns to the same dispatch link.
    if(hash==='menu'||hash==='calls'){
      if(activities.hidden||$('dispatch').hidden)restore({tab:'special'});
      return;
    }
    restore({tab:hash==='journal'?'design':hash==='search'?'all':hash});
    if(hash==='search')input.focus();
  }
  input.addEventListener('input',render);
  input.addEventListener('keydown',e=>{
    if(e.isComposing)return;
    if(e.key==='Escape'){input.value='';render()}
    if(e.key==='Enter'){
      const links=[...$('shelf').querySelectorAll('#games a, #activities a')].filter(a=>a.offsetWidth);
      if(links.length===1)links[0].click();
      else links[0]?.focus();
    }
  });
  document.addEventListener('keydown',e=>{
    if(!$('shelf').hidden&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){
      e.preventDefault();input.focus();input.select();
    }
  });
  window.addEventListener('hashchange',route);
  window.addEventListener('pageshow',render);
  window.addEventListener('amao:shelf-change',render);
  route();
})();
