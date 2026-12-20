// 造岛工坊只保存位置与连线。验证、试玩和导出共享同一张压紧编号的海图。
(function(root){
  'use strict';
  const {moves,initial}=typeof module==='object'?require('./post-routes.js'):root.SeaPost;
  const plots=15,limit=18;
  const cells=['','pier','house','palm','light'];
  const edges=['','>','+','-'];
  const names=['贝壳湾','海盐岛','白沙洲','风铃岛','橘子湾','月牙岛','珊瑚岛','银沙岛','小鱼港','鲸尾湾','椰林岛','青芒岛','灯笼湾','珍珠岛','云朵湾'];
  const xy=i=>[i%5,Math.floor(i/5)];
  const validCell=i=>Number.isInteger(i)&&i>=0&&i<plots;
  const at=(a,b)=>e=>e[0]===a&&e[1]===b||e[0]===b&&e[1]===a;
  const adjacent=(a,b)=>Math.max(Math.abs(a%5-b%5),Math.abs(Math.floor(a/5)-Math.floor(b/5)))===1;
  function cleanName(s){
    return Array.from(String(s).replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim()).slice(0,8).join('')||'我的群岛';
  }
  function preset(title,sky,layout,lines){
    const key={'.':'',P:'pier',H:'house',T:'palm',L:'light'};
    return {title,sky,tiles:[...layout].map(c=>key[c]),lines:lines.map(([a,b,k=''])=>[a,b,k])};
  }
  const examples=[
    preset('柠檬湾',0,'.HTT.P.T.L.T.H.',[[5,1],[1,2],[2,3],[3,9],[5,11],[11,7],[1,7],[7,3],[7,13],[13,9]]),
    preset('落日渡口',1,'.T.H.P.H.L.HTT.',[[5,1],[5,11],[11,7,'>'],[1,7],[7,3,'>'],[3,9],[7,13],[13,9],[11,12],[12,13]]),
    preset('星潮群岛',2,'.H.T.P.T.L.T.H.',[[5,1,'+'],[1,7,'-'],[5,11],[11,7,'>'],[7,3,'-'],[7,13,'+'],[3,9],[13,9,'-']]),
    preset('我的群岛',0,'...............',[])
  ];
  function place(chart,i,type){
    const tiles=chart.tiles.slice();
    if(type==='light'||type==='pier'){
      const old=tiles.indexOf(type);
      if(old>=0)tiles[old]='palm';
    }
    tiles[i]=type;
    return {...chart,tiles,lines:type?chart.lines:chart.lines.filter(([a,b])=>a!==i&&b!==i)};
  }
  function connect(chart,a,b,kind){
    if(!validCell(a)||!validCell(b)||!chart.tiles[a]||!chart.tiles[b])return '先在两个位置都放上岛屿。';
    if(!adjacent(a,b))return '只能连接相邻的岛，斜着也可以。';
    if(!edges.includes(kind))return '请选择航线类型。';
    const lines=chart.lines.filter(e=>!at(a,b)(e));
    if(lines.some(([x,y])=>x+y===a+b))return '两条斜线不能交叉，请在这里绕行。';
    if(lines.length>=limit)return '最多画 18 条航线，先擦掉一条再连。';
    return {...chart,lines:[...lines,[a,b,kind]]};
  }
  function restore(data){
    if(!data||typeof data.title!=='string'||![0,1,2].includes(data.sky)||
      !Array.isArray(data.tiles)||data.tiles.length!==plots||!data.tiles.every(t=>cells.includes(t))||
      ['pier','light'].some(t=>data.tiles.filter(x=>x===t).length>1)||
      !Array.isArray(data.lines)||data.lines.length>limit)return null;
    let chart={tiles:data.tiles.slice(),sky:data.sky,title:cleanName(data.title),lines:[]};
    for(const line of data.lines){
      if(!Array.isArray(line)||line.length!==3)return null;
      const next=connect(chart,...line);
      if(typeof next==='string'||next.lines.length!==chart.lines.length+1)return null;
      chart=next;
    }
    return chart;
  }
  function compile(chart){
    const {title,sky,tiles,lines}=chart;
    const ids=[tiles.indexOf('pier'),...tiles.flatMap((t,i)=>['house','palm'].includes(t)?[i]:[]),tiles.indexOf('light')];
    const mail=ids.flatMap((id,i)=>tiles[id]==='house'?[i]:[]);
    const map={title,sky,mail,end:ids.length-1,goal:mail.reduce((m,i)=>m|(1<<i),0),
      points:ids.map(i=>{const [x,y]=xy(i);return [10+x*20,20+y*30]}),
      names:ids.map(i=>tiles[i]==='pier'?'出发港':tiles[i]==='light'?'灯塔':names[i]),
      edges:lines.map(([a,b,kind],i)=>({a:ids.indexOf(a),b:ids.indexOf(b),kind,bit:1<<i})),
      tides:lines.some(l=>l[2]==='+'||l[2]==='-')};
    return {map,ids};
  }
  // 用真实航行规则逐层找最短邮路。出发点固定，经过哪些岛和潮位可从用过的边推得。
  function review(chart){
    const {tiles}=chart;
    if(!tiles.includes('pier'))return {error:'先放一座码头，让阿猫出发。'};
    if(!tiles.includes('light'))return {error:'还缺一座终点灯塔。'};
    if(!tiles.includes('house'))return {error:'至少要有一间收信小屋。'};
    const {map,ids}=compile(chart);
    const first=initial(),queue=[first],seen=new Set(),parent=new Map(),reached=new Set();
    for(let i=0;i<queue.length;i++){
      const s=queue[i];
      reached.add(s.at);
      if(s.at===map.end){
        const path=[];
        for(let m=s;m;m=parent.get(m))path.unshift(ids[m.at]);
        return {path,map};
      }
      for(const next of moves(map,s)){
        const id=next.used*ids.length+next.at;
        if(seen.has(id))continue;
        seen.add(id);queue.push(next);parent.set(next,s);
      }
    }
    const missing=map.mail.find(id=>!reached.has(id));
    if(queue.length===1)return {error:'码头出不去，请检查方向和初始涨潮。'};
    if(missing!==undefined)return {error:map.names[missing]+'的小屋无法抵达。',spot:ids[missing]};
    if(!queue.some(n=>n.delivered===map.goal))return {error:'无法一次送完所有信，试着增加岔路。'};
    return {error:'送完信后到不了灯塔，请补一条回程航线。',spot:ids.at(-1)};
  }
  const api={examples,restore,place,connect,review,cleanName,adjacent,at,names,xy};
  if(typeof module==='object')module.exports=api;
  else root.IslandRules=api;
})(globalThis);
