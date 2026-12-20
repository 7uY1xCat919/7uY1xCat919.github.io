(function(root){
'use strict';
// One immutable release drives the live hit and both sides of the comparison.
// Distances are in pixels of the 360-wide game world, not CSS pixels.
const levels=[
  {name:'试试小锤',zones:[[54,81]],mass:1},
  {name:'荷叶跳台',zones:[[108,133]],mass:1},
  {name:'铁盔来客',zones:[[135,150]],mass:1.45},
  {name:'双环接力',zones:[[87,105],[186,205]],mass:1}
];
const defaults=[
  {stop:0,force:80,fx:0,shake:0},
  {stop:60,force:100,fx:12,shake:50}
];
const options={stop:[0,60,110],force:[80,100,125],fx:[0,12,24],shake:[0,50,100]};
const contact=150,origin=112;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(v,b));
const power=(ms,start=0)=>Math.round(clamp(start+Math.max(0,ms-190)/12,0,100));
const travel=(level,p,force)=>Math.round((64+1.16*p)*force/(100*levels[level].mass));
const zone=(level,step)=>levels[level].zones[step];
function band(level,step,force){
 const [a,b]=zone(level,step);
 let left=0,right=100;
 while(left<=100&&travel(level,left,force)<a)left++;
 while(right>=0&&travel(level,right,force)>b)right--;
 return left<=right?[left,right]:null;
}
function shoot(level,step,p,cfg){
 const d=travel(level,p,cfg.force),[a,b]=zone(level,step);
 const miss=d<a?d-a:d>b?d-b:0;
 const flight=330+Math.round(d*1.35),end=contact+cfg.stop+flight+150;
 return {level,step,p,cfg:{...cfg},d,miss,flight,end};
}
function sample(hit,at,reduce=false){
 const t=clamp(at,0,hit.end),real=t-contact;
 const after=Math.max(0,real-hit.cfg.stop);
 const stage=real<0?'蓄势':real<hit.cfg.stop?'顿帧':after<hit.flight?'击退':'落地';
 // Camera decay runs on unscaled time even when the two fighters are frozen.
 const decay=real<0||reduce?0:(Math.max(0,1-real/260)**2)*hit.cfg.shake/100;
 const progress=clamp(after/hit.flight),x=hit.d*(1-(1-progress)**1.55);
 const air=clamp(progress/.75),hop=clamp((progress-.75)/.25);
 const y=reduce?0:(19+hit.p*.22)*(4*air*(1-air)+.12*4*hop*(1-hop));
 const dx=Math.round(decay*4*Math.sin(real*.096+1)),dy=Math.round(decay*3*Math.sin(real*.151-1));
 return {real,after,stage,x,y,dx,dy,progress};
}
const api={levels,defaults,options,contact,origin,clamp,power,travel,zone,band,shoot,sample};
if(typeof module==='object'&&module.exports)module.exports=api;else root.ImpactEngine=api;
})(globalThis);
