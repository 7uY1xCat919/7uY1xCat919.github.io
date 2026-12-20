// The catalogue and the four site games share a tab. The offline book uses
// its own namespace and subscribes to each srcdoc frame after it loads.
function designLog(mode) {
  const key='amao:design:v1:'+mode;
  const ids=['balance','economy','growth','festival'];
  const valid=(stage,result)=>Number.isInteger(stage)&&stage>=1&&stage<=3&&
    typeof result==='string'&&result.trim().length>0&&result.length<=120;
  const pages=Object.fromEntries(ids.map(id=>[id,{}]));
  function read(){
    try{
      const data=JSON.parse(sessionStorage.getItem(key));
      for(const id of ids)for(let s=1;s<=3;s++){
        const value=data?.[id]?.[s];
        if(valid(s,value))pages[id][s]=value;
      }
    }catch{} // A book opened with storage disabled still works until reload.
    return pages;
  }
  function attach(game,id,onPass){
    if(!ids.includes(id))return;
    game.addEventListener('amao:design-pass',event=>{
      const {stage,result}=event.detail||{};
      if(!valid(stage,result))return;
      read()[id][stage]=result.trim();
      try{sessionStorage.setItem(key,JSON.stringify(pages))}catch{
        if(mode==='site')return; // A new page could not recover this entry.
      }
      onPass?.(ids.filter(k=>Object.keys(pages[k]).length).length);
    });
  }
  return {read,attach};
}
if(document.currentScript?.src){
  const game=location.pathname.split('/').pop().replace(/\.html$/,'');
  const link=document.createElement('a');
  link.id='toJournal';
  link.href='./lab.html#journal';
  designLog('site').attach(window,game,count=>{
    link.textContent='印章 '+count+'/4　'+(count===4?'领取纪念卡':'查看策划手册')+' ▶';
    if(!link.isConnected)document.querySelector('main').after(link);
  });
}
