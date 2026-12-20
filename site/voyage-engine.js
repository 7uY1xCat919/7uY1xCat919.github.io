// The visit album and the voyage have independent progress. Only the active
// chapter accepts a result, and only an illuminated ship can leave the bay.
(function(root){
'use strict';
const paths=[
  [[1,2],[1,0],[3,0],[3,4],[5,4],[5,2]],
  [[2,2],[2,4],[4,4],[4,0],[5,0],[5,2]]
];
const names=['棉花兔','豆豆企鹅'];
const initial=()=>({phase:'offer',lead:null,mask:0,stamps:0});
const validMask=m=>Number.isInteger(m)&&m>=0&&m<64;
function restore(s){
  if(!s||!['stone','trade','light','done'].includes(s.phase))return initial();
  const {phase,lead,mask,stamps}=s;
  if(!Number.isInteger(stamps)||stamps<0||stamps>3||!validMask(mask))return initial();
  if(phase==='stone'||phase==='trade')return {...initial(),phase,stamps:phase==='stone'?0:stamps};
  if(lead!==0&&lead!==1)return initial();
  if(phase==='done'&&(!trace(lead,mask).lit||!(stamps&(1<<lead))))return initial();
  return {phase,lead,mask,stamps};
}
// Coordinates are cell centres. A set bit is a backslash mirror.
// Repeated position and direction imply a loop, even on a future layout.
function trace(lead,mask){
  const mirrors=paths[lead],seen=new Set(),points=[[0,2]],hits=[];
  let x=0,y=2,dx=1,dy=0;
  for(;;){
    x+=dx;y+=dy;
    if(x===6&&y===2||x<0||x>6||y<0||y>4){
      points.push([x,y]);
      return {lit:x===6&&y===2,points,hits};
    }
    const i=mirrors.findIndex(([u,v])=>u===x&&v===y);
    if(i===-1)continue;
    points.push([x,y]);
    const ray=[i,dx,dy].join('/');
    if(seen.has(ray))return {lit:false,points,hits};
    seen.add(ray);hits.push(i);
    [dx,dy]=mask&(1<<i)?[dy,dx]:[-dy,-dx];
  }
}
function hint(lead,mask){
  const {hits,lit}=trace(lead,mask);
  if(lit)return -1;
  const solution=Array.from({length:64},(_,i)=>i).find(i=>trace(lead,i).lit);
  return hits.find(i=>(solution^mask)&(1<<i));
}
function next(s,event,value){
  if(s.phase==='offer'&&event==='accept')return {...s,phase:'stone'};
  if(s.phase==='stone'&&event==='shift'&&value==='stone')return {...s,phase:'trade'};
  if(s.phase==='trade'&&event==='market'&&['rabbit','penguin'].includes(value)){
    const lead=Number(value==='penguin');
    return {...s,phase:'light',lead,mask:lead?10:37};
  }
  if(s.phase==='light'){
    if(event==='rotate'&&Number.isInteger(value)&&value>=0&&value<6)return {...s,mask:s.mask^(1<<value)};
    if(event==='launch'&&trace(s.lead,s.mask).lit)return {...s,phase:'done',stamps:s.stamps|(1<<s.lead)};
  }
  if(s.phase==='done'&&event==='replay')return {...initial(),phase:'trade',stamps:s.stamps};
  return s;
}
const api={names,paths,restore,trace,hint,next};
if(typeof module==='object'&&module.exports)module.exports=api;
else root.Voyage=api;
})(globalThis);
