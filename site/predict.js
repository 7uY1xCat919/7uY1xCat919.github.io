(function(){
  'use strict';
  const E=window.PredictEngine,$=id=>document.getElementById(id),low=matchMedia('(prefers-reduced-motion: reduce)');
  let level=0,prediction=true,buffer=0,inputs=[],lastRun=null,won=[];
  const canvas=$('track'),ctx=canvas.getContext('2d');
  const make=(tag,text='',cls='')=>{const el=document.createElement(tag);el.textContent=text;if(cls)el.className=cls;return el};
  const clearNode=node=>{while(node.firstChild)node.removeChild(node.firstChild)};
  function draw(run=null){
    const w=canvas.width,h=canvas.height,pad={l:42,r:18,t:23,b:35},wave=E.levels[level],total=Math.max(wave.script.length,inputs.length)+wave.latency+buffer+1;
    const x=t=>pad.l+(w-pad.l-pad.r)*t/Math.max(1,total-1),y=v=>h-pad.b-(v+6)/(12)*(h-pad.t-pad.b);
    ctx.clearRect(0,0,w,h);ctx.fillStyle='#112532';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#2d5363';ctx.lineWidth=1;
    for(let v=-6;v<=6;v+=2){ctx.beginPath();ctx.moveTo(pad.l,y(v));ctx.lineTo(w-pad.r,y(v));ctx.stroke();ctx.fillStyle='#7e9ca4';ctx.font='12px system-ui';ctx.fillText(v,pad.l-28,y(v)+4)}
    for(let t=0;t<total;t++){ctx.beginPath();ctx.moveTo(x(t),pad.t);ctx.lineTo(x(t),h-pad.b);ctx.strokeStyle=t%2?'#1c3b4a':'#234756';ctx.stroke();if(t<total-1&&t%2===0){ctx.fillStyle='#7e9ca4';ctx.fillText(''+t,x(t)-3,h-14)}}
    const path=(points,color,width,dash=[])=>{if(!points.length)return;ctx.save();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.beginPath();points.forEach((p,i)=>{const px=x(p.tick),py=y(p.value);if(i)ctx.lineTo(px,py);else ctx.moveTo(px,py)});ctx.stroke();ctx.restore()};
    let target=0;const targetPoints=[{tick:0,value:0}];wave.script.forEach((v,i)=>{target+=v;targetPoints.push({tick:i+1,value:target})});path(targetPoints,'#ffd36e',2,[5,5]);
    if(run){path(run.frames.map(f=>({tick:f.tick,value:f.server})),'#83f1d2',4);path(run.frames.map(f=>({tick:f.tick,value:f.client})),'#ff9e8a',3);run.frames.forEach(f=>{if(Math.abs(f.correction)>.04){ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x(f.tick),y(f.client),4,0,Math.PI*2);ctx.fill()}});const end=run.frames.at(-1);if(end){ctx.font='bold 12px system-ui';ctx.fillStyle='#83f1d2';ctx.fillText('S '+end.server.toFixed(1),x(end.tick)-12,y(end.server)-10);ctx.fillStyle='#ff9e8a';ctx.fillText('C '+end.client.toFixed(1),x(end.tick)-12,y(end.client)+17)}}
    ctx.fillStyle='#b7cad0';ctx.font='12px system-ui';ctx.fillText('拍数',w-42,h-14);ctx.fillStyle='#ffd36e';ctx.fillText('金色 = 目标',pad.l,14);
  }
  function updateToggle(){ $('predictionOn').setAttribute('aria-pressed',String(prediction));$('predictionOff').setAttribute('aria-pressed',String(!prediction));document.querySelectorAll('[data-buffer]').forEach(button=>button.setAttribute('aria-pressed',String(Number(button.dataset.buffer)===buffer))); }
  function currentRun(){return E.simulate(level,{prediction,buffer},inputs)}
  function setTip(text,tone=''){const el=$('tip');el.textContent=text;if(tone)el.dataset.tone=tone;else el.removeAttribute('data-tone')}
  function render(){
    const wave=E.levels[level],run=inputs.length?currentRun():null;
    $('waveNo').textContent=level+1;$('waveTotal').textContent=E.levels.length;$('title').textContent=wave.title;$('story').textContent=wave.story;$('network').textContent='网络延迟 · '+wave.latency+' 拍';
    $('tick').textContent=inputs.length?'已输入 '+inputs.length+' / '+wave.script.length+' 拍':'尚未输入';$('stepHint').textContent=inputs.length<wave.script.length?'第 '+(inputs.length+1)+' 拍':'输入完成，可以结算';
    $('progressBar').style.width=(Math.min(1,inputs.length/wave.script.length)*100)+'%';$('settle').disabled=inputs.length!==wave.script.length||!!lastRun;$('undo').disabled=!inputs.length||!!lastRun;
    $('left').disabled=$('hold').disabled=$('right').disabled=!!lastRun||inputs.length>=wave.script.length;$('status').textContent=lastRun?(lastRun.won?'本波收敛':'需要再调'):(inputs.length?'轨迹正在分叉':'准备开始');$('status').dataset.tone=lastRun?.won?'good':lastRun?'bad':'';
    $('next').hidden=!lastRun||!lastRun.won;$('resetWave').textContent=lastRun?'重来本波':'重置输入';updateToggle();draw(run);
    if(!inputs.length&&!lastRun)setTip(wave.hint);else if(lastRun)setTip(lastRun.won?'服务器与客户端已收敛。可以进入下一波，或重玩复盘。':lastRun.reasons.join('。')+'。','bad');else setTip('继续跟随金色路径。白点表示发生了回滚修正。');
  }
  function chooseAction(value){if(lastRun||inputs.length>=E.levels[level].script.length)return;inputs.push(value);render()}
  function resetWave(){inputs=[];lastRun=null;render()}
  function settle(){if(inputs.length!==E.levels[level].script.length||lastRun)return;lastRun=E.evaluate(level,{prediction,buffer},inputs);if(lastRun.won)won[level]=true;render();if(lastRun.won&&level===E.levels.length-1)showResult()}
  function nextWave(){if(!lastRun?.won)return;if(level<E.levels.length-1){level++;inputs=[];lastRun=null;render()}else showResult()}
  function openDialog(title,fill){$('caption').textContent=title;const box=$('sheet');clearNode(box);fill(box);$('modal').showModal()}
  function help(){openDialog('输入预测工坊 · 玩法',box=>{box.append(make('p','你的目标是让客户端轨迹跟上服务器轨迹，并让三波操作都在金色目标路径上收敛。'));const call=make('div','','sheet-callout');call.append(make('b','第一步　'+E.levels[level].hint));box.append(call);const list=make('ul');['开启预测会让客户端立即响应，服务器确认后再做小幅回滚修正。','输入缓冲会把命令再推迟 0、1 或 2 拍。每波的合适组合不同。','用 ←、→ 或空格发送一拍。白点越多，说明客户端修正越频繁。','输入满一波后点「结算本波」。三波都收敛就是成功。'].forEach(t=>list.append(make('li',t)));box.append(list)})}
  function levelDialog(){openDialog('波次进度 · '+won.filter(Boolean).length+' / '+E.levels.length,box=>{E.levels.forEach((wave,i)=>{const b=make('button','第 '+(i+1)+' 波 · '+wave.title+(won[i]?'　✓':''),'sheet-action');b.onclick=()=>{level=i;inputs=[];lastRun=null;$('modal').close();render()};box.append(b)})})}
  function showResult(){openDialog('工坊结算',box=>{const complete=won.filter(Boolean).length===E.levels.length;box.append(make('p',complete?'三波都已收敛，输入预测实验完成。':'已完成当前波次。'));box.append(make('p',(complete?100:Math.round(won.filter(Boolean).length/E.levels.length*100))+' 分','result-score'));E.levels.forEach((wave,i)=>{const row=make('div','','result-row');row.append(make('b','第 '+(i+1)+' 波 · '+wave.title),make('span',won[i]?'已收敛':'待复盘',won[i]?'result-good':'result-bad'));box.append(row)});const again=make('button','从第一波重玩','sheet-action');again.onclick=()=>{level=0;inputs=[];lastRun=null;won=[];$('modal').close();render()};box.append(again)})}
  $('predictionOn').onclick=()=>{if(!lastRun){prediction=true;render()}};$('predictionOff').onclick=()=>{if(!lastRun){prediction=false;render()}};document.querySelectorAll('[data-buffer]').forEach(button=>button.onclick=()=>{if(!lastRun){buffer=Number(button.dataset.buffer);render()}});
  $('left').onclick=()=>chooseAction(-1);$('hold').onclick=()=>chooseAction(0);$('right').onclick=()=>chooseAction(1);$('undo').onclick=()=>{if(!lastRun){inputs.pop();render()}};$('resetWave').onclick=resetWave;$('settle').onclick=settle;$('next').onclick=nextWave;$('help').onclick=help;$('levels').onclick=levelDialog;$('restart').onclick=()=>{level=0;inputs=[];lastRun=null;won=[];render()};$('modal').addEventListener('close',render);
  document.addEventListener('keydown',event=>{if(event.repeat||event.ctrlKey||event.metaKey||event.altKey||$('modal').open)return;if(event.key==='ArrowLeft'){event.preventDefault();chooseAction(-1)}else if(event.key==='ArrowRight'){event.preventDefault();chooseAction(1)}else if(event.key===' '){event.preventDefault();chooseAction(0)}else if(event.key.toLowerCase()==='r')resetWave()});
  document.querySelector('main').hidden=false;render();
})();


