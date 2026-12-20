(() => {
  'use strict';
  function describeReward(row) {
    if(row.network==='request') return '请求没到，两边余额都没变。';
    if(!row.unique) return row.network==='reply' ? '左边重复发奖，回执也丢了。' : '同一张单，左边又发了 100 金币。';
    return row.network==='reply' ? '回执丢了，金币已经到账。' : '这张单首次到账，两边各加 100。';
  }
  function showReward(record,row) {
    const {turn,id,network,ordinary,guarded,added,unique}=row;
    record.querySelector('h3').textContent='第 '+turn+' 次 · '+id+' · '+window.RewardJournal.networks[network];
    const totals=[ordinary,guarded],changes=[added,unique];
    record.querySelectorAll('.balances div').forEach((bag,i)=>{
      bag.querySelector('strong').textContent=totals[i];
      bag.querySelector('span').textContent=(totals[i]-changes[i])+' →';
      bag.classList.toggle('long',totals[i]>=1000);
    });
    record.querySelector('.reason').textContent=describeReward(row);
    return '每次请求都发，余额 '+ordinary+' 金币，本次增加 '+added+
      '。同一单只发一次，余额 '+guarded+' 金币，本次增加 '+unique;
  }
  function showInventory(record,row) {
    const {turn,container,policy,direct,enabled,ok,before,after}=row;
    const name=container==='pack' ? '背包' : '宝箱';
    record.querySelector('h3').textContent='第 '+turn+' 次 · '+name+' · '+window.ContainerJournal.policies[policy];
    const decision=[enabled ? '按钮可用' : '按钮禁用',direct ? '直接请求' : '点击整理',ok ? '服务端放行' : '服务端拒绝'];
    const line=record.querySelector('.decision');
    line.classList.toggle('allowed',ok);
    decision.forEach((text,i)=>{line.children[i].textContent=text});
    record.querySelectorAll('.slot-change div').forEach((group,i)=>{
      group.classList.toggle('merged',(i ? after : before)===3);
    });
    record.querySelector('.reason').textContent=!ok ? '物品没动，仍占 6 格。' :
      before===3 ? '同类物品已叠好，仍占 3 格。' :
      container==='pack' ? '背包整理成功，空出 3 格。' : '公共宝箱被整理了，空出 3 格。';
    return decision.join('，')+'。整理前占 '+before+' 格，整理后占 '+after+' 格';
  }

  function showDependency(record,row,calls) {
    const {turn,stamina,changed,synced,checks}=row;
    const change=changed ? changed+'同步已'+(synced.includes(changed)?'开启':'关闭') : '初始名单';
    record.querySelector('h3').textContent='第 '+turn+' 次 · '+change;
    const edits=record.querySelector('.edits'),table=record.querySelector('.calls');
    edits.hidden=calls;
    table.hidden=!calls;
    const modules=changed ? ['改体力基类','改'+changed+'模块'] : ['未改动','未改动'];
    for(const [i,col] of [...edits.children].entries()) {
      col.querySelector('strong').textContent=modules[i];
      col.querySelector('span').textContent='基类依赖 '+(i?0:synced.length)+' 个职业';
    }
    const names=synced.length ? synced.join('、')+'同步' : '无人同步';
    record.querySelector('.reason').textContent=names+' · 体力 '+(stamina+10)+' → '+stamina;
    if(!calls) return '基类判断职业，'+modules[0]+'，基类依赖 '+synced.length+' 个职业。职业调用基类，'+
      modules[1]+'，基类依赖 0 个职业';
    table.rows[0].cells[1].textContent='基类判断 '+checks+' 次';
    table.rows[0].cells[2].textContent='基类判断 0 次';
    const body=table.tBodies[0];
    body.replaceChildren();
    const details=[];
    for(const name of window.DependencyJournal.professions) {
      const tr=body.insertRow(),th=document.createElement('th');
      th.scope='row';
      th.textContent=name;
      tr.append(th);
      const active=synced.includes(name);
      const left=active?'查名单 → 同步':'查名单 → 跳过',right=active?'调用同步':'无调用';
      tr.insertCell().textContent=left;
      tr.insertCell().textContent=right;
      details.push(name+'，'+left+'，'+right);
    }
    return '左边基类判断职业 '+checks+' 次，右边 0 次。'+details.join('。');
  }


  const get=s=>document.querySelector(s);
  const record=get('.record'), action=get('#action'), detail=get('#detail');
  for (const group of record.querySelectorAll('.slot-change div')) {
    for (let i=0;i<6;i++) group.append(document.createElement('i'));
  }
  const journals={'01':ContainerJournal,'02':DependencyJournal,'04':RewardJournal};
  let id, rows, index, calls;
  function render() {
    const row=rows[index];
    detail.hidden=!row;
    get('#empty').hidden=!!row;
    if(!row) return;
    get('.older').disabled=index===0;
    get('.newer').disabled=index===rows.length-1;
    get('.balances').hidden=id!=='04';
    get('.inventory').hidden=id!=='01';
    get('.dependency-record').hidden=id!=='02';
    const text=id==='01'?showInventory(record,row):id==='02'?showDependency(record,row,calls):showReward(record,row);
    get('.status').textContent=text;
    action.disabled=id==='04' && row.issuedBefore===undefined;
    action.textContent=id==='02'?(calls?'看改动':'看调用'):id==='01'?'换方案重试 →':'复现超时 →';
  }
  function open() {
    id=location.hash.match(/^#case-(01|02|04)$/)?.[1] || '01';
    const back=get('#back');
    back.href='./workshop.html#case-'+id;
    for (const tab of document.querySelectorAll('nav a')) {
      if (tab.hash==='#case-'+id) {
        tab.setAttribute('aria-current','page');
        get('#title').textContent=tab.textContent;
      } else tab.removeAttribute('aria-current');
    }
    get('.status').textContent='';
    rows=journals[id].read();
    const selected=journals[id].selected?.();
    index=selected ? rows.findIndex(r=>r.turn===selected.turn) : rows.length-1;
    calls=false;
    render();
  }
  get('.older').setAttribute('aria-label','上一次操作');
  get('.newer').setAttribute('aria-label','下一次操作');
  get('.older').onclick=()=>{index--;render()};
  get('.newer').onclick=()=>{index++;render()};
  action.onclick=()=>{
    if(id==='02'){calls=!calls;render();return}
    if(journals[id].select(rows[index])) location.href='./workshop.html#case-'+id+'-replay';
    else open();
  };
  window.addEventListener('hashchange',open);
  window.addEventListener('pageshow',open);
  open();
})();
