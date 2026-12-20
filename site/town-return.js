// Direct game pages keep their original home link.
(function(){
  if(parent===window||window.name!=='amao-visit')return;
  window.townReport=proof=>parent.postMessage({type:'town:voyage',proof},'*');
  const link=document.getElementById('home');
  if(!link)return;
  link.textContent='回小镇';
  link.onclick=e=>{e.preventDefault();parent.postMessage('town:leave','*')};
  window.addEventListener('load',()=>parent.postMessage('town:arrived','*'),{once:true});
})();
