/* ============================================================================
   BioAre Scientific Typography Formatter (v30.91)
   Automatically formats Thai Biology & Chemistry text cleanly:
   - Chemical formulas: CO2 -> CO₂, H2O -> H₂O, C6H12O6 -> C₆H₁₂O₆, Ca(OH)2 -> Ca(OH)₂
   - Biochemical coenzymes & ions: NAD+, NADP+, FADH2, H+, OH-, Ca2+, Mg2+, Fe3+,
     NH4+, HCO3-, CO3^2-, SO4^2-, PO4^3-, H2PO4-, HPO4^2-, NO3-, Cl-, Na+, K+
   - Exponents & units: 10^6, 10^-3, cm^2, cm^3, dm^-3, m^2, H_2O, Ca^{2+}
   - Arrows: -> -> →
   - Scientific names (Binomial Nomenclature): Homo sapiens, Escherichia coli,
     E. coli, Oryza sativa, Plasmodium sp. (italicizes Genus/species, keeps sp./spp. roman!)
   - Zero false positives on: G3P, P680, P700, B12, A-level, H-bond, Calvin cycle, Ch01
   ============================================================================ */
(() => {
  'use strict';

  const esc = (v) =>
    String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const SPREADSHEET_MONTH_MAP = {
    jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
    jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12
  };

  // Restore fractions & ratios accidentally converted to Date/Time by Google Sheets / Excel
  function fixSpreadsheetDateFraction(raw) {
    let s = String(raw ?? '');
    if (!s) return '';
    // 1. Ratio turned into 1899-12-30 Time (e.g. 1:2:1 or 3:1)
    s = s.replace(
      /(?:Fri|Sat|Sun)\s+Dec\s+(?:30|31)\s+1899\s+(\d{2}):(\d{2}):(\d{2})\s+GMT[+-]\d{4}(?:\s*\([^)]*\))?/g,
      (_, hh, mm, ss) => {
        const h = parseInt(hh, 10);
        const m = parseInt(mm, 10);
        const sec = parseInt(ss, 10);
        return sec > 0 ? `${h}:${m}:${sec}` : `${h}:${m}`;
      }
    );
    // 2. Fraction turned into Date (e.g. 1/2 -> Mon Feb 01 2027 00:00:00 GMT+0700 (เวลาอินโดจีน))
    s = s.replace(
      /(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{1,2})\s+(?:19|20)\d{2}\s+00:00:00\s+GMT[+-]\d{4}(?:\s*\([^)]*\))?/g,
      (full, mon, day) => {
        const m = SPREADSHEET_MONTH_MAP[mon.toLowerCase()];
        return m ? `${parseInt(day, 10)}/${m}` : full;
      }
    );
    const trimmed = s.trim();
    // 3. Full-cell ISO timestamp from spreadsheet Date cell
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/.test(trimmed)) {
      const dt = new Date(trimmed);
      if (!Number.isNaN(dt.getTime())) {
        const th = new Date(dt.getTime() + 7 * 3600 * 1000);
        const yr = th.getUTCFullYear();
        const mo = th.getUTCMonth() + 1;
        const da = th.getUTCDate();
        const hh = th.getUTCHours();
        const mm = th.getUTCMinutes();
        const ss = th.getUTCSeconds();
        if (yr === 1899 && mo === 12 && (da === 30 || da === 31)) {
          return ss > 0 ? `${hh}:${mm}:${ss}` : `${hh}:${mm}`;
        }
        if (yr >= 1901 && hh === 0 && mm === 0 && ss === 0) {
          return `${da}/${mo}`;
        }
      }
    }
    // 4. Full-cell short Excel date (e.g. "1-Feb" -> "1/2")
    const shortDm = trimmed.match(/^(\d{1,2})-(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)$/i);
    if (shortDm) {
      const m = SPREADSHEET_MONTH_MAP[shortDm[2].toLowerCase()];
      if (m) return `${parseInt(shortDm[1], 10)}/${m}`;
    }
    return s;
  }

  // Valid periodic table element symbols (2-letter before 1-letter for greedy match)
  const ELEMENTS = new Set([
    'He','Li','Be','Ne','Na','Mg','Al','Si','Cl','Ar','Ca','Sc','Ti','Cr','Mn','Fe','Co','Ni','Cu','Zn','Ga','Ge','As','Se','Br','Kr',
    'Rb','Sr','Zr','Nb','Mo','Tc','Ru','Rh','Pd','Ag','Cd','In','Sn','Sb','Te','Xe','Cs','Ba','La','Ce','Pr','Nd','Pm','Sm','Eu','Gd',
    'Tb','Dy','Ho','Er','Tm','Yb','Lu','Hf','Ta','Re','Os','Ir','Pt','Au','Hg','Tl','Pb','Bi','Po','At','Rn','Fr','Ra','Ac','Th','Pa','Np','Pu',
    'H','B','C','N','O','F','P','S','K','V','Y','I','W','U','D'
  ]);

  // Curated Thai High-School / A-Level / POSN Biology Genera (for zero-false-positive binomial italics)
  const BIO_GENERA = new Set([
    'Homo','Australopithecus','Pan','Gorilla','Pongo','Macaca','Canis','Felis','Panthera','Elephas','Bos','Sus','Equus','Ovis','Capra',
    'Gallus','Mus','Rattus','Oryctolagus','Cavia','Mesocricetus','Danio','Xenopus','Rana','Bufo','Columba','Struthio','Spheniscus',
    'Ornithorhynchus','Tachyglossus','Macropus','Balaenoptera','Delphinus','Tursiops','Archaeopteryx','Latimeria','Branchiostoma','Amphioxus',
    'Escherichia','Staphylococcus','Streptococcus','Bacillus','Clostridium','Lactobacillus','Mycobacterium','Vibrio','Salmonella','Shigella',
    'Pseudomonas','Agrobacterium','Rhizobium','Azotobacter','Nitrosomonas','Nitrobacter','Helicobacter','Treponema','Neisseria','Chlamydia',
    'Mycoplasma','Yersinia','Corynebacterium','Bordetella','Rickettsia','Thermus','Halobacterium','Methanobacterium','Methanococcus','Sulfolobus',
    'Anabaena','Nostoc','Oscillatoria','Spirulina','Arthrospira','Gloeocapsa','Prochlorococcus','Streptomyces','Haemophilus','Klebsiella','Proteus',
    'Saccharomyces','Candida','Penicillium','Aspergillus','Rhizopus','Mucor','Neurospora','Agaricus','Amanita','Puccinia','Ustilago','Fusarium',
    'Trichoderma','Claviceps','Morchella','Tuber','Volvariella','Pleurotus','Lentinus','Ganoderma','Schizosaccharomyces',
    'Plasmodium','Paramecium','Amoeba','Entamoeba','Euglena','Trypanosoma','Leishmania','Giardia','Trichomonas','Toxoplasma','Balantidium',
    'Chlamydomonas','Chlorella','Spirogyra','Volvox','Ulva','Laminaria','Sargassum','Fucus','Macrocystis','Porphyra','Gracilaria','Gelidium',
    'Physarum','Dictyostelium','Phytophthora','Saprolegnia','Ceratium','Gonyaulax','Noctiluca','Navicula','Pinnularia',
    'Hydra','Obelia','Aurelia','Physalia','Actinia','Acropora','Dugesia','Planaria','Fasciola','Clonorchis','Schistosoma','Taenia','Echinococcus',
    'Ascaris','Enterobius','Ancylostoma','Necator','Trichinella','Wuchereria','Caenorhabditis','Lumbricus','Pheretima','Hirudo','Nereis','Tubifex',
    'Achatina','Helix','Pila','Mytilus','Perna','Ostrea','Crassostrea','Sepia','Loligo','Octopus','Nautilus','Chiton',
    'Drosophila','Anopheles','Aedes','Culex','Musca','Apis','Bombyx','Periplaneta','Locusta','Schistocerca','Cimex','Pediculus','Pulex',
    'Penaeus','Macrobrachium','Daphnia','Cyclops','Artemia','Balanus','Limulus','Araneus','Scorpion','Ixodes','Sarcoptes','Scolopendra','Julus',
    'Asterias','Ophiura','Strongylocentrotus','Holothuria','Antedon','Ciona','Petromyzon','Myxine','Squalus','Carcharodon','Tilapia','Oreochromis',
    'Oryza','Zea','Triticum','Hordeum','Saccharum','Sorghum','Bambusa','Pisum','Phaseolus','Glycine','Vigna','Arachis','Mimosa','Acacia','Leucaena',
    'Arabidopsis','Brassica','Raphanus','Nicotiana','Solanum','Capsicum','Lycopersicon','Hibiscus','Gossypium','Durio','Theobroma',
    'Mangifera','Anacardium','Cocos','Elaeis','Musa','Ananas','Carica','Citrus','Nephelium','Dimocarpus','Litchi','Garcinia','Psidium','Syzygium',
    'Tectona','Hevea','Manihot','Ricinus','Jatropha','Ficus','Morus','Artocarpus','Rosa','Fragaria','Malus','Prunus','Vitis','Cucumis','Cucurbita',
    'Citrullus','Helianthus','Lactuca','Tagetes','Allium','Lilium','Tulipa','Orchis','Dendrobium','Vanda','Phalaenopsis','Nelumbo','Nymphaea',
    'Eichhornia','Lemna','Wolffia','Elodea','Hydrilla','Vallisneria','Ceratophyllum','Rafflesia','Nepenthes','Drosera','Dionaea','Utricularia',
    'Cuscuta','Loranthus','Avicennia','Rhizophora','Sonneratia','Bruguiera','Ceriops','Nypa','Casuarina','Eucalyptus','Dipterocarpus','Shorea',
    'Marchantia','Riccia','Anthoceros','Polytrichum','Sphagnum','Funaria','Psilotum','Lycopodium','Selaginella','Equisetum','Adiantum','Pteris',
    'Nephrolepis','Platycerium','Azolla','Salvinia','Marsilea','Cycas','Zamia','Ginkgo','Pinus','Picea','Abies','Sequoia','Podocarpus','Gnetum',
    'Ephedra','Welwitschia','Kalanchoe','Bryophyllum','Opuntia','Aloe','Agave','Sansevieria','Tradescantia','Rhoeo','Zebrina','Commelina','Coleus'
  ]);

  const ABBR_EPITHETS = new Set([
    'coli','aureus','subtilis','elegans','thaliana','sapiens','melanogaster','falciparum','vivax','ovale','malariae','pylori','cholerae',
    'tuberculosis','cerevisiae','botulinum','aegypti','pneumoniae','typhi','tetani','anthracis','pestis','leprae','mirabilis','vulgaris',
    'aeruginosa','mutans','lactis','acidophilus','thermophilus','niger','oryzae','sativa','mays','sativum','pudica','indica','domestica',
    'musculus','norvegicus','gallus','taurus','scrofa','familiaris','catus','lupus','tigris','leo','aquaticus','tumefaciens','thuringiensis',
    'notatum','stolonifer','caudatum','proteus','viridis','gambiense','histolytica','lamblia','solium','saginata','lumbricoides','bancrofti',
    'mansoni','hepatica','sinensis','mellifera','mori','medicinalis','terrestris','biloba','arnoldii','canadensis','verticillata','grandis',
    'brasiliensis','pallidum','gonorrhoeae','trachomatis','diphtheriae','pertussis','erectus','habilis','neanderthalensis','afarensis'
  ]);

  // Exact known multi-character biological ions/molecules (checked first for highest precision)
  const EXACT_BIO_MAP = {
    'NADP+': 'NADP<sup>+</sup>',
    'NAD+': 'NAD<sup>+</sup>',
    'FAD+': 'FAD<sup>+</sup>',
    'FADH2': 'FADH<sub>2</sub>',
    'NADPH2': 'NADPH<sub>2</sub>',
    'NADH2': 'NADH<sub>2</sub>',
    'NH4+': 'NH<sub>4</sub><sup>+</sup>',
    'H3O+': 'H<sub>3</sub>O<sup>+</sup>',
    'HCO3-': 'HCO<sub>3</sub><sup>−</sup>',
    'H2PO4-': 'H<sub>2</sub>PO<sub>4</sub><sup>−</sup>',
    'HPO42-': 'HPO<sub>4</sub><sup>2−</sup>',
    'PO43-': 'PO<sub>4</sub><sup>3−</sup>',
    'SO42-': 'SO<sub>4</sub><sup>2−</sup>',
    'SO32-': 'SO<sub>3</sub><sup>2−</sup>',
    'CO32-': 'CO<sub>3</sub><sup>2−</sup>',
    'NO3-': 'NO<sub>3</sub><sup>−</sup>',
    'NO2-': 'NO<sub>2</sub><sup>−</sup>',
    'OH-': 'OH<sup>−</sup>',
    'CN-': 'CN<sup>−</sup>',
    'MnO4-': 'MnO<sub>4</sub><sup>−</sup>',
    'Cr2O72-': 'Cr<sub>2</sub>O<sub>7</sub><sup>2−</sup>',
    'CH3COO-': 'CH<sub>3</sub>COO<sup>−</sup>',
    'H+': 'H<sup>+</sup>',
    'Na+': 'Na<sup>+</sup>',
    'K+': 'K<sup>+</sup>',
    'Li+': 'Li<sup>+</sup>',
    'Ag+': 'Ag<sup>+</sup>',
    'Cl-': 'Cl<sup>−</sup>',
    'Br-': 'Br<sup>−</sup>',
    'I-': 'I<sup>−</sup>',
    'F-': 'F<sup>−</sup>',
    'Ca2+': 'Ca<sup>2+</sup>',
    'Mg2+': 'Mg<sup>2+</sup>',
    'Fe2+': 'Fe<sup>2+</sup>',
    'Fe3+': 'Fe<sup>3+</sup>',
    'Cu2+': 'Cu<sup>2+</sup>',
    'Cu+': 'Cu<sup>+</sup>',
    'Zn2+': 'Zn<sup>2+</sup>',
    'Mn2+': 'Mn<sup>2+</sup>',
    'Ba2+': 'Ba<sup>2+</sup>',
    'Pb2+': 'Pb<sup>2+</sup>',
    'Al3+': 'Al<sup>3+</sup>',
    'O2-': 'O<sup>2−</sup>',
    'S2-': 'S<sup>2−</sup>',
    'N3-': 'N<sup>3−</sup>',
    'e-': 'e<sup>−</sup>',
    'IP3': 'IP<sub>3</sub>',
    'PIP2': 'PIP<sub>2</sub>'
  };

  // Biological subscript terms like C3/C4 plants, F1/F2 generations, G1/G2 phases, T3/T4 hormones
  const BIO_SUB_TERMS = new Set(['C3', 'C4', 'F1', 'F2', 'G1', 'G2', 'T3', 'T4', 'O2', 'O3', 'N2', 'H2', 'Cl2', 'Br2', 'I2', 'F2', 'S8', 'P4']);

  // Parse a candidate chemical formula token like "C6H12O6", "Ca(OH)2", "CO2", "NaHCO3", "Ca3(PO4)2"
  // Returns formatted HTML if strictly valid chemical formula with >= 1 subscript digit, else null.
  function tryFormatChemFormula(tok) {
    if (!/\d/.test(tok)) return null;
    if (EXACT_BIO_MAP[tok]) return EXACT_BIO_MAP[tok];
    if (BIO_SUB_TERMS.has(tok)) {
      return tok.replace(/(\d+)$/, '<sub>$1</sub>');
    }
    // Must start with uppercase letter and contain only letters, digits, parentheses
    if (!/^[A-Z][A-Za-z0-9()]*$/.test(tok)) return null;
    // Validate balanced parentheses and strict element sequence
    let i = 0;
    let depth = 0;
    let elemCount = 0;
    let hasSub = false;
    let out = '';
    while (i < tok.length) {
      const ch = tok[i];
      if (ch === '(') {
        depth++;
        out += '(';
        i++;
      } else if (ch === ')') {
        if (depth <= 0) return null;
        depth--;
        out += ')';
        i++;
        const dm = tok.slice(i).match(/^\d+/);
        if (dm) {
          out += `<sub>${dm[0]}</sub>`;
          hasSub = true;
          i += dm[0].length;
        }
      } else if (ch >= 'A' && ch <= 'Z') {
        let sym = '';
        if (i + 1 < tok.length && tok[i + 1] >= 'a' && tok[i + 1] <= 'z' && ELEMENTS.has(tok.slice(i, i + 2))) {
          sym = tok.slice(i, i + 2);
          i += 2;
        } else if (ELEMENTS.has(ch)) {
          sym = ch;
          i += 1;
        } else {
          return null;
        }
        elemCount++;
        out += sym;
        const dm = tok.slice(i).match(/^\d+/);
        if (dm) {
          const num = Number(dm[0]);
          if (num === 0 || num > 99) return null; // avoid P680, P700, Ch01, years 2568
          out += `<sub>${dm[0]}</sub>`;
          hasSub = true;
          i += dm[0].length;
        }
      } else {
        return null;
      }
    }
    if (depth !== 0 || !hasSub) return null;
    // Single-element tokens with digits must be in BIO_SUB_TERMS (prevents B12, D2, K1, S1, etc.)
    if (elemCount < 2) return null;
    return out;
  }

  function format(rawText) {
    let s = esc(fixSpreadsheetDateFraction(rawText));
    if (!s) return '';

    // 1. Clean arrows -> to →
    s = s.replace(/\s*-&gt;\s*/g, ' → ');

    // 2. Explicit markup *italic* (only when non-space inside, safe against multiplication)
    s = s.replace(/(^|[\s(])\*([A-Za-z][A-Za-z .'-]{2,48}[A-Za-z.])\*(?=[\s).,;:!?]|$)/g, '$1<i>$2</i>');

    // 3. Explicit TeX/caret superscripts & underscore subscripts:
    //    e.g., CO3^2-, PO4^3-, Ca^2+, 10^-3, 10^6, cm^2, cm^3, dm^-3, H_2O, Ca^{2+}
    s = s.replace(/([A-Za-z0-9)\]])\^\{([^{}]{1,12})\}/g, (_, base, sup) => {
      const cleanSup = sup.replace(/-/g, '−');
      return `${base}<sup>${cleanSup}</sup>`;
    });
    s = s.replace(/([A-Za-z0-9)\]])\^([+-]?\d+[+-]?|[+-])/g, (_, base, sup) => {
      const cleanSup = sup.replace(/-/g, '−');
      return `${base}<sup>${cleanSup}</sup>`;
    });
    s = s.replace(/([A-Za-z)\]])_\{([^{}]{1,10})\}/g, '$1<sub>$2</sub>');
    s = s.replace(/([A-Za-z)\]])_(\d{1,3})(?![A-Za-z0-9])/g, '$1<sub>$2</sub>');

    // 4. Protect existing HTML tags (<i>, <sup>, <sub>) while processing tokens
    const tags = [];
    const stash = (html) => {
      const id = `\uE000${tags.length}\uE001`;
      tags.push(html);
      return id;
    };
    s = s.replace(/<(?:i|sup|sub)>[\s\S]*?<\/(?:i|sup|sub)>/g, (m) => stash(m));

    // 5. Exact biological ions & coenzymes (allows stoichiometric coefficient like 4H+, 4e-, 2FADH2; blocks H-bond / e-learning)
    const exactKeys = Object.keys(EXACT_BIO_MAP).sort((a, b) => b.length - a.length);
    const exactRe = new RegExp(
      `(?<![A-Za-z])(${exactKeys.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![A-Za-z0-9])`,
      'g'
    );
    s = s.replace(exactRe, (m) => stash(EXACT_BIO_MAP[m]));

    // 6. Chemical formulas (CO2, H2O, 6CO2, 6H2O, (CO2), C6H12O6, Ca(OH)2, H2SO4, NaHCO3, C3, C4, etc.)
    s = s.replace(/(?<![A-Za-z])([A-Z][A-Za-z0-9()]{1,28})(?![A-Za-z0-9])/g, (m) => {
      let core = m;
      let trail = '';
      while (core.endsWith(')')) {
        const opens = (core.match(/\(/g) || []).length;
        const closes = (core.match(/\)/g) || []).length;
        if (closes > opens) {
          core = core.slice(0, -1);
          trail = ')' + trail;
        } else break;
      }
      const fmt = tryFormatChemFormula(core);
      return fmt ? stash(fmt) + trail : m;
    });

    // 7. Scientific Names (Binomial Nomenclature):
    //    a) Full Genus + species (+ optional subspecies) or Genus + sp./spp.
    s = s.replace(/(?<![A-Za-z])([A-Z][a-z]{2,22})\s+(spp?\.|[a-z]{3,22}(?:-[a-z]{3,18})?)(?![A-Za-z])/g, (full, g, sp) => {
      if (!BIO_GENERA.has(g)) return full;
      if (sp === 'sp.' || sp === 'spp.') return `${stash(`<i>${g}</i>`)} ${sp}`;
      return stash(`<i>${g} ${sp}</i>`);
    });
    //    b) Abbreviated binomial like E. coli, S. aureus, P. falciparum, H. sapiens
    s = s.replace(/(?<![A-Za-z])([A-Z]\.)\s+([a-z]{3,22})(?![A-Za-z])/g, (full, g, sp) => {
      if (!ABBR_EPITHETS.has(sp)) return full;
      return stash(`<i>${g} ${sp}</i>`);
    });

    // 8. Restore stashed HTML tags
    s = s.replace(/\uE000(\d+)\uE001/g, (_, idx) => tags[Number(idx)] || '');
    return s;
  }

  window.BioSciFmt30 = { format, tryFormatChemFormula, fixSpreadsheetDateFraction };
})();
