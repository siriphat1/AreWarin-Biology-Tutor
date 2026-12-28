(function showPortraits(files){
 const base=document.currentScript.src;
 for(const [slug,filename] of Object.entries(files)){
  const frame=document.querySelector('.ba-'+slug+' .ba-art, .ba-'+slug+' .ba-world');
  if(!frame)continue;
  const img=new Image();
  img.alt=''; // The adjacent heading already identifies the teacher.
  img.className='ba-photo';
  img.onload=()=>{frame.append(img);frame.classList.add('with-photo')};
  img.src=new URL(filename,base).href;
 }
})({});
