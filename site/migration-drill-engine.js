(() => {
  'use strict';
  const samples = [
    {id:'normal',label:'正常迁移',tag:'READY MOVE',summary:'源服和目标服版本一致，资产映射可以一次完成。',sourceRev:31,targetRev:31,source:'SRC-A',target:'DST-B',checkpoint:'CP-31-88',mappings:[['角色','CAT-204','CAT-204','通过'],['资产','fish×12','fish×12','通过'],['检查点','CP-31-88','CP-31-88','通过']]},
    {id:'gap',label:'字段缺口',tag:'FIELD GAP',summary:'目标服缺少公开 route 字段，需要先补齐白名单字段再继续。',sourceRev:44,targetRev:42,source:'SRC-C',target:'DST-D',checkpoint:'CP-44-117',mappings:[['角色','CAT-881','CAT-881','通过'],['资产','fish×28','fish×28','通过'],['检查点','CP-44-117','等待 route','缺口']]},
    {id:'degrade',label:'目标服降级',tag:'TARGET DEGRADED',summary:'目标服版本落后一个代次，迁移必须暂停并保留源服检查点。',sourceRev:58,targetRev:55,source:'SRC-E',target:'DST-F',checkpoint:'CP-58-143',mappings:[['角色','CAT-142','待确认','暂停'],['资产','fish×41','待确认','暂停'],['检查点','CP-58-143','保留源服','保护']]}
  ];
  const getSample=id=>samples.find(x=>x.id===id)||samples[0];
  function createState(sampleId='normal'){return {sampleId,stage:0,paused:false,rolledBack:false,patched:false,complete:false,log:[],result:null};}
  function select(state,id){return {...createState(id)};}
  function advance(state){if(state.complete||state.rolledBack)return state;return {...state,stage:Math.min(2,state.stage+1),log:[...state.log,`预检 ${state.stage+1} · 校验源服与目标服 revision、映射和检查点`]};}
  function patch(state){if(state.complete||state.rolledBack)return state;return {...state,patched:true,stage:Math.max(3,state.stage),log:[...state.log,'补齐公开白名单字段，生成待恢复目标状态']};}
  function pause(state){if(state.complete)return state;return {...state,paused:true,log:[...state.log,'迁移已暂停，源服检查点保持可恢复']};}
  function resume(state){if(state.complete||state.rolledBack)return state;return {...state,paused:false,stage:Math.max(4,state.stage),log:[...state.log,'目标服恢复完成，继续执行迁移']};}
  function rollback(state){if(state.complete)return state;const s=getSample(state.sampleId);return {...state,rolledBack:true,paused:false,stage:0,result:{revision:s.sourceRev,checkpoint:s.checkpoint},log:[...state.log,'回滚到源服检查点，未确认目标写入已隔离']};}
  function complete(state){if(state.complete||state.rolledBack)return state;const s=getSample(state.sampleId);const needsPatch=state.sampleId==='gap';if(state.paused||state.stage<3||(needsPatch&&!state.patched))return state;return {...state,complete:true,paused:false,stage:5,result:{revision:Math.max(s.sourceRev,s.targetRev)+1,checkpoint:`${s.checkpoint}-M`,audit:[['sessionId','DEMO-'+s.source.slice(-1)+'19','公开'],['route','星灯迁移线','公开'],['privateToken','<已隐藏>','已隐藏']]},log:[...state.log,'目标服提交成功，生成新的迁移检查点','公开字段审计通过，最终一致性证明生成']};}
  function reset(state){return createState(state.sampleId);}
  function validate(){if(new Set(samples.map(x=>x.id)).size!==samples.length)throw Error('duplicate sample');samples.forEach(x=>{if(x.mappings.length!==3)throw Error('mapping incomplete')});return true;}
  window.MigrationDrillEngine={samples,getSample,createState,select,advance,patch,pause,resume,rollback,complete,reset,validate};
})();
