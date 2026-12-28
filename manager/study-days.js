// One visible row = one weekly period. No implied weekdays.
(()=>{
 const labels=['','จันทร์','อังคาร','พุธ','พฤหัสบดี','ศุกร์','เสาร์','อาทิตย์'];
 const normalize=x=>({weekday:Number(x.weekday??x.day??1)||7,start:String(x.start||x.start_time||'').slice(0,5),end:String(x.end||x.end_time||'').slice(0,5)});
 const describe=rows=>rows.map(normalize).map(s=>labels[s.weekday]+' ('+s.start+'–'+s.end+')').join(', ');
 function create(initial=[]){
  const el=document.createElement('div');
  el.style.cssText='grid-column:1/-1;display:grid;gap:12px;padding:16px;border:1px solid #e6dcfe;background:#f8f6ff;border-radius:18px;color:#473672;min-width:0';
  el.innerHTML='<div style="display:flex;gap:6px;align-items:center;justify-content:space-between;flex-wrap:wrap"><b>วันเรียนประจำสัปดาห์</b><button type="button" data-add-slot class="bp-btn sm">+ เพิ่มวันเรียน</button></div><div data-slot-list style="display:grid;gap:10px"></div><output style="font-size:13px;line-height:1.6" aria-live="polite"></output>';
  const list=el.querySelector('[data-slot-list]'),out=el.querySelector('output');
  const values=()=>Array.from(list.children,row=>({weekday:Number(row.querySelector('select').value),start:row.querySelector('[data-s]').value,end:row.querySelector('[data-e]').value}));
  function getSlots(){
    const rows=values();
    for(const [i,r] of rows.entries()){
      if(!r.weekday||!r.start||!r.end||r.start>=r.end)throw Error('ตรวจเวลาเข้าและออกของช่วงที่ '+(i+1));
      if(rows.slice(0,i).some(x=>x.weekday===r.weekday&&x.start<r.end&&r.start<x.end))throw Error('วัน'+labels[r.weekday]+' มีเวลาเรียนซ้ำหรือทับกัน');
    }
    return rows;
  }
  function refresh(){
    try{
      const rows=getSlots();
      out.style.color='#5434a4';out.textContent=rows.length?'เลือก '+new Set(rows.map(r=>r.weekday)).size+' วัน · '+describe(rows):'ยังไม่ได้เลือกวันเรียน';
    }catch(e){out.style.color='#ab3159';out.textContent=e.message}
  }
  function add(x){
    const row=document.createElement('div');row.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr)) 34px;gap:6px;align-items:center';
    row.innerHTML='<select data-d aria-label="วันเรียน" style="grid-column:1/3;min-width:0"></select><button type="button" data-rm aria-label="ลบวันเรียน" class="bp-btn danger sm">×</button><input aria-label="เวลาเริ่ม" style="min-width:0;width:100%" data-s type="time"><input aria-label="เวลาจบ" style="min-width:0;width:100%" type="time" data-e>';
    const sel=row.querySelector('select');
    labels.forEach((day,i)=>sel.add(new Option(i?'วัน'+day:'เลือกวันเรียน',i)));
    sel.value=String(x.weekday);row.querySelector('[data-s]').value=x.start;row.querySelector('[data-e]').value=x.end;
    row.querySelector('button').onclick=()=>{row.remove();refresh()};
    list.append(row);refresh();return sel;
  }
  list.oninput=list.onchange=refresh;
  el.querySelector('[data-add-slot]').onclick=()=>add({weekday:0,start:'18:00',end:'19:30'}).focus();
  if(Array.isArray(initial))initial.forEach(x=>add(normalize(x)));
  refresh();return {el,getSlots,formatText:()=>describe(getSlots())};
 }
 window.BioStudyDays={create,describe};
})();