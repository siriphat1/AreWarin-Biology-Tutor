(()=>{
 const db=window.AreWarinAPI?.sb,login=document.getElementById('login'),rail=document.getElementById('navbar');
 if(!db||!login)return;
 const join=login.nextElementSibling;
 const account=document.createElement('a');
 account.className='nav-member';account.href='./register/index.html';
 account.innerHTML='<img src="student/mito-192.png" alt=""><span><small>ห้องเรียนของฉัน</small><b></b></span>';
 const update=session=>{
   const person=session?.user,meta=person?.user_metadata||{};
   login.hidden=join.hidden=!!person;
   if(!person){account.remove();return}
   const name=[meta.nickname,meta.card_name,meta.full_name,meta.name].find(s=>typeof s==='string'&&s.trim());
   account.querySelector('b').textContent=name?.trim().split(/\s+/)[0]||'บัญชีของฉัน';
   rail.insertBefore(account,document.getElementById('burger'));
 };
 db.auth.onAuthStateChange((_,session)=>update(session));
 const refresh=()=>db.auth.getSession().then(({data})=>update(data.session)).catch(()=>update(null));
 window.addEventListener('pageshow',refresh);refresh();
})();