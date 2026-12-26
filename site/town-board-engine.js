(function(root){
  'use strict';
  const works=Object.freeze([
    ['circuit','熔断值班台','服务端','稳定入口'],['queue','消息队列守夜','服务端','守住积压'],['predict','输入预测工坊','客户端','对齐预演'],['stream','场景流式加载站','客户端','补齐缺口'],['quest','任务链编排局','策划','开放委托'],['pacing','节奏预算工坊','策划','校准窗口'],['bus','跨系统事件总线','服务端','追踪序号'],['bridge','同步回放桥','客户端','恢复快照'],['release','跨系统发布编排','策划','保留回滚'],['dispatch','小镇调度台','小镇','串起工作流']
  ].map(([id,title,lane,goal])=>Object.freeze({id,title,lane,goal})));
  const events=Object.freeze([
    {id:'round-open',seq:1042,type:'round.created',title:'V043 轮次清单已张贴',source:'策划',time:'09:42:01',tone:'good',state:'confirmed',summary:'十个站点拿到同一枚规则指纹，公告亭开始接受确认。',next:'熔断值班台',checkpoint:1042,impact:['跨系统发布编排','熔断值班台','小镇调度台'],recovery:'清单字段缺失时，停在公告亭，不让未确认的站点继续。'},
    {id:'admit-ok',seq:1043,type:'queue.admitted',title:'第一批入场票据已确认',source:'服务端',time:'09:42:08',tone:'good',state:'confirmed',summary:'入场、重试和恢复都沿用同一枚幂等键。',next:'消息队列守夜',checkpoint:1043,impact:['消息队列守夜','跨系统事件总线','阿猫冒险小镇'],recovery:'队列暂停时保留票据，恢复后从原位置继续。'},
    {id:'prediction',seq:1044,type:'client.predicted',title:'客户端预演先于权威到达',source:'客户端',time:'09:42:17',tone:'info',state:'confirmed',summary:'本地画面先向前一步，等待服务端给出可复核的序号。',next:'输入预测工坊',checkpoint:1044,impact:['输入预测工坊','同步回放桥','延迟竞技场'],recovery:'权威事件拒绝预演时，丢弃未确认尾部并回到检查点。'},
    {id:'gap',seq:1045,type:'stream.gap',title:'事件流出现一个缺口',source:'客户端',time:'09:42:26',tone:'warn',state:'attention',summary:'收到 1046，但 1045 尚未抵达，后续事件暂存在客户端。',next:'场景流式加载站',checkpoint:1044,impact:['场景流式加载站','同步回放桥','跨系统事件总线'],recovery:'先补 1045，补发失败才请求快照。'},
    {id:'checkpoint',seq:1046,type:'snapshot.saved',title:'恢复检查点已保存',source:'服务端',time:'09:42:34',tone:'good',state:'confirmed',summary:'缺口前最后一份可用快照已加上校验指纹。',next:'同步回放桥',checkpoint:1046,impact:['同步回放桥','存档修复工坊','小镇调度台'],recovery:'恢复时从 1046 继续，已确认的奖励不会再次发放。'},
    {id:'rule-lock',seq:1047,type:'ruleset.locked',title:'规则集进入观察窗口',source:'策划',time:'09:42:43',tone:'info',state:'confirmed',summary:'奖励预算和节奏窗口锁定，允许继续观察，不允许直接放大。',next:'跨系统发布编排',checkpoint:1046,impact:['规则集发布台','节奏预算工坊','跨系统发布编排'],recovery:'观察数据不足时回到锁定状态，不擅自修改规则。'},
    {id:'release-watch',seq:1048,type:'release.watch',title:'灰度观察出现两条提醒',source:'服务端',time:'09:42:55',tone:'warn',state:'attention',summary:'同步率仍在门槛内，但恢复次数高于上一轮，需要公告亭关注。',next:'跨系统发布编排',checkpoint:1046,impact:['跨系统发布编排','跨系统事件总线','小镇调度台'],recovery:'先停在观察窗口，回到 1046 检查点后再决定是否继续。'},
    {id:'town-ready',seq:1049,type:'town.ready',title:'小镇公告亭完成同步',source:'小镇',time:'09:43:06',tone:'good',state:'confirmed',summary:'站点状态牌和恢复摘要可以展示给访客。',next:'小镇调度台',checkpoint:1048,impact:['阿猫冒险小镇','小镇调度台','轮次公告亭'],recovery:'公告亭离开时保留当前轮次，不写入游戏存档。'}
  ].map(Object.freeze));
  function validate(){
    if(events.length<6)throw Error('公告事件不足');
    const ids=new Set(events.map(e=>e.id)); if(ids.size!==events.length)throw Error('事件 id 重复');
    events.forEach((e,i)=>{if(e.seq!==1042+i)throw Error('事件序号不连续');if(!e.impact?.length)throw Error('事件缺少影响站点');});
    if(works.length!==10)throw Error('站点数量应为 10'); return true;
  }
  function createState(){return {selectedEvent:events[0].id,filter:'all',confirmedSeq:1042,checkpoint:1042,recovered:false,notice:'公告亭已打开，先点一条事件。'};}
  const eventById=id=>events.find(e=>e.id===id)||events[0];
  function visible(state){return events.filter(e=>state.filter==='all'||state.filter==='confirmed'&&e.state==='confirmed'||state.filter==='attention'&&e.state==='attention');}
  function advance(state){const next=events.find(e=>e.seq>state.confirmedSeq);if(!next)return {...state,notice:'本轮事件已经确认完毕。'};return {...state,confirmedSeq:next.seq,checkpoint:next.state==='attention'?state.checkpoint:next.checkpoint,selectedEvent:next.id,recovered:false,notice:next.state==='attention'?'发现需要关注的事件，建议先看恢复提示。':'已确认 '+next.seq+'，继续查看下一站。'};}
  function restore(state){return {...state,confirmedSeq:state.checkpoint,selectedEvent:events.find(e=>e.seq===state.checkpoint)?.id||events[0].id,recovered:true,notice:'已回到检查点 '+state.checkpoint+'，待处理事件保留在公告亭。'};}
  function reduce(state,action){switch(action.type){case'select':return {...state,selectedEvent:action.id,notice:'已打开 '+eventById(action.id).title};case'filter':return {...state,filter:action.value};case'advance':return advance(state);case'restore':return restore(state);case'reset':return createState();default:return state;}}
  root.TownBoardEngine=Object.freeze({works,events,validate,createState,eventById,visible,reduce,advance,restore});
})(typeof window==='undefined'?globalThis:window);
