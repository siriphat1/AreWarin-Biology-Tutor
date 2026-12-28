(()=>{const $=(s,node=document)=>node.querySelector(s);
const navbar = $('#navbar'), burger = $('#burger'), shelf = $('#shelf');
function menu(open) {
  $('#links').classList.toggle('open', open);
  burger.setAttribute('aria-expanded', open);
  $('use', burger).setAttribute('href', open ? '#close' : '#menu');
  if (!open) library(false);
}
function library(open) {
  $('#submenu').hidden = !open;
  shelf.setAttribute('aria-expanded', open);
}
burger.onclick = () => menu(burger.getAttribute('aria-expanded') !== 'true');
shelf.onclick = () => library($('#submenu').hidden);
document.addEventListener('click', e => {
  if (!navbar.contains(e.target) || e.target.closest('a')) menu(false);
  else if (!e.target.closest('.library')) library(false);
});
document.addEventListener('focusin', e => {
  if (!navbar.contains(e.target)) menu(false);
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (!$('#submenu').hidden) { library(false); shelf.focus(); }
  else if ($('#links').classList.contains('open')) { menu(false); burger.focus(); }
});

window.addEventListener('resize',()=>menu(false));
$('#login').onclick=()=>location.assign('../../register/index.html?view=login');
})();
(()=>{
 const db=window.AreWarinAPI?.sb,login=document.getElementById('login'),rail=document.getElementById('navbar');
 if(!db||!login)return;
 const join=login.nextElementSibling;
 const account=document.createElement('a');
 account.className='nav-member';account.href='../../register/index.html';
 account.innerHTML='<img src="../../student/mito-192.png" alt=""><span><small>ห้องเรียนของฉัน</small><b></b></span>';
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