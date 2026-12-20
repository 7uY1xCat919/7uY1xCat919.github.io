// Coordinates refer to the ground under a character's feet, in map pixels.
(function(root){
'use strict';
const places=[
  ['shift','阿猫值班室','翻查日志，找回失踪的道具。'],
  ['gate','百人开服夜','调度城门，让百位玩家进服。'],
  ['arena','延迟竞技场','躲开火球，回放服务器的判定。'],
  ['tavern','匹配酒馆','给两支三人队安排旗鼓相当的对手。'],
  ['market','双人交易所','两人同时下单，最后一把剑归谁？']
];
function layout(tall){
  const W=tall?292:512,H=tall?422:306;
  const sites=(tall?[[64,208],[146,106],[228,208],[72,352],[220,352]]:
    [[100,124],[256,112],[412,124],[148,250],[364,250]]).map(([x,y],i)=>{
      const [id,name,about]=places[i];return {id,name,about,x,y,door:[x,y+12],i};
    });
  const home=tall?[146,246]:[256,180];
  const roads=tall?[
    [[146,116],[146,388]],[[64,212],[64,228],[82,246],[210,246],[228,228],[228,212]],
    [[72,358],[72,370],[90,388],[202,388],[220,370],[220,358]]
  ]:[
    [[256,112],[256,278]],[[100,128],[100,146],[118,164],[204,164],[220,180],[292,180],[308,164],[394,164],[412,146],[412,128]],
    [[148,254],[148,266],[160,278],[352,278],[364,266],[364,254]],
    [[74,146],[58,162],[58,244],[80,266],[148,266]],
    [[438,146],[454,162],[454,244],[432,266],[364,266]],
    [[72,146],[100,146]],[[412,146],[440,146]]
  ];
  const trees=tall?[[34,108],[66,98],[84,68],[206,66],[230,102],[258,112],[32,260],[260,260],[116,318],[176,318],[48,394],[244,394]]:
    [[48,96],[54,70],[146,84],[154,56],[187,92],[326,94],[368,68],[454,70],[472,100],[94,211],[418,211],[204,224],[308,224],[216,250],[296,250],[39,200],[473,200],[94,246],[418,246]];
  const lights=tall?[[116,116],[176,116],[98,226],[194,226],[124,274],[168,274],[44,366],[248,366],[120,382],[172,382]]:
    [[70,134],[130,134],[222,122],[290,122],[382,134],[442,134],[212,188],[300,188],[116,260],[180,260],[332,260],[396,260],[232,264],[280,264]];
  const fences=tall?[[89,156,3],[175,156,3],[100,343,3],[166,343,3]]:
    [[148,121,5],[319,121,5],[80,245,3],[405,245,3],[197,222,3],[289,222,3]];
  const shrubs=tall?[[75,119],[213,119],[27,188],[267,188],[42,285],[249,285],[127,366],[165,366]]:
    [[40,121],[162,133],[338,133],[469,126],[215,141],[297,141],[89,233],[423,233],[194,253],[318,253],[173,70],[345,83]];
  function coast(x,y){
    const a=(x-W/2)/(W*.474),b=(y-H*.512)/(H*.468);
    return a**4+b**4+.039*Math.sin(x*.1+y*.07)+.029*Math.sin(x*.13-y*.17)+.017*Math.cos(x*.05-y*.25);
  }
  const cols=W/2,rows=H/2,mask=new Uint8Array(cols*rows);
  function free(x,y){
    if(y<34||coast(x,y)>.83)return false;
    if(sites.some(s=>Math.abs(x-s.x)<47&&y>s.y-77&&y<s.y+5))return false;
    if(trees.some(([a,b])=>Math.abs(x-a)<14&&y>b-23&&y<b+6))return false;
    if(fences.some(([a,b,n])=>x>a-6&&x<a+n*9+6&&y>b-10&&y<b+5))return false;
    if(shrubs.some(([a,b])=>Math.abs(x-a)<10&&y>b-12&&y<b+4))return false;
    return !lights.some(([a,b])=>Math.abs(x-a)<7&&y>b-11&&y<b+4);
  }
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)mask[y*cols+x]=Number(free(2*x,2*y));
  const index=([x,y])=>Math.round(x/2)+Math.round(y/2)*cols;
  const coord=i=>[(i%cols)*2,Math.floor(i/cols)*2];
  const open=(x,y)=>x>=0&&x<W-1&&y>=0&&y<H-1&&mask[index([x,y])]===1;
  // Flood from the square. Routes never target an isolated patch behind a roof.
  const dirs=[1,-1,cols,-cols,cols+1,cols-1,-cols+1,-cols-1];
  function search(from,goal=-1){
    const prev=new Int32Array(mask.length).fill(-1),q=new Int32Array(mask.length);
    let tail=1;prev[from]=from;q[0]=from;
    for(let h=0;h<tail;h++){
      const a=q[h];
      if(a===goal)break;
      for(const off of dirs){
        const b=a+off;
        if(!mask[b]||prev[b]!==-1)continue;
        if(Math.abs(off)!==cols&&Math.abs(off)!==1){
          const side=Math.sign(off)*cols;
          if(!mask[a+side]||!mask[b-side])continue;
        }
        prev[b]=a;q[tail++]=b;
      }
    }
    return prev;
  }
  const connected=search(index(home));
  for(let i=0;i<mask.length;i++)if(connected[i]<0)mask[i]=0;
  function nearest(p){
    if(open(...p))return coord(index(p));
    let best=Infinity,id=index(home);
    for(let i=0;i<mask.length;i++)if(mask[i]){
      const x=i%cols*2-p[0],y=Math.floor(i/cols)*2-p[1],d=x*x+y*y;
      if(d<best){best=d;id=i}
    }
    return coord(id);
  }
  // Prefer the streets on automatic journeys. Pointer steering on grass
  // still uses an unweighted flood so short corrections are immediate.
  const cost=new Uint8Array(mask.length).fill(7);
  for(const line of roads)for(let t=1;t<line.length;t++){
    const [a,b]=line[t-1],[x,y]=line[t],n=Math.max(Math.abs(a-x),Math.abs(b-y));
    for(let h=0;h<=n;h+=2){
      const center=index([a+(x-a)*h/n,b+(y-b)*h/n]);
      for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){
        const k=center+i+j*cols;cost[k]=Math.min(cost[k],i*i+j*j<=6?2:3);
      }
    }
  }
  function streets(src,dest){
    const prev=new Int32Array(mask.length).fill(-1),dist=new Int32Array(mask.length).fill(1e7);
    const buckets=[[src]];dist[src]=0;
    for(let d=0;d<buckets.length;d++){
      if(!buckets[d])continue;
      for(const a of buckets[d]){
        if(dist[a]!==d)continue;
        if(a===dest)return prev;
        for(const off of dirs){
          const b=a+off;
          if(!mask[b])continue;
          const diagonal=Math.abs(off)!==cols&&Math.abs(off)!==1;
          const side=Math.sign(off)*cols;
          if(diagonal&&(!mask[a+side]||!mask[b-side]))continue;
          const total=d+cost[b]+Number(diagonal);
          if(total>=dist[b])continue;
          prev[b]=a;dist[b]=total;
          (buckets[total]??=[]).push(b);
        }
      }
    }
    return prev;
  }
  function route(a,b,byRoad=false){
    const src=index(nearest(a)),dest=index(nearest(b));
    const prev=byRoad?streets(src,dest):search(src,dest),path=[];
    for(let i=dest;i!==src;i=prev[i]){
      if(i<0)throw Error('unreachable');
      path.push(coord(i));
    }
    return path.reverse();
  }
  return {W,H,tall,sites,trees,lights,roads,fences,shrubs,home,coast,open,nearest,route};
}
const api={layout,places};
if(typeof module==='object'&&module.exports)module.exports=api;else root.Town=api;
})(globalThis);
