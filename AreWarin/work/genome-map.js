/* 3D Holographic Chloroplast Genome Atlas V16.1 — Auto-Assembling 131-Gene Ring, Scatter/Reassemble, 3D Tilt, Orbit Spin & Live Gene Search.
   Educational schematic only; internal weights are NOT actual annotation coordinates. */
(() => {
  'use strict';
  const section = document.getElementById('genome-explorer');
  if (!section || section.hidden) return;
  const $ = s => section.querySelector(s);

  const group = {
    a:['Photosystem I','ระบบแสง I','Photosystem I transfers electrons for NADPH production.','ระบบแสง I ส่งอิเล็กตรอนเพื่อสร้าง NADPH','#10b981'],
    b:['Photosystem II','ระบบแสง II','Photosystem II participates in splitting water and releasing oxygen.','ระบบแสง II เกี่ยวข้องกับการแยกน้ำและปลดปล่อยออกซิเจน','#34d399'],
    c:['Cytochrome b6/f','ไซโตโครม b6/f','Transfers electrons and contributes to the proton gradient.','ลำเลียงอิเล็กตรอนและช่วยสร้างความต่างระดับโปรตอน','#fb7185'],
    d:['ATP synthase','เอทีพีซินเทส','Uses a proton gradient to produce ATP.','ใช้ความต่างระดับโปรตอนในการสร้าง ATP','#f59e0b'],
    e:['NADH dehydrogenase','เอ็นเอดีเอชดีไฮโดรจีเนส','Participates in plastid electron transport and energy balance.','เกี่ยวข้องกับการถ่ายทอดอิเล็กตรอนและสมดุลพลังงาน','#38bdf8'],
    f:['RuBisCO','รูบิสโก','Key enzyme involved in carbon fixation.','เอนไซม์สำคัญที่เกี่ยวข้องกับการตรึงคาร์บอน','#06b6d4'],
    g:['RNA polymerase','อาร์เอ็นเอโพลีเมอเรส','Transcribes chloroplast genes into RNA.','ถอดรหัสยีนในคลอโรพลาสต์เป็น RNA','#3b82f6'],
    h:['Ribosomal SSU','ไรโบโซมหน่วยย่อยเล็ก','Protein components of the small ribosomal subunit.','องค์ประกอบโปรตีนของไรโบโซมหน่วยย่อยเล็ก','#8b5cf6'],
    i:['Ribosomal LSU','ไรโบโซมหน่วยย่อยใหญ่','Protein components of the large ribosomal subunit.','องค์ประกอบโปรตีนของไรโบโซมหน่วยย่อยใหญ่','#a78bfa'],
    j:['tRNA','ทีอาร์เอ็นเอ','Carries amino acids for protein translation.','นำกรดอะมิโนมาใช้ในการแปลรหัสเป็นโปรตีน','#fbbf24'],
    k:['rRNA','อาร์อาร์เอ็นเอ','Structural RNA component of the ribosome.','RNA ที่เป็นองค์ประกอบโครงสร้างไรโบโซม','#2dd4bf'],
    l:['clpP / matK','clpP / matK','Involved in protein degradation and intron splicing.','เกี่ยวข้องกับการสลายโปรตีนและการตัดต่ออินทรอน','#f472b6'],
    m:['Other genes','ยีนอื่น ๆ','Genes with various biological roles.','ยีนที่มีหน้าที่ทางชีวภาพหลากหลาย','#94a3b8'],
    n:['ycf','วายซีเอฟ','Conserved open-reading-frame genes with varied or uncertain functions.','กลุ่มยีนกรอบการอ่านที่มีหน้าที่หลากหลายหรือยังไม่ทราบชัดเจน','#c084fc']
  };

  const LSC = "trnH-GUG:75j+ psbA:1062b- trnK-UUU:70j- matK:1530l- rps16:880h- trnQ-UUG:72j- psbK:186b+ psbI:111b+ trnS-GCU:88j+ trnG-UCC:72j+ atpA:1530d- atpF:555d- atpH:246d- atpI:744d- rps2:711h- rpoC2:4122g- rpoC1:2055g- rpoB:3213g- trnC-GCA:71j+ petN:90c+ psbM:105b- trnD-GUC:74j- trnY-GUA:83j- trnE-UUC:72j- trnT-GGU:73j+ psbD:1062b+ psbC:1422b+ trnS-UGA:88j- psbZ:189b+ trnG-GCC:71j+ trnfM-CAU:74j- rps14:303h- psaB:2205a- psaA:2253a- ycf3:507n- trnS-GGA:87j+ rps4:606h- trnT-UGU:72j- trnL-UAA:87j+ trnF-GAA:73j- ndhJ:477e- ndhK:687e- ndhC:363e- trnV-UAC:72j- trnM-CAU:73j+ atpE:402d- atpB:1497d- rbcL:1431f+ accD:1500m+ psaI:111a+ ycf4:555n- cemA:690m+ petA:963c+ psbJ:120b- psbL:117b- psbF:120b- psbE:252b- petL:96c+ petG:114c+ trnW-CCA:74j- trnP-UGG:74j- psaJ:138a+ rpl33:201i- rps18:225h- rpl20:360i- rps12:372h- clpP:600l- psbB:1527b+ psbT:105b+ psbN:132b- psbH:225b+ petB:648c+ petD:525c+ rpoA:1017g- rps11:417h- rpl36:114i- infA:324m- rps8:405h- rpl14:369i- rpl16:405i- rps3:657h- rpl22:477i- rps19:279h-";
  const IR = "rpl2:825i- rpl23:282i- trnI-CAU:77j+ ycf2:6800n- trnL-CAA:83j+ ndhB:1533e- rps7:468h- rps12:372h- trnV-GAC:72j+ rrn16:1490k+ trnI-GAU:70j+ trnA-UGC:72j+ rrn23:2810k+ rrn4.5:103k+ rrn5:121k+ trnR-ACG:72j+ trnN-GUU:72j-";
  const SSC = "ycf1:1100n+ ndhF:2127e- rpl32:171i- trnL-UAG:85j- ccsA:969m- ndhD:1503e- psaC:246a- ndhE:306e- ndhG:531e- ndhI:606e- ndhA:1086e- ndhH:1182e- rps15:273h- ycf1:5400n+";
  const regions = [['LSC',0,.5,LSC],['IRB',.5,.672,IR],['SSC',.672,.828,SSC],['IRA',.828,1,IR]];

  const pos = (r, a) => { a = a * Math.PI / 180; return [400 + r * Math.sin(a), 400 - r * Math.cos(a)]; };
  const fmt = v => v.toFixed(1);
  const sector = (ri, ro, a0, a1) => {
    const [a,b] = pos(ro, a0), [c,d] = pos(ro, a1), [e,f] = pos(ri, a1), [h,k] = pos(ri, a0);
    return `M${fmt(a)} ${fmt(b)}A${ro} ${ro} 0 0 0 ${fmt(c)} ${fmt(d)}L${fmt(e)} ${fmt(f)}A${ri} ${ri} 0 0 1 ${fmt(h)} ${fmt(k)}Z`;
  };

  let seed = 11;
  const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

  const genes = [];
  regions.forEach(([region, start, end, str]) => {
    let set = str.split(' ').map(item => {
      const m = item.match(/^(.+):(\d+)([a-n])([+-])$/);
      if (!m) throw new Error('Malformed schematic gene segment');
      return { name: m[1], weight: +m[2], cat: m[3], strand: m[4] };
    });
    if (region === 'IRA') set = set.reverse().map(g => ({ ...g, strand: g.strand === '+' ? '-' : '+' }));
    const widths = set.map(g => Math.max(Math.pow(g.weight, .72), 38));
    const total = widths.reduce((a, b) => a + b, 0);
    const span = (end - start) * 360;
    let angle = 90 - start * 360;
    set.forEach((g, i) => { g.region = region; g.angle = angle; g.span = span * widths[i] / total; angle -= g.span; genes.push(g); });
  });

  const ring = $('#genomeRing'), layer = $('#genomeGenes'), svg = $('#genomeSvg');
  if (!ring || !layer || !svg) return;

  let backbone = '<defs><radialGradient id="genomeCoreGlow" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#10b981" stop-opacity="0.22"/><stop offset="65%" stop-color="#06b6d4" stop-opacity="0.06"/><stop offset="100%" stop-color="#06b6d4" stop-opacity="0"/></radialGradient><linearGradient id="genomeSweepGrad" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#34d399" stop-opacity="0.32"/><stop offset="100%" stop-color="#34d399" stop-opacity="0"/></linearGradient></defs>';
  backbone += '<circle cx="400" cy="400" r="345" fill="url(#genomeCoreGlow)"/>';
  backbone += '<circle class="genome-guide" cx="400" cy="400" r="338"/><circle class="genome-guide" cx="400" cy="400" r="314"/><circle class="genome-guide" cx="400" cy="400" r="259"/><circle class="genome-guide" cx="400" cy="400" r="284"/>';
  let dial = '';
  for (let a = 0; a < 360; a += 15) {
    const [x1,y1] = pos(308, a), [x2,y2] = pos(a % 45 === 0 ? 324 : 316, a);
    dial += `M${fmt(x1)} ${fmt(y1)}L${fmt(x2)} ${fmt(y2)}`;
  }
  backbone += `<path stroke="#38bdf8" stroke-opacity="0.45" stroke-width="1.2" fill="none" d="${dial}"/>`;
  backbone += '<path class="genome-radar-sweep" d="M400 400 L400 62 A338 338 0 0 1 638 160 Z" fill="url(#genomeSweepGrad)"/>';
  regions.forEach(([r,s,e]) => { backbone += `<path class="genome-region ${r==='LSC'?'ls':r==='SSC'?'ss':'ir'}" d="${sector(204,240,90-360*s,90-360*e)}"/>`; });
  let ticks = '';
  for (let a = 0; a < 360; a += 1.2) {
    const v = 7 + 11 * Math.abs(Math.sin(a * .37) + Math.sin(a * 1.9 + 2) * .6) + random() * 6;
    const [x1,y1] = pos(206, a), [x2,y2] = pos(206 + v, a);
    ticks += `M${fmt(x1)} ${fmt(y1)}L${fmt(x2)} ${fmt(y2)}`;
  }
  backbone += `<path class="genome-ticks" d="${ticks}"/>`;
  [0,.5,.672,.828].forEach(s => {
    const [x1,y1] = pos(198, 90 - 360 * s), [x2,y2] = pos(246, 90 - 360 * s);
    backbone += `<path class="genome-junction" d="M${fmt(x1)} ${fmt(y1)}L${fmt(x2)} ${fmt(y2)}"/>`;
  });
  [['LSC',.25],['IRB',.586],['SSC',.75],['IRA',.914]].forEach(([t,s]) => {
    const [x,y] = pos(222, 90 - 360 * s);
    backbone += `<text class="genome-region-label" x="${fmt(x)}" y="${fmt(y)}">${t}</text>`;
  });
  ring.innerHTML = backbone;

  let markup = '';
  genes.forEach((g, i) => {
    const [ri, ro] = g.strand === '+' ? [248, 270] : [273, 295];
    const mid = (g.angle - g.span / 2) * Math.PI / 180;
    markup += `<g class="genome-segment" id="genome-g-${i}"><path d="${sector(ri,ro,g.angle-.1,g.angle-g.span+.1)}" fill="${group[g.cat][4]}" style="--x:${fmt(Math.sin(mid)*8)}px;--y:${fmt(-Math.cos(mid)*8)}px"/></g>`;
    const dist = 190 + random() * 320, tangent = (random() - .5) * 240;
    g.offsetX = Math.sin(mid) * dist + Math.cos(mid) * tangent;
    g.offsetY = -Math.cos(mid) * dist + Math.sin(mid) * tangent;
    g.rotation = (random() - .5) * 290;
    g.scale = .35 + random() * .45;
    g.start = (.55 * random() + .45 * i / genes.length) * .62;
    g.duration = .34;
    g.progress = 0;
  });
  layer.innerHTML = markup;
  genes.forEach((g, i) => { g.el = $('#genome-g-' + i); g.path = g.el.firstElementChild; });
  $('#genomeTotal').textContent = genes.length;

  let lang = document.documentElement.lang === 'en' ? 'en' : 'th';
  let pinned = null, hovered = null, searchQuery = '';
  const legend = $('#genomeLegend'), selected = $('#genomeSelected'), defaultCenter = $('#genomeDefault');
  const searchInput = $('#genomeSearch');
  const assembleBtn = $('#genomeAssembleNow');
  const tiltBtn = $('#genomeTiltToggle'), spinBtn = $('#genomeSpinToggle');
  const mapShell = $('.genome-map-shell'), stageEl = $('#genomeStage');

  function label(key) { const g = group[key]; return lang === 'th' ? g[1] : g[0]; }

  function info(g) {
    if (!g) { selected.hidden = true; defaultCenter.hidden = false; return; }
    selected.hidden = false; defaultCenter.hidden = true;
    $('#genomeSelectedName').textContent = g.name;
    const catEl = $('#genomeSelectedCategory');
    catEl.textContent = label(g.cat);
    catEl.style.color = group[g.cat][4];
    $('#genomeSelectedDesc').textContent = group[g.cat][lang === 'th' ? 3 : 2];
    const strandLabel = g.strand === '+' ? (lang === 'th' ? '+ สายบวก' : '+ Forward') : (lang === 'th' ? '− สายลบ' : '− Reverse');
    $('#genomeSelectedRegion').textContent = `${g.region} · ${strandLabel}`;
  }

  function highlight(cat) {
    genes.forEach(g => g.path.classList.toggle('genome-highlight', Boolean(cat && g.cat === cat)));
    svg.classList.toggle('genome-dim', Boolean(cat || hovered || searchQuery));
    legend.querySelectorAll('button').forEach(b => {
      const active = b.dataset.cat === cat;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function buildLegend() {
    legend.replaceChildren();
    for (const key in group) {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.cat = key;
      b.className = 'genome-chip';
      b.setAttribute('aria-pressed', key === pinned ? 'true' : 'false');
      b.innerHTML = `<span class="genome-chip-color" style="background:${group[key][4]}"></span><span></span>`;
      b.lastChild.textContent = label(key);
      b.addEventListener('mouseenter', () => { if (!searchQuery) highlight(key); });
      b.addEventListener('mouseleave', () => { if (!searchQuery) highlight(pinned); });
      b.addEventListener('click', () => {
        if (searchInput) { searchInput.value = ''; searchQuery = ''; }
        pinned = pinned === key ? null : key;
        highlight(pinned);
      });
      legend.append(b);
    }
    if (!searchQuery) highlight(pinned);
  }

  function selectGene(g) {
    if (hovered && hovered !== g) hovered.path.classList.remove('genome-on');
    hovered = g;
    svg.classList.toggle('genome-dim', Boolean(hovered || pinned || searchQuery));
    if (g) { g.path.classList.add('genome-on'); layer.append(g.el); }
    info(g);
  }

  function applySearch(raw) {
    searchQuery = (raw || '').trim().toLowerCase();
    if (!searchQuery) {
      genes.forEach(g => g.path.classList.remove('genome-highlight'));
      selectGene(null);
      highlight(pinned);
      return;
    }
    if (current < 0.99) playAssembly(false);
    pinned = null;
    const matches = genes.filter(g => g.name.toLowerCase().includes(searchQuery) || label(g.cat).toLowerCase().includes(searchQuery));
    genes.forEach(g => g.path.classList.toggle('genome-highlight', matches.includes(g)));
    svg.classList.add('genome-dim');
    if (matches.length > 0) {
      const exact = matches.find(g => g.name.toLowerCase() === searchQuery) || matches[0];
      selectGene(exact);
    } else {
      selectGene(null);
    }
  }

  searchInput?.addEventListener('input', e => applySearch(e.target.value));

  function locate(event) {
    const r = svg.getBoundingClientRect();
    const k = 800 / r.width;
    const x = (event.clientX - r.left) * k - 400;
    const y = (event.clientY - r.top) * k - 400;
    const rad = Math.hypot(x, y);
    const angle = (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360;
    if (rad > 244 && rad < 299) {
      const strand = rad < 271.5 ? '+' : '-';
      for (const g of genes) {
        if (g.strand !== strand || g.progress < .85) continue;
        let d = ((g.angle - angle) % 360 + 360) % 360;
        if (d > 180) d -= 360;
        if (d >= -.25 && d <= g.span + .25) return g;
      }
    }
    return null;
  }

  svg.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const g = locate(e); if (g || !searchQuery) selectGene(g); });
  svg.addEventListener('pointerdown', e => { const g = locate(e); if (g) selectGene(g); });
  svg.addEventListener('pointerleave', () => { if (!searchQuery) { selectGene(null); highlight(pinned); } });

  $('#genomeReset')?.addEventListener('click', () => {
    pinned = null; searchQuery = '';
    if (searchInput) searchInput.value = '';
    selectGene(null);
    highlight(null);
  });

  let tiltOn = true, spinOn = false;
  tiltBtn?.addEventListener('click', () => {
    tiltOn = !tiltOn;
    tiltBtn.classList.toggle('is-active', tiltOn);
    tiltBtn.setAttribute('aria-pressed', tiltOn ? 'true' : 'false');
    if (!tiltOn) { svg.style.setProperty('--g-rx', '0deg'); svg.style.setProperty('--g-ry', '0deg'); }
  });
  spinBtn?.addEventListener('click', () => {
    spinOn = !spinOn;
    spinBtn.classList.toggle('is-active', spinOn);
    spinBtn.setAttribute('aria-pressed', spinOn ? 'true' : 'false');
    stageEl?.classList.toggle('genome-orbit-spin', spinOn);
  });

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (mapShell && !reduce) {
    mapShell.addEventListener('pointermove', e => {
      if (!tiltOn || e.pointerType === 'touch') return;
      const r = mapShell.getBoundingClientRect();
      const px = (e.clientX - r.left) / Math.max(1, r.width) - 0.5;
      const py = (e.clientY - r.top) / Math.max(1, r.height) - 0.5;
      svg.style.setProperty('--g-rx', `${(-py * 16).toFixed(2)}deg`);
      svg.style.setProperty('--g-ry', `${(px * 16).toFixed(2)}deg`);
    }, { passive: true });
    mapShell.addEventListener('pointerleave', () => {
      svg.style.setProperty('--g-rx', '0deg');
      svg.style.setProperty('--g-ry', '0deg');
    }, { passive: true });
  }

  const clamp = x => Math.max(0, Math.min(1, x));
  const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  let current = 0, animFrame = null, animStart = 0, animating = false, hasPlayed = false, lastPhase = -1;

  function draw(progress) {
    let count = 0;
    for (const g of genes) {
      const t = clamp((progress - g.start) / g.duration);
      const ease = 1 - Math.pow(1 - t, 3);
      const rest = 1 - ease;
      g.progress = t;
      g.el.style.transform = `translate(${(g.offsetX * rest).toFixed(1)}px,${(g.offsetY * rest).toFixed(1)}px) rotate(${(g.rotation * rest).toFixed(1)}deg) scale(${(1 + (g.scale - 1) * rest).toFixed(3)})`;
      g.el.style.opacity = Math.max(0.28, Math.min(1, t * 3.5));
      if (t >= 1) count++;
    }
    const k = Math.max(0.18, smooth(.35, .88, progress));
    ring.style.opacity = k;
    ring.style.transform = `scale(${.94 + .06 * k})`;
    stageEl?.classList.toggle('is-complete', progress > .95);
    $('#genomeAssembled').textContent = count;
    $('#genomeProgress').style.transform = `scaleX(${progress})`;
    $('#genomeProgressPercent').textContent = Math.round(progress * 100) + '%';
    const phase = progress < .15 ? 0 : progress < .96 ? 1 : 2;
    if (phase !== lastPhase) { lastPhase = phase; setHint(phase); }
  }

  function setHint(phase) {
    const hints = lang === 'th'
      ? ['เตรียมประกอบชิ้นส่วนยีนคลอโรพลาสต์…', 'กำลังประกอบชิ้นส่วนยีน 131 ตำแหน่งเข้าสู่วงจีโนม…', 'ประกอบครบแล้ว — ชี้ แตะ หรือค้นหาชื่อยีน (เช่น rbcL, psbA, matK)']
      : ['Preparing chloroplast gene segments…', 'Assembling 131 chloroplast gene segments into ring…', 'Assembled — hover, tap, or search any gene (e.g. rbcL, psbA, matK)'];
    const h = $('#genomeHint');
    if (h) h.textContent = hints[phase];
  }

  function step(now) {
    animFrame = null;
    if (!section.isConnected || !animating) return;
    const elapsed = (now - animStart) / 2200;
    const t = clamp(elapsed);
    current = 1 - Math.pow(1 - t, 3);
    draw(current);
    if (t < 1) {
      animFrame = requestAnimationFrame(step);
    } else {
      animating = false;
      current = 1;
      draw(1);
    }
  }

  function playAssembly(fromScratch) {
    hasPlayed = true;
    if (reduce) { current = 1; draw(1); return; }
    if (fromScratch) { current = 0; draw(0); }
    animating = true;
    animStart = performance.now();
    if (animFrame === null) animFrame = requestAnimationFrame(step);
  }

  assembleBtn?.addEventListener('click', () => playAssembly(true));

  function updateLang(next) {
    lang = next === 'en' ? 'en' : 'th';
    buildLegend();
    setHint(lastPhase === -1 ? 0 : lastPhase);
    if (assembleBtn) assembleBtn.textContent = lang === 'th' ? 'ประกอบวงจีโนมใหม่ ✦' : 'Reassemble Ring ✦';
    if (searchInput) searchInput.placeholder = lang === 'th' ? 'ค้นหายีน เช่น rbcL, psbA, matK…' : 'Search gene e.g. rbcL, psbA, matK…';
    if (hovered) info(hovered);
  }

  document.addEventListener('portfolio:language', e => updateLang(e.detail.lang));
  updateLang(lang);

  // Start partially visible in cosmic scatter, then auto-assemble as soon as section enters view!
  if (reduce) {
    current = 1;
    draw(1);
  } else {
    draw(0.08);
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(entries => {
        if (entries[0]?.isIntersecting && !hasPlayed) {
          playAssembly(true);
          io.disconnect();
        }
      }, { threshold: 0.18 });
      io.observe(section);
    } else {
      playAssembly(true);
    }
  }
})();
