'use strict';
const BioPrefs=(()=>{
  const key='bioare-consent-v1', memory=new Map();
  const banner=document.getElementById('cookieBanner');
  let mode=null;
  try{mode=localStorage.getItem(key)}catch{}
  banner.hidden=['learning','essential'].includes(mode);
  function get(name,fallback){
    if(memory.has(name))return memory.get(name);
    if(mode==='learning')try{return JSON.parse(localStorage.getItem('bioare-'+name))??fallback}catch{}
    return fallback;
  }
  function set(name,value){
    memory.set(name,value);
    if(mode==='learning')try{localStorage.setItem('bioare-'+name,JSON.stringify(value))}catch{}
  }
  banner.querySelectorAll('[data-consent]').forEach(button=>button.onclick=()=>{

    mode=button.dataset.consent;
    try{
      localStorage.setItem(key,mode);
      if(mode==='essential'){
        Object.keys(localStorage).filter(k=>/^bioare-(plan|quiz-day|flash|exam|date-.+)$/.test(k)).forEach(k=>localStorage.removeItem(k));
      }else{
        memory.forEach((value,k)=>set(k,value));

      }
    }catch{}
    banner.hidden=true;
  });
  document.getElementById('cookieOptions').onclick=()=>{
    banner.hidden=false;
    (banner.querySelector('[data-consent="'+mode+'"]')||banner.querySelector('[data-consent]')).focus({preventScroll:true});
  };
  return {get,set};
})();
