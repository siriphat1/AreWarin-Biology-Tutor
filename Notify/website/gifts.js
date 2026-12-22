(()=>{
  const safe=value=>{
    try{
      const url=new URL(value);
      if(url.protocol==='blob:'&&(window.BioDemo||document.getElementById('try')))return true;
      return url.protocol==='https:'&&!url.username&&!url.password;
    }catch{return false}
  };
  const make=(tag,text)=>{
    const el=document.createElement(tag);
    if(text)el.textContent=text;
    return el;
  };
  function render(root,items){
    if(!root)return;
    root.replaceChildren();root.hidden=true;
    const visible=Array.isArray(items)?items.filter(g=>g?.active===true&&g.title?.trim?.()&&(safe(g.url)||g.object_key&&root.id==='personalGifts')):[];
    if(!visible.length)return;
    const list=make('div');list.className='gift-list';
    for(const gift of visible){
      const card=make('a'),label=make('div');
      const kind=gift.kind==='folder'?'folder':gift.kind==='link'?'link':'file';
      card.className='gift-'+kind;
      const art=make('div');art.className='gift-art';
      const badge=make('small',({file:'ไฟล์ดาวน์โหลด',folder:'โฟลเดอร์',link:'ลิงก์'})[kind]);
      art.append(badge);card.append(art);
      card.href=gift.url||'#personalGifts';card.target='_blank';card.rel='noopener noreferrer';
      if(gift.url?.startsWith('blob:'))card.download=gift.title;
      if(gift.object_key&&root.id==='personalGifts'){
        card.onclick=async ev=>{
          ev.preventDefault();
          if(card.getAttribute('aria-busy')==='true')return;
          card.setAttribute('aria-busy','true');
          const action=label.querySelector('span');action.textContent='กำลังโหลด…';
          try{
            const {data,error}=await window.AreWarinAPI.sb.storage.from('bioare-private-gifts').download(gift.object_key);
            if(error||!data)throw Error();
            const link=make('a');link.href=URL.createObjectURL(data);
            link.download=gift.title+'.'+gift.object_key.split('.').pop();link.click();
            setTimeout(()=>URL.revokeObjectURL(link.href),60000);action.textContent='ดาวน์โหลดอีกครั้ง ↓';
          }catch{action.textContent='โหลดไม่ได้ · ลองใหม่'}
          finally{card.removeAttribute('aria-busy')}
        };
      }
      if(safe(gift.image)){
        const img=make('img');img.alt='';img.referrerPolicy='no-referrer';img.loading='lazy';
        img.onerror=()=>img.remove();img.src=gift.image;art.append(img);
      }
      label.append(make('strong',gift.title),make('span',({file:'ดาวน์โหลด ↓',folder:'เปิดโฟลเดอร์ ↗',link:'เปิดลิงก์ ↗'})[kind]));
      card.append(label);list.append(card);
    }
    root.append(make('h2',root.id==='personalGifts'?'ของแจกสำหรับคุณ':'ของแจกจากพี่อาร์'),list);root.hidden=false;
  }
  let loading=false;
  async function personal(db){
    const root=document.getElementById('personalGifts');
    if(!root||loading||document.getElementById('try'))return;
    loading=true;
    try{
      const {data,error}=await db.rpc('bioare_my_gifts19');
      if(!error)render(root,data||[]);
    }finally{loading=false}
  }
  window.BioGifts={safe,render,personal};
  const student=document.getElementById('memberGifts');
  if(student&&window.AreWarinAPI?.sb&&!document.getElementById('try')){
    window.AreWarinAPI.sb.from('bioare_site').select('content').eq('id',1).single()
      .then(({data})=>render(student,data?.content?.gifts?.filter(g=>g.place!=='home'))).catch(()=>{});
  }
})();
