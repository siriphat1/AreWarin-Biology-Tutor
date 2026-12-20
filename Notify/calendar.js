// Calendar export adapted from Notify-AreWarin student-portal.js
window.BioCalendar=(data,notify)=>{
const courseNameOf=id=>data.courses?.find(c=>c.id===id)?.title||'BioAre';
const validLink=()=>null; // Private classroom URLs stay in the authenticated portal.
function toUtcIcsStamp(iso) {
  return new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function escapeIcs(text) {
  return String(text ?? '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
}

function googleCalendarUrl(s) {
  const course = courseNameOf(s.course_id);
  const meet = validLink(s.meeting_url);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${course}: ${s.topic}`,
    dates: `${toUtcIcsStamp(s.starts_at)}/${toUtcIcsStamp(s.ends_at)}`,
    details: [`BioAre`, `คอร์ส: ${course}`, `หัวข้อ: ${s.topic}`, ...(meet ? [`เข้าห้องเรียน: ${meet}`] : [])].join('\n'),
    ...(meet ? { location: meet } : {}),
    ctz: 'Asia/Bangkok'
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function buildIcs(sessionsList) {
  const stamp = toUtcIcsStamp(new Date().toISOString());
  const events = sessionsList.map((s) => {
    const course = courseNameOf(s.course_id);
    const meet = validLink(s.meeting_url);
    return [
      'BEGIN:VEVENT',
      `UID:awt-${String(s.id).replace(/[^a-zA-Z0-9-]/g,'')}@bioare.online`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${toUtcIcsStamp(s.starts_at)}`,
      `DTEND:${toUtcIcsStamp(s.ends_at)}`,
      `SUMMARY:${escapeIcs(`${course}: ${s.topic}`)}`,
      `DESCRIPTION:${escapeIcs(`BioAre\n${course} · ${s.topic}${meet ? '\n' + meet : ''}`)}`,
      ...(meet ? [`LOCATION:${escapeIcs(meet)}`, `URL:${meet}`] : []),
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'DESCRIPTION:อีก 1 ชั่วโมงจะเริ่มเรียน BioAre',
      'TRIGGER:-PT60M',
      'END:VALARM',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'DESCRIPTION:อีก 15 นาทีจะเริ่มเรียน',
      'TRIGGER:-PT15M',
      'END:VALARM',
      'END:VEVENT'
    ].join('\r\n');
  });

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//BioAre//Student Schedule//TH',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:BioAre Schedule',
    'X-WR-TIMEZONE:Asia/Bangkok',
    ...events,
    'END:VCALENDAR'
  ].join('\r\n');
}

function downloadIcs(list, filename) {
  if (!list.length) return notify('ไม่มีคลาสที่กำหนดไว้สำหรับส่งออก', true);
  const blob = new Blob([buildIcs(list)], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  notify(`ดาวน์โหลดปฏิทินแล้ว (${list.length} คลาส) เปิดไฟล์เพื่อเพิ่มลงมือถือได้เลย`);
}


return {googleCalendarUrl,downloadIcs};
};