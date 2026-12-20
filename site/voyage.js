(function(){
'use strict';
const $=id=>document.getElementById(id),V=window.Voyage;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const atlas=new Image();
atlas.src='./pixels/voyage.png';
function sprite(g,i,x=0,y=0,w=48){
  g.imageSmoothingEnabled=false;
  g.drawImage(atlas,i%4*48,Math.floor(i/4)*48,48,48,x,y,w,w);
}
function harbour(canvas,{phase,lead,mask},actor,time=0){
  const light=phase==='light',done=phase==='done',h=light?160:88;
  if(canvas.height!==h)canvas.height=h;
  const g=canvas.getContext('2d');
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)};
  const disc=(x,y,r,c)=>{
    for(let j=-r;j<=r;j++){
      const w=Math.round(Math.sqrt(r*r-j*j));
      rect(x-w,y+j,w*2+1,1,c);
    }
  };
  const star=(x,y,c)=>{rect(x-2,y,5,1,c);rect(x,y-2,1,5,c)};
  const tick=Math.floor(time/210),swell=Math.round(Math.sin(time/430));
  function sea(top){
    rect(0,top,252,h-top,'#194271');
    for(let y=top;y<h;y+=7){
      rect(0,y,252,3,y%2?'#205785':'#214d83');
      for(let i=0;i<14;i++)rect((i*79+y*47+tick%256)%256-4,y+(i*7%5),3+i%7,1,['#3f97ac','#153664','#296499'][i%3]);
    }
  }
  if(light){
    sea(0);
    const {points,lit}=V.trace(lead,mask);
    for(let i=0;i<25;i++)star((i*71+8)%245,(i*43+4)%158,'#458eab');
    for(let i=0;i<7;i++)for(let j=0;j<5;j++)rect(17+i*36,15+j*32,2,2,'#6fb4cd');
    for(const [width,color] of [[11,'#ffb34f36'],[5,'#fe9741'],[3,'#ffda53'],[1,'#fffde2']]){
      for(let i=1;i<points.length;i++){
        const [x,y]=points[i-1],[u,v]=points[i],r=(width-1)/2;
        rect(18+Math.min(x,u)*36-r,16+Math.min(y,v)*32-r,Math.abs(u-x)*36+width,Math.abs(v-y)*32+width,color);
      }
    }
    sprite(g,4,-1,69,39);
    if(lit)disc(234,80,22,'#ffd55c77');
    sprite(g,5+lead,214,60,40);
    if(lit)for(const [x,y] of [[225,59],[243,55],[246,66]])star(x,y,'#fff0a5');
    return;
  }
  // Pixel panorama used on the keepsake as well as in conversation.
  for(const [i,c] of ['#171f4b','#282d65','#443d80','#6a5190','#ac638e','#fba68b'].entries())rect(0,i*9,252,10,c);
  for(let i=0;i<76;i++){
    const x=(i*73+29)%252,y=(i*i*5+3*i+5)%39;
    if(i%11===0)star(x,y,'#fff5a9');
    else rect(x,y,i%7?1:2,1,(i+tick)%6?'#c8b9ea':'#fffbe2');
  }
  disc(161,21,19,'#ffd46f1a');disc(161,21,15,'#ffdf8a38');
  disc(161,21,12,'#ffde87');disc(161,20,11,'#fff5bd');disc(166,16,10,'#33356b');
  for(let i=0;i<9;i++){
    const x=(i*85+43)%250,y=25+i*11%16;
    rect(x,y,21,1,'#c779a3');rect(x+6,y-2,7,2,'#c779a3');rect(x-4,y+2,18,1,'#ef97a0');
  }
  for(let x=0;x<252;x++){
    const y=46+Math.floor(4*Math.sin(x*.1)+2*Math.cos(x*.31));
    rect(x,y,1,54-y,'#514877');
  }
  for(let i=0;i<31;i++){
    const x=i*9-4,y=42+i*3%7;
    if(x>122&&x<192)continue;
    rect(x,y,8,53-y,'#282652');
    for(let j=0;j<5;j++)rect(x+j-1,y-j,10-j*2,1,'#312646');
    rect(x+2,y+2,2,2,'#ffbf71');rect(x+5,y+2,1,2,'#ffe599');
  }
  sea(53);
  for(let j=0;j<35;j++){
    const x=161+Math.round(Math.sin(j*3.8+tick*.35)*j*.52);
    rect(x-j%7-3,j+53,6+j%11,1,j%3?'#fcaa79':'#ffec97');
  }
  for(let j=0;j<10;j++)rect(0,48+j,66+j*3,1,j<2?'#499d87':'#223451');
  if(done){
    for(let i=0;i<177;i++){
      const w=Math.floor(i/16)+1;
      rect(26+i,23+Math.round(i*.17)-w,1,2*w+1,'#ffcf5855');
    }
  }
  sprite(g,4,2,10);
  if(done){disc(26,23,11,'#ffdc6266');star(26,23,'#ffffe5')}
  const shipX=done?176+Math.round(Math.min(1,time/2400)*17):185;
  sprite(g,5+(lead||0),shipX,21+swell,60);
  if(done){
    for(let i=0;i<15;i++)star((i*31+42)%244,6+(i*7+tick)%42,i%3?'#fffac2':'#89f8ea');
    // The captain is aboard. Their friend sees them off from the pier.
    sprite(g,lead*2+1,shipX-4,36+swell,29);
  }
  for(let j=0;j<4;j++)rect(0,72+j*4,114-j*7,4,j%2?'#723c42':'#bd6952');
  for(const x of [9,94]){rect(x,64,7,22,'#402640');rect(x,64,7,3,'#ecac66')}
  sprite(g,(done?1-lead:actor)*2,39,26,58);
  if(phase==='trade')sprite(g,7,90,40,31);
}
window.createVoyage=function({visit,pause,resume,leave,fit}){
  const key='amao:voyage:v1',panel=$('journey'),board=$('mirrors'),people=[$('bunny'),$('bird')];
  let state=V.restore(),shown,actor=0,room=null,result=null,clock=0,started=0;
  try{state=V.restore(JSON.parse(sessionStorage.getItem(key)))}catch{}
  const ready=atlas.decode().then(update);
  function update(){
    for(const [i,b] of people.entries()){
      const c=b.querySelector('canvas').getContext('2d');
      c.clearRect(0,0,48,48);sprite(c,i*2+Number(state.phase==='done'&&(state.stamps&(1<<i))!==0));
      const active=state.phase==='done'&&state.stamps===3||i===(state.lead??Number(state.phase==='trade'));
      if(active)b.dataset.note=state.phase==='done'?'✓':state.phase==='offer'?'!':'…';
      else delete b.dataset.note;
    }
    $('quest').textContent='首航';
  }
  function act(event,value){
    const next=V.next(state,event,value);
    if(next===state)return false;
    state=next;
    try{sessionStorage.setItem(key,JSON.stringify(state))}catch{}
    update();return true;
  }
  function draw(){
    clearTimeout(clock);
    const animate=panel.open&&!document.hidden&&!reduced.matches&&state.phase!=='light';
    harbour($('bay'),shown??state,actor,animate?performance.now()-started:2500);
    if(animate)clock=setTimeout(draw,140);
  }
  function illuminate(help=false){
    const {mask,lead}=state,{hits,lit}=V.trace(lead,mask);
    const clue=help?V.hint(lead,mask):-1;
    for(const [i,b] of [...board.children].entries()){
      const back=Boolean(mask&(1<<i));
      b.toggleAttribute('data-back',back);
      b.classList.toggle('active',hits.includes(i));
      b.classList.toggle('suggest',i===clue);
      b.setAttribute('aria-label','镜子 '+(i+1)+(back?'，左上到右下':'，左下到右上')+(hits.includes(i)?'，已照亮':'')+(clue===i?'，提示转动此镜':''));
    }
    $('clue').disabled=lit;$('advance').disabled=!lit;
    $('speech').textContent=lit?'霜月剑亮了！'+V.names[lead]+'已经看清了出港的航线。':
      help?'转一下白框里的第 '+(clue+1)+' 面镜子，看看光线会往哪里走。':
      '点镜子改变光路，把灯塔的光送到右边的帆船。已照亮 '+hits.length+' / 6 面。';
    draw();
  }
  function puzzle(){
    board.replaceChildren();
    V.paths[state.lead].forEach(([x,y],i)=>{
      const b=document.createElement('button');
      b.style.left=(x+.5)/7*100+'%';b.style.top=(y+.5)/5*100+'%';
      b.onclick=()=>{if(act('rotate',i))illuminate()};
      board.append(b);
    });
    illuminate();
  }
  function postcard(){
    const canvas=document.createElement('canvas');
    canvas.width=252;canvas.height=88;harbour(canvas,shown,shown.lead,2500);
    const card=document.createElement('canvas');card.width=1080;card.height=488;
    const g=card.getContext('2d');g.imageSmoothingEnabled=false;
    g.fillStyle='#fff1c7';g.fillRect(0,0,1080,488);
    g.drawImage(canvas,36,36,1008,352);
    g.fillStyle='#36263b';g.font='bold 40px sans-serif';
    g.fillText('月光号的首航   ·   '+V.names[shown.lead]+'领航',36,453);
    g.font='bold 30px sans-serif';g.fillText('阿猫冒险小镇',854,450);
    const link=document.createElement('a');
    link.download='月光号的首航-'+V.names[shown.lead]+'.png';
    link.href=card.toDataURL('image/png');link.click();
  }
  function talk(who=state.lead??Number(state.phase==='trade')){
    const {phase,lead,stamps}=state,done=phase==='done';
    actor=done?(stamps&(1<<who)?who:lead):phase==='light'?lead:who;
    shown=done?{...state,lead:actor}:null;
    const lines={
      offer:['镇民委托','阿猫，我刚掉了线，给灯塔供光的月光石就不见了。今晚月光号要第一次出海，能帮我找回来吗？','海雾越来越浓了。棉花兔弄丢了灯塔的月光石，快帮她查查背包吧。','接下委托，去值班室'],
      stone:['一 · 找回月光石','我记得自己捡到了。能查查掉线前后的记录吗？办好值班室的第一单，再试一次登录。','先去值班室查第一单。棉花兔掉线前捡到的东西，真的丢了吗？','继续查第一单'],
      trade:['二 · 选出领航员','月光石找到了！船上还缺一把反光的霜月剑。我和豆豆同时下单，得保证只卖一把，没买到的也不扣钱。','我和棉花兔都想领航！交易所只剩一把霜月剑。先占库存再扣款，谁抢到剑谁就掌舵。','去双人交易所'],
      light:['三 · 点亮航线','','','送月光号出海'],
      done:['首航纪念 · '+(stamps===3?'2':'1')+' / 2','从背包里找回来的那束光，真的照到了海上！下次让豆豆先下单，换他带你去看另一条航线吧。','我在雾里也看得见回家的路了！下次让棉花兔先下单，去看看她的航线吧。','重选领航员']
    };
    const line=lines[phase];
    $('speaker').textContent=V.names[actor]+(done?'船长':'');
    $('progressText').textContent=line[0];$('speech').textContent=line[actor+1];
    if(done&&stamps===3)$('speech').textContent='两条航线都通了！回到地图，点哪位船长，就能再看那一晚的纪念卡。';
    board.hidden=$('clue').hidden=phase!=='light';$('card').hidden=!done;
    $('advance').textContent=line[3];$('advance').disabled=false;
    started=performance.now();pause();
    if(!panel.open)panel.showModal();
    panel.scrollTop=0;
    if(phase==='light')puzzle();else draw();
  }
  $('advance').onclick=()=>{
    switch(state.phase){
      case 'offer':act('accept');break;
      case 'light':if(act('launch')){fit();talk();$('card').focus()}return;
      case 'done':act('replay');fit();break;
    }
    panel.close();visit(state.phase==='stone'?'shift':'market');
  };
  $('card').onclick=postcard;$('clue').onclick=()=>illuminate(true);
  $('quest').onclick=()=>talk();
  people.forEach((b,i)=>b.onclick=()=>talk(i));
  panel.onclose=()=>{clearTimeout(clock);resume()};
  document.addEventListener('visibilitychange',()=>{if(panel.open)draw()});
  reduced.addEventListener('change',()=>{if(panel.open)draw()});
  $('deliver').onclick=leave;
  function enter(id){
    const target={stone:'shift',trade:'market'}[state.phase];
    room=target===id?id:null;result=null;
    $('assignment').hidden=!room;$('deliver').hidden=true;
    if(room)$('objective').textContent=room==='shift'?'首航委托 · 办好第一单「消失的月光石」并验证':tradeTip();
  }
  function tradeTip(proof){
    if(proof==='stock')return '还可能超卖。勾选「先占库存」，再检查最后一步。';
    if(proof==='retry')return '重试可能多扣钱。加上「同单去重」，再检查最后一步。';
    return state.stamps?'重选领航员 · 把领航员的第一步拖到最前，先占库存，再播放。':
      '首航委托 · 播放到最后，确保换个顺序也只卖一把、不多扣款。';
  }
  function signal(id,proof){
    if(id!==room)return;
    if(id==='shift'){
      if(!act(id,proof))return;
      result=proof;$('objective').textContent='月光石回来了！带它去见豆豆。';
    }else if(id==='market'){
      const next=V.next(state,id,proof);
      result=next===state?null:proof;
      $('objective').textContent=result?V.names[next.lead]+'拿到了霜月剑！回镇点灯。':
        tradeTip(proof);
    }
    $('deliver').hidden=!result;
  }
  function exit(id){
    const earned=id===room&&result;
    room=null;result=null;$('assignment').hidden=true;
    if(!earned)return;
    if(id==='market')act(id,earned);
    talk();
  }
  const spots=tall=>tall?[[87,248],[205,248]]:[[184,149],[328,149]];
  function nearby(tall,pos){
    return spots(tall).findIndex(([x,y])=>Math.hypot(pos[0]-x,pos[1]-y)<24);
  }
  function layout(tall,scale){
    for(const [i,b] of people.entries()){
      b.style.width=Math.min(94,Math.max(32,(tall?34:32)*scale))+'px';
      const [x,y]=spots(tall)[i];
      b.style.left=x*scale+'px';b.style.top=y*scale+'px';
    }
  }
  function ship(){
    if(!state.stamps)return null;
    const boat=document.createElement('canvas');boat.width=boat.height=48;
    sprite(boat.getContext('2d'),5+(state.phase==='done'?state.lead:Number(state.stamps===2)));
    return boat;
  }
  return {ready,layout,enter,exit,signal,ship,nearby,talk};
};
})();
