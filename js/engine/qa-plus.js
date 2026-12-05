/* Simulator extensions: better understanding (number words, units, synonyms, typos, follow-ups),
   16 extra question types for every system and 22 extra engineering calculators. */
(function (KL) {
  const Q = KL.qa, tt = (a, e) => KL.tt(a, e), f2 = (n, d = 2) => KL.fmt(n, d);
  const step = (ar, en, f, s, r) => ({ ar, en, f, s, r });

  // ---------- 1. text understanding ----------
  const PHRASE = [[/يو ?بي ?اس|يوبيس/g, 'ups'], [/واي ?فاي/g, 'وايفاي'], [/wi fi/g, 'wifi'], [/داتا ?سنتر/g, 'مركز بيانات'], [/سيرفر روم|غرفه السيرفرات/g, 'غرفه اتصالات'], [/ان في ار/g, 'nvr'], [/بي او اي/g, 'poe'],
    [/فاير الارم/g, 'حريق'], [/سموك ديتكتور/g, 'كاشف دخان'], [/هارد ديسك/g, 'تخزين'], [/متر مربع/g, 'sqm'], [/قد ايش|قديش/g, 'كم'], [/اكسس بوينت|اكسس بوينتس|access points?/g, 'ap']];
  const WORDS = [[['كمره', 'كمرا', 'كمرات', 'كميرا', 'كاميره', 'كامرا', 'كامرات', 'كميرات', 'كاميرات'], 'كاميرا'], [['هارد', 'هاردسك', 'هارديسك', 'هاردديسك', 'ديسك'], 'تخزين'],
    [['فاير'], 'حريق'], [['سموك'], 'دخان'], [['سبيكر', 'سبيكرات', 'سماعات'], 'سماعه'], [['ديتكتور', 'ديتكتورات'], 'كاشف'], [['كيبل', 'كيبلات', 'وايرات', 'سلك', 'اسلاك'], 'كابل'],
    [['راك', 'راكات', 'كابينه', 'كبينات'], 'رف'], [['وايرلس'], 'وايفاي'], [['فايبر', 'فيبر'], 'الياف'], [['امبلفاير', 'امبليفاير', 'مكبر'], 'مضخم'], [['بطاريات'], 'بطاريه'], [['سنترال'], 'pbx'],
    [['باركنج', 'باركينج', 'كراج', 'جراج'], 'مواقف'], [['باندويث', 'باندوث', 'باندوذ'], 'bandwidth'], [['كام', 'كمن'], 'كم'], [['ابغى', 'ابغا', 'ودي', 'اريد', 'عايز', 'عاوز', 'بدي'], 'ابي'],
    [['سارينه', 'سارينات', 'صفاره', 'جرس'], 'سارينه'], [['شعيرات', 'شعرات', 'كورز', 'cores'], 'شعيره'], [['كنترولر', 'كنترولرات'], 'متحكم'], [['ستروب', 'فلاش'], 'strobe']];
  const WMAP = {}; WORDS.forEach(([l, c]) => l.forEach((x) => { WMAP[x] = c; }));
  const PFX = ['وال', 'بال', 'لل', 'فال', 'كال', 'ال', 'و', 'ل', 'ب'];
  const synWord = (t) => { if (WMAP[t]) return WMAP[t]; for (const p of PFX) if (t.startsWith(p) && WMAP[t.slice(p.length)]) return WMAP[t.slice(p.length)]; return t; };
  const UNITS = { 'واحد': 1, 'واحده': 1, 'اثنين': 2, 'اثنان': 2, 'ثنتين': 2, 'ثلاث': 3, 'ثلاثه': 3, 'اربع': 4, 'اربعه': 4, 'خمس': 5, 'خمسه': 5, 'ست': 6, 'سته': 6, 'سبع': 7, 'سبعه': 7, 'ثمان': 8, 'ثمانيه': 8, 'ثماني': 8, 'تسع': 9, 'تسعه': 9, 'عشر': 10, 'عشره': 10,
    'احدعشر': 11, 'اثنعش': 12, 'خمسطعش': 15, 'عشرين': 20, 'ثلاثين': 30, 'اربعين': 40, 'خمسين': 50, 'ستين': 60, 'سبعين': 70, 'ثمانين': 80, 'تسعين': 90,
    'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5, 'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10, 'twenty': 20, 'thirty': 30, 'forty': 40, 'fifty': 50, 'sixty': 60, 'ninety': 90 };
  const HUND = { 'ميه': 100, 'مئه': 100, 'مائه': 100, 'ميتين': 200, 'مئتين': 200, 'مائتين': 200, 'ثلاثميه': 300, 'ثلاثمئه': 300, 'اربعميه': 400, 'اربعمئه': 400, 'خمسميه': 500, 'خمسمئه': 500, 'ستميه': 600, 'سبعميه': 700, 'ثمانميه': 800, 'تسعميه': 900, 'hundred': 100 };
  const THOU = { 'الف': 1000, 'الاف': 1000, 'الفين': 2000, 'thousand': 1000 };
  const isNumW = (x) => UNITS[x] !== undefined || HUND[x] !== undefined || THOU[x] !== undefined;
  const bare = (x) => { if (isNumW(x)) return x; for (const p of ['و', 'ل', 'ب', 'لل', 'بال']) if (x.startsWith(p) && isNumW(x.slice(p.length))) return x.slice(p.length); return x; };
  function numberWords(s) {
    const w = s.split(' '), out = [];
    for (let i = 0; i < w.length; i++) {
      const t = bare(w[i]);
      if (!isNumW(t)) { out.push(w[i]); continue; }
      if (['ميه', 'مئه', 'مائه'].includes(t) && (!w[i + 1] || /^(تسرب|كشف|leak)$/.test(w[i - 1] || ''))) { out.push(w[i]); continue; }
      let total = 0, cur = 0, j = i;
      for (; j < w.length; j++) {
        const x = bare(w[j]);
        if (j > i && (w[j] === 'و' || w[j] === 'and')) continue;
        if (!isNumW(x)) break;
        if (UNITS[x] !== undefined) cur += UNITS[x];
        else if (HUND[x] !== undefined) cur = ['ميه', 'مئه', 'مائه', 'hundred'].includes(x) ? (cur || 1) * 100 : cur + HUND[x];
        else if (x === 'الفين') { total += 2000; cur = 0; }
        else { total += (cur || 1) * 1000; cur = 0; }
      }
      out.push(String(total + cur)); i = j - 1;
    }
    return out.join(' ');
  }
  Q.normHook = function (s) {
    for (const [re, to] of PHRASE) s = s.replace(re, to);
    s = s.split(' ').map(synWord).join(' ');
    s = numberWords(s);
    const conv = (re, f, unit) => { s = s.replace(re, (m, v) => ' ' + KL.round(f(parseFloat(v)), 2) + ' ' + unit + ' '); };
    conv(/(\d+(?:\.\d+)?) (?:قدم مربع|sqft|sq ft|ft2|square feet)/g, (v) => v * 0.092903, 'sqm');
    conv(/(\d+(?:\.\d+)?) (?:قدم|اقدام|ft|feet|foot)(?= |$)/g, (v) => v * 0.3048, 'م');
    conv(/(\d+(?:\.\d+)?) (?:جيجا بت|جيجابت|gbps|gbit|gb s)(?= |$)/g, (v) => v * 1000, 'mbps');
    if (/uplink|اب لينك|سرعه|منفذ|bandwidth|نطاق/.test(s)) conv(/(\d+(?:\.\d+)?) (?:جيجا|جيجا بايت|gb|g)(?= |$)/g, (v) => v * 1000, 'mbps');
    else conv(/(\d+(?:\.\d+)?) (?:جيجا بايت|جيجابايت|جيجا|gb)(?= |$)/g, (v) => v / 1000, 'tb');
    conv(/(\d+(?:\.\d+)?) k(?= |$)/g, (v) => v * 1000, '');
    conv(/(\d+(?:\.\d+)?) (?:ميلي متر|ملم|mm)(?= |$)/g, (v) => v, 'mmx');
    return s.replace(/\s+/g, ' ').trim();
  };
  const lev = (a, b) => {
    if (Math.abs(a.length - b.length) > 2) return 9;
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  };
  const fz = {};
  Q.fuzzy = function (w) {
    if (!Q.vocab || w.length < 4 || /\d/.test(w)) return w;
    if (fz[w] !== undefined) return fz[w];
    if (Q.vocab.has(w)) return (fz[w] = w);
    for (const p of ['ل', 'ب', 'و', 'ف', 'ك']) if (w.startsWith(p) && w.length >= 4 && Q.vocab.has(w.slice(1))) return (fz[w] = w.slice(1));
    const lim = w.length >= 7 ? 2 : 1;
    let best = w, bd = 9;
    for (const v of Q.vocab) { if (v[0] !== w[0] || Math.abs(v.length - w.length) > lim) continue; const d = lev(w, v); if (d < bd) { bd = d; best = v; if (d === 1 && lim === 1) break; } }
    return (fz[w] = bd <= lim ? best : w);
  };

  // ---------- 2. sixteen more question types per system ----------
  Q.extraOps = {
    fat: [['اختبار المصنع {s}', 'فحص المصنع FAT {s}', 'وش نختبر في المصنع لـ {s}'], ['{s} factory acceptance test', 'FAT for {s}']],
    sat: [['استلام مواد {s} في الموقع', 'فحص توريد {s}', 'SAT {s}'], ['{s} site acceptance', 'receiving inspection for {s}']],
    ist: [['الاختبار المتكامل {s}', 'ربط {s} مع الانظمه الاخرى', 'اختبار التكامل {s}'], ['{s} integrated systems test', '{s} integration test']],
    precomm: [['ما قبل التشغيل {s}', 'فحص التركيب {s}', 'تشييك تمديدات {s}'], ['{s} pre-commissioning', '{s} installation check']],
    snag: [['ملاحظات شائعه في {s}', 'اخطاء التنفيذ في {s}', 'سناق {s}'], ['common snags in {s}', '{s} snag list']],
    submittal: [['تقديمات {s}', 'وش نقدم للاعتماد في {s}', 'مستندات اعتماد مواد {s}'], ['{s} submittals', 'material submittal for {s}']],
    interfaces: [['ربط {s} مع الانظمه', 'واجهات {s}', 'تكامل {s}'], ['{s} interfaces', 'what does {s} interface with']],
    power: [['تغذيه {s}', 'كهرباء {s}', 'كم طاقه يحتاج {s}', 'باور {s}'], ['{s} power requirement', 'power supply for {s}']],
    cabling: [['نوع كابل {s}', 'تمديدات {s}', 'كابلات {s} ومساراتها'], ['{s} cable type', 'cabling for {s}']],
    mounting: [['ارتفاع تركيب {s}', 'اين اركب {s}', 'مكان تركيب {s}'], ['{s} mounting height', 'where to install {s}']],
    risks: [['مخاطر تصميم {s}', 'اخطاء تصميم {s}', 'انتبه في {s}'], ['{s} design risks', 'common design mistakes {s}']],
    checklist: [['قائمه مراجعه تصميم {s}', 'تشييك تصميم {s}', 'مراجعه مخططات {s}'], ['{s} design review checklist', 'review {s} drawings']],
    labelling: [['ترقيم {s}', 'تسميه اجهزه {s}', 'labels {s}'], ['{s} labelling', 'tagging scheme for {s}']],
    lifespan: [['عمر {s}', 'العمر الافتراضي {s}', 'متى نستبدل {s}'], ['{s} service life', 'when to replace {s}']],
    compare: [['مقارنه تقنيات {s}', 'ايش الافضل في {s}', 'خيارات {s}'], ['{s} technology options', 'compare {s} options']],
    kpi: [['مؤشرات اداء {s}', 'kpi {s}', 'كيف اقيس اداء {s}'], ['{s} kpis', 'performance indicators for {s}']]
  };
  Q.extraOpNames = { fat: ['اختبار المصنع FAT', 'Factory acceptance'], sat: ['الاستلام في الموقع SAT', 'Site acceptance'], ist: ['الاختبار المتكامل IST', 'Integrated test'], precomm: ['ما قبل التشغيل', 'Pre-commissioning'],
    snag: ['الملاحظات الشائعة', 'Common snags'], submittal: ['تقديمات الاعتماد', 'Submittals'], interfaces: ['الواجهات والتكامل', 'Interfaces'], power: ['التغذية الكهربائية', 'Power'], cabling: ['الكابلات والمسارات', 'Cabling'],
    mounting: ['ارتفاعات ومواقع التركيب', 'Mounting'], risks: ['مخاطر التصميم', 'Design risks'], checklist: ['قائمة مراجعة التصميم', 'Design review checklist'], labelling: ['الترقيم', 'Labelling'], lifespan: ['العمر التشغيلي', 'Service life'],
    compare: ['مقارنة الخيارات', 'Technology options'], kpi: ['مؤشرات الأداء', 'KPIs'] };
  Q.extraOpWords = { fat: ['مصنع', 'fat', 'factory'], sat: ['استلام', 'توريد', 'sat', 'receiving'], ist: ['متكامل', 'تكامل', 'ist', 'integrated', 'integration'], precomm: ['قبل التشغيل', 'pre commissioning', 'تشييك'],
    snag: ['ملاحظات', 'سناق', 'snag', 'snags'], submittal: ['تقديمات', 'اعتماد', 'submittal', 'submittals'], interfaces: ['ربط', 'واجهات', 'interface', 'interfaces'], power: ['تغذيه', 'كهرباء', 'باور', 'power'],
    cabling: ['نوع كابل', 'تمديدات', 'cable type', 'cabling'], mounting: ['ارتفاع', 'اين اركب', 'مكان تركيب', 'mounting', 'height'], risks: ['مخاطر', 'اخطاء', 'risk', 'risks', 'mistakes'], checklist: ['مراجعه', 'checklist', 'review'],
    labelling: ['ترقيم', 'تسميه', 'label', 'labelling', 'tag'], lifespan: ['عمر', 'استبدال', 'life', 'replace'], compare: ['مقارنه', 'الافضل', 'افضل', 'افضل نوع', 'خيارات', 'ولا', 'compare', 'options', 'vs', 'best', 'better'], kpi: ['مؤشرات', 'kpi', 'اداء', 'performance'] };
  Q.extraSysWords = { 'CCTV': ['كاميرا'], 'Fire': ['كاشف', 'دخان'], 'Wi-Fi': ['وايفاي', 'wifi'], 'EPMS': ['ups'], 'Network': ['الياف', 'كابل'], 'PA/VA': ['سماعه', 'مضخم'], 'DCIM': ['رف', 'مركز بيانات'] };

  // knowledge tables (Arabic, English)
  const K = (ar, en) => ({ ar, en });
  const KB = {
    cabling: { 'Network': K('Cat6A U/FTP LSZH للأفقي، ألياف OS2 12 شعيرة للعمود الفقري، مسارات معدنية مؤرّضة', 'Cat6A U/FTP LSZH horizontal, OS2 12-fibre backbone, earthed metallic containment'), 'CCTV': K('Cat6A إلى كل كاميرا (PoE) أو ألياف للمسافات > 90 م', 'Cat6A to every camera (PoE), fibre beyond 90 m'), 'Fire': K('كابل مقاوم للحريق 2×1.5 مم² (FP200 أو ما يعادله) للحلقات و 2×2.5 مم² لدوائر التنبيه', 'Fire-resistant 2×1.5 mm² (FP200 or equal) for loops, 2×2.5 mm² for NACs'), 'PA/VA': K('كابل مقاوم للحريق 2×1.5 أو 2×2.5 مم² لخطوط 100 فولت حسب الطول والحمل', 'Fire-resistant 2×1.5/2.5 mm² for 100 V lines by length and load'), 'ACS': K('Cat6A للقارئ والمتحكم، 4×0.75 مم² للأقفال، 2×0.5 مم² لحساس الباب', 'Cat6A to readers/controllers, 4×0.75 mm² for locks, 2×0.5 mm² door contacts'), 'MATV/SMATV': K('محوري RG6/RG11 حسب الطول', 'RG6/RG11 coax by length'), 'Wi-Fi': K('Cat6A لكل نقطة (يدعم 802.3bt و 2.5/5 جيجا)', 'Cat6A per AP (802.3bt, 2.5/5G ready)') },
    mounting: { 'Network': K('مخارج الحائط 300 مم من الأرض، ومخارج المكاتب في الأرضيات أو الأعمدة', 'Wall outlets 300 mm AFF; floor boxes or poles for open offices'), 'CCTV': K('الكاميرات الداخلية 2.7–3.5 م، والخارجية 3.5–6 م، وتجنب الإضاءة الخلفية', 'Indoor cameras 2.7–3.5 m, outdoor 3.5–6 m; avoid backlight'), 'Fire': K('الكواشف في السقف وبُعد ≥ 0.5 م عن الحوائط وفتحات التكييف ≥ 1 م؛ كاسر الزجاج 1.07–1.22 م؛ الإنذار الضوئي 2.03–2.44 م (NFPA 72)', 'Detectors on ceiling ≥0.5 m from walls, ≥1 m from diffusers; MCP 1.07–1.22 m; strobes 2.03–2.44 m (NFPA 72)'), 'ACS': K('القارئ وزر الخروج 1.0–1.2 م بجانب الباب من جهة المقبض', 'Readers and exit buttons 1.0–1.2 m on the handle side'), 'Wi-Fi': K('في السقف بعيدًا عن الأعمدة المعدنية والإضاءة', 'Ceiling, clear of metal columns and luminaires'), 'PA/VA': K('سماعات السقف بتوزيع منتظم، والأبواق 3–4 م في المواقف والمستودعات', 'Ceiling speakers evenly spaced; horns at 3–4 m in parking/warehouses'), 'Intercom': K('وحدة الباب والوحدة الداخلية 1.4–1.5 م لمركز الكاميرا', 'Door and indoor stations 1.4–1.5 m to camera centre') },
    lifespan: { 'Network': K('الكابلات 15–25 سنة', 'Cabling 15–25 years'), 'Switching': K('السويتشات 7–10 سنوات', 'Switches 7–10 years'), 'CCTV': K('الكاميرات 5–7 سنوات، أقراص التسجيل 3–5 سنوات', 'Cameras 5–7 years, recording disks 3–5 years'), 'Fire': K('الكواشف 10 سنوات، البطاريات 3–5 سنوات، اللوحة 15 سنة', 'Detectors 10 years, batteries 3–5 years, panel 15 years'), 'EPMS': K('بطاريات UPS 3–5 سنوات (VRLA) و 10+ (ليثيوم)', 'UPS batteries 3–5 years (VRLA), 10+ (Li-ion)'), 'Wi-Fi': K('نقاط الوصول 5–7 سنوات', 'Access points 5–7 years'), 'ACS': K('القارئات والمتحكمات 8–10 سنوات', 'Readers/controllers 8–10 years'), 'PA/VA': K('المضخمات 10 سنوات والسماعات 15 سنة', 'Amplifiers 10 years, speakers 15 years') },
    compare: { 'Network': [['Cat6', 'حتى 10 جيجا لمسافة 55 م · أرخص', 'up to 10G at 55 m · cheaper'], ['Cat6A', '10 جيجا لمسافة 100 م · يدعم PoE عالي · التوصية', '10G at 100 m · high PoE · recommended'], ['ألياف OM4/OS2', 'مسافات طويلة ومناعة من التداخل', 'long distance, EMI immune']],
      'CCTV': [['IP 4MP H.265', 'وضوح عالٍ وتخزين أقل · التوصية', 'high detail, lower storage · recommended'], ['IP 8MP', 'للمناطق الواسعة والتعرف · تخزين أعلى', 'wide areas/identification · more storage'], ['تناظري HD', 'للتجديد فقط', 'retrofit only']],
      'Fire': [['معنون Addressable', 'تحديد موقع الجهاز بدقة · للمباني المتوسطة والكبيرة · التوصية', 'pinpoints device · medium/large buildings · recommended'], ['تقليدي Conventional', 'للمباني الصغيرة فقط', 'small buildings only'], ['لاسلكي', 'للمباني التراثية أو صعبة التمديد', 'heritage or hard-to-wire buildings']],
      'PA/VA': [['خط 100 فولت', 'معتاد ومعتمد EN 54 · التوصية', 'standard, EN 54 certified · recommended'], ['IP/Dante', 'مرونة للمناطق والموسيقى', 'flexible zoning/BGM'], ['هجين', 'IP للتحكم و100 فولت للسماعات', 'IP control, 100 V speakers']],
      'Wi-Fi': [['Wi-Fi 6', 'كفاءة وأسعار مناسبة', 'efficient, cost-effective'], ['Wi-Fi 6E', 'نطاق 6 GHz وتداخل أقل · التوصية للكثافة العالية', '6 GHz, less interference · high density'], ['Wi-Fi 7', 'أعلى سرعة، يحتاج 2.5/5 جيجا و PoE++', 'highest speed, needs mGig and PoE++']],
      'ACS': [['IP (OSDP)', 'آمن ومرن · التوصية', 'secure, flexible · recommended'], ['Wiegand', 'قديم وأقل أمانًا', 'legacy, less secure'], ['أقفال لاسلكية', 'للغرف والفنادق', 'rooms and hotels']] },
    interfaces: { 'Fire': K('التحكم بالدخول (تحرير الأبواب)، الإخلاء الصوتي، المصاعد (الاستدعاء للأرضي)، التكييف وشفاطات الدخان، BMS، الإطفاء الغازي، قطع الغاز', 'Access control (door release), voice evacuation, lifts (homing), HVAC and smoke fans, BMS, gas suppression, gas shut-off'), 'CCTV': K('التحكم بالدخول (أحداث الأبواب)، إنذار التسلل، قراءة اللوحات، PSIM/BMS', 'Access control events, intrusion, ANPR, PSIM/BMS'), 'ACS': K('الحريق، الكاميرات، المصاعد، الموارد البشرية، نظام الفندق PMS', 'Fire, CCTV, lifts, HR, hotel PMS'), 'PA/VA': K('الحريق (الأولوية للإخلاء)، المصادر الموسيقية، الإنتركم', 'Fire (evacuation priority), music sources, paging'), 'GRMS': K('نظام الفندق PMS، BMS، الأقفال', 'Hotel PMS, BMS, door locks'), 'BMS': K('التكييف، الكهرباء، الحريق، المصاعد، الإنارة، العدادات', 'HVAC, power, fire, lifts, lighting, meters') },
    snag: { 'Network': K('ترقيم ناقص أو غير مطابق، انحناء الكابلات أقل من نصف القطر المسموح، مسارات غير مؤرّضة، أسلاك توصيل غير معتمدة', 'missing labels, bend radius violations, unearthed containment, uncertified cords'), 'CCTV': K('زاوية خاطئة، عدسة متسخة، وقت غير متزامن، احتفاظ أقل من المطلوب', 'wrong angle, dirty lens, unsynced time, short retention'), 'Fire': K('كاشف قريب من فتحة تكييف، غطاء الغبار لم يُزل، عنوان مكرر، مصفوفة الربط غير مكتملة', 'detector near a diffuser, dust cap left on, duplicate address, incomplete C&E'), 'ACS': K('فشل التحرير عند الحريق، قفل غير محاذٍ، زر خروج لا يعمل', 'no fire release, misaligned lock, faulty exit button'), 'PA/VA': K('مستوى صوت منخفض، خط سماعات بدون مراقبة، تفريعات غير متوازنة', 'low SPL, unsupervised line, unbalanced taps') },
    risks: { 'Network': K('تجاوز 90 م، غرف اتصالات دون تبريد أو UPS، عدم وجود فائض في المنافذ والمسارات', 'runs over 90 m, TRs without cooling/UPS, no spare ports or containment'), 'CCTV': K('اختيار عدسة لا تحقق DORI، تخزين أقل من مدة الاحتفاظ، PoE غير كافٍ ليلًا', 'lens missing DORI, storage short of retention, insufficient PoE at night'), 'Fire': K('عدم التنسيق مع السقف والتكييف، تجاوز سعة الحلقة، هبوط جهد دوائر التنبيه', 'no coordination with ceilings/HVAC, loop overload, NAC voltage drop'), 'Wi-Fi': K('الاعتماد على التغطية فقط دون السعة، إهمال المواد العاكسة', 'coverage-only design, ignoring reflective materials'), 'PA/VA': K('STI منخفض في المساحات العالية الصدى، أبواق غير كافية في المواقف', 'low STI in reverberant spaces, too few horns in parking') }
  };
  const pick = (tbl, sid) => (tbl[sid] ? KL.L(tbl[sid]) : null);
  const genericChecklist = (sid) => [tt('مطابقة الكميات مع جدول الكميات وكل دور', 'Quantities match the BOQ per level'), tt('مسارات الكابلات وأطوالها ضمن الحدود', 'Containment and run lengths within limits'), tt('التغذية الكهربائية والاحتياطية محسوبة', 'Power and backup calculated'), tt('الواجهات مع الأنظمة الأخرى موضحة', 'Interfaces with other systems shown'), tt('الرموز ووسيلة الإيضاح ولوحة العنوان مكتملة', 'Symbols, legend and title block complete'), tt('المرجع القياسي مذكور في المواصفات', 'Reference standard stated in the specification')];
  const PW = { 'CCTV': 12.95, 'Wi-Fi': 25.5, 'IP-PBX': 6.5, 'Master Clock': 5, 'Intercom': 12, 'ACS': 18, 'Fire': 0.4, 'PA/VA': 3.6, 'IPTV': 10, 'Nurse Call': 2 };
  Q.opHandlers = {
    fat(A, c) { A.main = tt('عند الحاجة', 'Where applicable'); A.mainLabel = KL.L(c.s); A.list = [tt('اختبار وظيفي للوحات والخوادم والمسجلات قبل الشحن', 'Functional test of panels, servers and recorders before shipping'), tt('مطابقة الطرازات والإصدارات مع الاعتماد', 'Model and firmware match the approval'), tt('اختبار التكامل المبدئي مع البرامج', 'Preliminary software integration test'), tt('توقيع محضر FAT من الاستشاري', 'FAT minutes signed by the consultant')]; A.acc = c.inf.acc; },
    sat(A, c) { A.main = tt('عند التوريد', 'On delivery'); A.mainLabel = KL.L(c.s); A.list = [tt('مطابقة المواد مع الاعتماد ورقم الطراز', 'Materials match the approval and model'), tt('فحص التلف والتغليف وشهادات المنشأ', 'Damage, packing and certificates of origin'), tt('الكميات حسب أمر الشراء', 'Quantities per purchase order'), tt('التخزين في مكان جاف ومحمي', 'Dry, protected storage')]; },
    ist(A, c) { A.main = tt('اختبار متكامل', 'Integrated test'); A.mainLabel = KL.L(c.s); A.list = [pick(KB.interfaces, c.sid) || tt('اختبار كل واجهة مع الأنظمة المرتبطة', 'Test every interface with linked systems'), tt('محاكاة إنذار حريق ومراقبة استجابة كل الأنظمة', 'Simulate a fire alarm and observe every system'), tt('انقطاع الكهرباء والتحويل للاحتياط', 'Power failure and transfer to backup'), tt('تسجيل الأزمنة والنتائج في محضر IST', 'Record timings and results in the IST minutes')]; },
    precomm(A, c) { A.main = tt('فحص التركيب', 'Installation check'); A.mainLabel = KL.L(c.s); A.list = [tt('التركيب حسب المخططات المعتمدة والارتفاعات', 'Installed per approved drawings and heights'), tt('الأطراف والترقيم والتأريض', 'Terminations, labelling, earthing'), tt('قياس العزل والاستمرارية', 'Insulation and continuity tests'), tt('نظافة الأجهزة وإزالة الأغطية المؤقتة', 'Devices clean, temporary covers removed')]; },
    snag(A, c) { A.main = tt('ملاحظات شائعة', 'Typical snags'); A.mainLabel = KL.L(c.s); A.list = (pick(KB.snag, c.sid) || tt('ترقيم ناقص، أجهزة غير مثبتة جيدًا، توصيلات غير مكتملة', 'missing labels, loose devices, incomplete terminations')).split('، ').concat([tt('أضفها لقائمة الملاحظات من شاشة الاختبار والتسليم', 'Log them in the snag list on the Testing screen')]); },
    submittal(A, c) { A.main = tt('حزمة الاعتماد', 'Submittal package'); A.mainLabel = KL.L(c.s); A.list = [tt('كتالوجات وأوراق بيانات للبنود الرئيسية', 'Catalogues and datasheets of main items'), tt('بيان المطابقة بندًا بندًا مع المواصفات', 'Point-by-point compliance statement'), tt('مخططات الورشة والرايزر والتفاصيل', 'Shop drawings, riser and details'), tt('الحسابات (الطاقة، البطاريات، التخزين، الصوت…)', 'Calculations (power, batteries, storage, audio…)'), tt('شهادات الجهات (UL/FM/EN/CE) وشهادة المنشأ', 'Listings (UL/FM/EN/CE) and origin'), tt('عينات عند الطلب', 'Samples on request')]; A.refs = [c.s.ref]; },
    interfaces(A, c) { A.main = tt('الواجهات', 'Interfaces'); A.mainLabel = KL.L(c.s); A.list = (pick(KB.interfaces, c.sid) || tt('BMS، التحكم بالدخول، الحريق حسب الحاجة', 'BMS, access control, fire as needed')).split('، '); },
    power(A, c) { const w = (PW[c.sid] || 5) * c.qty; A.main = `${KL.fmt(w / 1000, 2)} kW`; A.mainLabel = tt('الحمل التقديري للأجهزة', 'Estimated device load'); A.steps = [step('الحمل', 'Load', 'P = N × P_device', `= ${KL.fmt(c.qty)} × ${PW[c.sid] || 5} W`, `${KL.fmt(w)} W`), step('مع هامش 25% و UPS', 'With 25% margin on UPS', 'P_UPS = P × 1.25 / 0.9', `= ${KL.fmt(w)} × 1.25 / 0.9`, `${KL.fmt(w * 1.25 / 900, 2)} kVA`)]; A.notes = [tt('التغذية من UPS غرفة الاتصالات أو PoE حسب الجهاز، وتغذية الحريق من لوحته وبطارياتها.', 'Fed from the TR UPS or PoE; fire devices from the panel and its batteries.')]; },
    cabling(A, c) { A.main = tt('الكابل والمسار', 'Cable & containment'); A.mainLabel = KL.L(c.s); A.list = [pick(KB.cabling, c.sid) || tt('حسب توصية المصنّع ومواصفات المشروع', 'Per manufacturer and project specification'), tt('فصل كابلات التيار الضعيف عن القوى ≥ 300 مم أو بحاجز', 'Separate ELV from power ≥ 300 mm or by barrier'), tt('امتلاء المسار ≤ 40% للتوسعة المستقبلية', 'Containment fill ≤ 40% for future growth')]; },
    mounting(A, c) { A.main = tt('الارتفاعات والمواقع', 'Heights & locations'); A.mainLabel = KL.L(c.s); A.list = [pick(KB.mounting, c.sid) || tt('حسب مخططات التنسيق وتوصيات المصنّع', 'Per coordinated drawings and manufacturer'), tt('تنسيق المواقع مع السقف والإنارة والتكييف والأثاث', 'Coordinate with ceilings, lighting, HVAC and furniture')]; },
    risks(A, c) { A.main = tt('انتبه', 'Watch out'); A.mainLabel = KL.L(c.s); A.list = (pick(KB.risks, c.sid) || tt('نقص التنسيق مع التخصصات الأخرى، عدم وجود فائض للتوسعة', 'poor coordination with other trades, no spare capacity')).split('، '); },
    checklist(A, c) { A.main = `${genericChecklist(c.sid).length + 2}`; A.mainLabel = tt('بند مراجعة', 'review items'); A.list = genericChecklist(c.sid).concat([tt('معايير القبول محددة:', 'Acceptance defined:') + ' ' + c.inf.acc, tt('المرجع:', 'Reference:') + ' ' + c.s.ref]); },
    labelling(A, c) { const d = (c.m.levels.find((l) => l.devices.some((x) => x.sys === c.sid)) || {}).devices; const ex = d ? d.find((x) => x.sys === c.sid) : null; A.main = ex ? ex.tag : 'SYS-LVL-NNN'; A.mainLabel = tt('مثال من المشروع', 'Example from project'); A.list = [tt('الصيغة: رمز الجهاز - الدور - الرقم التسلسلي', 'Format: device code - level - sequence'), tt('الكابلات: FL-TR-PP-PORT حسب TIA-606', 'Cables: FL-TR-PP-PORT per TIA-606'), tt('ملصقات مطبوعة مقاومة للحرارة على الطرفين', 'Printed, heat-resistant labels at both ends')]; A.refs = ['ANSI/TIA-606']; },
    lifespan(A, c) { A.main = pick(KB.lifespan, c.sid) || tt('8–12 سنة', '8–12 years'); A.mainLabel = tt('العمر التشغيلي المتوقع', 'Expected service life'); A.notes = [tt('يعتمد على بيئة التشغيل والصيانة الوقائية.', 'Depends on environment and preventive maintenance.')]; },
    compare(A, c) { const rows = KB.compare[c.sid]; A.main = rows ? rows.find((r) => /التوصية|recommended/.test(r[1] + r[2]))?.[0] || rows[0][0] : '—'; A.mainLabel = tt('التوصية', 'Recommendation'); A.table = rows ? { head: [tt('الخيار', 'Option'), tt('الملاحظة', 'Notes')], rows: rows.map((r) => [r[0], tt(r[1], r[2])]) } : null; if (!rows) A.list = [tt('الخيار حسب حجم المشروع والميزانية ومتطلبات الجهة المالكة.', 'Depends on size, budget and owner requirements.')]; },
    kpi(A, c) { A.main = '4'; A.mainLabel = tt('مؤشرات مقترحة', 'suggested KPIs'); A.list = [tt('الإتاحة الشهرية ≥ 99.5%', 'Monthly availability ≥ 99.5%'), tt('متوسط زمن الإصلاح MTTR ≤ 4 ساعات للأعطال الحرجة', 'MTTR ≤ 4 h for critical faults'), tt('الالتزام بالصيانة الوقائية ≥ 95%', 'PPM compliance ≥ 95%'), tt('الأعطال المتكررة لكل 100 جهاز في السنة', 'Repeat faults per 100 devices per year')]; }
  };

  // ---------- 3. more calculators ----------
  const I = (id, sys, op, ar, en, forms, slots, follow = []) => ({ id, sys, op, ar, en, forms, slots, kind: 'calc', follow });
  const S = (id, ar, en, unit, def, type, kw) => ({ id, ar, en, unit, def, type: type || unit, kw: kw || [] });
  Q.extraCalc = [
    I('cctv.lens', 'CCTV', 'lens', 'البعد البؤري للعدسة', 'Lens focal length', ['كم البعد البؤري للعدسه', 'اي عدسه احتاج لمسافه 20 متر', 'focal length for camera', 'lens selection 20 m 6 m width', 'كم ملم العدسه'], [S('d', 'المسافة', 'Distance', 'm', 20, 'm', ['مسافه', 'على']), S('w', 'عرض المشهد', 'Scene width', 'm', 6, 'm', ['عرض']), S('sw', 'عرض الحساس', 'Sensor width', 'mm', 5.6, 'mmx')], ['cctv.fov']),
    I('cctv.bw', 'CCTV', 'bandwidth', 'عرض النطاق للكاميرات', 'CCTV bandwidth', ['كم عرض النطاق للكاميرات', 'باندويث الكاميرات', 'كم باندويث', 'bandwidth كاميرا', 'عرض نطاق الشبكه للكاميرات', 'bandwidth for 100 cameras', 'cctv network bandwidth', 'كم ميجا تحتاج الكاميرات على الشبكه'], [S('cams', 'الكاميرات', 'Cameras', '', 100, 'cams'), S('mbps', 'معدل البت', 'Bitrate', 'Mbps', 4, 'mbps'), S('ovh', 'هامش البروتوكول', 'Overhead', '%', 15, 'pct')], ['net.uplink']),
    I('cctv.corridor', 'CCTV', 'corridor', 'كاميرات ممر', 'Corridor cameras', ['كم كاميرا لممر طوله 60 متر', 'كاميرات الممرات', 'cameras for 60 m corridor', 'corridor camera count'], [S('len', 'طول الممر', 'Corridor length', 'm', 60, 'm'), S('sp', 'التباعد', 'Spacing', 'm', 25, 'none')], ['cctv.fov']),
    I('net.switches', 'Switching', 'switches', 'عدد السويتشات', 'Switch count', ['كم سويتش احتاج لـ 200 نقطه', 'عدد السويتشات', 'how many switches for 200 ports', 'switch quantity'], [S('ports', 'المنافذ المطلوبة', 'Ports needed', '', 200, 'outlets'), S('per', 'منافذ السويتش', 'Ports per switch', '', 48, 'none'), S('spare', 'الاحتياط', 'Spare', '%', 20, 'pct')], ['net.poe']),
    I('net.patch', 'Network', 'patch', 'لوحات التوصيل', 'Patch panels', ['كم باتش بانل احتاج', 'عدد لوحات التوصيل لـ 100 مخرج', 'patch panels for 100 outlets', 'how many patch panels'], [S('n', 'المخارج', 'Outlets', '', 100, 'outlets'), S('ports', 'منافذ اللوحة', 'Ports per panel', '', 24, 'none')], ['net.rack']),
    I('net.cores', 'Network', 'cores', 'عدد شعيرات الألياف', 'Fibre core count', ['كم شعيره الياف احتاج', 'كم شعيره الياف لغرف الاتصالات', 'عدد الشعيرات', 'شعيره', 'عدد cores للفايبر', 'fibre cores for 12 idf', 'how many fiber cores'], [S('idf', 'غرف الاتصالات', 'Telecom rooms', '', 12, 'none'), S('per', 'شعيرات لكل غرفة', 'Cores per room', '', 12, 'none'), S('spare', 'الاحتياط', 'Spare', '%', 50, 'pct')], ['net.fiber']),
    I('net.tray', 'Network', 'tray', 'نسبة امتلاء المسار', 'Cable tray fill', ['كم نسبه امتلاء الترى', 'هل الترى يكفي 150 كابل', 'tray fill for 150 cables', 'cable tray size'], [S('n', 'عدد الكابلات', 'Cables', '', 150, 'none'), S('od', 'قطر الكابل', 'Cable OD', 'mm', 7.5, 'mmx'), S('w', 'عرض المسار', 'Tray width', 'mm', 300, 'none'), S('h', 'عمق المسار', 'Tray depth', 'mm', 50, 'none')], ['net.conduit']),
    I('net.conduit', 'Network', 'conduit', 'قطر الأنبوب', 'Conduit size', ['كم مقاس الكونديوت لـ 6 كابلات', 'قطر الانبوب للكابلات', 'conduit size for 6 cables', 'conduit fill'], [S('n', 'عدد الكابلات', 'Cables', '', 6, 'none'), S('od', 'قطر الكابل', 'Cable OD', 'mm', 7.5, 'mmx')], ['net.tray']),
    I('acs.psu', 'ACS', 'psu', 'مزود طاقة الأقفال', 'Lock power supply', ['كم باور سبلاي للاقفال', 'تغذيه الاقفال المغناطيسيه', 'power supply for 8 maglocks', 'lock psu sizing'], [S('locks', 'الأقفال', 'Locks', '', 8, 'doors'), S('ia', 'تيار القفل', 'Lock current', 'A', 0.5, 'a'), S('h', 'زمن الاحتياط', 'Backup', 'h', 4, 'h')], ['acs.ctl']),
    I('pa.line', 'PA/VA', 'line', 'معاوقة خط 100 فولت', '100 V line impedance', ['كم معاوقه خط السماعات', 'حمل خط 100 فولت', 'line impedance 100v', 'speaker line load'], [S('w', 'مجموع التفريعات', 'Total taps', 'W', 240, 'w'), S('v', 'جهد الخط', 'Line voltage', 'V', 100, 'v')], ['pa.speakers']),
    I('fire.heat', 'Fire', 'heat', 'كواشف الحرارة', 'Heat detectors', ['كم كاشف حراره لمطبخ 12 في 8', 'كواشف الحراره للمواقف', 'heat detectors for 12 x 8 room', 'heat detector spacing'], [S('L', 'الطول', 'Length', 'm', 12, 'm'), S('W', 'العرض', 'Width', 'm', 8, 'm'), S('S', 'التباعد المعتمد', 'Listed spacing', 'm', 7, 'none')], ['fire.grid']),
    I('fire.sounders', 'Fire', 'sounders', 'أجهزة التنبيه الصوتي', 'Sounders', ['كم سارينه احتاج لمساحه 1000 متر', 'عدد اجهزه التنبيه', 'sounders for 1000 sqm', 'how many sounders'], [S('area', 'المساحة', 'Area', 'm²', 1000, 'm2'), S('spl', 'مستوى الجهاز عند 1 م', 'Device SPL @1 m', 'dB', 95, 'db'), S('amb', 'الضجيج المحيط', 'Ambient', 'dB', 55, 'none')], ['fire.battery']),
    I('fire.loops', 'Fire', 'loops', 'حلقات لوحة الحريق', 'Fire alarm loops', ['كم لوب احتاج لـ 600 جهاز', 'عدد حلقات الحريق', 'loops for 600 devices', 'fire loop count'], [S('n', 'الأجهزة', 'Devices', '', 600, 'devices'), S('cap', 'سعة الحلقة', 'Loop capacity', '', 250, 'none'), S('use', 'الإشغال الأقصى', 'Max utilisation', '%', 80, 'pct')], ['fire.battery']),
    I('pwr.batt', 'EPMS', 'battery', 'بطاريات UPS لزمن محدد', 'UPS battery for runtime', ['كم امبير بطاريه للـ ups لمده ساعه', 'بطاريات اليو بي اس لساعتين', 'ups battery ah for 30 minutes', 'battery sizing ups'], [S('w', 'الحمل', 'Load', 'W', 3000, 'w'), S('min', 'الزمن', 'Runtime', 'min', 30, 'min'), S('v', 'جهد البنك', 'Bank voltage', 'V', 192, 'v')], ['pwr.ups']),
    I('dc.racks', 'DCIM', 'racks', 'عدد الرفوف من المساحة', 'Racks from white space', ['كم رف تتسع قاعه 500 متر', 'عدد الرفوف لمساحه', 'racks for 500 sqm white space', 'rack density'], [S('area', 'مساحة القاعة', 'White space', 'm²', 500, 'm2'), S('per', 'مساحة لكل رف', 'Area per rack', 'm²', 2.6, 'none')], ['dc.power']),
    I('dc.crah', 'DCIM', 'crah', 'وحدات التبريد N+1', 'Cooling units N+1', ['كم وحده تبريد للداتا سنتر', 'عدد crah', 'cooling units for 800 kw', 'crah count n+1'], [S('kw', 'الحمل التقني', 'IT load', 'kW', 800, 'kw'), S('unit', 'قدرة الوحدة', 'Unit capacity', 'kW', 100, 'none')], ['dc.power']),
    I('earth.rods', 'Earthing', 'earth', 'مقاومة قضبان التأريض', 'Earth rod resistance', ['كم مقاومه التاريض', 'كم قضيب تاريض احتاج', 'earth rod resistance calculation', 'grounding resistance'], [S('rho', 'مقاومية التربة', 'Soil resistivity', 'Ω·m', 100, 'none'), S('L', 'طول القضيب', 'Rod length', 'm', 3, 'm'), S('n', 'عدد القضبان', 'Rods', '', 4, 'none')], []),
    I('iptv.bw', 'IPTV', 'bandwidth', 'عرض نطاق IPTV', 'IPTV bandwidth', ['كم باندويث القنوات', 'عرض النطاق لـ 80 قناه', 'iptv bandwidth 80 channels', 'multicast bandwidth'], [S('ch', 'القنوات', 'Channels', '', 80, 'none'), S('mbps', 'معدل القناة', 'Per channel', 'Mbps', 8, 'mbps')], []),
    I('intercom.units', 'Intercom', 'units', 'وحدات الإنتركم', 'Intercom units', ['كم انتركم لعماره 20 شقه', 'عدد وحدات الانتركم', 'intercom for 20 apartments', 'door stations count'], [S('apts', 'الشقق', 'Apartments', '', 20, 'rooms'), S('ent', 'المداخل', 'Entrances', '', 2, 'none')], []),
    I('park.bays', 'Parking', 'bays', 'مواقف وحساسات', 'Bays and sensors', ['كم موقف في مساحه 5000 متر', 'عدد حساسات المواقف', 'parking bays for 5000 sqm', 'parking guidance sensors'], [S('area', 'مساحة المواقف', 'Parking area', 'm²', 5000, 'm2'), S('per', 'مساحة لكل موقف مع الممرات', 'Area per bay incl. aisles', 'm²', 25, 'none')], ['cctv.parking']),
    I('wifi.capacity', 'Wi-Fi', 'capacity', 'سعة Wi-Fi للمستخدمين', 'Wi-Fi capacity', ['كم سرعه لكل مستخدم في الوايفاي', 'سعه الوايفاي لـ 300 مستخدم', 'wifi capacity 300 users', 'throughput per user'], [S('users', 'المستخدمون', 'Users', '', 300, 'users'), S('mbps', 'لكل مستخدم', 'Per user', 'Mbps', 5, 'mbps'), S('ap', 'إنتاجية النقطة الفعلية', 'Effective AP throughput', 'Mbps', 400, 'none')], ['wifi.count']),
    I('fire.strobe', 'Fire', 'strobe', 'شدة الإنذار الضوئي', 'Strobe candela', ['كم شده الفلاش لغرفه 12 متر', 'candela للستروب', 'strobe candela for 12 m room', 'visual alarm rating'], [S('w', 'أبعاد الغرفة (المربعة)', 'Room size (square)', 'm', 12, 'm')], ['fire.sounders'])
  ];
  const ceil = KL.ceil;
  Q.calcHandlers = {
    'cctv.lens'(A, v) { const fl = v.sw * v.d / v.w; A.steps = [step('البعد البؤري', 'Focal length', 'f = sensor width × d / W', `= ${f2(v.sw)} × ${f2(v.d)} / ${f2(v.w)}`, `${f2(fl, 1)} mm`)]; A.main = `${f2(fl, 1)} mm`; A.mainLabel = tt('البعد البؤري', 'Focal length'); A.kpis = [[tt('العدسة المقترحة', 'Suggested lens'), fl <= 4 ? '2.8 mm' : fl <= 12 ? '2.8–12 mm' : fl <= 50 ? '5–50 mm' : tt('عدسة تقريب', 'telephoto')]]; A.notes = [tt('عرض حساس 1/2.8" ≈ 5.6 مم، و1/1.8" ≈ 7.2 مم.', '1/2.8" sensor ≈ 5.6 mm, 1/1.8" ≈ 7.2 mm wide.')]; },
    'cctv.bw'(A, v) { const t = v.cams * v.mbps * (1 + v.ovh / 100); A.steps = [step('مجموع البث', 'Aggregate stream', 'B = N × Mbps × (1 + ovh)', `= ${v.cams} × ${f2(v.mbps)} × ${f2(1 + v.ovh / 100)}`, `${KL.fmt(t)} Mbps`)]; A.main = `${KL.fmt(t)} Mbps`; A.mainLabel = tt('عرض النطاق', 'Bandwidth'); A.kpis = [['Uplink', t > 8000 ? '2 × 10G / 25G' : t > 800 ? '10G' : '1G']]; },
    'cctv.corridor'(A, v) { const n = Math.max(1, ceil(v.len / v.sp)) + 1; A.steps = [step('الكاميرات', 'Cameras', 'n = ⌈L / s⌉ + 1', `= ⌈${f2(v.len)} / ${f2(v.sp)}⌉ + 1`, `${n}`)]; A.main = `${n}`; A.mainLabel = tt('كاميرات الممر', 'Corridor cameras'); A.notes = [tt('كاميرا عند كل طرف وبينهما بالتباعد المحدد.', 'One at each end plus intermediate at the spacing.')]; },
    'net.switches'(A, v) { const n = ceil(v.ports * (1 + v.spare / 100) / v.per); A.steps = [step('السويتشات', 'Switches', 'n = ⌈ports × (1 + spare) / ports_per_switch⌉', `= ⌈${v.ports} × ${f2(1 + v.spare / 100)} / ${v.per}⌉`, `${n}`)]; A.main = `${n} × ${v.per}p`; A.mainLabel = tt('سويتشات الوصول', 'Access switches'); },
    'net.patch'(A, v) { const n = ceil(v.n / v.ports); A.steps = [step('لوحات التوصيل', 'Patch panels', 'n = ⌈outlets / ports⌉', `= ⌈${v.n} / ${v.ports}⌉`, `${n}`), step('منظمات الكابلات', 'Cable managers', 'm = n', `= ${n}`, `${n}`)]; A.main = `${n}`; A.mainLabel = tt('لوحات التوصيل', 'Patch panels'); },
    'net.cores'(A, v) { const raw = v.idf * v.per, n = Math.ceil(raw * (1 + v.spare / 100) / 12) * 12; A.steps = [step('الشعيرات', 'Cores', 'n = rooms × cores × (1 + spare) → multiple of 12', `= ${v.idf} × ${v.per} × ${f2(1 + v.spare / 100)}`, `${n} cores`)]; A.main = `${n} cores`; A.mainLabel = tt('شعيرات الألياف من MDF', 'Fibre cores from MDF'); },
    'net.tray'(A, v) { const ca = v.n * Math.PI * v.od * v.od / 4, ta = v.w * v.h, pct = ca / ta * 100; A.steps = [step('مساحة الكابلات', 'Cable area', 'A_c = n × π × d² / 4', `= ${v.n} × π × ${f2(v.od)}² / 4`, `${KL.fmt(ca)} mm²`), step('نسبة الامتلاء', 'Fill ratio', 'fill = A_c / (w × h)', `= ${KL.fmt(ca)} / (${v.w} × ${v.h})`, `${f2(pct, 1)} %`)]; A.verdict = pct <= 40; A.main = `${f2(pct, 1)} %`; A.mainLabel = tt('امتلاء المسار (الحد 40%)', 'Tray fill (limit 40%)'); A.refs = ['ANSI/TIA-569']; },
    'net.conduit'(A, v) { const d = Math.sqrt(v.n * v.od * v.od / 0.4); const sizes = [20, 25, 32, 40, 50, 63, 75, 100]; const sel = sizes.find((x) => x * 0.88 >= d) || 100; A.steps = [step('القطر الداخلي الأدنى', 'Minimum inner diameter', 'D = √(n × d² / 0.4)', `= √(${v.n} × ${f2(v.od)}² / 0.4)`, `${f2(d, 1)} mm`)]; A.main = `${sel} mm`; A.mainLabel = tt('مقاس الأنبوب', 'Conduit size'); A.refs = ['ANSI/TIA-569']; },
    'acs.psu'(A, v) { const I = (v.locks * v.ia + v.locks * 0.15) * 1.25, ah = I * v.h * 1.25; A.steps = [step('تيار التغذية', 'Supply current', 'I = (locks × I_lock + readers × 0.15) × 1.25', `= (${v.locks} × ${f2(v.ia)} + ${v.locks} × 0.15) × 1.25`, `${f2(I)} A`), step('البطارية', 'Battery', 'Ah = I × t × 1.25', `= ${f2(I)} × ${v.h} × 1.25`, `${f2(ah, 1)} Ah`)]; A.main = `${Math.ceil(I)} A`; A.mainLabel = tt('مزود طاقة 12/24 فولت', '12/24 V PSU'); A.kpis = [[tt('البطارية', 'Battery'), `${KL.calc.lists.batteryAh.find((x) => x >= ah) || f2(ah, 0)} Ah`]]; },
    'pa.line'(A, v) { const z = v.v * v.v / v.w; A.steps = [step('معاوقة الخط', 'Line impedance', 'Z = V² / P', `= ${v.v}² / ${f2(v.w)}`, `${f2(z, 1)} Ω`), step('المضخم الأدنى', 'Minimum amplifier', 'P_amp = P × 1.2', `= ${f2(v.w)} × 1.2`, `${KL.fmt(v.w * 1.2)} W`)]; A.main = `${f2(z, 1)} Ω`; A.mainLabel = tt('معاوقة الحمل', 'Load impedance'); },
    'fire.heat'(A, v) { const r = KL.calc.detectorGrid(v.L, v.W, v.S); A.steps = r.steps; A.main = `${r.n}`; A.mainLabel = tt('كواشف حرارة', 'Heat detectors'); A.verdict = r.pass; A.notes = [tt('التباعد حسب اعتماد الكاشف (Listed spacing) وارتفاع السقف.', 'Spacing per the detector listing and ceiling height.')]; A.refs = ['NFPA 72']; },
    'fire.sounders'(A, v) { const target = v.amb + 15, dmax = Math.pow(10, (v.spl - target) / 20), cov = Math.PI * dmax * dmax * 0.5, n = Math.max(1, ceil(v.area / cov)); A.steps = [step('المستوى المطلوب', 'Required level', 'L = ambient + 15', `= ${v.amb} + 15`, `${target} dB`), step('أقصى مسافة', 'Maximum distance', 'd = 10^((SPL − L)/20)', `= 10^((${v.spl} − ${target})/20)`, `${f2(dmax, 1)} m`), step('العدد مع معامل 50% للجدران', 'Count with 50% wall factor', 'n = ⌈A / (π d² × 0.5)⌉', `= ⌈${KL.fmt(v.area)} / ${f2(cov, 0)}⌉`, `${n}`)]; A.main = `${n}`; A.mainLabel = tt('أجهزة التنبيه', 'Sounders'); A.refs = ['NFPA 72']; },
    'fire.loops'(A, v) { const n = ceil(v.n / (v.cap * v.use / 100)); A.steps = [step('الحلقات', 'Loops', 'n = ⌈devices / (capacity × utilisation)⌉', `= ⌈${v.n} / (${v.cap} × ${f2(v.use / 100)})⌉`, `${n}`)]; A.main = `${n}`; A.mainLabel = tt('حلقات', 'Loops'); },
    'pwr.batt'(A, v) { const ah = v.w * (v.min / 60) / (v.v * 0.9 * 0.8); A.steps = [step('سعة البطارية', 'Battery capacity', 'Ah = P × t / (V × η × DoD)', `= ${KL.fmt(v.w)} × ${f2(v.min / 60)} / (${v.v} × 0.9 × 0.8)`, `${f2(ah, 1)} Ah`)]; A.main = `${f2(ah, 1)} Ah`; A.mainLabel = tt('سعة البنك', 'Bank capacity'); },
    'dc.racks'(A, v) { const n = Math.floor(v.area / v.per); A.steps = [step('الرفوف', 'Racks', 'n = ⌊A / A_rack⌋', `= ⌊${KL.fmt(v.area)} / ${f2(v.per)}⌋`, `${n}`)]; A.main = `${n}`; A.mainLabel = tt('رفوف', 'Racks'); A.notes = [tt('تشمل المساحة الممرات الساخنة والباردة والخدمة.', 'Area includes hot/cold aisles and service clearance.')]; A.refs = ['ANSI/TIA-942']; },
    'dc.crah'(A, v) { const n = ceil(v.kw / v.unit); A.steps = [step('الوحدات', 'Units', 'N = ⌈P_IT / P_unit⌉, total = N + 1', `= ⌈${KL.fmt(v.kw)} / ${KL.fmt(v.unit)}⌉ + 1`, `${n + 1}`)]; A.main = `${n} + 1`; A.mainLabel = tt('وحدات التبريد N+1', 'Cooling units N+1'); },
    'earth.rods'(A, v) { const d = 0.016, r1 = v.rho / (2 * Math.PI * v.L) * (Math.log(8 * v.L / d) - 1), rn = r1 / v.n * 1.2; A.steps = [step('مقاومة قضيب واحد (Dwight)', 'Single rod (Dwight)', 'R₁ = ρ/(2πL) × (ln(8L/d) − 1)', `= ${v.rho}/(2π×${v.L}) × (ln(8×${v.L}/0.016) − 1)`, `${f2(r1, 1)} Ω`), step('قضبان متوازية', 'Parallel rods', 'Rₙ ≈ R₁ / n × 1.2', `= ${f2(r1, 1)} / ${v.n} × 1.2`, `${f2(rn, 2)} Ω`)]; A.main = `${f2(rn, 2)} Ω`; A.mainLabel = tt('مقاومة التأريض', 'Earth resistance'); A.verdict = rn <= 5; A.notes = [tt('الهدف عادة ≤ 5 Ω، و≤ 1 Ω لمراكز البيانات حسب المواصفة.', 'Typical target ≤ 5 Ω, ≤ 1 Ω for data centres per spec.')]; },
    'iptv.bw'(A, v) { const t = v.ch * v.mbps; A.steps = [step('عرض النطاق للبث المتعدد', 'Multicast bandwidth', 'B = channels × Mbps', `= ${v.ch} × ${f2(v.mbps)}`, `${KL.fmt(t)} Mbps`)]; A.main = `${KL.fmt(t)} Mbps`; A.mainLabel = tt('عرض النطاق في النواة', 'Core bandwidth'); A.notes = [tt('البث المتعدد لا يتضاعف بعدد الغرف؛ فعّل IGMP Snooping.', 'Multicast does not scale with rooms; enable IGMP snooping.')]; },
    'intercom.units'(A, v) { A.steps = [step('الوحدات الداخلية', 'Indoor stations', 'n = apartments', `= ${v.apts}`, `${v.apts}`), step('وحدات الأبواب', 'Door stations', 'n = entrances', `= ${v.ent}`, `${v.ent}`)]; A.main = `${v.apts} + ${v.ent}`; A.mainLabel = tt('داخلية + أبواب', 'Indoor + door'); },
    'park.bays'(A, v) { const n = Math.floor(v.area / v.per); A.steps = [step('المواقف', 'Bays', 'n = ⌊A / A_bay⌋', `= ⌊${KL.fmt(v.area)} / ${v.per}⌋`, `${n}`)]; A.main = `${n}`; A.mainLabel = tt('موقف وحساس', 'bays and sensors'); A.kpis = [[tt('شاشات الإرشاد', 'Guidance signs'), `${ceil(n / 40)}`]]; },
    'wifi.capacity'(A, v) { const d = v.users * v.mbps, n = ceil(d / v.ap); A.steps = [step('الطلب', 'Demand', 'D = users × Mbps', `= ${v.users} × ${f2(v.mbps)}`, `${KL.fmt(d)} Mbps`), step('النقاط حسب السعة', 'APs by capacity', 'n = ⌈D / AP throughput⌉', `= ⌈${KL.fmt(d)} / ${KL.fmt(v.ap)}⌉`, `${n}`)]; A.main = `${n} AP`; A.mainLabel = tt('حسب السعة', 'By capacity'); },
    'fire.strobe'(A, v) { const t = [[6.1, 15], [9.1, 30], [12.2, 60], [15.2, 95], [16.8, 110], [18.3, 135], [21.3, 185]]; const r = t.find((x) => x[0] >= v.w) || t[t.length - 1]; A.steps = [step('اختيار الشدة حسب جدول NFPA 72 (جهاز على الحائط)', 'Candela per NFPA 72 table (wall-mounted)', 'room ≤ size → cd', `${f2(v.w, 1)} m ≤ ${r[0]} m`, `${r[1]} cd`)]; A.main = `${r[1]} cd`; A.mainLabel = tt('شدة الإنذار الضوئي', 'Strobe rating'); A.refs = ['NFPA 72 Table 18.5.5.5.1']; }
  };

  // ---------- 4. follow-up context ----------
  Q.remember = (A) => { if (A && A.intent && A.intent.kind !== 'system') Q.last = A; };
  const baseAsk = Q.ask;
  Q.ask = function (text, ctx) {
    if (!Q.intents) Q.build();
    const n = Q.norm(text);
    const words = n.split(' ').filter(Boolean);
    const cue = /^(و|ولو|لو|طيب|طب|واذا|وإذا|وكم|وماذا|وبالنسبه|and|what about|how about|if|with|then)( |$)/.test(n) || /^و\S/.test(n);
    const c = Q.classify(text);
    const L = Q.last;
    const strongNew = Object.keys(c.sysHit).length && c.conf >= 0.6 && c.best.id !== (L && L.intent.id) && !cue;
    if (L && c.vals.length && !strongNew && (cue || words.length <= 5 || c.conf < 0.5)) {
      const ctx2 = Object.assign({}, ctx, { text });
      const f = Q.fill(L.intent, c.vals, ctx2);
      let changed = 0;
      for (const s of L.intent.slots) { if (f.src[s.id] === 'q') changed++; else { f.values[s.id] = L.values[s.id]; f.src[s.id] = L.src[s.id] === 'd' ? 'd' : 'h'; } }
      if (changed) {
        const A = Q.answer(L.intent, f, ctx2);
        A.conf = 0.9; A.alts = c.alts; A.question = text; A.values = f.values; A.src = f.src; A.followUp = true; A.prev = L.question;
        return A;
      }
    }
    return baseAsk(text, ctx);
  };
  const KEY = { 'cctv.fov': ['ppm', 'كثافه البكسل', 'px m', 'بكسل للمتر'], 'net.poe': ['poe', 'بو', 'ميزانيه الطاقه'], 'net.cores': ['شعيره', 'cores', 'core'], 'dc.crah': ['وحده تبريد', 'وحدات تبريد', 'crah', 'crac'], 'cctv.retention': ['كم يوم', 'how many days', 'يكفي'], 'cctv.perimeter': ['سور', 'perimeter', 'fence'],
    'cctv.lens': ['عدسه', 'lens', 'بعد بؤري', 'focal'], 'net.tray': ['ترى', 'tray', 'امتلاء'], 'net.conduit': ['كونديوت', 'conduit', 'انبوب'], 'fire.loops': ['لوب', 'loop', 'حلقات'], 'fire.strobe': ['strobe', 'candela'],
    'pwr.batt': ['امبير', 'ah'], 'earth.rods': ['تاريض', 'قضيب', 'earth', 'rod'], 'acs.psu': ['باور سبلاي', 'psu', 'power supply', 'اقفال'], 'pa.line': ['معاوقه', 'impedance'], 'cctv.bw': ['bandwidth'], 'iptv.bw': ['قناه', 'channels'] };
  Q.boost = (it, n, hasW, vals) => {
    let b = 0; const k = KEY[it.id];
    if (k) { for (const w of k) if (hasW(w)) b += 1.2; b = Math.min(b, 2.4); }
    const typed = (vals || []).filter((v) => v.u);
    if (it.kind === 'calc' && typed.length >= 2) { const types = it.slots.map((s) => s.type); const pool = types.slice(); let cov = 0; for (const v of typed) { const i = pool.indexOf(v.u); if (i >= 0) { cov++; pool.splice(i, 1); } } if (cov === typed.length) b += 0.6; }
    return b;
  };
  /** Suggestions for autocomplete. */
  Q.suggest = function (text, n = 6) {
    if (!Q.intents) Q.build();
    if (!text || text.trim().length < 2) return [];
    const c = Q.classify(text);
    const out = [c.best].concat(c.alts).filter(Boolean);
    const q = Q.norm(text);
    for (const it of Q.intents) { if (out.length >= n * 2) break; if (KL.qa.norm(KL.L(it)).includes(q) && !out.includes(it)) out.push(it); }
    return out.slice(0, n).map((it) => ({ it, text: (KL.lang === 'ar' ? it.forms.find((x) => /[؀-ۿ]/.test(x)) : it.forms.find((x) => /^[a-z]/i.test(x))) || it.forms[0] }));
  };
})(typeof window !== 'undefined' ? window.KL : globalThis.KL);
