// Adapted from Notify-AreWarin lib/awt-flex.js. Only member-facing cards.
const PUBLIC_ORIGIN=Deno.env.get('BIOARE_SITE_URL')||'https://bioare.online';
const PORTAL_DEFAULT=PUBLIC_ORIGIN+'/register/index.html#inbox';
const LOGO_ICON_URL=PUBLIC_ORIGIN+'/Notify/mito.png';
const CELESTIAL_SILK_URL=PUBLIC_ORIGIN+'/Notify/sky.jpg';
const THEMES={purine:{
 pillStart:'#8966D3',pillEnd:'#6847AF',pillText:'#FFFFFF',pillBorder:'#E2D7FA',
 btnStart:'#916ADA',btnEnd:'#6945B9',btnText:'#FFFFFF',btnBorder:'#EDE6FF',
 accent:'#6848BA',metricColor:'#6644AD',barTrack:'#ECE6FC',barFillStart:'#8950D6',
 barFillEnd:'#7998E2',softBg:'#F6F3FF',softBorder:'#DDD2F9',calloutText:'#352950'
}};
const SILK_BG = '#F4EEFF';
const INK = '#302852';
const SUB = '#5C6D8A';
const MUTED = '#645B7B';
const GOLD = '#815AC9';
const GOLD_DEEP = '#6042AB';
const GOLD_LINE = '#D9CAFF';
const GOLD_HAIR = '#E4D7FA';
const EMERALD = '#6056BC';
const WHITE = '#FFFFFF';

const clean = (value, max = 280) =>
  String(value ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, max) || '–';

const cleanMultiline = (value, max = 800) =>
  String(value ?? '')
    .replace(/\r/g, '')
    .trim()
    .slice(0, max) || '–';

const cleanPersonName = (value) => {
  const s = String(value ?? '').replace(/[\r\n\t]+/g, ' ').trim();
  if (!s || /^https?:\/\//i.test(s) || /liff\.line\.me/i.test(s)) return '';
  return s.slice(0, 100);
};

const safeUrl = (value) => {
  try {
    const u = new URL(value);
    return u.protocol === 'https:' ? u.toString() : PORTAL_DEFAULT;
  } catch {
    return PORTAL_DEFAULT;
  }
};

const optionalHttpsUrl = (value) => {
  try {
    const u = new URL(value);
    return u.protocol === 'https:' ? u.toString() : null;
  } catch {
    return null;
  }
};

const fmtNum = (n) => Number(n || 0).toLocaleString('th-TH', { maximumFractionDigits: 2 });

const fmtThaiDate = (iso) =>
  iso
    ? new Intl.DateTimeFormat('th-TH', {
        timeZone: 'Asia/Bangkok',
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      }).format(new Date(iso))
    : '–';

const fmtThaiDateShort = (iso) =>
  iso
    ? new Intl.DateTimeFormat('th-TH', {
        timeZone: 'Asia/Bangkok',
        weekday: 'short',
        day: 'numeric',
        month: 'short'
      }).format(new Date(iso))
    : '–';

const fmtThaiDateTime = (iso) =>
  iso
    ? new Intl.DateTimeFormat('th-TH', {
        timeZone: 'Asia/Bangkok',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).format(new Date(iso))
    : '–';

const fmtThaiClock = (iso) =>
  iso
    ? new Intl.DateTimeFormat('th-TH', {
        timeZone: 'Asia/Bangkok',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).format(new Date(iso))
    : '–';

const fmtLessonDate = (dateStr) =>
  dateStr
    ? new Intl.DateTimeFormat('th-TH', {
        timeZone: 'UTC',
        day: 'numeric',
        month: 'short',
        year: '2-digit'
      }).format(new Date(dateStr + 'T12:00:00Z'))
    : '–';

const sessionKindLabel = (session) => {
  const base =
    session?.session_type === 'individual'
      ? 'เรียนเดี่ยว'
      : session?.session_type === 'mixed'
      ? 'กลุ่ม + เดี่ยว'
      : 'เรียนกลุ่ม';
  return session?.group_label ? `${base} · ${session.group_label}` : base;
};

const themeOf = (name) => THEMES[name] || THEMES.purine;

function starDivider(margin = 'sm') {
  return {
    type: 'box',
    layout: 'horizontal',
    alignItems: 'center',
    spacing: 'sm',
    margin,
    contents: [
      {
        type: 'box',
        layout: 'vertical',
        flex: 1,
        height: '1px',
        backgroundColor: GOLD_LINE,
        contents: [{ type: 'filler' }]
      },
      {
        type: 'text',
        text: '✦',
        size: 'xxs',
        color: GOLD,
        flex: 0,
        align: 'center'
      },
      {
        type: 'box',
        layout: 'vertical',
        flex: 1,
        height: '1px',
        backgroundColor: GOLD_LINE,
        contents: [{ type: 'filler' }]
      }
    ]
  };
}

function openInfoRow(label, value, valueColor = INK, isTotal = false) {
  return {
    type: 'box',
    layout: 'horizontal',
    spacing: 'sm',
    alignItems: 'center',
    contents: [
      {
        type: 'text',
        text: clean(label, 50),
        size: 'xs',
        color: isTotal ? GOLD_DEEP : MUTED,
        weight: isTotal ? 'bold' : 'regular',
        flex: 4,
        wrap: true
      },
      {
        type: 'text',
        text: clean(value, 140),
        size: isTotal ? 'lg' : 'xs',
        color: valueColor,
        weight: 'bold',
        flex: 6,
        align: 'end',
        wrap: true
      }
    ]
  };
}

function openStatStrip(stats, theme) {
  const left = stats[0];
  const right = stats[1];
  const renderCol = (item, align = 'start') => ({
    type: 'box',
    layout: 'vertical',
    flex: 1,
    contents: [
      { type: 'text', text: clean(item.label, 38), size: 'xxs', color: MUTED, weight: 'bold', align, wrap: true },
      {
        type: 'text',
        text: clean(item.value, 36),
        size: item.highlight ? 'lg' : 'md',
        color: item.color || (item.highlight ? theme.metricColor : INK),
        weight: 'bold',
        align,
        margin: 'xs',
        wrap: true
      },
      ...(item.sub
        ? [{ type: 'text', text: clean(item.sub, 48), size: 'xxs', color: SUB, align, margin: 'xs', wrap: true }]
        : [])
    ]
  });

  if (!right) {
    return {
      type: 'box',
      layout: 'vertical',
      margin: 'sm',
      contents: [renderCol(left, 'start')]
    };
  }

  return {
    type: 'box',
    layout: 'horizontal',
    alignItems: 'center',
    spacing: 'md',
    margin: 'sm',
    contents: [
      renderCol(left, 'start'),
      {
        type: 'box',
        layout: 'vertical',
        width: '1px',
        height: '32px',
        backgroundColor: GOLD_LINE,
        flex: 0,
        contents: [{ type: 'filler' }]
      },
      renderCol(right, 'end')
    ]
  };
}

function progressBarBox({ percent, leftLabel, rightLabel, theme }) {
  const clamped = Math.max(0, Math.min(100, Math.round(Number(percent) || 0)));
  const fillWidth = `${Math.max(clamped > 0 ? 4 : 0, clamped)}%`;
  const barContents =
    clamped > 0
      ? [
          {
            type: 'box',
            layout: 'vertical',
            width: fillWidth,
            height: '6px',
            cornerRadius: '99px',
            background: {
              type: 'linearGradient',
              angle: '90deg',
              startColor: theme.barFillStart,
              endColor: theme.barFillEnd
            },
            contents: [{ type: 'filler' }]
          }
        ]
      : [{ type: 'filler' }];

  return {
    type: 'box',
    layout: 'vertical',
    margin: 'sm',
    spacing: 'xs',
    contents: [
      {
        type: 'box',
        layout: 'horizontal',
        contents: [
          { type: 'text', text: clean(leftLabel, 48), size: 'xxs', color: SUB, weight: 'bold', flex: 1 },
          { type: 'text', text: clean(rightLabel, 48), size: 'xxs', color: MUTED, weight: 'bold', align: 'end', flex: 1 }
        ]
      },
      {
        type: 'box',
        layout: 'horizontal',
        height: '6px',
        backgroundColor: theme.barTrack,
        cornerRadius: '99px',
        contents: barContents
      }
    ]
  };
}

function horizontalQrBlock(qrBlock) {
  const qrUrl = optionalHttpsUrl(qrBlock?.imageUrl);
  if (!qrUrl) return null;

  const isLarge = Boolean(qrBlock.large);
  const imgBoxSize = isLarge ? '86px' : '78px';

  const rightContents = [];
  if (qrBlock.tag) {
    rightContents.push({
      type: 'box',
      layout: 'horizontal',
      contents: [
        {
          type: 'box',
          layout: 'vertical',
          backgroundColor: '#F0E8FF',
          cornerRadius: '99px',
          paddingStart: '7px',
          paddingEnd: '7px',
          paddingTop: '2px',
          paddingBottom: '2px',
          flex: 0,
          contents: [{ type: 'text', text: clean(qrBlock.tag, 32), size: 'xxs', color: GOLD_DEEP, weight: 'bold' }]
        },
        { type: 'filler' }
      ]
    });
  }
  if (qrBlock.priceText) {
    rightContents.push({
      type: 'text',
      text: clean(qrBlock.priceText, 24),
      size: 'xl',
      color: INK,
      weight: 'bold',
      margin: rightContents.length ? 'xs' : 'none'
    });
  }
  if (qrBlock.accountNo) {
    rightContents.push({
      type: 'text',
      text: clean(qrBlock.accountNo, 40),
      size: 'xs',
      color: INK,
      weight: 'bold',
      margin: rightContents.length ? 'xs' : 'none'
    });
  }
  if (qrBlock.accountName) {
    rightContents.push({
      type: 'text',
      text: clean(qrBlock.accountName, 60),
      size: 'xxs',
      color: SUB,
      wrap: true
    });
  }
  if (qrBlock.caption) {
    rightContents.push({
      type: 'text',
      text: clean(qrBlock.caption, 80),
      size: 'xxs',
      color: GOLD_DEEP,
      weight: 'bold',
      margin: 'xs',
      wrap: true
    });
  }

  return {
    type: 'box',
    layout: 'horizontal',
    alignItems: 'center',
    spacing: 'md',
    margin: 'sm',
    contents: [
      {
        type: 'box',
        layout: 'vertical',
        width: imgBoxSize,
        height: imgBoxSize,
        backgroundColor: WHITE,
        borderColor: GOLD_LINE,
        borderWidth: '1px',
        cornerRadius: '10px',
        paddingAll: '3px',
        flex: 0,
        contents: [
          {
            type: 'image',
            url: qrUrl,
            size: 'full',
            aspectRatio: '1:1',
            aspectMode: 'fit'
          }
        ]
      },
      {
        type: 'box',
        layout: 'vertical',
        flex: 1,
        contents: rightContents
      }
    ]
  };
}

function jewelCtaButton({ label, url, theme }) {
  return {
    type: 'box',
    layout: 'vertical',
    height: '38px',
    justifyContent: 'center',
    alignItems: 'center',
    cornerRadius: '10px',
    borderWidth: '1px',
    borderColor: theme.btnBorder,
    margin: 'md',
    background: {
      type: 'linearGradient',
      angle: '135deg',
      startColor: theme.btnStart,
      endColor: theme.btnEnd
    },
    action: {
      type: 'uri',
      label: clean(label, 36),
      uri: safeUrl(url)
    },
    contents: [
      {
        type: 'text',
        text: clean(label, 36),
        size: 'xs',
        color: theme.btnText,
        weight: 'bold',
        align: 'center'
      }
    ]
  };
}

function card({
  category = 'BIOARE',
  badge = null,
  title,
  subtitle = '',
  themeName = 'purine',
  rows = [],
  totalRow = null,
  stats = [],
  metric = null,
  qrBlock = null,
  progress = null,
  schedule = null,
  callout = null,
  messageBody = null,
  extra = null,
  actionLabel = 'เปิดหน้าสมาชิก',
  actionUrl = PORTAL_DEFAULT,
  secondaryAction = null,
  altText = null
}) {
  const theme = themeOf(themeName);
  const pillTheme = themeOf(badge?.theme || themeName);
  const statusLabel = clean(badge?.text || category, 24);

  // Floating top jewel bar (Left: AreWarin frosted crest, Right: role status pill)
  const topBar = {
    type: 'box',
    layout: 'horizontal',
    alignItems: 'center',
    justifyContent: 'space-between',
    contents: [
      {
        type: 'box',
        layout: 'horizontal',
        alignItems: 'center',
        spacing: 'xs',
        backgroundColor: '#FFFFFFDB',
        borderColor: '#DCCBFF',
        borderWidth: '1px',
        cornerRadius: '99px',
        paddingStart: '3px',
        paddingEnd: '8px',
        paddingTop: '2px',
        paddingBottom: '2px',
        flex: 0,
        contents: [
          {
            type: 'box',
            layout: 'vertical',
            width: '16px',
            height: '16px',
            cornerRadius: '99px',
            backgroundColor: WHITE,
            flex: 0,
            contents: [
              {
                type: 'image',
                url: LOGO_ICON_URL,
                size: 'full',
                aspectRatio: '1:1',
                aspectMode: 'cover'
              }
            ]
          },
          {
            type: 'text',
            text: 'BIOARE',
            size: 'xxs',
            color: INK,
            weight: 'bold'
          }
        ]
      },
      {
        type: 'box',
        layout: 'vertical',
        cornerRadius: '99px',
        borderWidth: '1px',
        borderColor: pillTheme.pillBorder,
        paddingStart: '9px',
        paddingEnd: '9px',
        paddingTop: '3px',
        paddingBottom: '3px',
        flex: 0,
        background: {
          type: 'linearGradient',
          angle: '135deg',
          startColor: pillTheme.pillStart,
          endColor: pillTheme.pillEnd
        },
        contents: [
          {
            type: 'text',
            text: statusLabel,
            size: 'xxs',
            color: pillTheme.pillText,
            weight: 'bold'
          }
        ]
      }
    ]
  };

  // Open Celestial Artwork Window (96px keeps Serine + Halo + Sky Castle + Cute Cube Mascot 100% visible!)
  const artWindow = {
    type: 'box',
    layout: 'vertical',
    height: '96px',
    contents: [{ type: 'filler' }]
  };

  const bodyContents = [
    topBar,
    artWindow,
    {
      type: 'text',
      text: clean(title, 90),
      size: 'md',
      color: INK,
      weight: 'bold',
      wrap: true
    }
  ];

  if (subtitle) {
    bodyContents.push({
      type: 'text',
      text: clean(subtitle, 110),
      size: 'xxs',
      color: SUB,
      margin: 'xs',
      wrap: true
    });
  }

  bodyContents.push(starDivider('sm'));

  if (schedule) {
    bodyContents.push({
      type: 'box',
      layout: 'vertical',
      margin: 'sm',
      contents: [
        { type: 'text', text: clean(schedule.time, 80), size: 'md', color: '#143375', weight: 'bold', wrap: true },
        ...(schedule.topic
          ? [{ type: 'text', text: clean(schedule.topic, 120), size: 'xs', color: SUB, margin: 'xs', wrap: true }]
          : [])
      ]
    });
  }

  if (messageBody) {
    bodyContents.push({
      type: 'text',
      text: cleanMultiline(messageBody, 420),
      size: 'xs',
      color: INK,
      wrap: true,
      lineSpacing: '4px',
      margin: 'sm'
    });
  }

  if (stats.length) {
    bodyContents.push(openStatStrip(stats, theme));
  }

  if (metric) {
    bodyContents.push({
      type: 'box',
      layout: 'horizontal',
      alignItems: 'center',
      spacing: 'md',
      margin: 'sm',
      contents: [
        {
          type: 'box',
          layout: 'vertical',
          flex: 5,
          contents: [
            { type: 'text', text: clean(metric.label || 'ยอดสุทธิ', 40), size: 'xxs', color: MUTED, weight: 'bold' },
            {
              type: 'text',
              text: clean(metric.value || '0', 32),
              size: 'xl',
              color: metric.color || theme.metricColor,
              weight: 'bold',
              margin: 'xs'
            }
          ]
        },
        ...(metric.rightTitle || metric.note
          ? [
              {
                type: 'box',
                layout: 'vertical',
                width: '1px',
                height: '32px',
                backgroundColor: GOLD_LINE,
                flex: 0,
                contents: [{ type: 'filler' }]
              },
              {
                type: 'box',
                layout: 'vertical',
                flex: 6,
                contents: [
                  ...(metric.rightLabel
                    ? [{ type: 'text', text: clean(metric.rightLabel, 32), size: 'xxs', color: MUTED, weight: 'bold', align: 'end' }]
                    : []),
                  ...(metric.rightTitle
                    ? [{ type: 'text', text: clean(metric.rightTitle, 44), size: 'xs', color: INK, weight: 'bold', align: 'end', margin: 'xs', wrap: true }]
                    : []),
                  ...(metric.note
                    ? [{ type: 'text', text: clean(metric.note, 80), size: 'xxs', color: SUB, align: 'end', margin: 'xs', wrap: true }]
                    : [])
                ]
              }
            ]
          : [])
      ]
    });
  }

  if (qrBlock) {
    const qrBox = horizontalQrBlock(qrBlock);
    if (qrBox) bodyContents.push(qrBox);
  }

  if (progress) {
    bodyContents.push(progressBarBox({ ...progress, theme }));
  }

  if (rows.length || totalRow) {
    const rowItems = [];
    rows.slice(0, 4).forEach(([label, value, valueColor], idx) => {
      if (idx > 0) rowItems.push({ type: 'separator', color: GOLD_HAIR, margin: 'xs' });
      rowItems.push({ ...openInfoRow(label, value, valueColor || INK, false), margin: idx === 0 ? 'none' : 'xs' });
    });
    if (totalRow) {
      if (rowItems.length) rowItems.push({ type: 'separator', color: GOLD_LINE, margin: 'sm' });
      rowItems.push({
        ...openInfoRow(totalRow[0], totalRow[1], totalRow[2] || EMERALD, true),
        margin: rowItems.length ? 'sm' : 'none'
      });
    }
    bodyContents.push({
      type: 'box',
      layout: 'vertical',
      margin: 'sm',
      contents: rowItems
    });
  }

  if (callout) {
    const cTheme = themeOf(callout.theme || 'champagne');
    bodyContents.push({
      type: 'box',
      layout: 'vertical',
      margin: 'sm',
      backgroundColor: cTheme.softBg,
      borderColor: cTheme.softBorder,
      borderWidth: '1px',
      cornerRadius: '8px',
      paddingStart: '10px',
      paddingEnd: '10px',
      paddingTop: '7px',
      paddingBottom: '7px',
      contents: [
        ...(callout.title
          ? [{ type: 'text', text: clean(callout.title, 60), size: 'xxs', color: cTheme.calloutText, weight: 'bold', wrap: true }]
          : []),
        {
          type: 'text',
          text: clean(callout.text, 160),
          size: 'xxs',
          color: cTheme.calloutText,
          wrap: true,
          margin: callout.title ? 'xs' : 'none'
        }
      ]
    });
  }

  if (extra) {
    bodyContents.push({
      type: 'text',
      text: clean(extra, 140),
      size: 'xxs',
      color: MUTED,
      wrap: true,
      align: 'center',
      margin: 'sm'
    });
  }

  bodyContents.push(jewelCtaButton({ label: actionLabel, url: actionUrl, theme }));

  if (secondaryAction && optionalHttpsUrl(secondaryAction.url)) {
    bodyContents.push({
      type: 'text',
      text: `${clean(secondaryAction.label, 32)} ›`,
      size: 'xxs',
      color: '#173E9A',
      weight: 'bold',
      align: 'center',
      margin: 'sm',
      action: {
        type: 'uri',
        label: clean(secondaryAction.label, 36),
        uri: optionalHttpsUrl(secondaryAction.url)
      }
    });
  }

  // Delicate Imperial Golden Bottom Trim (adapts dynamically to every card height!)
  bodyContents.push({
    type: 'box',
    layout: 'horizontal',
    alignItems: 'center',
    spacing: 'sm',
    margin: 'md',
    contents: [
      {
        type: 'box',
        layout: 'vertical',
        flex: 1,
        height: '1px',
        backgroundColor: GOLD_HAIR,
        contents: [{ type: 'filler' }]
      },
      {
        type: 'text',
        text: '✦',
        size: 'xxs',
        color: GOLD,
        flex: 0
      },
      {
        type: 'box',
        layout: 'vertical',
        flex: 1,
        height: '1px',
        backgroundColor: GOLD_HAIR,
        contents: [{ type: 'filler' }]
      }
    ]
  });

  const contents = {
    type: 'bubble',
    size: 'mega',
    body: {
      type: 'box',
      layout: 'vertical',
      paddingAll: '0px',
      backgroundColor: SILK_BG,
      contents: [
        // Top-anchored seamless Full-Art Champagne Silk canvas (never crops Serine's halo at any height!)
        {
          type: 'image',
          url: CELESTIAL_SILK_URL,
          size: 'full',
          aspectRatio: '600:760',
          aspectMode: 'cover',
          position: 'absolute',
          offsetTop: '0px',
          offsetStart: '0px',
          offsetEnd: '0px'
        },
        {
          type: 'box',
          layout: 'vertical',
          paddingTop: '10px',
          paddingStart: '15px',
          paddingEnd: '15px',
          paddingBottom: '10px',
          contents: bodyContents
        }
      ]
    }
  };

  return {
    type: 'flex',
    altText: clean(altText || `BioAre: ${title}`, 350),
    contents
  };
}

function linkCard(student, studentUrl) {
  return card({
    category: '✦ เชื่อมต่อแล้ว',
    themeName: 'purine',
    title: 'ผูกบัญชี LINE สำเร็จ',
    subtitle: `${student?.full_name || 'นักเรียน'} ✦ BioAre`,
    rows: [
      ['สถานะแจ้งเตือน', 'เปิดรับการ์ดอัตโนมัติ ✓', EMERALD],
      ['วันที่เชื่อมต่อ', fmtThaiDate(new Date().toISOString())]
    ],
    actionLabel: 'เปิดหน้าสมาชิก',
    actionUrl: studentUrl,
    altText: `BioAre: ผูกบัญชี LINE สำเร็จ (${student?.full_name || 'นักเรียน'})`
  });
}

function announcementCard(
  {
    title,
    body,
    category = '✦ ประกาศ',
    subtitle = '',
    highlight = '',
    themeName = 'purine',
    actionLabel = 'เปิดหน้าสมาชิก',
    actionUrl = PORTAL_DEFAULT
  },
  studentUrl
) {
  return card({
    category,
    themeName,
    title: title || 'ประกาศจากผู้สอน',
    subtitle: subtitle || `BioAre ✦ ${fmtThaiDate(new Date().toISOString())}`,
    badge: { text: category, theme: themeName },
    messageBody: body || 'มีข้อความใหม่จาก BioAre',
    callout: highlight
      ? {
          theme: themeName === 'rose' ? 'rose' : 'champagne',
          text: `✦ ${highlight}`
        }
      : null,
    actionLabel: actionLabel || 'เปิดหน้าสมาชิก',
    actionUrl: actionUrl || studentUrl,
    altText: `BioAre: ${title || 'ประกาศใหม่'}`
  });
}


export {announcementCard,linkCard,PORTAL_DEFAULT};
