(function(root){
'use strict';
// Address books and moving labels both store the ORIGINAL realm and local id.
// New door numbers are assigned by the destination server.
const person=(realm,id,name,cat)=>({realm,id,name,cat});
const east=person('东港',7,'阿橘',0),west=person('西湾',7,'阿橘',1),
  leaf=person('东港',9,'小叶',2),stray=person('西湾',9,'小叶',3);
const key=p=>p.realm+' '+p.id;
const home=(id,name,resident,permit)=>({id,name,resident,permit});
const move=p=>({kind:'居民',label:p.name,owner:p});
const guild=(name,owner)=>({kind:'会旗',label:name,owner});
const mail=(name,owner)=>({kind:'邮件',label:name,owner});
const westHome=home(31,'阿橘·西',west),eastHome=home(32,'阿橘·东',east),leafHome=home(33,'小叶',leaf);
const levels=[
  {title:'两只阿橘',task:'两只猫同名同号。先按原区，把东港的阿橘送到东港预留的家。',
   tasks:[move(east),move(west)],homes:[home(31,'阿橘·西',null,'西湾'),home(32,'阿橘·东',null,'东港')],
   win:'两只阿橘都有新名字了。原区和旧编号一起用，才能把她们分开。'},
  {title:'重名的公会',task:'两家云朵会都来报到了。看每面会旗上的会长，把旗送到会长家。',
   tasks:[guild('云朵会',east),guild('云朵会',west),guild('青叶会',leaf)],homes:[leafHome,eastHome,westHome],
   win:'三面会旗各归会长。两家云朵会独立保留，分别加上原区后缀。'},
  {title:'找不到的收件人',task:'对照原区和旧号送信。同一家可以收多件，查不到收件人就暂存。',
   tasks:[mail('鱼干',leaf),mail('风铃',stray),mail('小鱼竿',east),mail('杯子',leaf)],homes:[eastHome,leafHome,{hold:true,name:'暂存柜'}],
   win:'小叶收了两件。西湾 9 号还没搬来，风铃留在柜里，等她到了再投。'},
  {title:'自由落户',task:'两只阿橘各住一间，随你安排。会旗和邮件要跟着主人走。',
   tasks:[move(west),move(east),guild('云朵会',east),mail('海螺',west)],homes:[home(41,'珊瑚屋'),home(42,'薄荷屋')],
   win:'两位住户、会旗和邮件一起迁好。试试对调住处，看看哪两件也要跟着换。'}
];
function start(i){return {level:i,plan:levels[i].tasks.map(()=>-1),selected:0,done:false}}
function residents(s,j){
  const {homes,tasks}=levels[s.level],r=homes[j].resident;
  return [...(r?[r]:[]),...tasks.flatMap((t,i)=>t.kind==='居民'&&s.plan[i]===j?[t.owner]:[])];
}
function attach(s,i,d){
  const {tasks,homes}=levels[s.level];
  if(!tasks[i]||!homes[d]||s.done)return s;
  const plan=s.plan.slice();plan[i]=d;
  let selected=i;
  for(let k=1;k<plan.length;k++){
    const next=(i+k)%plan.length;
    if(plan[next]===-1){selected=next;break}
  }
  return {...s,plan,selected};
}
function match(s,p){
  return levels[s.level].homes.findIndex((_,j)=>residents(s,j).some(r=>key(r)===key(p)));
}
function display(h){return h.hold?h.name:h.id+' 号'}
function issue(s,i){
  const {tasks,homes}=levels[s.level],t=tasks[i],d=s.plan[i],h=homes[d],pid=key(t.owner);
  if(!h)return '还没给「'+t.label+'」选去处。';
  if(t.kind==='居民'){
    if(h.permit&&h.permit!==t.owner.realm)return display(h)+'为'+h.permit+'预留。'+pid+' 的原区不对。';
    // For a reserved room the intruder, never the rightful resident, should move.
    if(!h.permit&&residents(s,d).length!==1)return display(h)+'住了两只猫，得分开安排。';
  }else{
    const owner=match(s,t.owner);
    if(owner<0&&!h.hold)return '名册里找不到 '+pid+'，这份'+t.kind+'不能交给同号的邻居。';
    if(owner>=0&&owner!==d)return t.label+' 的'+(t.kind==='会旗'?'会长':'收件人')+'是 '+pid+'，请核对门牌上的原区和旧号。';
  }
  return '';
}
function inspect(s){
  const notes=s.plan.map((_,i)=>issue(s,i));
  const index=notes.findIndex(Boolean);
  return {index,ok:index===-1,notes};
}
// Keep a legal free choice. Fix an earlier dependency before a flag or a letter.
function hint(s){
  const {homes,tasks}=levels[s.level],i=inspect(s).index;
  if(i===-1)return {i:-1,clue:'每个箱子都找到了去处。',answer:'点「确认合服」，在新镇开门迎客。'};
  const t=tasks[i],p=t.owner;
  let d,clue;
  if(t.kind==='居民'){
    const reserved=homes.findIndex(h=>h.permit===p.realm);
    if(reserved>=0){
      d=reserved;clue='留意门牌的原区。'+p.realm+'的猫要住进同区预留的家。';
    }else{
      d=homes.findIndex((_,j)=>!residents(s,j).length);
      clue='一屋只能住一只，先给 '+key(p)+' 找间空屋。';
    }
  }else{
    d=match(s,p);
    if(d===-1)d=homes.findIndex(h=>h.hold);
    clue='查找 '+key(p)+'，原区和旧号都得对上。'+(homes.some(h=>h.hold)?'查不到先暂存。':'');
  }
  const answer='选第 '+(i+1)+' 个「'+t.label+'」，再点 '+display(homes[d])+'。';
  return {i,d,clue,answer};
}
const api={levels,start,key,residents,display,attach,inspect,hint};
if(typeof module==='object'&&module.exports)module.exports=api;else root.MergeEngine=api;
})(globalThis);
