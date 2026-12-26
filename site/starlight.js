(() => {
  'use strict';
  const stages = [
    {key:'fleet', title:'潮汐船闸', copy:'服务端放行 · 先处理重复灯号，再让船队过闸', api:'NightFleet'},
    {key:'glide', title:'追光渡口', copy:'客户端追光 · 带着上一关的护盾穿过红礁', api:'NightGlide'},
    {key:'fair', title:'星愿灯市', copy:'策划排期 · 用上一关的灯油完成猫居民心愿', api:'NightFair'}
  ];
  const $ = id => document.getElementById(id);
  const app = $('night-app');
  const root = $('night-module');
  const stageButtons = [...document.querySelectorAll('[data-stage]')];
  const sessionKey = 'amao:night-v1';
  const seed = 2407;
  let result = {fleet:null,glide:null,fair:null};
  let stage = 0;
  let cleanup = () => {};
  let settled = false;
  try { result = {...result,...JSON.parse(sessionStorage.getItem(sessionKey) || '{}')}; } catch {}
  function persist(){try{sessionStorage.setItem(sessionKey,JSON.stringify(result));}catch{}}
  function stars(value){return value ? '★'.repeat(value)+'☆'.repeat(3-value) : '未结算'}
  function total(){return Object.values(result).reduce((sum,item)=>sum+(item?.score||0),0)}
  function updateBoard(){
    const current = result[stages[stage].key];
    $('night-progress-label').textContent = `第 ${stage+1} / 3 关`;
    $('night-progress-copy').textContent = stages[stage].copy;
    $('night-current-stars').textContent = current ? stars(current.stars) : '未结算';
    $('night-total-score').textContent = total();
    $('night-resource').textContent = stage===0 ? '6 份补给' : stage===1 ? `${result.fleet?.stars||0} 层护盾` : `${result.glide?.stars||0} 滴灯油`;
    stageButtons.forEach((button,index)=>{button.classList.toggle('active',index===stage);button.classList.toggle('done',Boolean(result[stages[index].key]));button.disabled=index>0&&!result[stages[index-1].key]&&index!==stage;});
  }
  function finishStage(value){
    if(settled)return;
    settled=true;
    result[stages[stage].key] = {stars:Math.max(1,Math.min(3,Number(value?.stars)||1)),score:Math.max(0,Math.min(100,Number(value?.score)||0))};
    persist(); updateBoard();
    $('night-status').textContent = `${stages[stage].title}已结算 ${stars(result[stages[stage].key].stars)} · ${result[stages[stage].key].score} 分。`;
    stageButtons[stage].classList.add('done');
    if(stage<stages.length-1){stageButtons[stage+1].disabled=false;$('night-status').textContent += ' 下一关已经亮起。';}
    else {$('night-finish').hidden=false;const sum=Object.values(result).reduce((n,item)=>n+(item?.stars||0),0);$('night-finish-copy').textContent=`总分 ${total()}，夜航星级 ${stars(sum>=8?3:sum>=5?2:1)}。三段结果已经写入当前标签页的小镇路线。`;}
  }
  function mount(index){
    stage=index; settled=Boolean(result[stages[index].key]); cleanup(); cleanup=()=>{}; root.replaceChildren(); updateBoard();
    const api=window[stages[index].api];
    if(!api?.mount){$('night-status').textContent='玩法模块还在装载，请稍候。';return}
    cleanup=api.mount(root,{seed:seed+index*17,previous:result,finish:finishStage}) || (()=>{});
    $('night-status').textContent = settled ? `${stages[index].title}已结算，可重新体验。` : stages[index].copy;
  }
  stageButtons.forEach(button=>button.addEventListener('click',()=>{const index=Number(button.dataset.stage);if(index===0||result[stages[index-1].key])mount(index)}));
  window.addEventListener('pagehide',()=>cleanup());
  app.hidden=false; $('night-loading').hidden=true; updateBoard(); mount(stage);
})();
