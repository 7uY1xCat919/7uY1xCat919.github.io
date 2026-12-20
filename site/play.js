if (window.parent !== window && (location.search === '?play' || location.href === 'about:srcdoc')) {
  document.documentElement.classList.add('paper');
  const sheet = document.createElement('style');
  sheet.textContent = `
    html,body {background:var(--ink)}
    body .wrap {max-width:none;padding:0 4px}
    .experiment :is(button,input,summary,[tabindex]) {scroll-margin-top:7rem}
    html:not(.reading) .wrap > :not(.experiment) {display:none}
    .wrap > section.experiment {border:none;padding-block:6px;margin:0}
    .reading .skip-experiment, .reading .wrap > :is(.top,.back,.experiment) {display:none}
    .reading .wrap > .quote {margin-bottom:.65rem}
    .reading .wrap h1 {font-size:clamp(1.3rem,5vw,1.8rem)}
    .reading .wrap section {margin-bottom:2rem}
    .reading .wrap .lede {margin-bottom:2rem}
  `;
  document.head.append(sheet);
  const wrap = () => document.querySelector('.wrap');
  if (window.name.startsWith('guide-lab-')) {
    document.addEventListener('keydown',e=>{
      if (e.key==='Escape' && !e.defaultPrevented && !e.isComposing) {
        parent.postMessage({type:'case-escape'},'*');
      }
    });
  }
  function reportHeight() {
    parent.postMessage({type:'case-height',height:wrap().getBoundingClientRect().height+4,
      reading:document.documentElement.classList.contains('reading')}, '*');
  }
  window.addEventListener('message', event => {
    if (event.source !== parent || event.data?.type !== 'case-view') return;
    document.documentElement.classList.toggle('reading', event.data.reading === true);
    if (wrap()) reportHeight();
  });
  document.addEventListener('DOMContentLoaded', () => {
    const ready = !!document.querySelector('.experiment:not([hidden])');
    parent.postMessage({type:'case-ready',ready}, '*');
    new ResizeObserver(reportHeight).observe(wrap());
  });
}

// 独立案例和内嵌工作台都在用户主动操作后才揭示被遮住的结果。
document.addEventListener('click',event=>{
  const action = event.target.closest('#probe,.sort,#direct-sort,#spend,#next-miss,#claim,#replay-run');
  if (!action || action.disabled) return;
  const targets = {probe:'#verdict',spend:'#dep-result','next-miss':'#replay',claim:'#reward-result','replay-run':'.replay-foot'};
  const result = action.matches('#claim,.sort,#direct-sort,#spend') && document.querySelector('.experiment-journal:not([hidden])') ||
    document.querySelector(targets[action.id] || '#trace');
  requestAnimationFrame(()=>{
    if (!action.getClientRects().length) return;
    const top = action.getBoundingClientRect().top;
    const bottom = result.getBoundingClientRect().bottom;
    if (document.documentElement.classList.contains('paper')) {
      // 直发后若空间足够，让上一行方案也留在视口里，方便马上换方案重试。
      const controls=action.id==='direct-sort' ? '#containers .policies' : action.id==='replay-run' ? '.replay-choices,.timeout-board' : null;
      const policyTop=controls ? document.querySelector(controls).getBoundingClientRect().top : undefined;
      parent.postMessage({type:'case-result',top,bottom,policyTop},'*');
    } else if (bottom>innerHeight && top>=0) {
      result.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
    }
  });
});
