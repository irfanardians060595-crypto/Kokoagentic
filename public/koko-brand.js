(() => {
  if (window.__KOKO_AGENTIC_BRAND__) return;
  window.__KOKO_AGENTIC_BRAND__ = true;
  const word = /\bATLAS\b/gi;
  const SKIP = 'script,style,noscript,svg,[data-onchain-symbol]';
  function rewrite(value) {
    if (!value || !word.test(value)) { word.lastIndex = 0; return value; }
    word.lastIndex = 0;
    // Preserve a standalone symbol only in an explicitly marked on-chain data field.
    return value.replace(word, 'KOKO');
  }
  function textNode(n) {
    if (!n || n.nodeType !== Node.TEXT_NODE) return;
    const p=n.parentElement; if (!p || p.closest(SKIP)) return;
    const old=n.nodeValue||'';
    if (old.trim().toUpperCase()==='ATLAS' && !p.closest('.nv-logo,.brand,.brand-name')) return;
    const next=rewrite(old); if(next!==old)n.nodeValue=next;
  }
  function attrs(el) {
    if (!(el instanceof Element)) return;
    for (const a of ['title','aria-label','alt','placeholder']) {
      const v=el.getAttribute(a); if(v){const n=rewrite(v);if(n!==v)el.setAttribute(a,n);}
    }
    if(el.tagName==='META' && el.hasAttribute('content')){
      const v=el.getAttribute('content'); const n=rewrite(v); if(n!==v)el.setAttribute('content',n);
    }
    if(el.tagName==='TITLE'){
      const v=el.textContent||''; let n=rewrite(v); if(!/KOKO/i.test(n))n='KOKO AGENTIC · '+n; if(n!==v)el.textContent=n;
    }
  }
  function walk(root) {
    if(root.nodeType===Node.TEXT_NODE){textNode(root);return;}
    if(root.nodeType!==Node.ELEMENT_NODE && root!==document)return;
    if(root instanceof Element)attrs(root);
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
    let n;while((n=walker.nextNode()))textNode(n);
  }
  function shortcut(){
    if(document.getElementById('koko-agentic-float'))return;
    const a=document.createElement('a');a.id='koko-agentic-float';a.href='/koko';a.setAttribute('aria-label','Open KOKO AGENTIC console');
    const img=document.createElement('img');img.src='/koko-favicon.png';img.alt='';img.className='koko-logo-motion';
    const label=document.createElement('span');label.append(document.createTextNode('KOKO AGENTIC'));
    const small=document.createElement('small');small.textContent='OPEN AGENT CONSOLE';label.append(small);a.append(img,label);document.body.append(a);
  }
  function run(){walk(document.documentElement);if(document.body)shortcut();}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run,{once:true});else run();
  new MutationObserver(records=>{for(const r of records){if(r.type==='characterData')textNode(r.target);for(const n of r.addedNodes)walk(n);if(r.target instanceof Element)attrs(r.target);}}).observe(document.documentElement,{subtree:true,childList:true,characterData:true});
})();
