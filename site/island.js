(() => {
  'use strict';
  if(!window.IslandRules||!window.SeaPost||!window.postPlayer||!window.drawPostSea)return;
  const {examples,restore,place,connect,review,adjacent,cleanName,xy,names,at}=window.IslandRules;
  const get=id=>document.getElementById(id),main=document.querySelector('main');
  const grid=get('grid'),sheet=get('sheet'),dialog=document.querySelector('dialog'),player=get('player');
  const buttons=[...document.querySelectorAll('[data-tool]')];
  const compact=matchMedia('(max-width:760px),(max-aspect-ratio:4/5)');
  const wide=matchMedia('(orientation:landscape) and (max-height:560px) and (min-width:560px)');
  const kinds={both:'',one:'>',high:'+',low:'-'};
  const labels={pier:'码头',house:'收信小屋',palm:'椰岛',light:'灯塔',both:'双向',one:'单向',high:'涨潮',low:'退潮',erase:'擦除'};
  const skyNames=['晴空','夕照','月夜'];
  const key='amao:island:draft:v1';
  let chart=examples[0],tool='house',start=-1,selected=5,solution=false,report;
  const undo=[],redo=[];
  try{
    const data=localStorage.getItem(key);
    if(data)chart=restore(JSON.parse(data))||chart;
  }catch{}
  const plots=chart.tiles.map((_,i)=>{
    const b=document.createElement('button');
    b.className='plot';
    b.dataset.slot=i;
    b.onclick=()=>usePlot(i);
    b.onfocus=()=>{selected=i;tabOrder()};
    get('plots').append(b);
    return b;
  });
  function tabOrder(){plots.forEach((b,i)=>b.tabIndex=i===selected?0:-1)}
  function notice(text){get('instruction').textContent=text}
  function guide(){
    if(solution)return '按编号从码头走到灯塔，每条航线只走一次。';
    if(tool==='erase')return '点叉号擦除航线，点岛连同它的航线一起擦除。';
    if(start>=0)return tool==='one'?'点相邻的终点，洋流指向第二座岛。':'再点一座相邻的岛，点原岛取消。';
    if(Object.hasOwn(kinds,tool))return tool==='one'?'先点起点，再点终点，船只能顺流走。':
      tool==='both'?'点两座相邻的岛，画一条双向航线。':'每走一步潮位切换，第一步是涨潮。点两座岛连线。';
    return tool==='pier'||tool==='light'?'点一个位置放置'+labels[tool]+'，旧址会变成椰岛。':
      '点 ＋ 放置'+labels[tool]+'，点已有的岛可替换。';
  }
  function persist(){
    let saved=true;
    try{localStorage.setItem(key,JSON.stringify(chart))}catch{saved=false}
    get('save').textContent=saved?'草稿已保存在本机':'草稿仅在本页保留';
    get('save').classList.toggle('issue',!saved);
  }
  function update(next){
    if(typeof next==='string'){notice(next);return}
    if(JSON.stringify(next)!==JSON.stringify(chart)){
      undo.push(chart);
      if(undo.length>80)undo.shift();
      redo.length=0;chart=next;
      persist();
    }
    start=-1;solution=false;render();
  }
  function step(from,to){
    if(!from.length)return;
    to.push(chart);chart=from.pop();
    start=-1;solution=false;persist();render();
  }
  function selectTool(newTool){
    start=-1;solution=false;tool=newTool;render();
  }
  function usePlot(i){
    if(solution){solution=false;render()}
    const tile=chart.tiles[i];
    if(tool==='erase'){
      if(!tile)return notice('这里没有岛，点有岛的位置或航线上的叉号。');
      update(place(chart,i,''));return;
    }
    if(!Object.hasOwn(kinds,tool)){
      if(tile===tool)return notice('这里已经有'+labels[tool]+'了，换个位置试试。');
      update(place(chart,i,tool));return;
    }
    if(!tile)return notice('这里还是海面，先用岛屿工具放一座岛。');
    if(i===start){start=-1;render();return}
    if(start===-1){start=i;render();return}
    update(connect(chart,start,i,kinds[tool]));
  }
  const vertical=()=>compact.matches&&!wide.matches;
  function point(index){
    const [col,row]=xy(index);
    return vertical()?[17+33*row,10+20*col]:[10+20*col,17+32*row];
  }
  function plotName(i){
    return (chart.tiles[i]?names[i]+'，'+labels[chart.tiles[i]]:'空位')+'，位置 '+(i+1);
  }
  function render(){
    report=review(chart);
    const playable=!!report.map;
    if(!playable)solution=false;
    get('undo').disabled=!undo.length;get('redo').disabled=!redo.length;
    get('chartName').value=chart.title;
    fitTitle();
    get('sky').dataset.sky=chart.sky;
    get('sky').querySelector('span').textContent=skyNames[chart.sky];
    get('sky').setAttribute('aria-label',skyNames[chart.sky]+'，切换海景');
    get('verdict').classList.toggle('invalid',!playable);
    get('result').textContent=playable?'✓ 可以通关':'还差一步';
    get('detail').textContent=report.error||chart.tiles.filter(t=>t==='house').length+' 封信 · 最短 '+(report.path.length-1)+' 步';
    get('solution').disabled=get('play').disabled=get('export').disabled=!playable;
    get('solution').setAttribute('aria-pressed',String(solution));
    get('solution').textContent=solution?'收起解法':'看解法';
    for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.tool===tool));
    plots.forEach((b,i)=>{
      const type=chart.tiles[i];
      b.dataset.tile=type;
      b.setAttribute('aria-label',plotName(i)+(i===start?'，起点':''));
      b.classList.toggle('chosen',i===start);
      b.classList.toggle('warn',i===report.spot&&start<0);
      b.classList.toggle('near',start>=0&&!!type&&adjacent(start,i)&&typeof connect(chart,start,i,kinds[tool])!=='string');
      b.innerHTML=type?'<i class="art piece"></i>'+(type==='pier'?'<i class="art boat"></i>':type==='house'?'<i class="art seal"></i>':''):'';
      b.style.setProperty('--side',Math.floor(i/5)===0?'-20%':'40%');
    });
    tabOrder();notice(guide());layout();
  }
  function layout(){
    if(!grid.offsetWidth)return;
    plots.forEach((b,i)=>{
      const [x,y]=point(i);b.style.left=x+'%';b.style.top=y+'%';
    });
    const canvas=get('lanes'),w=grid.clientWidth,h=grid.clientHeight;
    const ratio=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    const c=canvas.getContext('2d');
    c.scale(ratio,ratio);
    const scale=Math.max(.66,Math.min(1.18,plots[0].offsetWidth/110));
    const coord=i=>{const [x,y]=point(i);return [x*w/100,y*h/100+plots[i].offsetHeight*.12]};
    function line(x,y,X,Y,col,width){
      c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.lineWidth=width*scale;
      c.strokeStyle=col;c.setLineDash([8*scale,5*scale]);c.stroke();
    }
    const markers=get('markers');markers.replaceChildren();
    chart.lines.forEach(([a,b,kind],index)=>{
      const [x,y]=coord(a),[X,Y]=coord(b);
      const order=solution?report.path.findIndex((n,j,p)=>j>0&&at(a,b)([p[j-1],n])):-1;
      const hot=order>0;
      line(x,y,X,Y,hot?'#663640':'#155378be',hot?8:6);
      line(x,y,X,Y,hot?'#ffdc56':solution?'#679bad':'#fff9d7',hot?5:3.5);
      const erase=tool==='erase'&&!solution;
      if(!kind&&!hot&&!erase)return;
      const mark=document.createElement(erase?'button':'span');
      mark.className='mark'+(hot?' path-step':'');
      mark.dataset.kind=erase?'erase':kind;
      mark.style.left=(x+X)/2+'px';
      mark.style.top=((y+Y)/2-(Math.abs(x-X)<3?plots[0].offsetHeight*.1:0))+'px';
      if(erase){
        mark.textContent='×';
        mark.setAttribute('aria-label','擦除'+names[a]+'到'+names[b]+'的航线');
        mark.onclick=()=>{
          update({...chart,lines:chart.lines.filter((_,j)=>j!==index)});
          get('eraser').focus({preventScroll:true});
        };
      }else if(hot){mark.textContent=order;mark.setAttribute('aria-label','第 '+order+' 步')}
      else if(kind==='>'){
        mark.style.setProperty('--angle',Math.atan2(Y-y,X-x)+'rad');
        mark.innerHTML='<i></i>';mark.setAttribute('aria-label',names[a]+'单向前往'+names[b]);
      }else mark.textContent=kind==='+'?'涨':'退';
      markers.append(mark);
    });
    if(sheet.naturalWidth)window.drawPostSea(get('sea'),sheet,chart.sky,vertical()?.126:.194);
  }
  function fitTitle(){get('chartName').style.setProperty('--chars',(Math.max(4,Array.from(get('chartName').value).length)+.3)+'em')}
  get('chartName').oninput=fitTitle;
  get('chartName').onchange=e=>update({...chart,title:cleanName(e.target.value)});
  get('chartName').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)e.target.blur()};
  for(const b of buttons)b.onclick=()=>selectTool(b.dataset.tool);
  get('undo').onclick=()=>step(undo,redo);
  get('redo').onclick=()=>step(redo,undo);
  get('sky').onclick=()=>update({...chart,sky:(chart.sky+1)%3});
  get('solution').onclick=()=>{
    solution=!solution;start=-1;render();
    if(solution)notice(report.path.map(i=>chart.tiles[i]==='pier'?'码头':chart.tiles[i]==='light'?'灯塔':names[i]).join(' → '));
  };
  get('templates').onclick=()=>dialog.showModal();
  get('close').onclick=()=>dialog.close();
  examples.forEach((item,i)=>{
    const b=document.createElement('button');
    b.className='choice';b.textContent=i===3?'空白海图':item.title;
    const tag=document.createElement('span');
    tag.textContent=['晴空 · 双向','夕照 · 洋流','月夜 · 潮汐','从零开始'][i];
    b.append(tag);dialog.querySelector('.choices').append(b);
    b.onclick=()=>{dialog.close();tool=i===3?'pier':'house';update(item)};
  });
  function page(){
    // 只带走白名单字段。用户填入的关卡名只作 JSON 数据，不参与 HTML 拼接。
    const data=JSON.stringify(report.map).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026');
    return window.postPlayer.replace('__POST_CHART__',()=>data);
  }
  get('play').onclick=()=>{
    if(!report.map)return;
    player.srcdoc=page();player.hidden=false;main.inert=true;
    player.focus();
  };
  function leave(){
    player.hidden=true;player.removeAttribute('srcdoc');main.inert=false;
    get('play').focus({preventScroll:true});
  }
  window.addEventListener('message',e=>{
    if(e.source===player.contentWindow&&e.data==='amao:finish-playtest'&&!player.hidden)leave();
  });
  get('export').onclick=()=>{
    if(!report.map)return;
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([page()],{type:'text/html;charset=utf-8'}));
    link.download='海风邮局-'+chart.title.replace(/[\\/:*?"<>|]/g,'_')+'.html';
    document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    notice('已请求下载关卡网页，保存后可离线打开。');
  };
  window.addEventListener('keydown',e=>{
    if(!player.hidden){if(e.key==='Escape')leave();return}
    if(dialog.open||e.target===get('chartName'))return;
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){
      e.preventDefault();if(e.shiftKey)step(redo,undo);else step(undo,redo);return;
    }
    if(e.key==='Escape'){start=-1;solution=false;render();return}
    if(!plots.includes(e.target))return;
    if(e.key==='Delete'){update(place(chart,selected,''));return}
    const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if(!dir)return;
    e.preventDefault();
    const [x,y]=xy(selected),[dx,dy]=vertical()?dir.reverse():dir;
    if(x+dx>=0&&x+dx<5&&y+dy>=0&&y+dy<3)plots[selected+dx+5*dy].focus();
  });
  get('desk').hidden=false;get('fallback').hidden=true;
  sheet.onload=layout;
  new ResizeObserver(layout).observe(grid);
  window.addEventListener('resize',layout);
  render();
})();
