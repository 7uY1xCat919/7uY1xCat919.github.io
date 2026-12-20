// 同一标签页内共享最近一轮实验，不把记录拼入链接或写入公开索引。
(() => {
  'use strict';
  const limit=6;
  const networks={request:'请求丢失',reply:'回执丢失',ok:'正常送达'};
  const policies={original:'原版',relax:'放宽校验',disable:'禁用按钮'};

  function validReward(entry,previous) {
    const {turn,id,network,ordinary,guarded,added,unique}=entry;
    if(typeof id!=='string' || !/^#\d{3,16}$/.test(id) ||
      +id.slice(1)<1 || +id.slice(1)>turn ||
      typeof network!=='string' || !Object.hasOwn(networks,network)) return false;
    if(![ordinary,guarded].every(n=>Number.isSafeInteger(n) && n>=0 && n%100===0) ||
      guarded>ordinary || ordinary>turn*100 || added!==(network==='request'?0:100) ||
      (unique!==0 && unique!==added) || added>ordinary || unique>guarded) return false;
    if('issuedBefore' in entry && (typeof entry.issuedBefore!=='boolean' ||
      (entry.issuedBefore && guarded===unique) ||
      (network!=='request' && entry.issuedBefore!==(unique===0)))) return false;
    if(!previous) return turn>1 || (ordinary===added && guarded===unique);
    return ordinary===previous.ordinary+added && guarded===previous.guarded+unique;
  }

  // 兼容未记录单号状态的旧日志。请求没到且更早的记录已截断时，不凭余额猜测。
  function restoreRewardState(rows) {
    const issued=new Set();
    for(const row of rows) {
      if(row.issuedBefore===undefined) {
        if(row.network!=='request') row.issuedBefore=row.unique===0;
        else if(issued.has(row.id)) row.issuedBefore=true;
        else if(rows[0].turn===1 || row.guarded===0) row.issuedBefore=false;
      }
      if(row.network!=='request' || row.issuedBefore) issued.add(row.id);
    }
    return rows;
  }

  function validContainer({container,policy,direct,enabled,ok,before,after}) {
    return ['chest','pack'].includes(container) && typeof policy==='string' && Object.hasOwn(policies,policy) &&
      [direct,enabled,ok].every(v=>typeof v==='boolean') && (direct || enabled) &&
      enabled===(container==='pack' || policy!=='disable') && ok===(container==='pack' || policy==='relax') &&
      (!direct || container==='chest') && [3,6].includes(before) && after===(ok ? 3 : before);
  }

  const professions=['剑士','弓手','法师'];
  function validDependency({turn,stamina,changed,synced,checks},previous) {
    if(!Number.isInteger(stamina) || stamina<0 || stamina>90 || stamina%10!==0 ||
      checks!==professions.length || !Array.isArray(synced) || synced.length>checks ||
      synced.some((name,i)=>!professions.includes(name) || synced.indexOf(name)!==i)) return false;
    if(changed===null ? synced.length!==1 || synced[0]!=='剑士' : !professions.includes(changed)) return false;
    // 改名单或补满体力后重新从 100 消耗。截断后的首条可能从任意体力开始。
    if(!previous) return turn>1 || stamina===90;
    return stamina===90 || (stamina===previous.stamina-10 && changed===previous.changed &&
      synced.join()===previous.synced.join());
  }

  function journal(name,caseId,valid) {
    const key='amao:'+name+'-journal:v1';
    const selectionKey='amao:'+name+'-selection:v1';
    function read() {
      try {
        const rows=JSON.parse(sessionStorage.getItem(key));
        if(!Array.isArray(rows) || rows.length>limit) return [];
        const checked=rows.every((row,i)=>{
          if(!Number.isSafeInteger(row?.turn) || row.turn<1) return false;
          if(i ? row.turn!==rows[i-1].turn+1 : row.turn!==1 && rows.length<limit) return false;
          return valid(row,rows[i-1]);
        });
        if(!checked) return [];
        return caseId==='04' ? restoreRewardState(rows) : rows;
      } catch { return []; }
    }
    function save(rows) {
      try {
        sessionStorage.removeItem(selectionKey);
        if(rows.length) sessionStorage.setItem(key,JSON.stringify(rows));
        else sessionStorage.removeItem(key);
        return true;
      } catch { return false; }
    }
    // 只有实际请求才会开始新一轮。仅打开页面或切换方案保留上一轮日志。
    function attach(anchor) {
      const entries=[];
      const bar=document.createElement('div');
      const link=document.createElement('a');
      const notice=document.createElement('span');
      bar.className='experiment-journal '+name+'-journal';
      link.href='../site/journal.html#case-'+caseId;
      link.target='_top';
      link.textContent='翻开我的日志 →';
      bar.hidden=link.hidden=true;
      bar.append(link,notice);
      anchor.before(bar);
      return {
        append(data) {
          const turn=(entries.at(-1)?.turn ?? 0)+1;
          entries.push({turn,...data});
          if(entries.length>limit) entries.shift();
          const saved=save(entries);
          link.hidden=!saved;
          notice.textContent=saved ? '仅本标签页 · 重置清空' : '日志未保存，仍可在本页查看结果。';
          bar.hidden=false;
        },
        clear() {
          entries.length=0;
          bar.hidden=save(entries);
          link.hidden=true;
          notice.textContent='无法清空本标签页的日志。';
        }
      };
    }
    // 每个实验分别记住所选序号。新一轮实验不会复用旧的选择。
    function select(row) {
      const stored=read().find(r=>r.turn===row.turn);
      if(!stored || !Object.keys(stored).every(key=>stored[key]===row[key])) return false;
      try {
        sessionStorage.setItem(selectionKey,String(row.turn));
        return true;
      } catch { return false; }
    }
    function selected() {
      try {
        const turn=Number(sessionStorage.getItem(selectionKey));
        return read().find(r=>r.turn===turn);
      } catch { return undefined; }
    }
    return {limit,read,save,attach,select,selected};
  }
  window.RewardJournal={...journal('reward','04',validReward),networks};
  window.ContainerJournal={...journal('container','01',validContainer),policies};
  window.DependencyJournal={...journal('dependency','02',validDependency),professions};
})();
