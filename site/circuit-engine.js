(function(root){
  'use strict';
  const strategies = [
    {id:'bucket', name:'令牌桶', short:'先削峰', color:'cyan', desc:'保留 6 个令牌，爆发流量先排队。延迟稳定，适合平滑的高峰。'},
    {id:'bulkhead', name:'舱壁隔离', short:'小仓硬隔离', color:'violet', desc:'只让 4 个请求进入上游。牺牲吞吐，保护其它租户。'},
    {id:'breaker', name:'熔断看门', short:'失败即断', color:'amber', desc:'连续失败会打开熔断。等待恢复窗口后放一个探针请求。'}
  ];
  const cycles = [
    {name:'午后导入', load:7, rate:.18, base:34},
    {name:'结算批次', load:10, rate:.35, base:42},
    {name:'热榜刷新', load:12, rate:.58, base:48},
    {name:'高峰告警', load:13, rate:.72, base:53},
    {name:'冷却观察', load:9, rate:.43, base:38},
    {name:'补偿重试', load:8, rate:.28, base:36},
    {name:'突发回流', load:14, rate:.67, base:56},
    {name:'低谷窗口', load:7, rate:.22, base:32},
    {name:'夜班切流', load:12, rate:.55, base:47},
    {name:'缓存失效', load:10, rate:.41, base:44},
    {name:'最后压测', load:8, rate:.24, base:35},
    {name:'交接前哨', load:6, rate:.12, base:30}
  ];
  function createState(){
    return {
      round:0, health:100, score:0, tokens:6,
      breaker:{mode:'closed',wait:0,streak:0},
      stats:{accepted:0,rejected:0,failures:0,recoveries:0,protected:0},
      history:[], last:null, ended:false, result:null
    };
  }
  function strategyById(id){return strategies.find(function(item){return item.id===id;})||null;}
  function apply(state,id){
    if(state.ended)return state;
    const strategy=strategyById(id);
    if(!strategy)throw Error('未知策略: '+id);
    const event=cycles[state.round];
    if(!event)return Object.assign({},state,{ended:true,result:state.health>0?'win':'fail'});
    let accepted=0,rejected=0,failures=0,latency=event.base,modeBefore=state.breaker.mode;
    let breaker=Object.assign({},state.breaker);
    let tokens=Math.min(6,state.tokens+2);
    let note='';
    let recovered=false;
    if(id==='bucket'){
      const capacity=Math.min(7,4+Math.floor(tokens/2));
      accepted=Math.min(event.load,capacity);
      rejected=event.load-accepted;
      tokens=Math.max(0,tokens-accepted+1);
      failures=Math.ceil(accepted*event.rate*.4);
      latency+=accepted*4+failures*3;
      note=rejected?'令牌耗尽，'+rejected+' 个请求进入排队。':'令牌余量足够，流量平滑通过。';
    }else if(id==='bulkhead'){
      accepted=Math.min(event.load,4);
      rejected=event.load-accepted;
      tokens=Math.min(6,tokens+1);
      failures=Math.ceil(accepted*event.rate*.65);
      latency+=accepted*3+failures*4;
      note=rejected?'隔离舱已满，拒绝 '+rejected+' 个请求。':'隔离舱保持干净，上游没有被淹没。';
    }else{
      tokens=Math.min(6,tokens+1);
      if(breaker.mode==='open'){
        if(breaker.wait>1){
          breaker.wait-=1;
          rejected=event.load;
          latency=22;
          note='熔断窗口还剩 '+breaker.wait+' 轮，全部请求快速失败。';
        }else{
          breaker.mode='half';
          breaker.wait=0;
          accepted=1;
          rejected=event.load-1;
          failures=event.rate>.48?1:0;
          latency=event.base+18;
          if(failures){
            breaker.mode='open';
            breaker.wait=2;
            note='恢复探针失败，继续打开熔断。';
          }else{
            breaker.mode='closed';
            breaker.streak=0;
            recovered=true;
            note='恢复探针成功，服务回到 CLOSED。';
          }
        }
      }else if(breaker.mode==='half'){
        accepted=1;
        rejected=event.load-1;
        failures=event.rate>.48?1:0;
        latency=event.base+18;
        if(failures){
          breaker.mode='open';
          breaker.wait=2;
          note='半开探针再次失败，保持 OPEN。';
        }else{
          breaker.mode='closed';
          breaker.streak=0;
          recovered=true;
          note='半开探针成功，服务回到 CLOSED。';
        }
      }else{
        accepted=Math.min(event.load,8);
        rejected=event.load-accepted;
        failures=Math.ceil(accepted*event.rate*.85);
        latency+=accepted*5+failures*5;
        breaker.streak=failures;
        if(failures>=3){
          breaker.mode='open';
          breaker.wait=2;
          note='连续失败超过阈值，熔断器切到 OPEN。';
        }else note='看门人记录失败但保持 CLOSED。';
      }
    }
    const damage=failures*5+(latency>92?2:0);
    const safe=Math.max(0,state.health-damage+(recovered?6:0));
    const points=accepted*6+rejected*2-failures*5-(latency>92?3:0)+(recovered?12:0);
    const next={
      ...state, round:state.round+1, health:safe, score:state.score+points, tokens:tokens,
      breaker:breaker,
      stats:{
        accepted:state.stats.accepted+accepted,
        rejected:state.stats.rejected+rejected,
        failures:state.stats.failures+failures,
        recoveries:state.stats.recoveries+(recovered?1:0),
        protected:state.stats.protected+(id==='bulkhead'?rejected:0)
      }
    };
    const entry={round:state.round+1,cycle:event.name,strategy:id,load:event.load,accepted:accepted,rejected:rejected,failures:failures,latency:latency,health:safe,mode:breaker.mode,note:note,modeBefore:modeBefore,recovered:recovered};
    next.last=entry;
    next.history=state.history.concat(entry);
    next.ended=next.health<=0||next.round>=cycles.length;
    if(next.ended)next.result=next.health>0?'win':'fail';
    return next;
  }
  function validState(state){
    return !!state&&Number.isInteger(state.round)&&state.round>=0&&state.round<=cycles.length&&state.health>=0&&state.health<=100&&Array.isArray(state.history)&&state.history.length===state.round;
  }
  const api={strategies:strategies,cycles:cycles,createState:createState,apply:apply,strategyById:strategyById,validState:validState};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.Circuit=api;
})(globalThis);
