// Four people travel together. RTT values are deterministic samples in ms.
// A relay uses two independently measured legs and a 5 s setup. Availability
// changes only at 10 s wave boundaries, so setup finishes within the same wave.
(function(root){
'use strict';
const sites=['暮沙城','云杉堡','霜冠峰'],cats=['蜜橘','麦芽','雪球','蓝莓'];
const wave=(seats,a,b,c)=>({seats,rtt:[a,b,c]});
const levels=[
  {title:'结伴出发',limit:90,deadline:10,lesson:'先看最慢的队友。有时平均延迟很低，还是有人跟不上。',
    waves:[
      wave([6,4,8],[18,32,81,124],[68,59,63,72],[109,66,41,24]),
      wave([5,2,6],[20,36,85,119],[61,57,67,70],[107,60,42,30])
    ]},
  {title:'候鸟过境',limit:85,deadline:20,lesson:'最合适的机房暂时满员了。查看预报，比较早出发和更低延迟。',
    waves:[
      wave([6,1,3],[20,27,77,115],[55,48,44,61],[80,75,32,23]),
      wave([4,3,5],[25,35,67,99],[53,52,41,61],[82,76,34,26]),
      wave([2,6,4],[23,31,76,94],[55,48,45,58],[107,91,29,21])
    ]},
  {title:'绕过风暴',limit:85,deadline:15,lesson:'只剩一条中继线路。点一位队员为他改道，接通需要 5 秒。',
    via:[46,42,39,52],uplink:[26,28,32],
    waves:[
      wave([3,5,7],[22,41,88,109],[62,51,58,132],[113,92,38,22]),
      wave([4,1,5],[23,34,77,98],[59,51,60,135],[115,93,41,26])
    ]},
  {title:'极夜集结',limit:80,deadline:30,lesson:'空位和延迟都在变化。最后一波即使有空位，也可能来不及接通中继。',
    via:[47,40,37,53],uplink:[30,23,24],
    waves:[
      wave([8,2,4],[20,36,79,105],[48,47,41,70],[124,96,37,26]),
      wave([4,6,3],[20,29,74,96],[63,101,104,69],[99,71,34,25]),
      wave([2,6,4],[31,33,75,109],[59,104,60,58],[133,74,27,23]),
      wave([5,5,6],[26,30,72,108],[58,92,57,63],[99,69,29,24])
    ]}
];
function read(level,time,site,relay=-1){
  const l=levels[level],w=l.waves[time],seats=w.seats[site],direct=w.rtt[site];
  const via=l.via?.map(n=>n+l.uplink[site]);
  const rtt=direct.map((n,i)=>i===relay?via[i]:n);
  const max=Math.max(...rtt),worst=rtt.indexOf(max);
  const average=Math.round(rtt.reduce((a,b)=>a+b,0)/cats.length);
  const seconds=time*10+(relay<0?0:5);
  const reason=seats<4?'full':seconds>l.deadline?'late':max>l.limit?'slow':'clear';
  return {level,time,site,relay,direct,seats,via,rtt,max,average,worst,seconds,reason};
}
function routes(level){
  const l=levels[level],result=[];
  for(let t=0;t<l.waves.length;t++)for(let h=0;h<sites.length;h++)
    for(let r=-1;r<(l.via?cats.length:0);r++)result.push(read(level,t,h,r));
  return result.filter(x=>x.reason==='clear').sort((a,b)=>a.seconds-b.seconds||a.max-b.max);
}
function advice(b){
  const {time,level,site}=b,l=levels[level],plans=routes(level);
  const target=plans.filter(p=>p.time>=time).sort((a,b)=>a.time-b.time||Number(b.site===site)-Number(a.site===site))[0]||plans[0];
  const goBack=target.time<time;
  let clue;
  if(goBack)clue='剩下的船期已经来不及。先回退到 '+target.time*10+' 秒。';
  else if(b.reason==='clear')clue='这条路线的空位、时间和最慢延迟都已达标。';
  else if(target.time>time)clue='这波没有合适的机房。翻开预报，找一个空位至少有 4 个的时刻。';
  else if(b.seats<4)clue='一队 4 人不能分开。先找一个空位够的机房。';
  else if(l.via&&site===target.site&&target.relay!==-1)clue='看标红的队友。中继会占用 5 秒，但能让他的延迟降到 '+l.limit+' ms 以内。';
  else clue='比较三处的最慢延迟。优先找只有一人超标或全员达标的机房。';
  const answer=(goBack?'回退至 ':target.time>time?'等到 ':'当前 ')+target.time*10+' 秒，选「'+sites[target.site]+'」，'+
    (target.relay<0?'全员直连':'给'+cats[target.relay]+'用中继')+'，再点「全队出发」。';
  return {clue,answer,target};
}
function initial(){return {time:0,site:0,relay:-1,sent:false}}
function valid(level,s){
  return Number.isInteger(level)&&!!levels[level]&&!!s&&Number.isInteger(s.time)&&!!levels[level].waves[s.time]&&
    Number.isInteger(s.site)&&!!sites[s.site]&&Number.isInteger(s.relay)&&(s.relay===-1||!!(levels[level].via&&cats[s.relay]))&&typeof s.sent==='boolean';
}
function apply(level,s,type,id){
  if(type==='retry')return s.sent?{...s,sent:false}:s;
  if(s.sent)return s;
  let candidate;
  if(type==='move')candidate={...s,site:id};
  else if(type==='wait')candidate={...s,time:s.time+1};
  else if(type==='link')candidate={...s,relay:s.relay===id?-1:id};
  else if(type==='send')candidate={...s,sent:true};
  if(!valid(level,candidate)||Object.keys(s).every(k=>s[k]===candidate[k]))return s;
  return candidate;
}
const api={sites,cats,levels,read,routes,advice,initial,valid,apply};
if(typeof module==='object'&&module.exports)module.exports=api;
else root.Expedition=api;
})(globalThis);
