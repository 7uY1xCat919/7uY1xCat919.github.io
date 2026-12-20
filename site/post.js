(() => {
  'use strict';
  if(!window.SeaPost || !window.drawPostSea) return;
  const {initial,moves,passage,distance}=window.SeaPost;
  const custom=document.getElementById('custom-chart');
  const levels=custom?[JSON.parse(custom.textContent)]:window.SeaPost.levels;
  const get=id=>document.getElementById(id), dialog=document.querySelector('dialog');
  const map=get('map'),boat=get('boat'),sheet=get('sheet'),canvas=get('lines');
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  const portrait=matchMedia('(max-aspect-ratio:1/1)');
  const histories=levels.map(()=>[initial()]);
  const minimum=levels.map(level=>distance(level,initial()));
  const key='amao:sea-post:best:v1';
  let best=[];
  try{
    const raw=custom?null:JSON.parse(localStorage.getItem(key));
    if(Array.isArray(raw))best=levels.map((l,i)=>Number.isInteger(raw[i])&&raw[i]>=minimum[i]&&raw[i]<=l.edges.length ? raw[i]:null);
  }catch{}
  const number=n=>String(n+1).padStart(2,'0');
  let choice=0,level,state,history,near=[],buttons=[],hints=false,sailing=null,page='',saved=true;
  const done=()=>state.at===level.end;
  const delivered=i=>!!(state.delivered&(1<<i));
  const count=()=>level.mail.filter(delivered).length;
  const unlocked=()=>state.delivered===level.goal;
  const tide=()=>state.steps%2?'退潮':'涨潮';
  const isUsed=e=>(state.used&e.bit)!==0;
  const edgeTo=i=>level.edges.find(e=>e.a===state.at&&e.b===i||e.a===i&&e.b===state.at);
  const coords=i=>{
    const [x,y]=level.points[i];
    return portrait.matches?[y,x]:[x,y];
  };
  const pos=i=>{const [x,y]=coords(i);return {left:x+'%',top:y+'%'}};
  const role=i=>i===level.end ? '灯塔' : level.names[i]+(level.mail.includes(i)?delivered(i)?'，信已送达':'，有信待送':'');
  function draw(){
    const ratio=Math.min(devicePixelRatio||1,2);
    const w=map.clientWidth,h=map.clientHeight;
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    const c=canvas.getContext('2d');
    c.scale(ratio,ratio);
    const size=Math.min(1.18,Math.max(.62,buttons[0].offsetWidth/125));
    const point=i=>{const [x,y]=coords(i);return [x*w/100,y*h/100+buttons[i].offsetHeight*.18]};
    function line(x,y,xx,yy,col,width,dash){
      c.strokeStyle=col;c.lineWidth=width*size;c.setLineDash(dash.map(n=>n*size));
      c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.stroke();
    }
    for(const edge of level.edges){
      const {a,b,kind}=edge,[x,y]=point(a),[xx,yy]=point(b);
      const used=isUsed(edge),adjacent=state.at===a||state.at===b;
      const cause=passage(level,state,edge);
      const tideGate=kind==='+'||kind==='-';
      const closed=tideGate&&((kind==='+')!==(state.steps%2===0));
      const active=adjacent&&!cause&&!done();
      if(used){line(x,y,xx,yy,'#164c6775',3,[3,8]);continue}
      const fill=active?'#ffdc56':closed?'#98b8c8':'#fcffe3';
      line(x,y,xx,yy,active?'#653539':'#155378aa',active?7:5,[9,6]);
      line(x,y,xx,yy,fill,active?4.4:2.7,[9,6]);
      if(!kind)continue;
      // 竖向航线从岛的下沿出发，标记居中放在两座岛之间。
      const offset=Math.abs(x-xx)<size*28?buttons[0].offsetHeight*.11:0;
      c.save();c.translate((x+xx)/2,(y+yy)/2-offset);c.setLineDash([]);
      if(kind==='>'){
        c.rotate(Math.atan2(yy-y,xx-x));c.scale(size,size);
        c.beginPath();c.moveTo(-9,-10);c.lineTo(11,0);c.lineTo(-9,10);c.lineTo(-5,0);c.closePath();
        c.strokeStyle='#253348';c.lineWidth=4;c.stroke();c.fillStyle='#ffdb6b';c.fill();
      }else{
        const r=Math.max(10,12*size);
        c.fillStyle='#253348';c.fillRect(-r-2,-r-2,2*r+4,2*r+4);
        c.fillStyle=closed?'#3e5167':kind==='+'?'#11656e':'#81395c';c.fillRect(-r,-r,2*r,2*r);
        c.font='bold '+Math.round(r*1.32)+'px sans-serif';c.textAlign='center';c.textBaseline='middle';
        c.fillStyle='#fff8d3';c.fillText(kind==='+'?'涨':'退',0,1);
      }
      c.restore();
    }
  }
  function layout(){
    if(!level)return;
    buttons.forEach((btn,i)=>Object.assign(btn.style,pos(i)));
    Object.assign(boat.style,pos(state.at));
    draw();
    if(sheet.naturalWidth)window.drawPostSea(get('sea'),sheet,level.sky??Math.floor(choice/2));
  }
  function message(text){
    get('status').textContent=text;
    get('live').textContent=level.title+'，'+level.names[state.at]+'，已送 '+count()+' 封，共 '+level.mail.length+' 封。航程 '+state.steps+' 步。'+(level.tides?tide()+'。':'')+text;
  }
  function explain(){
    if(done())return '信都送到了，灯塔亮起来了！';
    if(!near.length)return '没有可走的航线了，撤回一步再试试。';
    if(hints){
      const d=distance(level,state);
      return isFinite(d)?'数字含下一步，最短还需 '+d+' 步。':'这条路送不完所有信，试试撤回。';
    }
    if(custom&&!state.steps)return '送完 '+level.mail.length+' 封信去灯塔。每条线只走一次。';
    if(!state.steps)return [
      '逐岛送信，再去灯塔。每条航线只能走一次。',
      '三封信，两条出路。留一条路去灯塔。',
      '带箭头的洋流只能顺着走。把三封信送到小屋。',
      '四座小屋都要去，别让洋流封住了归路。',
      '每走一步潮汐切换，按潮位走带字的航线。',
      '穿过洋流和潮汐，把最后五封信送到家。'
    ][choice];
    if(unlocked())return '信已全部送达，去灯塔收工！';
    if(level.mail.includes(state.at)&&!(history.at(-2).delivered&(1<<state.at)))return level.names[state.at]+'收到信了！还剩 '+(level.mail.length-count())+' 封。';
    return '已到'+level.names[state.at]+'。'+(level.tides?'现在是'+tide()+'。':'沿亮起的航线继续走。');
  }
  function why(i){
    const e=edgeTo(i);
    if(i===state.at)return '阿猫就在这里。';
    if(!e)return '隔得太远，先去相连的岛。';
    const reason=passage(level,state,e);
    return ({'已走过':'这条航线已经走过，换一条吧。','逆流':'这是单向洋流，要顺着箭头走。','尚有信件':'还有信没送完，先去有信封的小屋。'})[reason]||
      (reason?reason+'时这条航线才开放。':'');
  }
  function routeHint(m){
    const d=distance(level,m);
    return isFinite(d)?(d+1)+' 步':'不通';
  }
  function render(){
    state=history.at(-1);
    near=moves(level,state);
    get('mail').textContent=count()+' / '+level.mail.length;
    get('steps').textContent=state.steps;
    get('tide').hidden=!level.tides;
    get('tide').textContent=tide();
    get('tide').classList.toggle('low',!!(state.steps%2));
    get('hint').setAttribute('aria-pressed',String(hints));
    get('undo').disabled=get('restart').disabled=!state.steps;
    get('hint').disabled=done();
    buttons.forEach((btn,i)=>{
      const next=near.find(m=>m.at===i);
      btn.toggleAttribute('data-active',!!next);
      btn.toggleAttribute('data-current',state.at===i&&!done());
      btn.setAttribute('aria-disabled',String(!next));
      btn.tabIndex=next?0:-1;
      btn.classList.toggle('arrived',delivered(i));
      btn.classList.toggle('lit',i===level.end&&unlocked());
      const tip=btn.querySelector('.tip');
      tip.hidden=!next||!hints;
      tip.textContent=tip.hidden?'':routeHint(next);
      tip.classList.toggle('good',!!next&&tip.textContent!=='不通');
      btn.setAttribute('aria-label',role(i)+(next?'，可前往':'，'+why(i))+(tip.hidden?'':'，经此岛 '+tip.textContent));
    });
    boat.classList.toggle('at-light',done());
    Object.assign(boat.style,pos(state.at));
    draw();message(explain());
  }
  function enter(i){
    cancel();
    get('flight')?.remove();
    choice=i;level=levels[i];history=histories[i];
    state=history.at(-1);hints=false;
    get('name').textContent=level.title;
    get('number').textContent=custom?'自制':number(i)+' / 06';
    map.classList.toggle('dense',!!custom||i>0);
    buttons=level.points.map((_,j)=>{
      const btn=document.createElement('button');
      btn.className='island';
      btn.style.setProperty('--postmark',level.points[j][1]<50?'17%':'83%');
      btn.dataset.type=j===0?'pier':j===level.end?'light':level.mail.includes(j)?'house':'palm';
      btn.innerHTML='<i aria-hidden="true" class="art ground"></i>'+
        (level.mail.includes(j)?'<i aria-hidden="true" class="art seal"></i>':'')+'<span class="tip" aria-hidden="true" hidden></span>';
      btn.onclick=e=>travel(j,e.detail===0);
      return btn;
    });
    get('ports').replaceChildren(...buttons);
    boat.classList.remove('left');
    render();layout();
  }
  function focusRoute(){(near.length?buttons[near[0].at]:get('undo')).focus({preventScroll:true})}
  function cancel(){
    sailing?.cancel();
    sailing=null;
    map.removeAttribute('aria-busy');
  }
  function travel(i,keyboard=false){
    if(sailing)return;
    if(done()){open('win');return}
    const next=near.find(n=>n.at===i);
    if(!next){message(why(i));return}
    const start=state.at;
    const isLetter=level.mail.includes(i)&&!delivered(i);
    const arrive=()=>{
      cancel();history.push(next);
      if(i===level.end)save(next.steps);
      render();
      if(isLetter&&!still.matches)postmark(i);
      if(keyboard||map.contains(document.activeElement))focusRoute();
      if(done())open('win');
    };
    boat.classList.toggle('left',coords(i)[0]<coords(start)[0]);
    if(still.matches){arrive();return}
    map.setAttribute('aria-busy','true');
    const origin=pos(start),dest=pos(i);
    const middle={left:((parseFloat(origin.left)+parseFloat(dest.left))/2)+'%',top:((parseFloat(origin.top)+parseFloat(dest.top))/2-2)+'%'};
    sailing=boat.animate([origin,middle,dest],{duration:410,easing:'ease-in-out'});
    sailing.onfinish=arrive;
  }
  function postmark(i){
    const from=buttons[i].getBoundingClientRect(),to=get('mail').getBoundingClientRect();
    get('flight')?.remove();
    const stamp=el('i','','icon letter',document.querySelector('main'));
    stamp.id='flight';
    stamp.setAttribute('aria-hidden','true');
    const x=from.x+from.width*.5-17,y=from.y+from.height*.18;
    const a=stamp.animate([
      {left:x+'px',top:y+'px',transform:'rotate(-10deg)'},
      {left:x+'px',top:(y-22)+'px',offset:.24,transform:'scale(1.3) rotate(8deg)'},
      {left:(to.x-15)+'px',top:to.y+'px',transform:'scale(.45) rotate(-12deg)',opacity:0}
    ],{duration:530,easing:'ease-in'});
    a.onfinish=a.oncancel=()=>stamp.remove();
  }
  function back(start=false){
    cancel();
    get('flight')?.remove();
    if(history.length>1)history.splice(start?1:-1);
    render();
    if(!state.steps)focusRoute();
  }
  function save(steps){
    if(custom)return;
    best[choice]=Math.min(best[choice]||Infinity,steps);
    try{localStorage.setItem(key,JSON.stringify(best))}catch{saved=false}
  }
  const content=get('content');
  function el(tag,text,cls,parent=content){
    const node=document.createElement(tag);
    node.textContent=text;node.className=cls||'';parent.append(node);return node;
  }
  function option(group,text,tag,fn){
    const b=el('button',text,'choice',group);el('span',tag,'',b);
    b.onclick=fn;b.disabled=!fn;return b;
  }
  function go(i){
    dialog.close();
    if(histories[i].at(-1).at===levels[i].end)histories[i]=[initial()];
    enter(i);focusRoute();
  }
  function open(which){
    if(sailing)cancel();
    page=which;
    get('heading').textContent={rules:'邮差手册',levels:'六站邮路',list:level.names[state.at]+' · 航线表',win:'信件全部送达！'}[page];
    content.replaceChildren();
    if(page==='levels'){
      const group=el('div','','choices');
      levels.forEach((l,i)=>{
        const tag=best[i]?(best[i]===minimum[i]?'金邮戳 · ':'最佳 ')+best[i]+' 步':histories[i].length>1?'继续':i<2?'初航':i<4?'洋流':'潮汐';
        const b=option(group,number(i)+'　'+l.title,tag,()=>go(i));
        if(i===choice)b.setAttribute('aria-current','true');
      });
      el('p','用最少步数通关可得金邮戳。'+(saved?'最佳步数保存在这台设备上。':'当前无法保存到设备。'));
    }else if(page==='rules'){
      el('p','点亮边的岛屿让阿猫靠岸。去有信封的小屋送信，最后停靠灯塔。岛可以再去，每条航线只能走一次。');
      el('p','箭头表示单向洋流。有「涨」「退」标记的航线只在对应潮位开放。每航行一步，涨潮和退潮交替。');
      el('p','点「探路」可比较每个方向到终点的最少步数。算法从当前位置起逐层尝试，保留已走航线、送信进度和潮位，直到所有信都送到并抵达灯塔。');
      el('p','也可以用方向键选岛，回车靠岸，Z 撤回，Esc 关闭窗口。航线表能直接选目的地。');
      el('button','回海图','primary').onclick=()=>dialog.close();
    }else if(page==='list'){
      el('p',done()?'本次航行已结束。':explain());
      const group=el('div','','choices');
      for(const i of level.points.keys()){
        const e=edgeTo(i);
        if(!e)continue;
        const m=near.find(n=>n.at===i),kind=e.kind;
        const title=level.names[i]+(level.mail.includes(i)?delivered(i)?' · 已送':' · 待送':'');
        const action=kind==='>'?'顺流':kind==='+'?'涨潮':kind==='-'?'退潮':'靠岸';
        option(group,title,m?hints?routeHint(m):action+' →':done()?'结束':passage(level,state,e),m?()=>{dialog.close();travel(i,true)}:null);
      }
    }else{
      const gold=state.steps===minimum[choice];
      const prize=el('div','','prize');
      el('i','','art',prize).setAttribute('aria-hidden','true');
      el('strong',level.title+' · '+(gold?'最短航程，金邮戳！':'顺利抵达'));
      el('p','送达 '+count()+' 封信，航行 '+state.steps+' 步。最短邮路 '+minimum[choice]+' 步。'+(saved?'':'最佳步数本次未能保存。'));
      if(!custom){
        const next=el('button',choice===5?'查看六站邮戳':'下一站 · '+levels[choice+1].title,'primary');
        next.onclick=()=>choice===5?open('levels'):go(choice+1);
      }
      el('button','再航行一次',custom?'primary':'').onclick=()=>go(choice);
      if(custom&&window.parent!==window)el('button','返回工坊').onclick=leave;
    }
    if(!dialog.open)dialog.showModal();
    (content.querySelector('[aria-current],.primary')||content.querySelector('button:enabled')||get('close')).focus();
  }
  get('close').onclick=()=>dialog.close();
  for(const name of ['rules','levels','list'])get(name).onclick=()=>open(name);
  get('undo').onclick=()=>back();
  get('restart').onclick=()=>back(true);
  get('hint').onclick=()=>{hints=!hints;render()};
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.defaultPrevented)return;
    if(dialog.open){
      if(!e.key.startsWith('Arrow'))return;
      const options=[...content.querySelectorAll('button:enabled')];
      if(!options.length)return;
      e.preventDefault();
      const i=options.indexOf(document.activeElement),delta=['ArrowRight','ArrowDown'].includes(e.key)?1:-1;
      options[(i+options.length+delta)%options.length].focus();
    }else if(e.key.toLowerCase()==='z'&&history.length>1){e.preventDefault();back()}
    else if(e.key.startsWith('Arrow')&&near.length){
      e.preventDefault();
      const i=near.findIndex(n=>buttons[n.at]===document.activeElement);
      const delta=['ArrowRight','ArrowDown'].includes(e.key)?1:-1;
      buttons[near[i<0?0:(i+near.length+delta)%near.length].at].focus();
    }
  });
  still.addEventListener('change',()=>{if(still.matches){sailing?.finish();get('flight')?.remove()}});
  function leave(){window.parent.postMessage('amao:finish-playtest','*')}
  if(custom){
    document.body.classList.add('custom');
    document.title=levels[0].title+' · 海风邮局';
    if(window.parent!==window){
      const exit=el('button','回工坊','primary',document.querySelector('nav'));
      exit.onclick=leave;
      window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dialog.open)leave()});
    }
  }
  get('levels').hidden=!!custom;
  get('voyage').hidden=get('rules').hidden=false;
  get('fallback').hidden=true;
  enter(0);
  sheet.addEventListener('load',layout);
  new ResizeObserver(layout).observe(map);
  window.addEventListener('resize',layout);
})();
