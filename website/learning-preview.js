(() => {
  // Enhance the existing controls, keeping course filtering and keyboard interactions.
  function decorateCourses() {
    for (const card of document.querySelectorAll('#catalog .card')) {
      const title = card.querySelector('h3').textContent;
      card.dataset.art = /netsat/i.test(title) ? 'target' : title.includes('สอวน.') ? 'cup' :
        title.includes('เคมี') ? 'atom' : 'microscope';
      const tag = card.querySelector('.tag');
      tag.classList.toggle('other', tag.textContent !== 'พี่อาร์');
    }
  }
  decorateCourses();
  new MutationObserver(decorateCourses).observe(document.querySelector('#catalog'),{childList:true});
  const icons = [
    '<path d="M16 8Q10 4 2 6v20q8-2 14 2 6-4 14-2V6Q22 4 16 8v20"/><path d="m6 12 6 1m-6 5 6 1m8-6 6-1m-6 7 6-1"/>',
    '<path d="m13 8 6 6m4 4-2 6M8 11l5 12m3 2 5-1"/><circle cx="9" cy="7" r="5"/><circle cx="23" cy="15" r="5"/><circle cx="15" cy="25" r="4"/>',
    '<path d="M17 4H7a3 3 0 0 0-3 3v19a3 3 0 0 0 3 3h16a3 3 0 0 0 3-3v-8M9 10h6M9 15h3m3 9 1-6L26 7q2-2 4 0t0 4L20 22Zm9-14 4 4M9 23h2"/>',
    '<path d="M9 4h14v7c0 6-3 9-7 9s-7-3-7-9zM9 7H3q0 10 8 9M23 7h6q0 10-8 9M16 20v5m-7 4v-2q0-2 2-2h10q2 0 2 2v2ZM13 11l2 2 4-4"/>'
  ];
  const tips = ['course','dna','welcome','exam'];
  const info = document.querySelector('#stepInfo');
  const buttons = [...document.querySelectorAll('#steps button')];
  buttons.forEach((button, i) => {
    const span = button.querySelector('span');
    const number = span.textContent;
    const label = button.lastChild.textContent;
    span.innerHTML = '<svg aria-hidden="true" viewBox="0 0 32 32">'+icons[i]+'</svg><b>'+number+'</b>';
    button.setAttribute('aria-controls','stepInfo');
    const update = () => {
      info.style.setProperty('--tip','url("'+new URL('website/assets/'+tips[i]+'.webp',document.baseURI).href+'")');
      info.dataset.stage=i;
      const title=document.createElement('h3');
      title.textContent=['จากเซลล์เล็ก ๆ สู่หัวใจ','ปอดพาออกซิเจนไปไหน?','อ่านโจทย์ให้เห็นจุดสำคัญ','ซ้อมก่อนลงสนามจริง'][i];
      const no=document.createElement('small');no.textContent='STEP 0'+(i+1)+' / 04 · '+label;
      info.prepend(no,title);
    };
    button.addEventListener('click',update);
    if (button.getAttribute('aria-pressed')==='true') update();
  });
  if (!location.hash && location.pathname.endsWith('/preview-learning.html')) location.replace('#courses');
})();
