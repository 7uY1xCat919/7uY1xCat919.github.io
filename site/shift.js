(() => {
  'use strict';
  const {tickets, check, initial, apply, retry, count, problem} = window.Shift;
  const $ = q => document.querySelector(q);
  const paper = $('#paper'), list = $('#list');
  const slot = 'amao:shift:closed:1';
  const number = n => String(n+1).padStart(2,'0');
  const sprite = n => '<i aria-hidden="true" class="sprite s'+n+'"></i>';
  const fresh = () => ({phase:'intro',page:0,pins:[],hint:false,stashed:false,feedback:'',action:null});
  const cases = tickets.map(fresh);
  let closed = new Set(), saved = true;
  try {
    const history = JSON.parse(localStorage.getItem(slot) || '[]');
    closed = new Set(history.filter(n=>Number.isInteger(n) && tickets[n]));
  } catch { saved = false; }
  let index = 0;
  const pages = ['会话日志','物品流水','库存快照'];
  function mark() {
    closed.add(index);
    try { localStorage.setItem(slot,JSON.stringify([...closed])); }
    catch { saved = false; }
  }

  function entry(i,t) {
    return '<div class="eyebrow"><span>夜班工单　#'+number(i)+'</span><time>'+t.time+'</time></div>';
  }
  function button(id,text,style='') {
    return '<button id="'+id+'" class="'+style+'">'+text+'</button>';
  }
  function intro(t) {
    const paused=cases[index].pins.length>0;
    return entry(index,t) +
      '<h2 id="title" tabindex="-1">'+t.title+'</h2>'+
      '<div class="letter">'+sprite(index+1)+'<div><b>'+t.player+'</b><p>'+t.quote+'</p></div></div>'+
      '<div class="objective">'+sprite(index+4)+'<div><small>本单目标</small><strong>'+t.goal+'</strong></div></div>'+
      button('start',(paused?'继续调查':closed.has(index)?'重新调查':'接手调查')+' <i class="arrow"></i>','primary full')+
      '<small class="fine">游戏后端模拟　·　三张虚构工单</small>';
  }
  function evidence(t,s) {
    const rows = t.logs[s.page];
    return '<div class="line"><h2 id="title" tabindex="-1">'+t.title+'</h2>'+button('letter','看原信','link')+'</div>'+
      '<div class="line guide"><b>'+t.prompt+'</b>'+button('hint',s.hint?'收起':'提示','link')+'</div>'+
      (s.hint?'<p class="tip">'+t.hint+'</p>':'')+
      '<div class="tabs" role="group" aria-label="记录来源">'+pages.map((page,i)=>
        '<button id="page'+i+'" aria-pressed="'+(s.page===i)+'">'+page+'</button>').join('')+'</div>'+
      '<div class="logs">'+[0,1,2].map(i=>{
        const id=s.page*3+i;
        return '<button id="row'+id+'" aria-pressed="'+s.pins.includes(id)+'"><time>'+rows[i*2]+'</time><span>'+rows[i*2+1]+'</span><i aria-hidden="true"></i></button>';
      }).join('')+'</div>'+
      '<div class="pins"><b>线索 '+s.pins.length+'/'+t.proof.length+'</b><div>'+(s.pins.length?'':'点记录标记，切换页面也会保留。')+s.pins.map(id=>{
        const page=Math.floor(id/3), log=t.logs[page], j=id%3*2;
        return '<button id="unpin'+id+'"><span class="sr-only">移除线索，</span><time>'+log[j]+'</time><span>'+log[j+1]+'</span><b aria-hidden="true">×</b></button>';
      }).join('')+'</div></div>'+
      '<p class="error">'+s.feedback+'</p>'+
      '<button id="match" class="primary full" '+(s.pins.length<t.proof.length?'disabled':'')+'>核对线索</button>';
  }

  function repair(t,s) {
    const before = initial(t,s.stashed);
    const test = s.phase==='test', fail = s.phase==='fail', done = s.phase==='done';
    const applied = s.action ? apply(t,s.action,s.stashed) : before;
    const now = fail || done ? retry(applied) : applied;
    const title = done ? '验证通过' : fail ? '验证未通过' : test ? '操作已执行' : '查到了！';
    const choice = t.actions.find(([id])=>id===s.action)?.[1];
    const message = done ? t.lesson : fail ? problem(now) : test && 'mail' in before && !before.free ?
      '尝试「'+choice+'」时背包已满。风铃没有入包，再试一次能领到吗？' : test ?
      '已执行「'+choice+'」。再试一次，看看'+t.destination+'里能否保留一份'+t.item+'。' : t.why;
    const readout = '<div class="inventory"><div class="line">'+sprite(index+4)+'<b>'+t.item+'</b><span>实际总数 × '+count(now)+'</span></div>'+
      '<div class="bins">'+t.bins.map(([key,name])=>{
        const old=(fail||done)?applied[key]:before[key];
        return '<div>'+name+'<strong>'+(old!==now[key]?'<s>'+old+'</s> → ':'')+now[key]+'</strong></div>';
      }).join('')+'</div></div>';
    let controls;
    if (done) {
      const next = tickets.findIndex((_,i)=>!closed.has(i));
      controls='<div class="reply">'+sprite(index+1)+'<div><b>'+t.player+' 回信</b><p>'+t.reply+'</p></div></div>'+
        button('next',next<0?'查看值班簿　3/3':'下一张工单　#'+number(next),'primary full');
    } else if (fail) {
      controls = button('undo','恢复现场，换个办法','primary full');
    } else if (test) {
      controls = button('verify',t.retry,'primary full')+button('undo','撤销本次操作','link full');
    } else {
      controls=('mail' in before ? button('stash',s.stashed?'银币已存入仓库　·　撤回':'把一袋银币存进仓库，腾一格','stash full') : '')+
        '<b class="choose">选一个办法，在模拟服试一试</b><div class="choices">'+
        t.actions.map(([id,name])=>button(id,name)).join('')+'</div>';
    }
    return entry(index,t)+'<h2 id="title" tabindex="-1">'+title+'</h2>'+
      '<p class="explain">'+message+'</p>'+readout+controls;
  }

  function render(focus) {
    const t = tickets[index], s = cases[index];
    document.body.dataset.phase=s.phase;
    $('#score').textContent=closed.size+'/3';
    window.setMonitor(s.phase==='intro'?7:index+4,s.phase==='done');
    $('#status').textContent = s.phase==='logs' ? s.feedback || (focus==='hint' && s.hint ? t.hint : pages[s.page]+'，已标记 '+s.pins.length+' 条，共需 '+t.proof.length+' 条') : '';
    paper.innerHTML = s.phase==='intro'?intro(t):s.phase==='logs'?evidence(t,s):repair(t,s);
    if (focus) {
      const el = $('#'+focus);
      el.focus({preventScroll:true});
      if(focus==='title') window.scrollTo(0,0);
      else el.scrollIntoView({block:'nearest'});
    }
  }
  paper.addEventListener('click',event=>{
    const target = event.target.closest('button');
    if (!target) return;
    const id=target.id, s=cases[index], t=tickets[index];
    let focus='title';
    if(id==='start') s.phase='logs';
    else if(id==='letter') s.phase='intro';
    else if(id==='hint') {s.hint=!s.hint;focus=id;}
    else if(id.startsWith('page')) {s.page=+id.slice(4);s.feedback='';focus=id;}
    else if(id.startsWith('row') || id.startsWith('unpin')) {
      const pin=+id.match(/\d+/)[0];
      s.feedback='';
      if(s.pins.includes(pin)) s.pins=s.pins.filter(n=>n!==pin);
      else if(s.pins.length<t.proof.length) s.pins.push(pin);
      else s.feedback='线索已满。点下方的 × 移除一条，再标记新线索。';
      focus=id.startsWith('row')?id:'page'+s.page;
    } else if(id==='match') {
      s.feedback=check(t,s.pins);
      if (s.feedback) focus=id;
      else s.phase='repair';
    } else if(id==='stash') {
      s.stashed=!s.stashed;focus=id;
    } else if(id==='undo') {
      s.phase='repair';s.action=null;s.stashed=false;
    } else if(id==='verify') {
      const result=retry(apply(t,s.action,s.stashed));
      s.phase=problem(result)?'fail':'done';
      if(s.phase==='done'){
        mark();
        if(index===0)window.townReport?.('stone');
      }
    } else if(id==='next') {
      const n=tickets.findIndex((_,i)=>!closed.has(i));
      if(n<0) return book();
      index=n;
    } else if(t.actions.some(([key])=>key===id)) {
      s.action=id;s.phase='test';
    }
    render(focus);
  });

  function book() {
    $('#summary').textContent=closed.size===tickets.length?'三件道具都找到了。今晚辛苦啦！':'已结案 '+closed.size+' / 3　·　点工单切换调查';
    $('#tickets').innerHTML=tickets.map((t,i)=>
      '<button data-index="'+i+'">'+sprite(i+1)+'<span><small>#'+number(i)+'　'+t.time+'</small>'+t.title+'</span><b>'+
      (cases[i].phase!=='intro' && cases[i].phase!=='done'?'继续':closed.has(i)?'重玩':'接手')+'</b></button>').join('');
    $('#storage').textContent=saved?'结案记录保存在本机。刷新会重置调查现场。':'浏览器限制了本地存储，刷新会重置全部进度。';
    list.showModal();
  }
  $('#book').onclick=book;
  $('#back').onclick=()=>list.close();
  $('#tickets').addEventListener('click',event=>{
    const btn=event.target.closest('[data-index]');
    if(!btn) return;
    index=+btn.dataset.index;
    if(cases[index].phase==='done') cases[index]=fresh();
    list.close();render('title');
  });
  render();
})();
