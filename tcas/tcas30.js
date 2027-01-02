/* ============================================================================
   BioAre TCAS Calculator v30.105
   - 3 Modes: 10-Rank Admission Simulator, Single-Faculty Deep Dive, NETSAT KKU
   - 45+ Programs across all 14 Major Thai Universities + 8 NETSAT KKU Programs
   - Exact กสพท 30:70 Formula + Real 30% Minimum Cutoff Validator
   - 3-Year Historical Score Trend SVG Chart + Table (TCAS66–TCAS68)
   - Interactive What-If Score Sliders, Auto-Sort Strategy & น้อง Mito AI Coach
   ============================================================================ */
(() => {
  'use strict';

  const esc = (v) =>
    String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const app = document.getElementById('tcApp');
  const STORAGE_KEY = 'bioare_tcas_calc_v30105';
  const apiBase = () =>
    String(window.BIOARE_EXAM_API || window.BIOARE_CONFIG?.EXAM_API_URL || 'https://bioare-exam-api.arewarin-biology.workers.dev').replace(/\/+$/, '');

  // Standard กสพท 30:70 Weights (sum = 100%)
  const GSPT_W = {
    tpat1: 30,
    a_math1: 14,
    a_eng: 14,
    a_bio: 9.34,
    a_phys: 9.33,
    a_chem: 9.33,
    a_thai: 7,
    a_soc: 7
  };

  // All 19 TCAS Round 3 Input Fields + 7 NETSAT Input Fields
  const SCORE_GROUPS = [
    {
      id: 'gpax',
      title: '🎓 เกรดเฉลี่ยสะสม (GPAX)',
      fields: [{ key: 'gpax', code: 'GPAX', label: 'เกรดเฉลี่ยสะสม (6 ภาคเรียน)', max: 4, step: 0.01 }]
    },
    {
      id: 'tgat',
      title: '🧠 กลุ่มความถนัดทั่วไป (TGAT)',
      helper: 'หากกรอก TGAT1–3 ครบ ระบบมีปุ่มคำนวณเฉลี่ยเป็น TGAT รวมให้อัตโนมัติ',
      fields: [
        { key: 'tgat', code: 'TGAT', label: 'ความถนัดทั่วไป (TGAT รวม)', max: 100 },
        { key: 'tgat1', code: 'TGAT1', label: 'การสื่อสารภาษาอังกฤษ', max: 100 },
        { key: 'tgat2', code: 'TGAT2', label: 'การคิดอย่างมีเหตุผล', max: 100 },
        { key: 'tgat3', code: 'TGAT3', label: 'สมรรถนะการทำงาน', max: 100 }
      ]
    },
    {
      id: 'tpat',
      title: '🎯 กลุ่มความถนัดวิชาชีพ (TPAT)',
      helper: 'TPAT1 กสพท กรอกเป็นคะแนนเต็ม 100 (หรือถ้ากรอกเต็ม 300 เช่น 210 จะมีปุ่มแปลงเป็น /100 ให้ทันที)',
      fields: [
        { key: 'tpat1', code: 'TPAT1', label: 'วิชาเฉพาะ กสพท (เต็ม 100 หรือ 300)', max: 300 },
        { key: 'tpat2', code: 'TPAT2', label: 'ความถนัดศิลปกรรมศาสตร์', max: 100 },
        { key: 'tpat3', code: 'TPAT3', label: 'วิทยาศาสตร์ เทคโนโลยี และวิศวกรรมศาสตร์', max: 100 },
        { key: 'tpat4', code: 'TPAT4', label: 'ความถนัดสถาปัตยกรรมศาสตร์', max: 100 },
        { key: 'tpat5', code: 'TPAT5', label: 'ความถนัดครุศาสตร์-ศึกษาศาสตร์', max: 100 }
      ]
    },
    {
      id: 'alevel',
      title: '📚 กลุ่มสาระวิชาการ (A-Level)',
      fields: [
        { key: 'a_math1', code: 'A-Level 61', label: 'คณิตศาสตร์ประยุกต์ 1 (พื้นฐาน+เพิ่มเติม)', max: 100 },
        { key: 'a_math2', code: 'A-Level 62', label: 'คณิตศาสตร์ประยุกต์ 2 (พื้นฐาน)', max: 100 },
        { key: 'a_sci', code: 'A-Level 63', label: 'วิทยาศาสตร์ประยุกต์', max: 100 },
        { key: 'a_phys', code: 'A-Level 64', label: 'ฟิสิกส์', max: 100 },
        { key: 'a_chem', code: 'A-Level 65', label: 'เคมี', max: 100 },
        { key: 'a_bio', code: 'A-Level 66', label: 'ชีววิทยา', max: 100 },
        { key: 'a_soc', code: 'A-Level 70', label: 'สังคมศึกษา', max: 100 },
        { key: 'a_thai', code: 'A-Level 81', label: 'ภาษาไทย', max: 100 },
        { key: 'a_eng', code: 'A-Level 82', label: 'ภาษาอังกฤษ', max: 100 }
      ]
    }
  ];

  const NETSAT_GROUPS = [
    {
      id: 'ns1',
      title: '⚡ NETSAT I · ความฉลาดรู้ทั่วไป (คะแนนเต็ม 100/วิชา)',
      fields: [
        { key: 'ns_thai', code: 'NS101', label: 'ความฉลาดรู้ด้านภาษาไทย', max: 100 },
        { key: 'ns_eng', code: 'NS102', label: 'ความฉลาดรู้ด้านภาษาอังกฤษ', max: 100 },
        { key: 'ns_math', code: 'NS103', label: 'ความฉลาดรู้ด้านคณิตศาสตร์', max: 100 }
      ]
    },
    {
      id: 'ns2',
      title: '🔬 NETSAT II · ความฉลาดรู้เฉพาะด้าน (คะแนนเต็ม 100/วิชา)',
      fields: [
        { key: 'ns_sci', code: 'NS201', label: 'วิทยาศาสตร์และเทคโนโลยี', max: 100 },
        { key: 'ns_chem', code: 'NS202', label: 'เคมี (NETSAT)', max: 100 },
        { key: 'ns_bio', code: 'NS203', label: 'ชีววิทยา (NETSAT)', max: 100 },
        { key: 'ns_phys', code: 'NS204', label: 'ฟิสิกส์ (NETSAT)', max: 100 }
      ]
    }
  ];

  const FIELD_META = {};
  [...SCORE_GROUPS, ...NETSAT_GROUPS].forEach((g) => g.fields.forEach((f) => (FIELD_META[f.key] = f)));

  const UNIVERSITIES = [
    'จุฬาลงกรณ์มหาวิทยาลัย',
    'มหาวิทยาลัยมหิดล',
    'มหาวิทยาลัยขอนแก่น',
    'มหาวิทยาลัยเชียงใหม่',
    'มหาวิทยาลัยธรรมศาสตร์',
    'มหาวิทยาลัยเกษตรศาสตร์',
    'มหาวิทยาลัยศรีนครินทรวิโรฒ',
    'สจล. (ลาดกระบัง)',
    'มจธ. (บางมด)',
    'มจพ. (พระนครเหนือ)',
    'มหาวิทยาลัยสงขลานครินทร์',
    'มหาวิทยาลัยนเรศวร',
    'มหาวิทยาลัยศิลปากร',
    'มหาวิทยาลัยมหาสารคาม'
  ];

  const CATEGORIES = [
    { key: '', label: '✨ ทั้งหมด' },
    { key: 'health', label: '🩺 แพทย์ · ทันตะ · เภสัช · สัตวแพทย์' },
    { key: 'eng', label: '⚙️ วิศวกรรมศาสตร์' },
    { key: 'sci', label: '🧬 วิทย์ · คอมฯ · AI' },
    { key: 'nurse', label: '💊 พยาบาล · สหเวชฯ' },
    { key: 'social', label: '⚖️ บัญชี · บริหาร · นิติ · อักษร' }
  ];

  // 45+ Curated Round 3 Admission Programs across all 14 Major Universities
  const ADMISSION_PROGRAMS = [
    // --- กสพท แพทยศาสตร์ ---
    { id: 'cu_med', uni: 'จุฬาลงกรณ์มหาวิทยาลัย', faculty: 'คณะแพทยศาสตร์', program: 'แพทยศาสตรบัณฑิต (กสพท)', cat: 'health', gspt: true, seats: 176, weights: GSPT_W, history: [{ year: '2568 (TCAS68)', max: 83.42, min: 70.18, mean: 74.12 }, { year: '2567 (TCAS67)', max: 82.15, min: 69.45, mean: 73.20 }, { year: '2566 (TCAS66)', max: 81.60, min: 68.72, mean: 72.55 }] },
    { id: 'mu_siriraj', uni: 'มหาวิทยาลัยมหิดล', faculty: 'คณะแพทยศาสตร์ศิริราชพยาบาล', program: 'แพทยศาสตรบัณฑิต (กสพท)', cat: 'health', gspt: true, seats: 192, weights: GSPT_W, history: [{ year: '2568 (TCAS68)', max: 79.85, min: 66.84, mean: 70.25 }, { year: '2567 (TCAS67)', max: 78.90, min: 66.12, mean: 69.48 }, { year: '2566 (TCAS66)', max: 77.65, min: 65.40, mean: 68.70 }] },
    { id: 'mu_rama', uni: 'มหาวิทยาลัยมหิดล', faculty: 'คณะแพทยศาสตร์โรงพยาบาลรามาธิบดี', program: 'แพทยศาสตรบัณฑิต (กสพท)', cat: 'health', gspt: true, seats: 84, weights: GSPT_W, history: [{ year: '2568 (TCAS68)', max: 78.60, min: 65.92, mean: 69.10 }, { year: '2567 (TCAS67)', max: 77.45, min: 65.20, mean: 68.35 }, { year: '2566 (TCAS66)', max: 76.80, min: 64.58, mean: 67.62 }] },
    { id: 'kku_med', uni: 'มหาวิทยาลัยขอนแก่น', faculty: 'คณะแพทยศาสตร์', program: 'แพทยศาสตรบัณฑิต (กสพท)', cat: 'health', gspt: true, seats: 20, weights: GSPT_W, history: [{ year: '2568 (TCAS68)', max: 72.40, min: 63.15, mean: 65.80 }, { year: '2567 (TCAS67)', max: 71.85, min: 62.60, mean: 65.10 }, { year: '2566 (TCAS66)', max: 71.10, min: 62.05, mean: 64.45 }] },
    { id: 'cmu_med', uni: 'มหาวิทยาลัยเชียงใหม่', faculty: 'คณะแพทยศาสตร์', program: 'แพทยศาสตรบัณฑิต (กสพท)', cat: 'health', gspt: true, seats: 55, weights: GSPT_W, history: [{ year: '2568 (TCAS68)', max: 73.25, min: 63.48, mean: 66.15 }, { year: '2567 (TCAS67)', max: 72.40, min: 62.88, mean: 65.42 }, { year: '2566 (TCAS66)', max: 71.90, min: 62.10, mean: 64.80 }] },
    { id: 'tu_med', uni: 'มหาวิทยาลัยธรรมศาสตร์', faculty: 'คณะแพทยศาสตร์', program: 'แพทยศาสตรบัณฑิต (กสพท)', cat: 'health', gspt: true, seats: 65, weights: GSPT_W, history: [{ year: '2568 (TCAS68)', max: 71.95, min: 62.74, mean: 65.20 }, { year: '2567 (TCAS67)', max: 71.20, min: 62.18, mean: 64.55 }, { year: '2566 (TCAS66)', max: 70.60, min: 61.55, mean: 63.92 }] },
    { id: 'swu_med', uni: 'มหาวิทยาลัยศรีนครินทรวิโรฒ', faculty: 'คณะแพทยศาสตร์', program: 'แพทยศาสตรบัณฑิต (กสพท)', cat: 'health', gspt: true, seats: 105, weights: GSPT_W, history: [{ year: '2568 (TCAS68)', max: 70.80, min: 61.82, mean: 64.15 }, { year: '2567 (TCAS67)', max: 70.10, min: 61.25, mean: 63.50 }, { year: '2566 (TCAS66)', max: 69.40, min: 60.70, mean: 62.95 }] },
    { id: 'psu_med', uni: 'มหาวิทยาลัยสงขลานครินทร์', faculty: 'คณะแพทยศาสตร์', program: 'แพทยศาสตรบัณฑิต (กสพท)', cat: 'health', gspt: true, seats: 40, weights: GSPT_W, history: [{ year: '2568 (TCAS68)', max: 70.15, min: 61.35, mean: 63.80 }, { year: '2567 (TCAS67)', max: 69.40, min: 60.82, mean: 63.10 }, { year: '2566 (TCAS66)', max: 68.75, min: 60.15, mean: 62.40 }] },
    { id: 'nu_med', uni: 'มหาวิทยาลัยนเรศวร', faculty: 'คณะแพทยศาสตร์', program: 'แพทยศาสตรบัณฑิต (กสพท)', cat: 'health', gspt: true, seats: 30, weights: GSPT_W, history: [{ year: '2568 (TCAS68)', max: 68.90, min: 60.65, mean: 62.95 }, { year: '2567 (TCAS67)', max: 68.10, min: 60.12, mean: 62.20 }, { year: '2566 (TCAS66)', max: 67.50, min: 59.58, mean: 61.65 }] },
    { id: 'msu_med', uni: 'มหาวิทยาลัยมหาสารคาม', faculty: 'คณะแพทยศาสตร์', program: 'แพทยศาสตรบัณฑิต (กสพท)', cat: 'health', gspt: true, seats: 16, weights: GSPT_W, history: [{ year: '2568 (TCAS68)', max: 67.85, min: 60.10, mean: 62.40 }, { year: '2567 (TCAS67)', max: 67.20, min: 59.64, mean: 61.85 }, { year: '2566 (TCAS66)', max: 66.65, min: 59.08, mean: 61.20 }] },

    // --- กสพท ทันตแพทยศาสตร์ ---
    { id: 'cu_dent', uni: 'จุฬาลงกรณ์มหาวิทยาลัย', faculty: 'คณะทันตแพทยศาสตร์', program: 'ทันตแพทยศาสตรบัณฑิต (กสพท)', cat: 'health', gspt: true, seats: 60, weights: GSPT_W, history: [{ year: '2568 (TCAS68)', max: 73.60, min: 64.28, mean: 67.10 }, { year: '2567 (TCAS67)', max: 72.90, min: 63.75, mean: 66.40 }, { year: '2566 (TCAS66)', max: 72.10, min: 63.10, mean: 65.85 }] },
    { id: 'mu_dent', uni: 'มหาวิทยาลัยมหิดล', faculty: 'คณะทันตแพทยศาสตร์', program: 'ทันตแพทยศาสตรบัณฑิต (กสพท)', cat: 'health', gspt: true, seats: 70, weights: GSPT_W, history: [{ year: '2568 (TCAS68)', max: 71.40, min: 61.95, mean: 64.60 }, { year: '2567 (TCAS67)', max: 70.85, min: 61.40, mean: 63.95 }, { year: '2566 (TCAS66)', max: 70.10, min: 60.85, mean: 63.30 }] },
    { id: 'kku_dent', uni: 'มหาวิทยาลัยขอนแก่น', faculty: 'คณะทันตแพทยศาสตร์', program: 'ทันตแพทยศาสตรบัณฑิต (กสพท)', cat: 'health', gspt: true, seats: 15, weights: GSPT_W, history: [{ year: '2568 (TCAS68)', max: 67.90, min: 60.15, mean: 62.60 }, { year: '2567 (TCAS67)', max: 67.15, min: 59.65, mean: 61.95 }, { year: '2566 (TCAS66)', max: 66.40, min: 59.05, mean: 61.30 }] },
    { id: 'cmu_dent', uni: 'มหาวิทยาลัยเชียงใหม่', faculty: 'คณะทันตแพทยศาสตร์', program: 'ทันตแพทยศาสตรบัณฑิต (กสพท)', cat: 'health', gspt: true, seats: 25, weights: GSPT_W, history: [{ year: '2568 (TCAS68)', max: 68.25, min: 60.40, mean: 62.95 }, { year: '2567 (TCAS67)', max: 67.60, min: 59.85, mean: 62.25 }, { year: '2566 (TCAS66)', max: 66.95, min: 59.22, mean: 61.60 }] },
    { id: 'tu_dent', uni: 'มหาวิทยาลัยธรรมศาสตร์', faculty: 'คณะทันตแพทยศาสตร์', program: 'ทันตแพทยศาสตรบัณฑิต (กสพท)', cat: 'health', gspt: true, seats: 30, weights: GSPT_W, history: [{ year: '2568 (TCAS68)', max: 67.50, min: 59.82, mean: 62.10 }, { year: '2567 (TCAS67)', max: 66.80, min: 59.20, mean: 61.50 }, { year: '2566 (TCAS66)', max: 66.15, min: 58.65, mean: 60.90 }] },
    { id: 'swu_dent', uni: 'มหาวิทยาลัยศรีนครินทรวิโรฒ', faculty: 'คณะทันตแพทยศาสตร์', program: 'ทันตแพทยศาสตรบัณฑิต (กสพท)', cat: 'health', gspt: true, seats: 35, weights: GSPT_W, history: [{ year: '2568 (TCAS68)', max: 66.80, min: 59.35, mean: 61.75 }, { year: '2567 (TCAS67)', max: 66.10, min: 58.80, mean: 61.10 }, { year: '2566 (TCAS66)', max: 65.45, min: 58.20, mean: 60.50 }] },

    // --- กสพท เภสัชศาสตร์ & สัตวแพทยศาสตร์ ---
    { id: 'cu_pharm', uni: 'จุฬาลงกรณ์มหาวิทยาลัย', faculty: 'คณะเภสัชศาสตร์', program: 'เภสัชศาสตรบัณฑิต การบริบาลทางเภสัชกรรม (กสพท)', cat: 'health', gspt: true, seats: 75, weights: GSPT_W, history: [{ year: '2568 (TCAS68)', max: 66.40, min: 56.85, mean: 59.60 }, { year: '2567 (TCAS67)', max: 65.80, min: 56.25, mean: 58.95 }, { year: '2566 (TCAS66)', max: 65.10, min: 55.60, mean: 58.30 }] },
    { id: 'mu_pharm', uni: 'มหาวิทยาลัยมหิดล', faculty: 'คณะเภสัชศาสตร์', program: 'เภสัชศาสตรบัณฑิต (กสพท)', cat: 'health', gspt: true, seats: 90, weights: GSPT_W, history: [{ year: '2568 (TCAS68)', max: 64.95, min: 55.42, mean: 58.20 }, { year: '2567 (TCAS67)', max: 64.20, min: 54.80, mean: 57.55 }, { year: '2566 (TCAS66)', max: 63.50, min: 54.15, mean: 56.90 }] },
    { id: 'kku_pharm', uni: 'มหาวิทยาลัยขอนแก่น', faculty: 'คณะเภสัชศาสตร์', program: 'เภสัชศาสตรบัณฑิต (กสพท)', cat: 'health', gspt: true, seats: 20, weights: GSPT_W, history: [{ year: '2568 (TCAS68)', max: 61.20, min: 53.65, mean: 56.10 }, { year: '2567 (TCAS67)', max: 60.50, min: 53.10, mean: 55.45 }, { year: '2566 (TCAS66)', max: 59.85, min: 52.50, mean: 54.85 }] },
    { id: 'cmu_pharm', uni: 'มหาวิทยาลัยเชียงใหม่', faculty: 'คณะเภสัชศาสตร์', program: 'เภสัชศาสตรบัณฑิต (กสพท)', cat: 'health', gspt: true, seats: 40, weights: GSPT_W, history: [{ year: '2568 (TCAS68)', max: 62.10, min: 54.08, mean: 56.60 }, { year: '2567 (TCAS67)', max: 61.45, min: 53.50, mean: 55.90 }, { year: '2566 (TCAS66)', max: 60.80, min: 52.92, mean: 55.25 }] },
    { id: 'su_pharm', uni: 'มหาวิทยาลัยศิลปากร', faculty: 'คณะเภสัชศาสตร์', program: 'เภสัชศาสตรบัณฑิต (กสพท)', cat: 'health', gspt: true, seats: 60, weights: GSPT_W, history: [{ year: '2568 (TCAS68)', max: 61.60, min: 53.40, mean: 55.95 }, { year: '2567 (TCAS67)', max: 60.90, min: 52.85, mean: 55.30 }, { year: '2566 (TCAS66)', max: 60.20, min: 52.20, mean: 54.65 }] },
    { id: 'swu_pharm', uni: 'มหาวิทยาลัยศรีนครินทรวิโรฒ', faculty: 'คณะเภสัชศาสตร์', program: 'เภสัชศาสตรบัณฑิต (กสพท)', cat: 'health', gspt: true, seats: 45, weights: GSPT_W, history: [{ year: '2568 (TCAS68)', max: 60.45, min: 52.80, mean: 55.20 }, { year: '2567 (TCAS67)', max: 59.80, min: 52.25, mean: 54.60 }, { year: '2566 (TCAS66)', max: 59.10, min: 51.65, mean: 54.00 }] },
    { id: 'psu_pharm', uni: 'มหาวิทยาลัยสงขลานครินทร์', faculty: 'คณะเภสัชศาสตร์', program: 'เภสัชศาสตรบัณฑิต (กสพท)', cat: 'health', gspt: true, seats: 35, weights: GSPT_W, history: [{ year: '2568 (TCAS68)', max: 59.90, min: 52.15, mean: 54.70 }, { year: '2567 (TCAS67)', max: 59.25, min: 51.60, mean: 54.10 }, { year: '2566 (TCAS66)', max: 58.60, min: 51.05, mean: 53.50 }] },
    { id: 'nu_pharm', uni: 'มหาวิทยาลัยนเรศวร', faculty: 'คณะเภสัชศาสตร์', program: 'เภสัชศาสตรบัณฑิต (กสพท)', cat: 'health', gspt: true, seats: 30, weights: GSPT_W, history: [{ year: '2568 (TCAS68)', max: 59.20, min: 51.68, mean: 54.15 }, { year: '2567 (TCAS67)', max: 58.60, min: 51.10, mean: 53.55 }, { year: '2566 (TCAS66)', max: 58.00, min: 50.55, mean: 52.95 }] },
    { id: 'msu_pharm', uni: 'มหาวิทยาลัยมหาสารคาม', faculty: 'คณะเภสัชศาสตร์', program: 'เภสัชศาสตรบัณฑิต (กสพท)', cat: 'health', gspt: true, seats: 25, weights: GSPT_W, history: [{ year: '2568 (TCAS68)', max: 58.60, min: 51.20, mean: 53.70 }, { year: '2567 (TCAS67)', max: 57.95, min: 50.65, mean: 53.10 }, { year: '2566 (TCAS66)', max: 57.30, min: 50.10, mean: 52.50 }] },
    { id: 'cu_vet', uni: 'จุฬาลงกรณ์มหาวิทยาลัย', faculty: 'คณะสัตวแพทยศาสตร์', program: 'สัตวแพทยศาสตรบัณฑิต (กสพท)', cat: 'health', gspt: true, seats: 70, weights: GSPT_W, history: [{ year: '2568 (TCAS68)', max: 64.10, min: 55.12, mean: 57.85 }, { year: '2567 (TCAS67)', max: 63.45, min: 54.55, mean: 57.20 }, { year: '2566 (TCAS66)', max: 62.80, min: 53.95, mean: 56.60 }] },
    { id: 'ku_vet', uni: 'มหาวิทยาลัยเกษตรศาสตร์', faculty: 'คณะสัตวแพทยศาสตร์', program: 'สัตวแพทยศาสตรบัณฑิต (กสพท)', cat: 'health', gspt: true, seats: 65, weights: GSPT_W, history: [{ year: '2568 (TCAS68)', max: 61.90, min: 53.80, mean: 56.25 }, { year: '2567 (TCAS67)', max: 61.20, min: 53.25, mean: 55.60 }, { year: '2566 (TCAS66)', max: 60.50, min: 52.65, mean: 55.00 }] },
    { id: 'mu_vet', uni: 'มหาวิทยาลัยมหิดล', faculty: 'คณะสัตวแพทยศาสตร์', program: 'สัตวแพทยศาสตรบัณฑิต (กสพท)', cat: 'health', gspt: true, seats: 40, weights: GSPT_W, history: [{ year: '2568 (TCAS68)', max: 61.40, min: 53.25, mean: 55.80 }, { year: '2567 (TCAS67)', max: 60.75, min: 52.70, mean: 55.15 }, { year: '2566 (TCAS66)', max: 60.10, min: 52.10, mean: 54.55 }] },
    { id: 'kku_vet', uni: 'มหาวิทยาลัยขอนแก่น', faculty: 'คณะสัตวแพทยศาสตร์', program: 'สัตวแพทยศาสตรบัณฑิต (กสพท)', cat: 'health', gspt: true, seats: 25, weights: GSPT_W, history: [{ year: '2568 (TCAS68)', max: 59.10, min: 51.40, mean: 53.90 }, { year: '2567 (TCAS67)', max: 58.45, min: 50.85, mean: 53.30 }, { year: '2566 (TCAS66)', max: 57.80, min: 50.25, mean: 52.70 }] },

    // --- วิศวกรรมศาสตร์ ---
    { id: 'cu_eng', uni: 'จุฬาลงกรณ์มหาวิทยาลัย', faculty: 'คณะวิศวกรรมศาสตร์', program: 'วิศวกรรมศาสตร์ (สาขารวม)', cat: 'eng', seats: 120, weights: { tgat: 20, tpat3: 30, a_math1: 20, a_phys: 15, a_chem: 15 }, history: [{ year: '2568 (TCAS68)', max: 82.50, min: 64.85, mean: 69.20 }, { year: '2567 (TCAS67)', max: 81.20, min: 63.90, mean: 68.10 }, { year: '2566 (TCAS66)', max: 80.10, min: 62.75, mean: 67.20 }] },
    { id: 'ku_eng', uni: 'มหาวิทยาลัยเกษตรศาสตร์', faculty: 'คณะวิศวกรรมศาสตร์ (บางเขน)', program: 'วิศวกรรมศาสตร์ (รวม / คอมพิวเตอร์)', cat: 'eng', seats: 150, weights: { tgat: 20, tpat3: 30, a_math1: 25, a_phys: 25 }, history: [{ year: '2568 (TCAS68)', max: 74.20, min: 56.40, mean: 61.15 }, { year: '2567 (TCAS67)', max: 73.10, min: 55.60, mean: 60.20 }, { year: '2566 (TCAS66)', max: 71.90, min: 54.50, mean: 59.30 }] },
    { id: 'kmitl_ce', uni: 'สจล. (ลาดกระบัง)', faculty: 'คณะวิศวกรรมศาสตร์', program: 'วิศวกรรมคอมพิวเตอร์', cat: 'eng', seats: 60, weights: { tgat: 20, tpat3: 30, a_math1: 25, a_phys: 25 }, history: [{ year: '2568 (TCAS68)', max: 76.80, min: 60.25, mean: 64.40 }, { year: '2567 (TCAS67)', max: 75.50, min: 59.10, mean: 63.20 }, { year: '2566 (TCAS66)', max: 74.10, min: 58.05, mean: 62.10 }] },
    { id: 'kmutt_ce', uni: 'มจธ. (บางมด)', faculty: 'คณะวิศวกรรมศาสตร์', program: 'วิศวกรรมคอมพิวเตอร์', cat: 'eng', seats: 55, weights: { tgat: 20, tpat3: 30, a_math1: 25, a_phys: 25 }, history: [{ year: '2568 (TCAS68)', max: 75.40, min: 58.90, mean: 63.10 }, { year: '2567 (TCAS67)', max: 74.20, min: 57.85, mean: 61.95 }, { year: '2566 (TCAS66)', max: 73.00, min: 56.80, mean: 60.90 }] },
    { id: 'kmutnb_me', uni: 'มจพ. (พระนครเหนือ)', faculty: 'คณะวิศวกรรมศาสตร์', program: 'วิศวกรรมเครื่องกล', cat: 'eng', seats: 70, weights: { tgat: 20, tpat3: 30, a_math1: 25, a_phys: 25 }, history: [{ year: '2568 (TCAS68)', max: 66.80, min: 48.95, mean: 53.60 }, { year: '2567 (TCAS67)', max: 65.50, min: 47.90, mean: 52.45 }, { year: '2566 (TCAS66)', max: 64.20, min: 46.80, mean: 51.40 }] },
    { id: 'kku_ce', uni: 'มหาวิทยาลัยขอนแก่น', faculty: 'คณะวิศวกรรมศาสตร์', program: 'วิศวกรรมคอมพิวเตอร์', cat: 'eng', seats: 35, weights: { tgat: 20, tpat3: 30, a_math1: 25, a_phys: 25 }, history: [{ year: '2568 (TCAS68)', max: 71.20, min: 54.80, mean: 59.10 }, { year: '2567 (TCAS67)', max: 70.10, min: 53.90, mean: 58.15 }, { year: '2566 (TCAS66)', max: 68.90, min: 52.85, mean: 57.10 }] },
    { id: 'kku_che', uni: 'มหาวิทยาลัยขอนแก่น', faculty: 'คณะวิศวกรรมศาสตร์', program: 'วิศวกรรมเคมี', cat: 'eng', seats: 30, weights: { tgat: 20, tpat3: 30, a_math1: 20, a_phys: 15, a_chem: 15 }, history: [{ year: '2568 (TCAS68)', max: 65.40, min: 49.60, mean: 54.20 }, { year: '2567 (TCAS67)', max: 64.30, min: 48.75, mean: 53.25 }, { year: '2566 (TCAS66)', max: 63.10, min: 47.80, mean: 52.30 }] },
    { id: 'cmu_ce', uni: 'มหาวิทยาลัยเชียงใหม่', faculty: 'คณะวิศวกรรมศาสตร์', program: 'วิศวกรรมคอมพิวเตอร์', cat: 'eng', seats: 40, weights: { tgat: 20, tpat3: 30, a_math1: 25, a_phys: 25 }, history: [{ year: '2568 (TCAS68)', max: 72.10, min: 55.60, mean: 59.85 }, { year: '2567 (TCAS67)', max: 71.00, min: 54.70, mean: 58.90 }, { year: '2566 (TCAS66)', max: 69.80, min: 53.65, mean: 57.85 }] },

    // --- วิทยาศาสตร์ & คอมพิวเตอร์ ---
    { id: 'cu_cs', uni: 'จุฬาลงกรณ์มหาวิทยาลัย', faculty: 'คณะวิทยาศาสตร์', program: 'วิทยาการคอมพิวเตอร์', cat: 'sci', seats: 50, weights: { tgat: 20, tpat3: 20, a_math1: 35, a_eng: 25 }, history: [{ year: '2568 (TCAS68)', max: 80.40, min: 65.10, mean: 69.50 }, { year: '2567 (TCAS67)', max: 79.10, min: 63.95, mean: 68.30 }, { year: '2566 (TCAS66)', max: 77.80, min: 62.80, mean: 67.10 }] },
    { id: 'cu_chem', uni: 'จุฬาลงกรณ์มหาวิทยาลัย', faculty: 'คณะวิทยาศาสตร์', program: 'สาขาวิชาเคมี', cat: 'sci', seats: 55, weights: { tgat: 20, tpat3: 20, a_math1: 20, a_chem: 40 }, history: [{ year: '2568 (TCAS68)', max: 74.60, min: 56.20, mean: 61.10 }, { year: '2567 (TCAS67)', max: 73.40, min: 55.15, mean: 60.05 }, { year: '2566 (TCAS66)', max: 72.20, min: 54.10, mean: 59.00 }] },
    { id: 'kku_cs', uni: 'มหาวิทยาลัยขอนแก่น', faculty: 'วิทยาลัยการคอมพิวเตอร์', program: 'วิทยาการคอมพิวเตอร์', cat: 'sci', seats: 45, weights: { tgat: 25, tpat3: 25, a_math1: 25, a_eng: 25 }, history: [{ year: '2568 (TCAS68)', max: 69.80, min: 52.40, mean: 57.15 }, { year: '2567 (TCAS67)', max: 68.50, min: 51.30, mean: 56.10 }, { year: '2566 (TCAS66)', max: 67.30, min: 50.20, mean: 55.05 }] },
    { id: 'kku_ai', uni: 'มหาวิทยาลัยขอนแก่น', faculty: 'วิทยาลัยการคอมพิวเตอร์', program: 'ปัญญาประดิษฐ์ (AI)', cat: 'sci', seats: 30, weights: { tgat: 25, tpat3: 25, a_math1: 30, a_eng: 20 }, history: [{ year: '2568 (TCAS68)', max: 70.60, min: 53.85, mean: 58.30 }, { year: '2567 (TCAS67)', max: 69.40, min: 52.75, mean: 57.20 }, { year: '2566 (TCAS66)', max: 68.10, min: 51.60, mean: 56.10 }] },
    { id: 'kku_chem', uni: 'มหาวิทยาลัยขอนแก่น', faculty: 'คณะวิทยาศาสตร์', program: 'สาขาวิชาเคมี', cat: 'sci', seats: 40, weights: { tgat: 25, tpat3: 25, a_math1: 20, a_chem: 30 }, history: [{ year: '2568 (TCAS68)', max: 66.20, min: 45.80, mean: 51.40 }, { year: '2567 (TCAS67)', max: 65.10, min: 44.90, mean: 50.35 }, { year: '2566 (TCAS66)', max: 63.90, min: 43.95, mean: 49.40 }] },
    { id: 'ku_cs', uni: 'มหาวิทยาลัยเกษตรศาสตร์', faculty: 'คณะวิทยาศาสตร์', program: 'วิทยาการคอมพิวเตอร์ (บางเขน)', cat: 'sci', seats: 55, weights: { tgat: 25, tpat3: 25, a_math1: 25, a_eng: 25 }, history: [{ year: '2568 (TCAS68)', max: 74.90, min: 58.40, mean: 62.80 }, { year: '2567 (TCAS67)', max: 73.70, min: 57.30, mean: 61.75 }, { year: '2566 (TCAS66)', max: 72.50, min: 56.20, mean: 60.65 }] },

    // --- พยาบาล & สหเวชศาสตร์ ---
    { id: 'cu_nurse', uni: 'จุฬาลงกรณ์มหาวิทยาลัย', faculty: 'คณะพยาบาลศาสตร์', program: 'พยาบาลศาสตรบัณฑิต', cat: 'nurse', seats: 50, weights: { tgat: 30, a_bio: 25, a_chem: 20, a_eng: 25 }, history: [{ year: '2568 (TCAS68)', max: 71.40, min: 55.60, mean: 60.20 }, { year: '2567 (TCAS67)', max: 70.30, min: 54.75, mean: 59.30 }, { year: '2566 (TCAS66)', max: 69.20, min: 53.85, mean: 58.40 }] },
    { id: 'kku_nurse', uni: 'มหาวิทยาลัยขอนแก่น', faculty: 'คณะพยาบาลศาสตร์', program: 'พยาบาลศาสตรบัณฑิต', cat: 'nurse', seats: 60, weights: { tgat: 30, a_bio: 25, a_chem: 20, a_eng: 25 }, history: [{ year: '2568 (TCAS68)', max: 66.80, min: 50.25, mean: 55.10 }, { year: '2567 (TCAS67)', max: 65.70, min: 49.40, mean: 54.20 }, { year: '2566 (TCAS66)', max: 64.60, min: 48.55, mean: 53.35 }] },
    { id: 'mu_mt', uni: 'มหาวิทยาลัยมหิดล', faculty: 'คณะเทคนิคการแพทย์', program: 'เทคนิคการแพทย์บัณฑิต', cat: 'nurse', seats: 65, weights: { tgat: 25, a_bio: 30, a_chem: 25, a_eng: 20 }, history: [{ year: '2568 (TCAS68)', max: 70.20, min: 54.85, mean: 59.40 }, { year: '2567 (TCAS67)', max: 69.10, min: 53.95, mean: 58.50 }, { year: '2566 (TCAS66)', max: 68.05, min: 53.10, mean: 57.60 }] },

    // --- บัญชี / บริหาร / นิติ / อักษร ---
    { id: 'cu_acc', uni: 'จุฬาลงกรณ์มหาวิทยาลัย', faculty: 'คณะพาณิชยศาสตร์และการบัญชี', program: 'บัญชีบัณฑิต / บริหารธุรกิจ', cat: 'social', seats: 120, weights: { tgat: 40, a_math1: 40, a_eng: 20 }, history: [{ year: '2568 (TCAS68)', max: 82.90, min: 66.45, mean: 71.20 }, { year: '2567 (TCAS67)', max: 81.80, min: 65.40, mean: 70.10 }, { year: '2566 (TCAS66)', max: 80.70, min: 64.35, mean: 69.05 }] },
    { id: 'tu_acc', uni: 'มหาวิทยาลัยธรรมศาสตร์', faculty: 'คณะพาณิชยศาสตร์และการบัญชี', program: 'บัญชีบัณฑิต (ศูนย์รังสิต)', cat: 'social', seats: 110, weights: { tgat: 40, a_math1: 40, a_eng: 20 }, history: [{ year: '2568 (TCAS68)', max: 78.40, min: 61.90, mean: 66.80 }, { year: '2567 (TCAS67)', max: 77.30, min: 60.85, mean: 65.70 }, { year: '2566 (TCAS66)', max: 76.20, min: 59.80, mean: 64.65 }] },
    { id: 'kku_ba', uni: 'มหาวิทยาลัยขอนแก่น', faculty: 'คณะบริหารธุรกิจและการบัญชี', program: 'การบัญชี / บริหารธุรกิจ', cat: 'social', seats: 50, weights: { tgat: 50, a_math2: 25, a_eng: 25 }, history: [{ year: '2568 (TCAS68)', max: 72.10, min: 54.20, mean: 59.40 }, { year: '2567 (TCAS67)', max: 71.00, min: 53.30, mean: 58.45 }, { year: '2566 (TCAS66)', max: 69.90, min: 52.35, mean: 57.50 }] },
    { id: 'tu_law', uni: 'มหาวิทยาลัยธรรมศาสตร์', faculty: 'คณะนิติศาสตร์', program: 'นิติศาสตรบัณฑิต (ศูนย์รังสิต)', cat: 'social', seats: 100, weights: { tgat: 30, a_soc: 25, a_thai: 25, a_eng: 20 }, history: [{ year: '2568 (TCAS68)', max: 80.20, min: 63.80, mean: 68.50 }, { year: '2567 (TCAS67)', max: 79.10, min: 62.75, mean: 67.45 }, { year: '2566 (TCAS66)', max: 78.00, min: 61.70, mean: 66.40 }] },
    { id: 'cu_arts', uni: 'จุฬาลงกรณ์มหาวิทยาลัย', faculty: 'คณะอักษรศาสตร์', program: 'อักษรศาสตรบัณฑิต (พื้นฐานศิลปศาสตร์)', cat: 'social', seats: 120, weights: { tgat: 25, a_thai: 25, a_soc: 25, a_eng: 25 }, history: [{ year: '2568 (TCAS68)', max: 83.60, min: 67.90, mean: 72.40 }, { year: '2567 (TCAS67)', max: 82.50, min: 66.85, mean: 71.30 }, { year: '2566 (TCAS66)', max: 81.40, min: 65.80, mean: 70.25 }] }
  ];

  // 8 Dedicated NETSAT (โควตา มข.) Programs
  const NETSAT_PROGRAMS = [
    { id: 'ns_kku_med', uni: 'มหาวิทยาลัยขอนแก่น (โควตา NETSAT)', faculty: 'คณะแพทยศาสตร์', program: 'แพทยศาสตรบัณฑิต (โควตาภาคตะวันออกเฉียงเหนือ)', cat: 'health', seats: 128, weights: { ns_thai: 10, ns_eng: 20, ns_math: 15, ns_chem: 15, ns_bio: 25, ns_phys: 15 }, history: [{ year: '2568 (TCAS68)', max: 84.20, min: 68.40, mean: 72.90 }, { year: '2567 (TCAS67)', max: 83.10, min: 67.25, mean: 71.80 }, { year: '2566 (TCAS66)', max: 81.90, min: 66.10, mean: 70.65 }] },
    { id: 'ns_kku_dent', uni: 'มหาวิทยาลัยขอนแก่น (โควตา NETSAT)', faculty: 'คณะทันตแพทยศาสตร์', program: 'ทันตแพทยศาสตรบัณฑิต (โควตา มข.)', cat: 'health', seats: 48, weights: { ns_thai: 10, ns_eng: 20, ns_math: 15, ns_chem: 20, ns_bio: 20, ns_phys: 15 }, history: [{ year: '2568 (TCAS68)', max: 79.40, min: 64.50, mean: 68.80 }, { year: '2567 (TCAS67)', max: 78.20, min: 63.40, mean: 67.70 }, { year: '2566 (TCAS66)', max: 77.10, min: 62.35, mean: 66.60 }] },
    { id: 'ns_kku_pharm', uni: 'มหาวิทยาลัยขอนแก่น (โควตา NETSAT)', faculty: 'คณะเภสัชศาสตร์', program: 'เภสัชศาสตรบัณฑิต (โควตา มข.)', cat: 'health', seats: 80, weights: { ns_thai: 10, ns_eng: 20, ns_math: 15, ns_chem: 25, ns_bio: 20, ns_phys: 10 }, history: [{ year: '2568 (TCAS68)', max: 74.60, min: 58.20, mean: 62.80 }, { year: '2567 (TCAS67)', max: 73.40, min: 57.15, mean: 61.75 }, { year: '2566 (TCAS66)', max: 72.30, min: 56.10, mean: 60.70 }] },
    { id: 'ns_kku_vet', uni: 'มหาวิทยาลัยขอนแก่น (โควตา NETSAT)', faculty: 'คณะสัตวแพทยศาสตร์', program: 'สัตวแพทยศาสตรบัณฑิต (โควตา มข.)', cat: 'health', seats: 45, weights: { ns_thai: 10, ns_eng: 20, ns_math: 15, ns_chem: 20, ns_bio: 25, ns_phys: 10 }, history: [{ year: '2568 (TCAS68)', max: 71.80, min: 55.60, mean: 60.15 }, { year: '2567 (TCAS67)', max: 70.60, min: 54.55, mean: 59.10 }, { year: '2566 (TCAS66)', max: 69.50, min: 53.50, mean: 58.05 }] },
    { id: 'ns_kku_ams', uni: 'มหาวิทยาลัยขอนแก่น (โควตา NETSAT)', faculty: 'คณะเทคนิคการแพทย์', program: 'เทคนิคการแพทย์ (โควตา มข.)', cat: 'nurse', seats: 70, weights: { ns_eng: 20, ns_math: 15, ns_chem: 25, ns_bio: 30, ns_phys: 10 }, history: [{ year: '2568 (TCAS68)', max: 68.50, min: 52.40, mean: 57.10 }, { year: '2567 (TCAS67)', max: 67.30, min: 51.35, mean: 56.05 }, { year: '2566 (TCAS66)', max: 66.20, min: 50.30, mean: 55.00 }] },
    { id: 'ns_kku_nurse', uni: 'มหาวิทยาลัยขอนแก่น (โควตา NETSAT)', faculty: 'คณะพยาบาลศาสตร์', program: 'พยาบาลศาสตรบัณฑิต (โควตา มข.)', cat: 'nurse', seats: 90, weights: { ns_thai: 15, ns_eng: 20, ns_math: 15, ns_sci: 25, ns_bio: 25 }, history: [{ year: '2568 (TCAS68)', max: 66.90, min: 50.80, mean: 55.40 }, { year: '2567 (TCAS67)', max: 65.80, min: 49.75, mean: 54.35 }, { year: '2566 (TCAS66)', max: 64.70, min: 48.70, mean: 53.30 }] },
    { id: 'ns_kku_eng', uni: 'มหาวิทยาลัยขอนแก่น (โควตา NETSAT)', faculty: 'คณะวิศวกรรมศาสตร์', program: 'วิศวกรรมคอมพิวเตอร์ (โควตา มข.)', cat: 'eng', seats: 55, weights: { ns_eng: 20, ns_math: 30, ns_sci: 20, ns_phys: 30 }, history: [{ year: '2568 (TCAS68)', max: 72.40, min: 54.90, mean: 59.60 }, { year: '2567 (TCAS67)', max: 71.20, min: 53.85, mean: 58.55 }, { year: '2566 (TCAS66)', max: 70.10, min: 52.80, mean: 57.50 }] },
    { id: 'ns_kku_sci', uni: 'มหาวิทยาลัยขอนแก่น (โควตา NETSAT)', faculty: 'คณะวิทยาศาสตร์', program: 'ชีววิทยา / เคมี (โควตา มข.)', cat: 'sci', seats: 60, weights: { ns_eng: 15, ns_math: 20, ns_chem: 30, ns_bio: 35 }, history: [{ year: '2568 (TCAS68)', max: 64.80, min: 44.50, mean: 50.20 }, { year: '2567 (TCAS67)', max: 63.70, min: 43.45, mean: 49.15 }, { year: '2566 (TCAS66)', max: 62.60, min: 42.40, mean: 48.10 }] }
  ];

  // App State
  let mode = 'rank10'; // 'rank10' | 'single' | 'netsat'
  let step = 1; // 1 | 2 | 3
  let ranks = ['cu_med', 'mu_siriraj', 'kku_med', 'cu_dent', 'kku_pharm', '', '', '', '', ''];
  let singleId = 'kku_med';
  let netsatId = 'ns_kku_med';
  let modalSlotIdx = -1; // >=0 when picking a program for slot
  let searchQ = '';
  let uniFilter = '';
  let catFilter = '';
  let toastMsg = '';
  let toastTone = 'ok';
  let openWhatIfId = '';
  let whatIfOverrides = {}; // { [fieldKey]: number }
  let mitoOut = '';
  let mitoBusy = false;

  let scores = {
    gpax: '',
    tgat: '', tgat1: '', tgat2: '', tgat3: '',
    tpat1: '', tpat2: '', tpat3: '', tpat4: '', tpat5: '',
    a_math1: '', a_math2: '', a_sci: '', a_phys: '', a_chem: '', a_bio: '', a_soc: '', a_thai: '', a_eng: '',
    ns_thai: '', ns_eng: '', ns_math: '', ns_sci: '', ns_chem: '', ns_bio: '', ns_phys: ''
  };

  function showToast(msg, tone = 'ok') {
    toastMsg = msg;
    toastTone = tone;
    render();
    setTimeout(() => { if (toastMsg === msg) { toastMsg = ''; render(); } }, 4200);
  }

  function saveLocal() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ mode, ranks, singleId, netsatId, scores }));
    } catch {}
  }

  function loadInitialState() {
    // 1. Try URL hash share state (#s=base64)
    try {
      if (location.hash && location.hash.startsWith('#s=')) {
        const raw = decodeURIComponent(escape(atob(location.hash.slice(3))));
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          if (['rank10', 'single', 'netsat'].includes(parsed.mode)) mode = parsed.mode;
          if (Array.isArray(parsed.ranks) && parsed.ranks.length === 10) ranks = parsed.ranks;
          if (parsed.singleId) singleId = parsed.singleId;
          if (parsed.netsatId) netsatId = parsed.netsatId;
          if (parsed.scores) scores = { ...scores, ...parsed.scores };
          step = 3;
          return;
        }
      }
    } catch {}
    // 2. Fallback to localStorage
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (saved && typeof saved === 'object') {
        if (['rank10', 'single', 'netsat'].includes(saved.mode)) mode = saved.mode;
        if (Array.isArray(saved.ranks) && saved.ranks.length === 10) ranks = saved.ranks;
        if (saved.singleId) singleId = saved.singleId;
        if (saved.netsatId) netsatId = saved.netsatId;
        if (saved.scores) scores = { ...scores, ...saved.scores };
      }
    } catch {}
  }

  function getCatalog() {
    return mode === 'netsat' ? NETSAT_PROGRAMS : ADMISSION_PROGRAMS;
  }

  function findProgram(id) {
    return ADMISSION_PROGRAMS.find((p) => p.id === id) || NETSAT_PROGRAMS.find((p) => p.id === id) || null;
  }

  function getActivePrograms() {
    if (mode === 'rank10') {
      return ranks.map((id, idx) => ({ rankNo: idx + 1, prog: findProgram(id) })).filter((x) => x.prog);
    }
    const p = findProgram(mode === 'netsat' ? netsatId : singleId);
    return p ? [{ rankNo: 1, prog: p }] : [];
  }

  function getNeededFieldKeys() {
    const needed = new Set();
    getActivePrograms().forEach(({ prog }) => {
      Object.keys(prog.weights || {}).forEach((k) => needed.add(k));
    });
    return needed;
  }

  function getNormalizedScore(key, overrideMap = null) {
    const rawVal = overrideMap && key in overrideMap ? overrideMap[key] : scores[key];
    let n = parseFloat(rawVal);
    if (!Number.isFinite(n) || n < 0) return 0;
    if (key === 'gpax') return Math.min(4, n) * 25; // scale /4 -> /100
    if (key === 'tpat1' && n > 100) return Math.min(100, (n / 300) * 100); // auto-convert /300 -> /100
    return Math.min(100, n);
  }

  function checkGsptMinimums(overrideMap = null) {
    const math1 = getNormalizedScore('a_math1', overrideMap);
    const eng = getNormalizedScore('a_eng', overrideMap);
    const thai = getNormalizedScore('a_thai', overrideMap);
    const soc = getNormalizedScore('a_soc', overrideMap);
    const sciSum = getNormalizedScore('a_phys', overrideMap) + getNormalizedScore('a_chem', overrideMap) + getNormalizedScore('a_bio', overrideMap);
    const fails = [];
    if (math1 < 30) fails.push(`คณิต1 (${math1.toFixed(1)} < 30)`);
    if (eng < 30) fails.push(`อังกฤษ (${eng.toFixed(1)} < 30)`);
    if (thai < 30) fails.push(`ไทย (${thai.toFixed(1)} < 30)`);
    if (soc < 30) fails.push(`สังคม (${soc.toFixed(1)} < 30)`);
    if (sciSum < 90) fails.push(`วิทย์รวม 3 วิชา (${sciSum.toFixed(1)} < 90/300)`);
    return { pass: fails.length === 0, fails, sciSum };
  }

  function evaluateProgram(prog, overrideMap = null) {
    let total = 0;
    const breakdown = [];
    for (const [k, w] of Object.entries(prog.weights || {})) {
      const s = getNormalizedScore(k, overrideMap);
      const earned = (s * w) / 100;
      total += earned;
      breakdown.push({
        key: k,
        code: FIELD_META[k]?.code || k,
        label: FIELD_META[k]?.label || k,
        score: s,
        weight: w,
        earned
      });
    }
    const latest = (prog.history || [])[0] || { min: 50, max: 80, mean: 60 };
    const diff = total - latest.min;
    const gsptCheck = prog.gspt ? checkGsptMinimums(overrideMap) : { pass: true, fails: [] };

    let tier = 'risk';
    let badgeText = 'คะแนนห่างจากเกณฑ์ (High Risk)';
    let tierIcon = '🔴';
    if (!gsptCheck.pass) {
      tier = 'risk';
      badgeText = 'ไม่ผ่านเกณฑ์ขั้นต่ำ กสพท 30%';
      tierIcon = '⛔';
    } else if (diff >= 4.0) {
      tier = 'ok';
      badgeText = 'อันดับปลอดภัยมาก (Safe Zone)';
      tierIcon = '🟢';
    } else if (diff >= 0.0) {
      tier = 'warn';
      badgeText = 'อันดับลุ้นโอกาสดี (Moderate)';
      tierIcon = '🟡';
    } else if (diff >= -3.0) {
      tier = 'warn';
      badgeText = 'ลุ้นเฉียดฉิว (Reach / Borderline)';
      tierIcon = '🟠';
    }

    return { total, diff, latest, breakdown, gsptCheck, tier, badgeText, tierIcon };
  }

  function applyPreset(kind) {
    Object.keys(scores).forEach((k) => (scores[k] = ''));
    if (kind === 'med') {
      Object.assign(scores, { gpax: '3.85', tgat: '72', tgat1: '75', tgat2: '70', tgat3: '71', tpat1: '68.5', tpat3: '66', a_math1: '65', a_phys: '68', a_chem: '72', a_bio: '76', a_soc: '64', a_thai: '76', a_eng: '72' });
    } else if (kind === 'eng') {
      Object.assign(scores, { gpax: '3.65', tgat: '66', tgat1: '64', tgat2: '68', tgat3: '66', tpat3: '70', a_math1: '62', a_phys: '65', a_chem: '60', a_eng: '64' });
    } else if (kind === 'sci') {
      Object.assign(scores, { gpax: '3.72', tgat: '68', tpat1: '60', tpat3: '64', a_math1: '58', a_phys: '58', a_chem: '68', a_bio: '72', a_soc: '60', a_thai: '68', a_eng: '66' });
    } else if (kind === 'general') {
      Object.assign(scores, { gpax: '3.50', tgat: '65', tpat3: '54', a_math1: '52', a_math2: '66', a_soc: '64', a_thai: '70', a_eng: '64' });
    } else if (kind === 'netsat_med') {
      Object.assign(scores, { ns_thai: '74', ns_eng: '72', ns_math: '68', ns_sci: '72', ns_chem: '75', ns_bio: '78', ns_phys: '68' });
    } else if (kind === 'netsat_sci') {
      Object.assign(scores, { ns_thai: '65', ns_eng: '62', ns_math: '60', ns_sci: '64', ns_chem: '66', ns_bio: '68', ns_phys: '58' });
    }
    whatIfOverrides = {};
    saveLocal();
    showToast('✨ เติมชุดคะแนนตัวอย่างเรียบร้อยแล้ว! สามารถแก้ไขตัวเลขแต่ละช่องได้ทันที');
  }

  function autoSortRanksByStrategy() {
    const filled = ranks.filter(Boolean).map((id) => {
      const p = findProgram(id);
      const min = p?.history?.[0]?.min ?? 50;
      return { id, min };
    });
    // Optimal myTCAS strategy: highest min (most competitive / dream) at Rank 1 -> safest at Rank 10
    filled.sort((a, b) => b.min - a.min);
    ranks = Array.from({ length: 10 }, (_, i) => filled[i]?.id || '');
    saveLocal();
    showToast('⚡ เรียง 10 อันดับใหม่จาก “ท้าทาย/คะแนนสูง → ปลอดภัย (Safe Zone)” เรียบร้อยแล้ว ป้องกันอันดับกลับหัว!');
  }

  function buildShareUrl() {
    const payload = { mode, ranks, singleId, netsatId, scores };
    const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
    return `${location.origin}${location.pathname}#s=${encoded}`;
  }

  function buildTextSummary(results) {
    const lines = [
      `📊 ผลคำนวณคะแนน BioAre TCAS Calculator (${mode === 'netsat' ? 'NETSAT โควตา มข.' : 'TCAS รอบ 3 Admission'})`
    ];
    results.forEach(({ rankNo, prog, ev }) => {
      const sign = ev.diff >= 0 ? '+' : '';
      lines.push(`${mode === 'rank10' ? `อันดับ ${rankNo}: ` : ''}${prog.uni} · ${prog.faculty} (${prog.program}) → ${ev.total.toFixed(2)}/100 (${sign}${ev.diff.toFixed(2)} จากต่ำสุดปี 68 · ${ev.tierIcon})`);
    });
    lines.push(`👉 เปิดดู/จำลองต่อ: ${buildShareUrl()}`);
    return lines.join('\n');
  }

  async function runMitoStrategy(results) {
    mitoBusy = true;
    render();
    const payload = {
      mode,
      scores,
      items: results.map(({ rankNo, prog, ev }) => ({
        rank: rankNo,
        uni: prog.uni,
        faculty: prog.faculty,
        program: prog.program,
        score: Number(ev.total.toFixed(2)),
        min68: ev.latest.min,
        diff: Number(ev.diff.toFixed(2)),
        tier: ev.tier,
        gspt_pass: ev.gsptCheck.pass,
        gspt_fails: ev.gsptCheck.fails,
        weights: prog.weights
      }))
    };
    try {
      const res = await fetch(apiBase() + '/api/tcas/ai-strategy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.text) {
        mitoOut = data.text;
      } else {
        mitoOut = buildLocalMitoStrategy(results);
      }
    } catch {
      mitoOut = buildLocalMitoStrategy(results);
    } finally {
      mitoBusy = false;
      render();
    }
  }

  function buildLocalMitoStrategy(results) {
    if (!results.length) return 'กรุณาเลือกอย่างน้อย 1 สาขาเพื่อให้น้องไมโทช่วยวิเคราะห์ครับ';
    const safe = results.filter((r) => r.ev.tier === 'ok');
    const mid = results.filter((r) => r.ev.tier === 'warn');
    const risk = results.filter((r) => r.ev.tier === 'risk');
    const tips = [];

    // 1. Check inverted rank order ("อันดับกลับหัว")
    if (mode === 'rank10' && results.length >= 2) {
      let inverted = [];
      for (let i = 0; i < results.length - 1; i++) {
        if (results[i].ev.latest.min + 2 < results[i + 1].ev.latest.min) {
          inverted.push(`อันดับ ${results[i].rankNo} (${results[i].prog.faculty}) มีคะแนนต่ำสุดน้อยกว่าอันดับ ${results[i + 1].rankNo} (${results[i + 1].prog.faculty})`);
        }
      }
      if (inverted.length) {
        tips.push(`⚠️ พบ “อันดับกลับหัว”: ${inverted[0]} — แนะนำกดปุ่ม “⚡ เรียงอันดับอัตโนมัติ” เพื่อไม่ให้เสียโอกาสลุ้นคณะที่คะแนนสูงกว่าครับ!`);
      } else {
        tips.push(`✓ การเรียงลำดับคะแนนจากสูงลงต่ำเหมาะสมแล้ว ไม่มีอันดับกลับหัว`);
      }
    }

    // 2. Check GSPT 30% rule
    const gsptFail = results.find((r) => !r.ev.gsptCheck.pass);
    if (gsptFail) {
      tips.push(`⛔ เตือนด่วน กสพท: ยังไม่ผ่านเกณฑ์ขั้นต่ำ 30% ใน ${gsptFail.ev.gsptCheck.fails.join(', ')} — ต้องเร่งปั้นวิชาเหล่านี้ให้เกิน 30 (และวิทย์รวม ≥ 90/300) ก่อนครับ`);
    }

    // 3. Highest ROI subject boost
    const target = mid[0] || risk[0] || results[0];
    if (target) {
      const sortedW = [...target.ev.breakdown].sort((a, b) => (100 - a.score) * a.weight < (100 - b.score) * b.weight ? 1 : -1);
      const bestSub = sortedW[0];
      if (bestSub) {
        const gain10 = (10 * bestSub.weight) / 100;
        tips.push(`🎯 วิชาที่คุ้มค่าที่สุดในการดันคะแนนของ ${target.prog.faculty} (${target.prog.uni}): “${bestSub.label}” (น้ำหนัก ${bestSub.weight}%) — หากดันเพิ่มอีก +10 คะแนน คะแนนรวมจะพุ่งขึ้นทันที +${gain10.toFixed(2)} คะแนน!`);
      }
    }

    // 4. Safety check
    if (mode === 'rank10' && safe.length === 0) {
      tips.push(`🛡️ ยังไม่มี “อันดับเซฟตี้ (+4 ขึ้นไป)” แนะนำเพิ่มคณะที่คะแนนต่ำสุดต่ำกว่าคะแนนของน้องอย่างน้อย 4 คะแนนไว้ในอันดับท้ายๆ เพื่อกันหลุดรอบ 3 ครับ`);
    } else if (mode === 'rank10') {
      tips.push(`💚 ยอดเยี่ยม! น้องมีอันดับปลอดภัยแล้ว ${safe.length} อันดับ · ลุ้นโอกาส ${mid.length} อันดับ · ท้าทาย ${risk.length} อันดับ`);
    }

    return `🤖 บทวิเคราะห์ยุทธศาสตร์โดยน้อง Mito AI\n\n${tips.join('\n\n')}`;
  }

  function renderHistorySvg(history, userScore) {
    // Chronological: TCAS66 -> TCAS67 -> TCAS68
    const pts = [...history].reverse();
    const allVals = pts.flatMap((x) => [x.max, x.min, x.mean]).concat([userScore]);
    const minV = Math.max(0, Math.floor(Math.min(...allVals) - 6));
    const maxV = Math.min(100, Math.ceil(Math.max(...allVals) + 6));
    const span = Math.max(10, maxV - minV);
    const W = 256, H = 136, padL = 28, padR = 14, padT = 14, padB = 24;
    const xAt = (i) => padL + (i * (W - padL - padR)) / Math.max(1, pts.length - 1);
    const yAt = (v) => padT + ((maxV - v) / span) * (H - padT - padB);
    const poly = (fn) => pts.map((p, i) => `${xAt(i).toFixed(1)},${yAt(fn(p)).toFixed(1)}`).join(' ');
    const yUser = yAt(userScore);
    const latestMin = history[0]?.min ?? 50;
    const userCol = userScore >= latestMin + 4 ? '#0d8a5a' : userScore >= latestMin ? '#d97706' : '#e11d48';

    return `
      <div class="tc-svg-box">
        <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;color:#5c5184;margin-bottom:4px">
          <span>📈 แนวโน้มคะแนน 3 ปี</span>
          <span style="color:${userCol}">--- คะแนนคุณ (${userScore.toFixed(1)})</span>
        </div>
        <svg viewBox="0 0 ${W} ${H}" width="100%" height="136" aria-label="กราฟแนวโน้มคะแนนย้อนหลัง 3 ปี">
          <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${H - padB}" stroke="#dfd8f7" stroke-width="1"/>
          <line x1="${padL}" y1="${H - padB}" x2="${W - padR}" y2="${H - padB}" stroke="#dfd8f7" stroke-width="1"/>
          <text x="4" y="${padT + 4}" font-size="9" fill="#8176a8">${maxV}</text>
          <text x="4" y="${H - padB}" font-size="9" fill="#8176a8">${minV}</text>

          <polyline fill="none" stroke="#c4b5fd" stroke-width="2" points="${poly((p) => p.max)}"/>
          <polyline fill="none" stroke="#f59e0b" stroke-width="2" stroke-dasharray="3 2" points="${poly((p) => p.mean)}"/>
          <polyline fill="none" stroke="#5b34d6" stroke-width="2.6" points="${poly((p) => p.min)}"/>

          <line x1="${padL}" y1="${yUser.toFixed(1)}" x2="${W - padR}" y2="${yUser.toFixed(1)}" stroke="${userCol}" stroke-width="2" stroke-dasharray="4 3"/>

          ${pts.map((p, i) => `
            <circle cx="${xAt(i).toFixed(1)}" cy="${yAt(p.min).toFixed(1)}" r="3.6" fill="#5b34d6"/>
            <text x="${xAt(i).toFixed(1)}" y="${(yAt(p.min) - 6).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#4f2ec2">${p.min.toFixed(1)}</text>
            <text x="${xAt(i).toFixed(1)}" y="${H - 7}" text-anchor="middle" font-size="9.5" fill="#625884">${esc(p.year.slice(0, 4))}</text>
          `).join('')}
        </svg>
        <div style="display:flex;gap:10px;justify-content:center;font-size:10.5px;color:#665c8a;margin-top:2px">
          <span><b style="color:#5b34d6">●</b> ต่ำสุด (Min)</span>
          <span><b style="color:#f59e0b">●</b> เฉลี่ย</span>
          <span><b style="color:#a78bfa">●</b> สูงสุด (Max)</span>
        </div>
      </div>`;
  }

  function renderProgramCardsHtml(selectedId, onSelectAttr) {
    const q = searchQ.trim().toLowerCase();
    const list = getCatalog().filter((p) => {
      if (uniFilter && p.uni !== uniFilter) return false;
      if (catFilter && p.cat !== catFilter) return false;
      if (q && !`${p.uni} ${p.faculty} ${p.program}`.toLowerCase().includes(q)) return false;
      return true;
    });
    if (!list.length) {
      return `<div style="grid-column:1/-1;text-align:center;padding:30px;color:#7a709e">ไม่พบสาขาที่ตรงกับคำค้นหา “${esc(searchQ)}” — ลองล้างตัวกรองดูครับ</div>`;
    }
    return list
      .map((p) => {
        const picked = selectedId === p.id;
        const latest = p.history?.[0];
        return `
          <button type="button" class="tc-prog-card ${picked ? 'is-picked' : ''}" ${onSelectAttr}="${esc(p.id)}">
            <div class="tc-prog-top">
              <span class="tc-uni-tag">${esc(p.uni)}</span>
              ${p.gspt ? '<span class="tc-uni-tag" style="background:#fff1f2;color:#be123c">กสพท</span>' : ''}
            </div>
            <strong>${esc(p.faculty)}</strong>
            <small>${esc(p.program)}</small>
            <div class="tc-prog-meta">
              <span>🪑 รับ ${p.seats} ที่นั่ง</span>
              ${latest ? `<span>· ต่ำสุดปี 68: <b>${latest.min.toFixed(2)}</b></span>` : ''}
            </div>
          </button>`;
      })
      .join('');
  }

  function renderStep1() {
    if (mode === 'rank10') {
      const filledCount = ranks.filter(Boolean).length;
      const slotsHtml = ranks
        .map((id, i) => {
          const p = findProgram(id);
          if (!p) {
            return `
              <div class="tc-slot">
                <div class="tc-slot-num">${i + 1}</div>
                <div class="tc-slot-empty">(ว่าง) ยังไม่ได้เลือกสาขาวิชาอันดับที่ ${i + 1}</div>
                <div class="tc-slot-actions">
                  <button type="button" class="tc-btn is-sm is-primary" data-pick-slot="${i}">+ เลือกสาขา</button>
                </div>
              </div>`;
          }
          return `
            <div class="tc-slot is-filled">
              <div class="tc-slot-num">${i + 1}</div>
              <div class="tc-slot-info">
                <strong>${esc(p.uni)} · ${esc(p.faculty)}</strong>
                <small>${esc(p.program)} · รับ ${p.seats} ที่นั่ง · ต่ำสุดปี 68: <b>${p.history[0].min.toFixed(2)}</b></small>
              </div>
              <div class="tc-slot-actions">
                ${i > 0 ? `<button type="button" class="tc-icon-btn" data-move-up="${i}" title="เลื่อนขึ้น">↑</button>` : ''}
                ${i < 9 && ranks[i + 1] ? `<button type="button" class="tc-icon-btn" data-move-down="${i}" title="เลื่อนลง">↓</button>` : ''}
                <button type="button" class="tc-btn is-sm" data-pick-slot="${i}">เปลี่ยน</button>
                <button type="button" class="tc-icon-btn is-del" data-clear-slot="${i}" title="ลบอันดับนี้">✕</button>
              </div>
            </div>`;
        })
        .join('');

      return `
        <section class="tc-card">
          <div class="tc-card-head">
            <div>
              <h2>🏆 เลือกสาขาวิชาเป้าหมาย (สูงสุด 10 อันดับ myTCAS)</h2>
              <p>จำลองจัดอันดับรอบ 3 Admission ได้สูงสุด 10 อันดับ สลับขึ้น–ลง หรือกดเรียงอัตโนมัติตามเกณฑ์คะแนนต่ำสุดได้ทันที</p>
            </div>
            <div style="display:flex;gap:7px;flex-wrap:wrap">
              <button type="button" class="tc-btn is-sm" id="tcAutoSortBtn" ${filledCount < 2 ? 'disabled' : ''}>⚡ เรียงอันดับอัตโนมัติ</button>
              <button type="button" class="tc-btn is-sm is-danger" id="tcClearAllRanks" ${filledCount === 0 ? 'disabled' : ''}>ล้างทั้งหมด</button>
            </div>
          </div>
          <div class="tc-slots">${slotsHtml}</div>
          <div class="tc-bar-foot">
            <span style="font-size:13.5px;font-weight:700;color:#4f4378">เลือกไปแล้ว <b style="color:#5b34d6">${filledCount}</b> จาก 10 อันดับ</span>
            <button type="button" class="tc-btn is-primary" id="tcGoStep2" ${filledCount === 0 ? 'disabled' : ''}>ถัดไป: กรอกคะแนนสอบ →</button>
          </div>
        </section>`;
    }

    const curId = mode === 'netsat' ? netsatId : singleId;
    const curProg = findProgram(curId);
    return `
      <section class="tc-card">
        <div class="tc-card-head">
          <div>
            <h2>${mode === 'netsat' ? '⚡ เลือกคณะโควตา มข. (NETSAT)' : '🎯 เลือกคณะและสาขาที่ต้องการคำนวณคะแนนเดี่ยว'}</h2>
            <p>${mode === 'netsat' ? 'คำนวณคะแนน NETSAT I + II สำหรับโควตาภาคตะวันออกเฉียงเหนือ มหาวิทยาลัยขอนแก่น' : 'ค้นหาและคัดกรองจาก 45+ สาขายอดนิยมครบทั้ง 14 มหาวิทยาลัยหลักในระบบ TCAS'}</p>
          </div>
        </div>

        <div class="tc-filter-bar">
          <input type="search" class="tc-input" id="tcSearchInp" placeholder="🔍 พิมพ์ชื่อคณะ, มหาวิทยาลัย, หรือสาขา เช่น แพทย์, จุฬา, มข., วิศวะ..." value="${esc(searchQ)}" />
          ${
            mode === 'netsat'
              ? '<div class="tc-input" style="background:#f5f2ff;font-weight:700;color:#5b34d6">🏛️ มหาวิทยาลัยขอนแก่น (NETSAT)</div>'
              : `<select class="tc-select" id="tcUniSel">
                  <option value="">🏛️ ทุกมหาวิทยาลัยในระบบ TCAS (14 แห่ง)</option>
                  ${UNIVERSITIES.map((u) => `<option value="${esc(u)}" ${uniFilter === u ? 'selected' : ''}>${esc(u)}</option>`).join('')}
                </select>`
          }
        </div>

        <div class="tc-cat-pills">
          ${CATEGORIES.map((c) => `<button type="button" class="tc-pill-btn ${catFilter === c.key ? 'is-on' : ''}" data-cat-btn="${esc(c.key)}">${esc(c.label)}</button>`).join('')}
        </div>

        <div class="tc-prog-grid">
          ${renderProgramCardsHtml(curId, 'data-select-single')}
        </div>

        <div class="tc-bar-foot">
          <span style="font-size:13.5px;color:#4f4378">สาขาที่เลือก: <b style="color:#5b34d6">${curProg ? `${esc(curProg.uni)} · ${esc(curProg.faculty)} (${esc(curProg.program)})` : 'ยังไม่ได้เลือก'}</b></span>
          <button type="button" class="tc-btn is-primary" id="tcGoStep2" ${!curProg ? 'disabled' : ''}>ถัดไป: กรอกคะแนนสอบ →</button>
        </div>
      </section>`;
  }

  function renderStep2() {
    const needed = getNeededFieldKeys();
    const groups = mode === 'netsat' ? NETSAT_GROUPS : SCORE_GROUPS;
    const tgatAvgReady = scores.tgat1 !== '' && scores.tgat2 !== '' && scores.tgat3 !== '';
    const tpatRawOver100 = parseFloat(scores.tpat1) > 100;

    return `
      <section class="tc-card">
        <div class="tc-card-head">
          <div>
            <h2>📝 กรอกคะแนนสอบของคุณ</h2>
            <p>ช่องที่มีป้าย <span class="tc-field-need-tag">ใช้คำนวณ</span> คือวิชาที่คณะเป้าหมายของคุณใช้คิดคะแนน (ระบบบันทึกคะแนนให้อัตโนมัติ)</p>
          </div>
        </div>

        <div class="tc-presets">
          <span style="font-size:12.5px;font-weight:700;color:#5e5484">กรอกตัวอย่างไว:</span>
          ${
            mode === 'netsat'
              ? `
                <button type="button" class="tc-btn is-sm" data-preset="netsat_med">🩺 ตัวอย่าง NETSAT สายแพทย์ (68–78)</button>
                <button type="button" class="tc-btn is-sm" data-preset="netsat_sci">🔬 ตัวอย่าง NETSAT สายวิทย์/วิศวะ (58–68)</button>`
              : `
                <button type="button" class="tc-btn is-sm" data-preset="med">🩺 ตัวอย่างสายแพทย์/กสพท (65–76)</button>
                <button type="button" class="tc-btn is-sm" data-preset="eng">⚙️ ตัวอย่างสายวิศวะ (60–70)</button>
                <button type="button" class="tc-btn is-sm" data-preset="sci">🧬 ตัวอย่างสายวิทย์/เภสัช (58–72)</button>
                <button type="button" class="tc-btn is-sm" data-preset="general">🎓 ตัวอย่างสายทั่วไป (52–70)</button>`
          }
          <button type="button" class="tc-btn is-sm is-danger" id="tcClearScores">ล้างคะแนน</button>
        </div>

        ${groups
          .map(
            (g) => `
          <div class="tc-score-group">
            <h3>
              <span>${esc(g.title)}</span>
              ${
                g.id === 'tgat' && tgatAvgReady
                  ? `<button type="button" class="tc-btn is-sm is-primary" id="tcCalcTgatAvg">⚡ เฉลี่ย TGAT1–3 → TGAT รวม</button>`
                  : ''
              }
            </h3>
            ${g.helper ? `<small style="color:#695f8c;margin-top:-6px">${esc(g.helper)}</small>` : ''}
            <div class="tc-score-grid">
              ${g.fields
                .map((f) => {
                  const isNeed = needed.has(f.key);
                  return `
                  <div class="tc-field ${isNeed ? 'is-needed' : ''}">
                    <label for="inp_${f.key}">
                      <span>${esc(f.code)}</span>
                      ${isNeed ? '<span class="tc-field-need-tag">ใช้คำนวณ</span>' : ''}
                    </label>
                    <div class="tc-field-sub">${esc(f.label)}</div>
                    <div class="tc-num-wrap">
                      <input type="number" id="inp_${f.key}" data-score-key="${f.key}" min="0" max="${f.max}" step="${f.step || 0.01}" placeholder="0.00" value="${esc(scores[f.key] ?? '')}" />
                      <span>/ ${f.key === 'tpat1' ? '100' : f.max}</span>
                    </div>
                    ${
                      f.key === 'tpat1' && tpatRawOver100
                        ? `<small style="color:#5b34d6;font-weight:700">✓ แปลงจาก /300 อัตโนมัติ = ${getNormalizedScore('tpat1').toFixed(2)} / 100</small>`
                        : ''
                    }
                  </div>`;
                })
                .join('')}
            </div>
          </div>`
          )
          .join('')}

        <div class="tc-bar-foot">
          <button type="button" class="tc-btn" id="tcBackStep1">← ย้อนกลับไปเลือกอันดับ</button>
          <button type="button" class="tc-btn is-primary" id="tcGoStep3">📊 คำนวณและประเมินโอกาสสอบติด →</button>
        </div>
      </section>`;
  }

  function renderStep3() {
    const active = getActivePrograms();
    if (!active.length) {
      return `<section class="tc-card" style="text-align:center"><p>ยังไม่ได้เลือกสาขาวิชา กรุณากลับไปเลือกในขั้นตอนที่ 1 ครับ</p><button type="button" class="tc-btn is-primary" id="tcBackStep1">← กลับไปเลือกอันดับ</button></section>`;
    }

    const results = active.map((item) => {
      const ov = openWhatIfId === item.prog.id ? whatIfOverrides : null;
      return { ...item, ev: evaluateProgram(item.prog, ov) };
    });

    const safeCnt = results.filter((r) => r.ev.tier === 'ok').length;
    const midCnt = results.filter((r) => r.ev.tier === 'warn').length;
    const riskCnt = results.filter((r) => r.ev.tier === 'risk').length;

    const strategyCard =
      mode === 'rank10'
        ? `
        <section class="tc-card">
          <div class="tc-card-head">
            <div>
              <h2>🧭 การวิเคราะห์ยุทธศาสตร์การจัดอันดับ (รวม ${results.length} อันดับ)</h2>
              <p>สูตรจัด 10 อันดับยอดนิยม: อันดับ 1–2 ใส่คณะในฝัน/ท้าทาย · อันดับ 3–6 ใส่คณะลุ้นได้ · อันดับ 7–10 ใส่คณะปลอดภัย (+4 ขึ้นไป)</p>
            </div>
            <button type="button" class="tc-btn is-sm" id="tcAutoSortBtn">⚡ เรียงอันดับอัตโนมัติ (สูง→ปลอดภัย)</button>
          </div>
          <div class="tc-strat-grid">
            <div class="tc-kpi is-ok"><span>🟢 ปลอดภัยเซฟตี้ (Safe Zone)</span><strong>${safeCnt} อันดับ</strong><small>สูงกว่าต่ำสุดปี 68 ตั้งแต่ +4.00 ขึ้นไป</small></div>
            <div class="tc-kpi is-warn"><span>🟡 ลุ้นโอกาสดี / เฉียดฉิว</span><strong>${midCnt} อันดับ</strong><small>อยู่ในช่วง -3.00 ถึง +3.99 จากต่ำสุดปี 68</small></div>
            <div class="tc-kpi is-risk"><span>🔴 ท้าทาย / เสี่ยงสูง</span><strong>${riskCnt} อันดับ</strong><small>ต่ำกว่าต่ำสุดปี 68 เกิน 3 คะแนน หรือติดขั้นต่ำ</small></div>
          </div>
        </section>`
        : '';

    const mitoBox = `
      <section class="tc-mito-box no-print">
        <div class="tc-mito-av"><img src="../website/assets/welcome.webp" alt="น้อง Mito AI" /></div>
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
            <div>
              <strong style="font-family:var(--tc-font-h);font-size:15.5px;color:#2c1768">🤖 น้อง Mito AI · โค้ชวางแผนกลยุทธ์ TCAS รอบ 3</strong>
              <div style="font-size:13px;color:#54487c">ตรวจจับอันดับกลับหัว + คำนวณวิชาที่ควรดันคะแนนให้คุ้มที่สุด + ตรวจเกณฑ์ขั้นต่ำ กสพท 30%</div>
            </div>
            <button type="button" class="tc-btn is-ai is-sm" id="tcRunMitoBtn" ${mitoBusy ? 'disabled' : ''}>
              ${mitoBusy ? '⏳ น้องไมโทกำลังวิเคราะห์…' : '✨ ให้น้อง Mito วิเคราะห์ยุทธศาสตร์'}
            </button>
          </div>
          ${mitoOut ? `<div class="tc-mito-out">${esc(mitoOut)}</div>` : ''}
        </div>
      </section>`;

    const cardsHtml = results
      .map(({ rankNo, prog, ev }) => {
        const sign = ev.diff >= 0 ? '+' : '';
        const isWhatIfOpen = openWhatIfId === prog.id;
        return `
        <article class="tc-res-card" data-res-card="${esc(prog.id)}">
          <div class="tc-res-head">
            <div>
              <div style="display:flex;gap:7px;align-items:center;flex-wrap:wrap;margin-bottom:6px">
                ${mode === 'rank10' ? `<span class="tc-rank-badge">อันดับที่ ${rankNo}</span>` : ''}
                <span class="tc-uni-tag">${esc(prog.uni)}</span>
                ${prog.gspt ? '<span class="tc-uni-tag" style="background:#fff1f2;color:#be123c">กสพท 30:70</span>' : ''}
              </div>
              <h3 style="margin:0;font-family:var(--tc-font-h);font-size:19px;color:#1e163d">${esc(prog.faculty)}</h3>
              <div style="font-size:13.5px;color:#625884;margin-top:2px">${esc(prog.program)} · รับรอบนี้ <b>${prog.seats} ที่นั่ง</b></div>
            </div>
            <button type="button" class="tc-btn is-sm no-print ${isWhatIfOpen ? 'is-primary' : ''}" data-toggle-whatif="${esc(prog.id)}">
              🎚️ ${isWhatIfOpen ? 'ปิดโหมดจำลองดันคะแนน' : 'จำลองดันคะแนน (What-If)'}
            </button>
          </div>

          <div class="tc-res-score-box">
            <div>
              <div style="font-size:12px;font-weight:700;color:#625884;margin-bottom:3px">${isWhatIfOpen ? 'คะแนนจำลอง (What-If)' : 'คะแนนรวมที่คำนวณได้'}</div>
              <div class="tc-big-score">
                <strong data-live-score="${esc(prog.id)}">${ev.total.toFixed(2)}</strong>
                <span>/ 100</span>
              </div>
            </div>
            <div style="display:flex;flex-direction:column;gap:7px;align-items:flex-start">
              <span class="tc-chance-pill is-${ev.tier}" data-live-badge="${esc(prog.id)}">${ev.tierIcon} ${esc(ev.badgeText)}</span>
              <div style="font-size:13px;color:#4a3f72" data-live-diff="${esc(prog.id)}">
                เทียบต่ำสุดปี 68 (${ev.latest.min.toFixed(2)}): <b style="color:${ev.diff >= 0 ? '#0d8a5a' : '#c2255c'}">${sign}${ev.diff.toFixed(2)} คะแนน</b>
              </div>
            </div>
          </div>

          ${
            prog.gspt
              ? `<div class="tc-gspt-rule ${ev.gsptCheck.pass ? 'is-ok' : 'is-risk'}">
                  ${
                    ev.gsptCheck.pass
                      ? `✓ ผ่านเกณฑ์ขั้นต่ำ กสพท ครบทุกวิชา (คณิต1/อังกฤษ/ไทย/สังคม ≥ 30 และวิทย์รวม ${ev.gsptCheck.sciSum.toFixed(1)}/300 ≥ 90)`
                      : `⛔ ไม่ผ่านเกณฑ์ขั้นต่ำ กสพท 30%: ${esc(ev.gsptCheck.fails.join(' · '))}`
                  }
                </div>`
              : ''
          }

          ${
            isWhatIfOpen
              ? `<div class="tc-whatif no-print">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                    <strong style="font-size:13.5px;color:#3d1f9c">🎚️ ลองเลื่อนปรับคะแนนรายวิชา (ดูผลแบบเรียลไทม์)</strong>
                    <button type="button" class="tc-btn is-sm" id="tcResetWhatIf">คืนค่าเดิม</button>
                  </div>
                  <div class="tc-whatif-grid">
                    ${ev.breakdown
                      .map(
                        (b) => `
                      <div class="tc-slider-row">
                        <label>
                          <span>${esc(b.label)} (${b.weight}%)</span>
                          <b style="color:#5b34d6" data-slider-val="${esc(b.key)}">${b.score.toFixed(1)}</b>
                        </label>
                        <input type="range" min="0" max="100" step="0.5" value="${b.score.toFixed(1)}" data-whatif-slider="${esc(b.key)}" data-whatif-prog="${esc(prog.id)}" />
                      </div>`
                      )
                      .join('')}
                  </div>
                </div>`
              : ''
          }

          <div>
            <div style="font-family:var(--tc-font-h);font-size:13.5px;font-weight:800;color:#3d3268;margin-bottom:8px">⚖️ สัดส่วนค่าน้ำหนักเกณฑ์ที่ใช้</div>
            <div class="tc-w-grid">
              ${ev.breakdown
                .map(
                  (b) => `
                <div class="tc-w-item">
                  <div class="tc-w-top">
                    <strong>${esc(b.label)} (${b.score.toFixed(1)})</strong>
                    <span>${b.weight}% → +${b.earned.toFixed(2)}</span>
                  </div>
                  <div class="tc-bar"><i style="width:${Math.min(100, b.score).toFixed(1)}%"></i></div>
                </div>`
                )
                .join('')}
            </div>
          </div>

          <div>
            <div style="font-family:var(--tc-font-h);font-size:13.5px;font-weight:800;color:#3d3268;margin-bottom:8px">📅 สถิติคะแนนย้อนหลัง 3 ปี (TCAS66 – TCAS68)</div>
            <div class="tc-hist-wrap">
              ${renderHistorySvg(prog.history, ev.total)}
              <div class="tc-table-scroll">
                <table class="tc-table">
                  <thead>
                    <tr>
                      <th>ปีการศึกษา</th>
                      <th>สูงสุด (Max)</th>
                      <th>ต่ำสุด (Min)</th>
                      <th>เฉลี่ย (Mean)</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${prog.history
                      .map(
                        (h) => `
                      <tr>
                        <td><b>${esc(h.year)}</b></td>
                        <td>${h.max.toFixed(2)}</td>
                        <td class="is-min">${h.min.toFixed(2)}</td>
                        <td>${h.mean.toFixed(2)}</td>
                      </tr>`
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </article>`;
      })
      .join('');

    return `
      <section class="tc-card no-print">
        <div class="tc-card-head">
          <div>
            <h2>📊 ผลการคำนวณคะแนน &amp; วิเคราะห์โอกาสสอบติด</h2>
            <p>เปรียบเทียบคะแนนจริงกับสถิติย้อนหลัง 3 ปี (TCAS66–TCAS68) พร้อมจำลองดันคะแนนรายวิชาแบบเรียลไทม์</p>
          </div>
          <div class="tc-action-bar">
            <button type="button" class="tc-btn is-sm" id="tcEditScoresBtn">📝 ปรับแก้คะแนน</button>
            <button type="button" class="tc-btn is-sm" id="tcEditRanksBtn">🔀 จัดอันดับใหม่</button>
            <button type="button" class="tc-btn is-sm is-primary" id="tcShareLinkBtn">🔗 แชร์ผลคะแนน</button>
            <button type="button" class="tc-btn is-sm" id="tcCopySummaryBtn">📋 คัดลอกสรุปส่ง LINE</button>
            <button type="button" class="tc-btn is-sm" onclick="window.print()">🖨️ พิมพ์ / PDF</button>
          </div>
        </div>
      </section>

      ${strategyCard}
      ${mitoBox}
      ${cardsHtml}

      <section class="tc-promo no-print">
        <div>
          <h3>🚀 อยากดันคะแนน A-Level ชีวะ · เคมี · ฟิสิกส์ · คณิต ให้ทะลุ “อันดับปลอดภัย” ?</h3>
          <p>ฝึกทำข้อสอบจริงจับเวลากว่า 1,000+ ข้อ ย้อนหลัง 14 ปี พร้อมเฉลยละเอียด + น้อง Mito AI อธิบายรายข้อ หรือวางแผนยื่นพอร์ตรอบ 1 ควบคู่ได้เลย</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <a class="tc-btn is-primary" href="../exam/index.html">📝 เข้าคลังข้อสอบ 1,000+ ข้อ</a>
          <a class="tc-btn" href="../eport/index.html">📁 เตรียมพอร์ต ePort รอบ 1</a>
        </div>
      </section>
    `;
  }

  function renderPickModal() {
    if (modalSlotIdx < 0) return '';
    return `
      <div class="tc-modal-bg no-print" id="tcModalBg">
        <div class="tc-modal" role="dialog" aria-modal="true" aria-label="เลือกสาขาวิชา">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
            <strong style="font-family:var(--tc-font-h);font-size:18px;color:#1e163d">เลือกสาขาวิชาสำหรับ อันดับที่ ${modalSlotIdx + 1}</strong>
            <button type="button" class="tc-btn is-sm" id="tcCloseModal">✕ ปิด</button>
          </div>
          <div class="tc-filter-bar">
            <input type="search" class="tc-input" id="tcModalSearch" placeholder="🔍 พิมพ์ชื่อคณะ, มหาวิทยาลัย, หรือสาขา..." value="${esc(searchQ)}" />
            <select class="tc-select" id="tcModalUni">
              <option value="">🏛️ ทุกมหาวิทยาลัย (14 แห่ง)</option>
              ${UNIVERSITIES.map((u) => `<option value="${esc(u)}" ${uniFilter === u ? 'selected' : ''}>${esc(u)}</option>`).join('')}
            </select>
          </div>
          <div class="tc-cat-pills">
            ${CATEGORIES.map((c) => `<button type="button" class="tc-pill-btn ${catFilter === c.key ? 'is-on' : ''}" data-cat-btn="${esc(c.key)}">${esc(c.label)}</button>`).join('')}
          </div>
          <div class="tc-prog-grid" style="max-height:52vh">
            ${renderProgramCardsHtml(ranks[modalSlotIdx], 'data-assign-slot')}
          </div>
        </div>
      </div>`;
  }

  function render() {
    const activeCount = getActivePrograms().length;
    app.innerHTML = `
      <section class="tc-hero no-print">
        <div class="tc-crumb">หน้าแรก / TCAS / โปรแกรมคำนวณคะแนน TCAS รอบ 3</div>
        <div class="tc-hero-badge">TCAS69 – TCAS70 · Admission 10-Rank · กสพท. · NETSAT</div>
        <h1>โปรแกรม<span>คำนวณคะแนน TCAS</span></h1>
        <p>วางแผนจัด 10 อันดับ Admission และ กสพท. พร้อมตรวจเกณฑ์ขั้นต่ำ 30% อัตโนมัติ เทียบสถิติย้อนหลัง 3 ปี และจำลองดันคะแนนรายวิชา</p>
        <div class="tc-hero-meta">
          <span>🏛️ 51 สาขา · 14 มหาวิทยาลัย</span>
          <span>🩺 ตรวจขั้นต่ำ กสพท 30%</span>
          <span>⚡ โควตา NETSAT มข.</span>
          <span>🤖 น้อง Mito AI วิเคราะห์อันดับ</span>
        </div>
      </section>

      <div class="tc-modes no-print" role="tablist" aria-label="โหมดการคำนวณ TCAS">
        <button type="button" class="tc-mode-btn ${mode === 'rank10' ? 'is-active' : ''}" data-mode="rank10">
          <strong>🏆 จำลองจัด 10 อันดับ Admission</strong>
          <small>วางแผน 10 อันดับ myTCAS + กสพท.</small>
        </button>
        <button type="button" class="tc-mode-btn ${mode === 'single' ? 'is-active' : ''}" data-mode="single">
          <strong>🎯 คำนวณคณะที่สนใจ (รายคณะ)</strong>
          <small>เจาะลึกน้ำหนักคะแนน + จำลอง What-If</small>
        </button>
        <button type="button" class="tc-mode-btn ${mode === 'netsat' ? 'is-active' : ''}" data-mode="netsat">
          <strong>⚡ คำนวณคะแนน NETSAT (มข.)</strong>
          <small>โควตาภาคอีสาน มหาวิทยาลัยขอนแก่น</small>
        </button>
      </div>

      <nav class="tc-stepper no-print" aria-label="ขั้นตอนการคำนวณ">
        <button type="button" class="tc-step ${step === 1 ? 'is-active' : step > 1 ? 'is-done' : ''}" data-step="1">
          <span class="tc-step-dot">${step > 1 ? '✓' : '1'}</span>
          <span class="tc-step-txt"><small>ขั้นตอนที่ 1</small><strong>เลือกคณะ / อันดับ</strong></span>
        </button>
        <div class="tc-step-line ${step > 1 ? 'is-done' : ''}"></div>
        <button type="button" class="tc-step ${step === 2 ? 'is-active' : step > 2 ? 'is-done' : ''}" data-step="2">
          <span class="tc-step-dot">${step > 2 ? '✓' : '2'}</span>
          <span class="tc-step-txt"><small>ขั้นตอนที่ 2</small><strong>กรอกคะแนนสอบ</strong></span>
        </button>
        <div class="tc-step-line ${step > 2 ? 'is-done' : ''}"></div>
        <button type="button" class="tc-step ${step === 3 ? 'is-active' : ''}" data-step="3" ${activeCount === 0 ? 'disabled' : ''}>
          <span class="tc-step-dot">3</span>
          <span class="tc-step-txt"><small>ขั้นตอนที่ 3</small><strong>วิเคราะห์ผล &amp; โอกาส</strong></span>
        </button>
      </nav>

      ${toastMsg ? `<div class="tc-toast is-${toastTone} no-print">${esc(toastMsg)}</div>` : ''}

      ${step === 1 ? renderStep1() : step === 2 ? renderStep2() : renderStep3()}
      ${renderPickModal()}
    `;

    bindEvents();
  }

  function bindEvents() {
    app.querySelectorAll('[data-mode]').forEach((b) => {
      b.onclick = () => {
        mode = b.dataset.mode;
        step = 1;
        searchQ = '';
        uniFilter = '';
        catFilter = '';
        openWhatIfId = '';
        mitoOut = '';
        saveLocal();
        render();
      };
    });

    app.querySelectorAll('[data-step]').forEach((b) => {
      b.onclick = () => {
        const next = Number(b.dataset.step);
        if (next === 3 && !getActivePrograms().length) return;
        step = next;
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      };
    });

    app.querySelectorAll('[data-pick-slot]').forEach((b) => {
      b.onclick = () => { modalSlotIdx = Number(b.dataset.pickSlot); render(); };
    });
    app.querySelectorAll('[data-clear-slot]').forEach((b) => {
      b.onclick = () => { ranks[Number(b.dataset.clearSlot)] = ''; saveLocal(); render(); };
    });
    app.querySelectorAll('[data-move-up]').forEach((b) => {
      b.onclick = () => {
        const i = Number(b.dataset.moveUp);
        [ranks[i - 1], ranks[i]] = [ranks[i], ranks[i - 1]];
        saveLocal();
        render();
      };
    });
    app.querySelectorAll('[data-move-down]').forEach((b) => {
      b.onclick = () => {
        const i = Number(b.dataset.moveDown);
        [ranks[i + 1], ranks[i]] = [ranks[i], ranks[i + 1]];
        saveLocal();
        render();
      };
    });

    app.querySelector('#tcClearAllRanks')?.addEventListener('click', () => {
      ranks = Array(10).fill('');
      saveLocal();
      render();
    });
    app.querySelector('#tcAutoSortBtn')?.addEventListener('click', autoSortRanksByStrategy);

    app.querySelectorAll('[data-assign-slot]').forEach((b) => {
      b.onclick = () => {
        const id = b.dataset.assignSlot;
        const dup = ranks.findIndex((x, idx) => x === id && idx !== modalSlotIdx);
        if (dup >= 0) {
          showToast(`สาขานี้อยู่ในอันดับที่ ${dup + 1} แล้วครับ`, 'warn');
          return;
        }
        ranks[modalSlotIdx] = id;
        modalSlotIdx = -1;
        saveLocal();
        render();
      };
    });

    app.querySelectorAll('[data-select-single]').forEach((b) => {
      b.onclick = () => {
        if (mode === 'netsat') netsatId = b.dataset.selectSingle;
        else singleId = b.dataset.selectSingle;
        saveLocal();
        render();
      };
    });

    const wireSearch = (el) => {
      if (!el) return;
      el.oninput = () => {
        const pos = el.selectionStart;
        searchQ = el.value;
        const grid = app.querySelector('.tc-prog-grid');
        if (grid) {
          const curId = modalSlotIdx >= 0 ? ranks[modalSlotIdx] : mode === 'netsat' ? netsatId : singleId;
          grid.innerHTML = renderProgramCardsHtml(curId, modalSlotIdx >= 0 ? 'data-assign-slot' : 'data-select-single');
          bindProgramCardClicks();
        }
        try { el.setSelectionRange(pos, pos); } catch {}
      };
    };
    wireSearch(app.querySelector('#tcSearchInp'));
    wireSearch(app.querySelector('#tcModalSearch'));

    app.querySelector('#tcUniSel')?.addEventListener('change', (e) => { uniFilter = e.target.value; render(); });
    app.querySelector('#tcModalUni')?.addEventListener('change', (e) => { uniFilter = e.target.value; render(); });
    app.querySelectorAll('[data-cat-btn]').forEach((b) => {
      b.onclick = () => { catFilter = b.dataset.catBtn; render(); };
    });

    app.querySelector('#tcCloseModal')?.addEventListener('click', () => { modalSlotIdx = -1; render(); });
    app.querySelector('#tcModalBg')?.addEventListener('click', (e) => {
      if (e.target.id === 'tcModalBg') { modalSlotIdx = -1; render(); }
    });

    app.querySelector('#tcGoStep2')?.addEventListener('click', () => { step = 2; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
    app.querySelector('#tcBackStep1')?.addEventListener('click', () => { step = 1; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
    app.querySelector('#tcGoStep3')?.addEventListener('click', () => { step = 3; openWhatIfId = ''; whatIfOverrides = {}; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); });

    app.querySelectorAll('[data-preset]').forEach((b) => { b.onclick = () => applyPreset(b.dataset.preset); });
    app.querySelector('#tcClearScores')?.addEventListener('click', () => {
      Object.keys(scores).forEach((k) => (scores[k] = ''));
      saveLocal();
      render();
    });
    app.querySelector('#tcCalcTgatAvg')?.addEventListener('click', () => {
      const avg = ((parseFloat(scores.tgat1) || 0) + (parseFloat(scores.tgat2) || 0) + (parseFloat(scores.tgat3) || 0)) / 3;
      scores.tgat = avg.toFixed(2);
      saveLocal();
      showToast(`✓ คำนวณ TGAT รวมเฉลี่ยได้ ${scores.tgat} คะแนนแล้วครับ`);
    });

    app.querySelectorAll('[data-score-key]').forEach((inp) => {
      inp.oninput = () => {
        scores[inp.dataset.scoreKey] = inp.value;
        saveLocal();
      };
      inp.onchange = () => {
        if (['tgat1', 'tgat2', 'tgat3', 'tpat1'].includes(inp.dataset.scoreKey)) render();
      };
    });

    app.querySelector('#tcEditScoresBtn')?.addEventListener('click', () => { step = 2; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
    app.querySelector('#tcEditRanksBtn')?.addEventListener('click', () => { step = 1; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); });

    app.querySelector('#tcShareLinkBtn')?.addEventListener('click', async () => {
      const url = buildShareUrl();
      try { await navigator.clipboard.writeText(url); } catch {}
      showToast('🔗 คัดลอกลิงก์ผลคำนวณคะแนน TCAS เรียบร้อยแล้ว! ส่งให้เพื่อนหรือเปิดกลับมาดูต่อได้ทันที');
    });

    app.querySelector('#tcCopySummaryBtn')?.addEventListener('click', async () => {
      const results = getActivePrograms().map((it) => ({ ...it, ev: evaluateProgram(it.prog) }));
      const txt = buildTextSummary(results);
      try { await navigator.clipboard.writeText(txt); } catch {}
      showToast('📋 คัดลอกสรุปผลคะแนนพร้อมลิงก์ส่งเข้า LINE เรียบร้อยแล้ว!');
    });

    app.querySelector('#tcRunMitoBtn')?.addEventListener('click', () => {
      const results = getActivePrograms().map((it) => ({ ...it, ev: evaluateProgram(it.prog) }));
      runMitoStrategy(results);
    });

    app.querySelectorAll('[data-toggle-whatif]').forEach((b) => {
      b.onclick = () => {
        const id = b.dataset.toggleWhatif;
        if (openWhatIfId === id) {
          openWhatIfId = '';
          whatIfOverrides = {};
        } else {
          openWhatIfId = id;
          whatIfOverrides = {};
          const p = findProgram(id);
          Object.keys(p?.weights || {}).forEach((k) => (whatIfOverrides[k] = getNormalizedScore(k)));
        }
        render();
      };
    });

    app.querySelector('#tcResetWhatIf')?.addEventListener('click', () => {
      const p = findProgram(openWhatIfId);
      whatIfOverrides = {};
      Object.keys(p?.weights || {}).forEach((k) => (whatIfOverrides[k] = getNormalizedScore(k)));
      render();
    });

    app.querySelectorAll('[data-whatif-slider]').forEach((sl) => {
      sl.oninput = () => {
        const key = sl.dataset.whatifSlider;
        const pid = sl.dataset.whatifProg;
        whatIfOverrides[key] = parseFloat(sl.value);
        const valEl = app.querySelector(`[data-slider-val="${key}"]`);
        if (valEl) valEl.textContent = Number(sl.value).toFixed(1);
        const p = findProgram(pid);
        if (p) {
          const ev = evaluateProgram(p, whatIfOverrides);
          const scEl = app.querySelector(`[data-live-score="${pid}"]`);
          const bdEl = app.querySelector(`[data-live-badge="${pid}"]`);
          const dfEl = app.querySelector(`[data-live-diff="${pid}"]`);
          if (scEl) scEl.textContent = ev.total.toFixed(2);
          if (bdEl) {
            bdEl.className = `tc-chance-pill is-${ev.tier}`;
            bdEl.textContent = `${ev.tierIcon} ${ev.badgeText}`;
          }
          if (dfEl) {
            const sgn = ev.diff >= 0 ? '+' : '';
            dfEl.innerHTML = `เทียบต่ำสุดปี 68 (${ev.latest.min.toFixed(2)}): <b style="color:${ev.diff >= 0 ? '#0d8a5a' : '#c2255c'}">${sgn}${ev.diff.toFixed(2)} คะแนน</b>`;
          }
        }
      };
    });
  }

  function bindProgramCardClicks() {
    app.querySelectorAll('[data-assign-slot]').forEach((b) => {
      b.onclick = () => {
        const id = b.dataset.assignSlot;
        const dup = ranks.findIndex((x, idx) => x === id && idx !== modalSlotIdx);
        if (dup >= 0) { showToast(`สาขานี้อยู่ในอันดับที่ ${dup + 1} แล้วครับ`, 'warn'); return; }
        ranks[modalSlotIdx] = id;
        modalSlotIdx = -1;
        saveLocal();
        render();
      };
    });
    app.querySelectorAll('[data-select-single]').forEach((b) => {
      b.onclick = () => {
        if (mode === 'netsat') netsatId = b.dataset.selectSingle;
        else singleId = b.dataset.selectSingle;
        saveLocal();
        render();
      };
    });
  }

  loadInitialState();
  render();
})();
