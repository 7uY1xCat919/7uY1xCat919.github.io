(function(){
'use strict';
const E=window.PacingEngine;
if(!E) return;
const $=id=>document.getElementById(id);
const plans={a:E.clone(E.INITIAL_PLANS.a),b:E.clone(E.INITIAL_PLANS.b)};
let active='a',currentResult=null,currentMode='single';
const names={a:'方案 A · 缓坡引导',b:'方案 B · 中段冲刺'};
const byId=(root,selector)=>root.querySelector(selector);

function announce(message){ $('result-status').textContent=message; }

function buildEditors(){
  document.querySelectorAll('[data-plan-editor]').forEach(editor=>{
    const planKey=editor.dataset.planEditor;
    editor.replaceChildren();
    E.STAGES.forEach((stage,stageIndex)=>{
      const row=document.createElement('div');row.className='stage-row';row.dataset.stage=stageIndex;
      const meta=document.createElement('div');meta.className='stage-meta';
      const title=document.createElement('strong');title.textContent='0'+(stageIndex+1)+' · '+stage.name;
      const hint=document.createElement('span');hint.textContent=stage.hint;
      meta.append(title,hint);row.append(meta);
      const cells=document.createElement('div');cells.className='budget-types';
      E.CATEGORIES.forEach((category,categoryIndex)=>{
        const cell=document.createElement('div');cell.className='budget-cell';
        const label=document.createElement('span');label.className='budget-label';label.textContent=category.label;
        const down=document.createElement('button');down.className='adjust';down.type='button';down.textContent='−';
        down.dataset.plan=planKey;down.dataset.stage=stageIndex;down.dataset.category=categoryIndex;down.dataset.delta='-1';
        down.setAttribute('aria-label',names[planKey]+'第 '+(stageIndex+1)+' 段减少'+category.label+'预算');
        const value=document.createElement('output');value.className='budget-value';value.dataset.value=planKey+'-'+stageIndex+'-'+categoryIndex;value.setAttribute('aria-live','polite');
        const up=document.createElement('button');up.className='adjust';up.type='button';up.textContent='+';
        up.dataset.plan=planKey;up.dataset.stage=stageIndex;up.dataset.category=categoryIndex;up.dataset.delta='1';
        up.setAttribute('aria-label',names[planKey]+'第 '+(stageIndex+1)+' 段增加'+category.label+'预算');
        cell.append(label,up,value,down);cells.append(cell);
      });
      row.append(cells);
      const total=document.createElement('small');total.className='budget-total';total.dataset.total=planKey+'-'+stageIndex;row.append(total);
      editor.append(row);
    });
  });
  updateEditors();
}

function updateEditors(){
  Object.entries(plans).forEach(([key,plan])=>plan.forEach((row,stageIndex)=>{
    row.forEach((value,categoryIndex)=>{
      const output=document.querySelector('[data-value="'+key+'-'+stageIndex+'-'+categoryIndex+'"]');
      if(output) output.textContent=String(value);
      const minus=document.querySelector('button[data-plan="'+key+'"][data-stage="'+stageIndex+'"][data-category="'+categoryIndex+'"][data-delta="-1"]');
      const plus=document.querySelector('button[data-plan="'+key+'"][data-stage="'+stageIndex+'"][data-category="'+categoryIndex+'"][data-delta="1"]');
      if(minus) minus.disabled=value<=0;
      if(plus) plus.disabled=value>=E.BUDGET;
    });
    const total=document.querySelector('[data-total="'+key+'-'+stageIndex+'"]');
    if(total) total.textContent='总计 '+row.reduce((sum,value)=>sum+value,0)+' / '+E.BUDGET;
  }));
}

function selectPlan(key){
  if(!plans[key]) return;
  active=key;
  document.querySelectorAll('[data-plan-card]').forEach(card=>card.classList.toggle('is-selected',card.dataset.planCard===key));
  document.querySelectorAll('[data-select-plan]').forEach(tab=>{
    const selected=tab.dataset.selectPlan===key;tab.classList.toggle('is-active',selected);tab.setAttribute('aria-selected',String(selected));
  });
  $('selected-note').textContent='当前编辑：'+names[key];
}

function verdict(result){
  if(result.success) return {text:'已过线 · 这套节奏可以交给下一轮测试',className:'good'};
  if(result.failStage) return {text:'未过线 · 第 '+result.failStage+' 段需要保护',className:'warn'};
  return {text:'未过线 · 中段落差仍然太大',className:'warn'};
}

function cardHtml(key,result,isBest){
  const v=verdict(result);
  const rows=result.stages.map((stage,index)=>'<div class="bar-row"><span>第 '+(index+1)+' 段</span><span class="bar-track" role="img" aria-label="第 '+(index+1)+' 段 '+stage.score+' 分"><span class="bar-fill '+(stage.low?'is-low':'')+'" style="width:'+stage.score+'%"></span></span><b class="bar-value">'+stage.score+'</b></div>').join('');
  return '<article class="compare-card '+(isBest?'is-best':'')+'"><header><h3>'+names[key]+'</h3><span class="compare-score">'+result.overall+'<small>/100</small></span></header><p class="compare-verdict '+v.className+'">'+v.text+'</p><div class="stage-bars">'+rows+'</div></article>';
}

function renderResults(resultOrComparison,mode){
  currentMode=mode;
  const board=$('result-board');
  if(mode==='compare'){
    const c=resultOrComparison;
    const aBest=c.winner==='a',bBest=c.winner==='b';
    const middle=c.middle==='tie'?'两套相同':c.middle==='a'?'方案 A 更稳':'方案 B 更稳';
    const middleDrop=c.middle==='tie'?c.a.midDropoff:Math.min(c.a.midDropoff,c.b.midDropoff);
    board.innerHTML='<div class="compare-grid">'+cardHtml('a',c.a,aBest)+cardHtml('b',c.b,bBest)+'</div>'+
      '<div class="curve-summary"><div><span>平均分较高</span><b class="'+(c.winner==='tie'?'':'good')+'">'+(c.winner==='tie'?'平手':names[c.winner])+'</b></div><div><span>中段落差</span><b class="'+(middleDrop<=18?'good':'warn')+'">'+middleDrop+' 分 · '+middle+'</b></div><div><span>失败保护</span><b>'+((c.a.recovery.length||c.b.recovery.length)?'至少一段已接住':'尚未触发')+'</b></div></div>'+
      '<p class="comparison-note">对照结论：'+(c.winner==='tie'?'两套平均分相同，优先看中段落差。':names[c.winner]+'的整体分数更高。')+' '+(middleDrop<=18?'中段没有形成明显断崖。':'把第 2 段当作首要修复点，再决定是否保留冲刺。')+'</p>';
    announce('已比较两套方案。'+names[c.winner==='tie'?'a':c.winner]+'的整体分数'+(c.winner==='tie'?'与另一套相同':'更高')+'。');
    return;
  }
  const v=verdict(resultOrComparison);
  board.innerHTML='<div class="compare-grid">'+cardHtml(active,resultOrComparison,true)+'</div>'+
    '<div class="curve-summary"><div><span>整体分数</span><b class="'+(resultOrComparison.success?'good':'warn')+'">'+resultOrComparison.overall+' / 100</b></div><div><span>中段落差</span><b class="'+(resultOrComparison.midDropoff<=18?'good':'warn')+'">'+resultOrComparison.midDropoff+' 分</b></div><div><span>失败保护</span><b>'+(resultOrComparison.recovery.length?('第 '+resultOrComparison.recovery.join('、')+' 段'): '未触发')+'</b></div></div>'+
    '<p class="comparison-note">'+v.text+' '+resultOrComparison.settlement+'</p>';
  announce(names[active]+'已试跑。'+resultOrComparison.settlement);
}

function settlement(result){
  const box=$('settlement');box.hidden=false;box.classList.toggle('is-fail',!result.success);
  $('settlement-mark').textContent=result.success?'✓':'!';
  $('settlement-title').textContent=result.success?'这套坡度接住了':'还没接住中段';
  $('settlement-copy').textContent=result.settlement;
  $('settlement-detail').textContent='整体 '+result.overall+' 分 · 中段落差 '+result.midDropoff+' 分 · 失败保护 '+(result.recovery.length?'第 '+result.recovery.join('、')+' 段触发':'未触发');
  box.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'nearest'});
  if(result.success) window.dispatchEvent(new CustomEvent('amao:design-pass',{detail:{id:'pacing',plan:active,overall:result.overall,midDropoff:result.midDropoff}}));
}

function runSelected(){
  currentResult=E.evaluatePlan(plans[active]);
  renderResults(currentResult,'single');settlement(currentResult);
}
function compare(){
  const comparison=E.comparePlans(plans.a,plans.b);currentResult=comparison[active];
  renderResults(comparison,'compare');settlement(currentResult);
}
function reset(){
  plans[active]=E.clone(E.INITIAL_PLANS[active]);updateEditors();
  currentResult=null;$('result-board').innerHTML='<div class="empty-state"><span class="empty-mark">01</span><p>运行后会在这里看到每段分数、中段落差和失败保护。</p></div>';
  announce('已重置'+names[active]+'，请选择试跑或比较。');$('settlement').hidden=true;
}

document.addEventListener('click',event=>{
  const adjustButton=event.target.closest('.adjust');
  if(adjustButton){
    const key=adjustButton.dataset.plan;selectPlan(key);
    plans[key]=E.adjust(plans[key],Number(adjustButton.dataset.stage),Number(adjustButton.dataset.category),Number(adjustButton.dataset.delta));
    updateEditors();
    if(currentResult){currentResult=null;$('settlement').hidden=true;announce('预算已改变，请重新试跑看看曲线。');}
    return;
  }
  const tab=event.target.closest('[data-select-plan]');if(tab){selectPlan(tab.dataset.selectPlan);return;}
});
$('run-selected').addEventListener('click',runSelected);
$('compare-plans').addEventListener('click',compare);
$('reset-plan').addEventListener('click',reset);
$('retry').addEventListener('click',reset);
$('show-method').addEventListener('click',()=>{
  const button=$('show-method'),method=$('method'),open=method.hidden;
  method.hidden=!open;button.setAttribute('aria-expanded',String(open));button.textContent=open?'收起判定方法':'看判定方法';
});
buildEditors();selectPlan('a');
})();
