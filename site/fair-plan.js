(function(root){
'use strict';
const festival=typeof module==='object'&&module.exports?require('./festival-engine.js'):root.Festival;
const level=2,rule=festival.levels[level],goal=180,perCat=10;
const nights=['首夜','次夜','末夜'];

// Reuse the travelling orange team's calendar. This commission scores attendance,
// so the original puzzle's extra constraint (all three stalls served) is absent.
function compute(input,config){
  if(input!==null||!config||typeof config!=='object'||Array.isArray(config)||
    !Object.hasOwn(config,'plan')||Object.keys(config).length!==1)return null;
  const plan=config.plan;
  if(!Array.isArray(plan)||plan.length!==3||!Array.from(plan).every(n=>Number.isInteger(n)&&n>=0&&n<8))return null;
  const r=festival.simulate(level,plan);
  if(r.cost>rule.budget)return null;
  // An empty schedule is a valid intermediate draft but can't be handed in.
  return {arrivals:r.days.map(d=>d.count*perCat),total:r.total*perCat,cost:r.cost};
}

function mount(host,input,draft,save,done){
  const original=festival.simulate(level,rule.plan);
  let r=compute(input,draft)?festival.simulate(level,draft.plan):original;
  let day=0,hint=0,timer,closed=false;
  const motion=root.matchMedia('(prefers-reduced-motion: reduce)');
  const wrap=document.createElement('div');
  wrap.className='fp';
  wrap.innerHTML=`
    <div class="fp-score">
      <div>预计 <strong id="fpTotal"></strong> 人次 <span>目标 ${goal}</span></div>
      <b id="fpBudget"></b>
    </div>
    <div class="fp-game">
      <div>
        <div class="fp-caption"><b id="fpNight"></b><span>每只游客猫代表 10 人</span></div>
        <canvas id="fpStage" width="384" height="144" role="img"></canvas>
        <table aria-label="当夜各队选择和体力变化">
          <thead><tr><th>猫队</th><th>首选 › 次选</th><th>体力</th><th>去向</th></tr></thead>
          <tbody></tbody>
        </table>
      </div>
      <div>
        <div class="fp-caption">点 ＋ 开摊，点 ✓ 撤摊退券</div>
        <div class="fp-grid" role="group" aria-label="每夜排期，按夜名预览，方向键切换格子">
          <span>预览 →</span>
        </div>
        <div class="fp-rules">每队每夜按喜好选一个玩得起的摊。初始 2 力，每晚回 1 力，上限 3 力。橘队次夜外出。</div>
      </div>
    </div>
    <div class="fp-note" role="status" aria-atomic="true">
      <b id="fpChange"></b><span id="fpAdvice"></span>
    </div>
    <div class="fp-actions">
      <button type="button" id="fpReset">恢复原案</button>
      <button type="button" id="fpHint">提示</button>
      <button type="button" id="fpDone">送去城门</button>
    </div>`;
  host.replaceChildren(wrap);
  const $=id=>wrap.querySelector('#fp'+id);
  const grid=wrap.querySelector('.fp-grid'),scene=$('Stage');
  const draw=root.FestivalScene.prepare(scene);
  const text=(id,value)=>{$(id).textContent=value};
  const rows=festival.groups.map(g=>{
    const tr=wrap.querySelector('tbody').insertRow();
    const head=document.createElement('th');head.scope='row';
    head.textContent=g.name+' ×'+g.size;
    tr.append(head);
    tr.insertCell().textContent=g.likes.map(k=>festival.stalls[k].name).join(' › ');
    tr.insertCell();tr.insertCell();
    return tr.cells;
  });
  // First row previews a night. Remaining rows edit the same three columns.
  function button(id,d,k){
    const b=document.createElement('button');
    b.type='button';b.id='fp'+id;b.dataset.day=d;b.dataset.stall=k;
    grid.append(b);return b;
  }
  const tabs=nights.map((name,d)=>{
    const b=button('Night'+d,d,-1);
    b.append(name,document.createElement('span'));
    return b;
  });
  const cells=festival.stalls.map((stall,k)=>{
    const title=document.createElement('span');
    title.append(stall.name,document.createElement('small'));
    title.lastChild.textContent=stall.cost+'券 · '+stall.energy+'力';
    grid.append(title);
    return nights.map((_,d)=>button('-'+d+'-'+k,d,k));
  });

  function still(){
    clearTimeout(timer);
    draw(level,day,r.days[day],false,false,true);
  }
  function preview(animate){
    clearTimeout(timer);
    const night=r.days[day];
    text('Night',nights[day]+' · '+night.count+' 只到场');
    scene.setAttribute('aria-label',nights[day]+'，'+festival.names(night.mask)+'，'+night.count+' 只游客猫到场');
    night.teams.forEach((t,i)=>{
      rows[i][2].textContent=t.before+' → '+t.after;
      rows[i][3].textContent=t.pick<0?t.reason:festival.stalls[t.pick].name;
      rows[i][3].classList.toggle('fp-rest',t.pick<0);
    });
    if(animate&&!motion.matches){
      draw(level,day,night,true,false,false);
      timer=setTimeout(still,1120);
    }else still();
  }

  // Refund extra stalls before suggesting any additions, even on a custom draft.
  function tip(){
    if(!r.total&&!hint)return '三夜都休市了。先点 ＋ 开一摊，有游客才能送去城门。';
    if(r.total===20)return '三夜共 200 人次！蓝队首夜休息，攒够了连玩两晚的体力。';
    if(hint===1)return '橘队次夜外出。想让次夜来满 50 人，试试让蓝队和雪队一起放灯。';
    if(hint===2)return '蓝队首夜休息，次夜就有 3 力。放灯后再回 1 力，末夜正好能击鼓。';
    if(hint===3){
      for(const remove of [true,false]){
        for(const [d,mask] of r.plan.entries())for(const [k,stall] of festival.stalls.entries()){
          if(festival.active(mask,k)!==remove||festival.active(rule.sample[d],k)===remove)continue;
          cells[k][d].classList.add('fp-suggest');
          return '先'+(remove?'撤掉':'开设')+nights[d]+'的'+stall.name+'。200 人次排法是首夜捞鱼、次夜放灯、末夜捞鱼和击鼓。';
        }
      }
    }
    if(r.total*perCat>=goal)return '目标达成！可以送去城门，也可以挑战 200 人次。';
    if(r.plan.every((n,i)=>n===rule.plan[i])){
      if(day===1)return '蓝队首夜击鼓，次夜只剩 1 力，放灯要 2 力。试试把击鼓挪到别的晚上。';
      return '次夜只有 20 人来放灯。点「次夜」看看蓝队怎么了。';
    }
    const tired=r.days.findIndex(n=>n.teams.some(t=>t.reason==='缺体力'));
    if(tired>=0){
      const i=r.days[tired].teams.findIndex(t=>t.reason==='缺体力');
      return nights[tired]+festival.groups[i].name+'缺体力，试着把前一晚的摊位挪开。';
    }
    return '还差 '+(goal-r.total*perCat)+' 人次。看看哪一夜能多开一摊，也可以按当前排期出发。';
  }
  function render(animate=false,warning=''){
    const total=r.total*perCat,diff=total-original.total*perCat;
    text('Total',total);
    $('Total').classList.toggle('fp-hit',total>=goal);
    text('Budget','余 '+(rule.budget-r.cost)+' / '+rule.budget+' 券');
    tabs.forEach((tab,d)=>{
      tab.setAttribute('aria-pressed',String(d===day));
      tab.lastChild.textContent=r.days[d].count*perCat+' 人';
      cells.forEach((row,k)=>{
        const b=row[d],stall=festival.stalls[k],on=festival.active(r.plan[d],k);
        const count=r.days[d].visits[k]*perCat;
        b.classList.remove('fp-suggest');
        b.setAttribute('aria-pressed',String(on));
        b.textContent=on?'✓ '+count:'＋';
        b.setAttribute('aria-label',(on?'':'＋ ')+nights[d]+stall.name+'，'+(on?count+' 人，撤摊退':'开摊需')+stall.cost+' 券');
      });
    });
    const change=diff?'较原案 '+(diff>0?'+':'')+diff+' 人次':'还差 '+(goal-total)+' 人次';
    text('Change',warning||change);
    text('Advice',warning?'先点 ✓ 撤掉一摊，礼券会全额退回。':tip());
    $('Change').classList.toggle('fp-warning',!!warning);
    $('Done').disabled=total===0;
    $('Hint').disabled=total===200;
    text('Hint',total===200?'已满分':['提示','再提示','看排法','收提示'][hint]);
    preview(animate);
  }
  function change(plan){
    r=festival.simulate(level,plan);
    save({plan:r.plan.slice()});
    render(true);
  }
  function click(e){
    const b=e.target.closest('button');
    if(!b||closed)return;
    if(b===$('Done')){
      if(!r.total)return;
      cleanup();
      done({plan:r.plan.slice()});
    }else if(b===$('Reset')){
      hint=day=0;
      change(rule.plan);
    }else if(b===$('Hint')){
      hint=(hint+1)%4;
      render();
    }else if(grid.contains(b)){
      day=Number(b.dataset.day);
      const k=Number(b.dataset.stall);
      if(k===-1){render(true);return}
      const next=festival.change(level,r.plan,day,k);
      if(next.over)render(false,'还差 '+next.over+' 券');
      else change(next.plan);
    }
  }
  function move(e){
    if(e.ctrlKey||e.metaKey||e.altKey||!e.target.matches('button'))return;
    const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if(!delta)return;
    e.preventDefault();
    const d=+e.target.dataset.day+delta[0],k=+e.target.dataset.stall+delta[1];
    (k===-1?tabs:cells[k])?.[d]?.focus();
  }
  function cleanup(){
    if(closed)return;
    closed=true;
    wrap.removeEventListener('click',click);
    grid.removeEventListener('keydown',move);
    motion.removeEventListener('change',still);
    still();
  }
  wrap.addEventListener('click',click);
  grid.addEventListener('keydown',move);
  motion.addEventListener('change',still);
  render();
  return cleanup;
}
const api={compute,mount};
if(typeof module==='object'&&module.exports)module.exports=api;
else root.FairPlan=api;
})(globalThis);
