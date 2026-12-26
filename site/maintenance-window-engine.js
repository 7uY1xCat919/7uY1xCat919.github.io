(() => {
  'use strict';
  const SHARDS=Object.freeze([
    {id:'edge-01',name:'北门边缘',region:'一区 · 42 个连接',connections:42,backlog:4,checkpoint:'mw-01',summary:'旧连接较多，适合练习平滑排空。'},
    {id:'edge-02',name:'河岸边缘',region:'二区 · 28 个连接',connections:28,backlog:2,checkpoint:'mw-02',summary:'积压较轻，迁移窗口短。'},
    {id:'edge-03',name:'灯市边缘',region:'三区 · 36 个连接',connections:36,backlog:5,checkpoint:'mw-03',summary:'广播积压较高，需要逐步清理。'},
    {id:'edge-04',name:'山口边缘',region:'四区 · 19 个连接',connections:19,backlog:1,checkpoint:'mw-04',summary:'检查点较新，可作为恢复样本。'}
  ]);
  const clone=x=>JSON.parse(JSON.stringify(x));
  function makeState(){const s=SHARDS[0];return {selected:s.id,shards:clone(SHARDS),phase:'browse',window:false,drained:false,migrated:false,backlogCleared:false,restored:false,released:false,log:[]};}
  function current(s){return s.shards.find(x=>x.id===s.selected)||s.shards[0];}
  function choose(s,id){const n=makeState();n.selected=SHARDS.some(x=>x.id===id)?id:s.selected;return n;}
  function drain(s){const n=clone(s),sh=current(n);if(!sh){return n}if(sh.connections<=0){n.phase='drained';n.drained=true;n.log.push('分片已经排空');return n}sh.connections=0;n.drained=true;n.window=true;n.phase='drained';n.log.push(`${sh.name} 完成连接排空`);return n;}
  function migrate(s){const n=clone(s),sh=current(n);if(!n.drained){n.phase='blocked';n.log.push('迁移被阻止：请先排空连接');return n}if(n.migrated){n.phase='migrated';return n}n.migrated=true;n.phase='migrated';n.log.push(`${sh.name} 的连接已迁移到热备池`);return n;}
  function clear(s){const n=clone(s),sh=current(n);if(!n.migrated){n.phase='blocked';n.log.push('清理被阻止：请先完成连接迁移');return n}if(sh.backlog>0){sh.backlog--;n.phase='clearing';n.log.push(`${sh.name} 清理一批事件积压`)}if(sh.backlog===0){n.backlogCleared=true;n.phase='cleared';n.log.push('事件积压已清零')}return n;}
  function restore(s){const n=clone(s),sh=current(n);if(!n.backlogCleared){n.phase='blocked';n.log.push('恢复被阻止：仍有事件积压');return n}n.restored=true;n.phase='restored';n.window=true;n.log.push(`检查点 ${sh.checkpoint} 已恢复并核对`);return n;}
  function release(s){const n=clone(s),sh=current(n);if(!(n.drained&&n.migrated&&n.backlogCleared&&n.restored)){n.phase='blocked';n.log.push('放流被阻止：四项检查尚未全部通过');return n}n.released=true;n.window=false;n.phase='released';n.log.push(`${sh.name} 逐步放流完成`);return n;}
  function reset(s){return makeState()}
  window.AmaoMaintenanceWindow={SHARDS,makeState,choose,drain,migrate,clear,restore,release,reset,current,clone};
})();
