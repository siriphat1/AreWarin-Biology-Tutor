(()=>{
 const db=window.AreWarinAPI?.sb,login=document.getElementById('login'),rail=document.getElementById('navbar');
 if(!db||!login)return;
 const join=login.nextElementSibling;
 const account=document.createElement('a');
 account.className='nav-member';account.href='./register/index.html';
 const fallback='student/mito-192.png';
 account.innerHTML='<img class="nav-member-avatar" src="'+fallback+'" alt="" referrerpolicy="no-referrer"><span class="nav-member-label"><small>ห้องเรียนของ</small><b></b></span>';
 const avatarImg=account.querySelector('img');
 avatarImg.onerror=()=>{avatarImg.onerror=null;avatarImg.src=fallback;avatarImg.classList.remove('has-photo')};

 function resolveAvatar(raw){
  const s=String(raw||'').trim();
  if(!/^https:\/\//i.test(s))return '';
  try{
   const u=new URL(s);
   if(u.hostname.toLowerCase()==='drive.google.com'){
    const m=u.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    const id=(m&&m[1])||u.searchParams.get('id')||'';
    if(id)return 'https://drive.google.com/thumbnail?id='+encodeURIComponent(id)+'&sz=w400';
   }
  }catch{}
  return s;
 }

 const update=session=>{
  const person=session?.user,meta=person?.user_metadata||{};
  login.hidden=join.hidden=!!person;
  if(!person){account.remove();return}
  const rawName=[meta.nickname,meta.card_name,meta.full_name,meta.name].find(s=>typeof s==='string'&&s.trim());
  const shortName=rawName?.trim().split(/\s+/)[0]||'ฉัน';
  account.querySelector('small').textContent='ห้องเรียนของ';
  account.querySelector('b').textContent=shortName;
  account.setAttribute('aria-label','ห้องเรียนของ '+shortName);
  let storedAv='';
  try{if(person.id)storedAv=localStorage.getItem('bioare_avatar30_'+person.id)||''}catch{}
  const src=resolveAvatar(meta.avatar_url||meta.picture||meta.photo_url||storedAv);
  if(src){
   avatarImg.classList.add('has-photo');
   avatarImg.src=src;
  }else{
   avatarImg.classList.remove('has-photo');
   avatarImg.src=fallback;
  }
  rail.insertBefore(account,document.getElementById('burger'));
 };
 db.auth.onAuthStateChange((_,session)=>update(session));
 const refresh=async()=>{
  try{
   const {data}=await db.auth.getSession();
   update(data.session);
   if(data?.session&&typeof db.auth.getUser==='function'){
    const u=await db.auth.getUser();
    if(u?.data?.user)update({...data.session,user:u.data.user});
   }
  }catch{update(null)}
 };
 window.addEventListener('pageshow',refresh);refresh();
})();
