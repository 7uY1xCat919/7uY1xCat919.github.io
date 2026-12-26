(() => {
  'use strict';
  const engine=window.TownRouteEngine; const app=document.querySelector('#townRouteApp'); if(!engine||!app)return;
  let state=engine.createState(); const $=s=>app.querySelector(s);
  const lane={town:'小镇',server:'服务端',client:'客户端',planner:'策划'};
  function render(){
    const v=engine.view(state); $('#activeTitle').textContent=v.active.title; $('#activeDetail').textContent=v.active.detail; $('#checkpoint').textContent=v.checkpoint;
    $('#liveStatus').textContent=v.fault?`故障停在${v.fault.node}，请回到检查点。`:`当前线路从${v.active.title}出发，可继续查看下一条依赖。`;
    $('#advance').disabled=Boolean(v.fault); $('#recover').disabled=!v.fault;
    const map=$('#routeMap'); map.replaceChildren();
    v.edges.forEach(e=>{const line=document.createElement('div');line.className=`route-line route-line--${e.status}`;const from=engine.node(e.from),to=engine.node(e.to);line.style.left=`${from.x}%`;line.style.top=`${from.y}%`;line.style.width=`${Math.max(5,Math.hypot(to.x-from.x,to.y-from.y))}%`;line.style.transform=`rotate(${Math.atan2(to.y-from.y,to.x-from.x)*180/Math.PI}deg)`;line.title=e.label;map.append(line);});
    v.nodes.forEach(n=>{const button=document.createElement('button');button.type='button';button.className=`route-node route-node--${n.status}${n.id===v.active.id?' is-active':''}`;button.style.left=`${n.x}%`;button.style.top=`${n.y}%`;button.innerHTML=`<span>${lane[n.lane]}</span><strong>${n.title}</strong><small>${n.status==='failed'?'故障':n.status==='blocked'?'受影响':n.status==='active'?'当前站点':'可用'}</small>`;button.addEventListener('click',()=>{state=engine.select(state,n.id);render();});map.append(button);});
    $('#history').replaceChildren(...v.history.slice(0,6).map(item=>{const li=document.createElement('li');li.className=`history-item history-item--${item.type}`;li.textContent=item.text;return li;}));
  }
  $('#advance').addEventListener('click',()=>{state=engine.advance(state);render();}); $('#fault').addEventListener('click',()=>{state=engine.injectFault(state);render();}); $('#recover').addEventListener('click',()=>{state=engine.recover(state);render();}); $('#reset').addEventListener('click',()=>{state=engine.reset();render();});
  render(); app.hidden=false; document.querySelector('#loading')?.setAttribute('hidden','');
})();
