// 一次航行只改变当前位置、已用航线、已送达的岛和潮汐。画面和探路共用同一条规则。
(function(root){
  'use strict';
  const names=['出发港','贝壳湾','椰林岛','白沙洲','珊瑚岛','风车湾','海盐岛','月牙岛','海星湾','小鱼岛','鲸尾岛','晚霞湾'];
  const charts=[
    [[7,54],[28,19],[28,83],[49,52],[70,17],[71,80],[93,49]],
    [[7,53],[27,18],[27,84],[44,52],[56,17],[56,82],[75,51],[85,18],[93,81]],
    [[6,51],[22,18],[22,83],[39,51],[50,17],[50,84],[62,51],[78,18],[78,83],[94,51]]
  ];
  // 每条航线仅走一次。> 单向，+ 涨潮，- 退潮。两次靠岸之间不能原地等待。
  function level(title,chart,mail,paths) {
    const points=charts[chart],end=points.length-1;
    const edges=paths.split(' ').map((s,i)=>({a:+s[0],b:+s[1],kind:s[2]||'',bit:1<<i}));
    return {title,points,edges,end,mail,goal:mail.reduce((mask,n)=>mask|1<<n,0),
      names:points.map((_,i)=>i===end?'灯塔':names[i]),
      tides:edges.some(e=>e.kind==='+'||e.kind==='-')};
  }
  const levels=[
    level('初航湾',0,[1,5],'01 02 13 23 34 35 46 56 14 45'),
    level('双帆海峡',1,[1,2,7],'01 02 13 23 14 25 34 35 36 46 47 56 58 67 68'),
    level('回风岛',1,[1,5,7],'01 02 31> 23 14> 52> 43> 35 63> 46 74> 56 58 67> 68'),
    level('飞鱼水道',2,[2,4,7,8],'01 02 13 32> 41> 25> 34> 53> 36 64> 47 56 85> 67> 68 79 89'),
    level('潮汐浅滩',1,[1,2,4,7],'01 02 13- 23+ 14+ 25- 34 35 36+ 46- 47+ 56 58 67 68-'),
    level('月光群岛',2,[1,2,4,7,8],'01 02 13- 32> 14+ 25> 34 53> 36- 46+ 47- 56 85> 67> 68- 79+ 89')
  ];
  const initial=()=>({at:0,used:0,delivered:0,steps:0});
  function passage(map,state,edge){
    const {a,b,kind,bit}=edge;
    if(state.used&bit)return '已走过';
    if(kind==='>'&&state.at===b)return '逆流';
    if(kind==='+'&&state.steps%2)return '等涨潮';
    if(kind==='-'&&!(state.steps%2))return '等退潮';
    if((a===map.end||b===map.end)&&state.delivered!==map.goal)return '尚有信件';
    return '';
  }
  function moves(map,state){
    if(state.at===map.end)return [];
    return map.edges.filter(e=>(e.a===state.at||e.b===state.at)&&!passage(map,state,e)).map(edge=>{
      const at=edge.a===state.at?edge.b:edge.a;
      return {at,used:state.used|edge.bit,delivered:state.delivered|(map.goal&(1<<at)),steps:state.steps+1};
    });
  }
  // 按航程从短到长搜索。不能仅按所在岛去重，同一座岛可能剩下不同的航线。
  function distance(map,start){
    const queue=[start],seen=new Set();
    for(let i=0;i<queue.length;i++){
      const s=queue[i];
      if(s.at===map.end)return s.steps-start.steps;
      const key=s.used*map.points.length+s.at;
      if(seen.has(key))continue;
      seen.add(key);
      queue.push(...moves(map,s));
    }
    return Infinity;
  }
  const api={levels,initial,passage,moves,distance};
  if(typeof module==='object')module.exports=api;
  else root.SeaPost=api;
})(globalThis);
