(()=>{
  const safe=window.BioGifts.safe;
  function permalink(value){
    if(!safe(value))return '';
    const url=new URL(value);
    const path=url.pathname.match(/^\/(?:[\w.]+\/)?(p|reel|tv)\/([\w-]+)\/?$/);
    if(!path||!['instagram.com','www.instagram.com'].includes(url.host))return '';
    return 'https://www.instagram.com/'+path[1]+'/'+path[2]+'/';
  }
  const el=(tag,text)=>{
    const n=document.createElement(tag);n.textContent=text||'';return n;
  };
  const art=new URL('assets/welcome.webp',document.currentScript.src||location.href).href;
  let feed;
  async function latest(){
    const cfg=window.AREWARIN_CONFIG;
    if(!cfg?.SUPABASE_URL)throw Error('not configured');
    if(feed&&feed.until>Date.now())return feed.posts;
    const response=await fetch(cfg.SUPABASE_URL+'/functions/v1/bioare-instagram',{
      headers:{apikey:cfg.SUPABASE_ANON_KEY},signal:AbortSignal.timeout(8500)
    });
    if(!response.ok)throw Error('unavailable');
    const {posts}=await response.json();
    if(!Array.isArray(posts))throw Error('invalid response');
    feed={posts,until:Date.now()+300000};
    return posts;
  }
  const requests=new WeakMap();
  async function render(root,settings,lookup=true){
    if(!root)return;
    const token={};requests.set(root,token);
    const manual=Array.isArray(settings.igPosts)?settings.igPosts.filter(p=>p?.active===true):[];
    function paint(items){
      root.hidden=true;root.replaceChildren();
      const heading=el('div'),list=el('div'),seen=new Set();
      heading.className='news-title';list.className='news-list';
      if(!window.BioDemo){
        const mascot=el('img');mascot.src=art;mascot.alt='';heading.append(mascot);
      }
      const intro=el('div');intro.append(el('small','MITO NEWS'),el('h2','น้องไมโทชวนอ่าน'));
      heading.append(intro);
      for(const post of items){
        const href=permalink(post.url);
        if(!href||seen.has(href))continue;
        seen.add(href);
        const card=el('a'),media=el('div'),copy=el('div');
        card.href=href;card.rel='noopener noreferrer';card.target='_blank';
        media.className='news-cover';
        if(safe(post.image)){
          const img=el('img');img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';
          img.onerror=()=>img.remove();img.src=post.image;media.append(img);
        }
        const reel=href.includes('/reel/');
        media.append(el('span',reel?'▶  Reel':'Instagram'));
        if(post.date&&Number.isFinite(Date.parse(post.date)))copy.append(el('small',new Date(post.date).toLocaleDateString('th-TH',{dateStyle:'long',timeZone:'Asia/Bangkok'})));
        copy.append(el('strong',post.title||'ข่าวจากพี่อาร์'),el('b',reel?'ดู Reel บน Instagram ↗':'อ่านต่อบน Instagram ↗'));
        card.append(media,copy);list.append(card);
      }
      if(list.childElementCount){root.append(heading,list);root.hidden=false}
    }
    paint(manual);
    if(settings.igAuto===true&&lookup){
      try{
        const posts=await latest();
        if(requests.get(root)===token)paint([...manual,...posts]);
      }catch{/* Keep pinned posts visible if Instagram is unavailable. */}
    }
  }
  window.MitoNews={render,permalink,latest};
})();
