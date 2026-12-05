/* Question simulator: local Arabic/English NLU (no internet), intent bank, slot extraction and worked answers. */
(function (KL) {
  const Q = (KL.qa = {});

  // ---------- normalisation ----------
  const AR_DIG = '٠١٢٣٤٥٦٧٨٩', FA_DIG = '۰۱۲۳۴۵۶۷۸۹';
  Q.norm = function (s) {
    s = String(s || '').toLowerCase();
    s = s.replace(/[٠-٩]/g, (d) => AR_DIG.indexOf(d)).replace(/[۰-۹]/g, (d) => FA_DIG.indexOf(d));
    s = s.replace(/[ً-ْـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
    s = s.replace(/٫/g, '.').replace(/،/g, ',').replace(/(\d),(\d{3})/g, '$1$2');
    s = s.replace(/m²|م²/g, ' sqm ').replace(/\bm2\b|م2/g, ' sqm ');
    s = s.replace(/(\d)([a-z\u0600-\u06FF%°])/g, '$1 $2').replace(/([a-z\u0600-\u06FF])(\d)/g, '$1 $2');
    s = s.replace(/[؟?!:;()\[\]{}"'“”«»،,\/\\|]+/g, ' ').replace(/\s+/g, ' ').trim();
    s = (' ' + s + ' ').replace(/ (دورين|طابقين) /g, ' 2 دور ').replace(/ (غرفتين) /g, ' 2 غرفه ').replace(/ (كاميرتين) /g, ' 2 كاميرا ').replace(/ (بابين) /g, ' 2 باب ').replace(/ (سماعتين) /g, ' 2 سماعه ').trim();
    if (Q.normHook) s = Q.normHook(s);
    return s;
  };
  const stem = (w) => {
    if (/^\d/.test(w)) return w;
    let x = w;
    for (const p of ['وال', 'بال', 'لل', 'فال', 'كال', 'ال']) if (x.startsWith(p) && x.length - p.length >= 3) { x = x.slice(p.length); break; }
    if (x.length > 4 && /^و/.test(x)) x = x.slice(1);
    for (const sfx of ['ات', 'ين', 'ون', 'ها', 'هم', 'يه', 'ه']) if (x.endsWith(sfx) && x.length - sfx.length >= 3) { x = x.slice(0, -sfx.length); break; }
    if (/^[a-z]+s$/.test(x) && x.length > 3) x = x.slice(0, -1);
    return x;
  };
  Q.stem = stem;
  Q.tokens = (s) => Q.norm(s).split(' ').filter(Boolean).map(stem).map((w) => (!Q._building && Q.fuzzy ? Q.fuzzy(w) : w));
  const STOP = new Set(['في', 'من', 'على', 'الى', 'عن', 'مع', 'كم', 'ما', 'هل', 'او', 'و', 'لو', 'اذا', 'the', 'a', 'an', 'of', 'for', 'in', 'to', 'is', 'how', 'what', 'many', 'much', 'do', 'i', 'we', 'need', 'my', 'and', 'with', 'per', 'at', 'on', 'ابي', 'ابغي', 'احتاج', 'نحتاج', 'وش', 'ايش', 'شو', 'لي', 'ل', 'انا', 'يا', 'please', 'لكل', 'كل', 'عدد', 'number']);

  // ---------- systems vocabulary ----------
  Q.sysWords = {
    'CCTV': ['كاميرا', 'كاميرات', 'كمرا', 'كمرات', 'مراقبه', 'تسجيل', 'cctv', 'camera', 'cameras', 'cam', 'nvr', 'vms', 'فيديو', 'video', 'dori', 'ppm', 'بكسل'],
    'Fire': ['حريق', 'دخان', 'كاشف', 'كواشف', 'انذار', 'fire', 'smoke', 'detector', 'detectors', 'facp', 'nac', 'سارينه', 'كاسر', 'mcp', 'sounder', 'حراره'],
    'Network': ['شبكه', 'كابل', 'كابلات', 'مخرج', 'مخارج', 'نقطه', 'نقاط', 'بيانات', 'cat6', 'cat6a', 'cabling', 'outlet', 'outlets', 'data', 'patch', 'الياف', 'فايبر', 'fiber', 'fibre', 'link', 'tia'],
    'Switching': ['سويتش', 'سويتشات', 'switch', 'switches', 'poe', 'uplink', 'vlan', 'بورت', 'منافذ', 'ports'],
    'Wi-Fi': ['واي', 'فاي', 'وايفاي', 'wifi', 'wi-fi', 'لاسلكي', 'ap', 'access', 'اكسس', 'نقاط الوصول', 'wireless'],
    'ACS': ['دخول', 'باب', 'ابواب', 'بطاقه', 'قارئ', 'access control', 'door', 'doors', 'reader', 'acs', 'بصمه'],
    'PA/VA': ['سماعه', 'سماعات', 'صوت', 'نداء', 'اخلاء', 'مضخم', 'امبلفاير', 'speaker', 'speakers', 'pa', 'va', 'evacuation', 'amplifier', 'sti', 'spl'],
    'Intrusion': ['تسلل', 'pir', 'intrusion', 'حساس حركه', 'سرقه', 'burglar'],
    'IPTV': ['iptv', 'تلفزيون', 'قنوات', 'tv', 'stb'],
    'MATV/SMATV': ['matv', 'smatv', 'دش', 'ستلايت', 'satellite'],
    'IP-PBX': ['هاتف', 'هواتف', 'تلفون', 'سنترال', 'pbx', 'phone', 'phones', 'voip', 'sip'],
    'Intercom': ['انتركم', 'intercom', 'جرس', 'بواب'],
    'Nurse Call': ['تمريض', 'ممرض', 'nurse', 'سرير'],
    'GRMS': ['grms', 'غرف النزلاء', 'ادارة الغرف'],
    'BMS': ['bms', 'ادارة المبنى', 'bacnet', 'modbus'],
    'Parking': ['مواقف', 'باركنج', 'parking', 'anpr', 'لوحات', 'حاجز', 'barrier'],
    'Perimeter': ['سور', 'محيط', 'perimeter', 'fence'],
    'DAS/IBS': ['das', 'ibs', 'تغطيه الجوال', 'ارسال', 'coverage'],
    'DCIM': ['داتا سنتر', 'مركز بيانات', 'رف', 'رفوف', 'rack', 'racks', 'dcim', 'pue', 'tier'],
    'EPMS': ['ups', 'يو بي اس', 'طاقه', 'power', 'kva'],
    'Master Clock': ['ساعه مركزيه', 'clock', 'ntp'],
    'AV': ['صوتيات', 'شاشات', 'قاعه اجتماعات', 'av', 'projector', 'بروجكتر'],
    'Smart Home': ['منزل ذكي', 'سمارت', 'smart home', 'knx'],
    'VESDA': ['vesda', 'شفط', 'aspirating'],
    'Leak Detection': ['تسرب', 'leak'],
    'Gas Suppression': ['اطفاء غازي', 'fm200', 'novec', 'suppression'],
    'Gas Detection': ['كاشف غاز', 'gas detection'],
    'Industrial Ethernet': ['صناعي', 'industrial'],
    'SCADA': ['scada', 'سكادا'],
    'Earthing': ['تاريض', 'ارضي', 'earthing', 'grounding'],
    'Lightning': ['صواعق', 'صاعقه', 'lightning']
  };
  Q.sysName = (id) => KL.L(KL.sys(id));

  // ---------- units ----------
  const UNIT = [
    ['mp', /^(ميجا ?بكسل|ميغا ?بكسل|mp|megapixel|ميجابكسل)$/],
    ['mbps', /^(ميجا|ميغا|ميقا|ميجابت|mbps|mb|mbit|ميجا بت)$/],
    ['days', /^(يوم|ايام|يوما|days?|d)$/], ['months', /^(شهر|اشهر|شهور|months?)$/], ['weeks', /^(اسبوع|اسابيع|weeks?)$/],
    ['m2', /^(م2|متر مربع|مربع|sqm|m2|sq)$/], ['km', /^(كم|km|كيلو)$/], ['mm2', /^(مم2|mm2|ملم2)$/],
    ['m', /^(م|متر|مترا|امتار|m|meters?|metres?)$/], ['deg', /^(درجه|°|deg|degrees?)$/], ['px', /^(بكسل|px|pixels?)$/],
    ['ah', /^(ah|امبير ساعه)$/], ['ma', /^(ma|ملي امبير|مللي امبير)$/], ['a', /^(امبير|a|amps?|ampere)$/],
    ['kva', /^(kva|كي في اي)$/], ['kw', /^(kw|كيلو واط|كيلوواط|كيلو وات)$/], ['w', /^(واط|وات|w|watts?)$/],
    ['pct', /^(%|بالمئه|بالميه|percent|نسبه)$/], ['floors', /^(دور|ادوار|طابق|طوابق|floors?|levels?|storeys?)$/],
    ['rooms', /^(غرفه|غرف|rooms?|keys?|مفتاح|شقه|شقق|apartments?)$/], ['racks', /^(رف|رفوف|racks?|كبينه|كبائن|cabinets?)$/],
    ['users', /^(مستخدم|مستخدمين|users?|شخص|اشخاص|موظف|موظفين)$/], ['db', /^(db|ديسيبل|dbm)$/],
    ['cams', /^(كاميرا|كاميرات|كمرا|كمرات|cameras?|cams?)$/], ['outlets', /^(مخرج|مخارج|outlets?|نقطه|نقاط|links?)$/],
    ['doors', /^(باب|ابواب|doors?)$/], ['speakers', /^(سماعه|سماعات|speakers?)$/], ['devices', /^(جهاز|اجهزه|devices?|كاشف|كواشف|detectors?)$/],
    ['v', /^(فولت|v|volts?)$/], ['ohm', /^(اوم|ohm|ω)$/], ['h', /^(ساعه|ساعات|hours?|h|hr|hrs)$/], ['min', /^(دقيقه|دقائق|min|minutes?|mins)$/],
    ['tb', /^(تيرا|تيرابايت|tb)$/], ['ru', /^(ru|u|وحده)$/], ['splices', /^(لحام|لحامات|splices?)$/], ['conn', /^(موصل|موصلات|connectors?|وصلات)$/],
    ['switches', /^(سويتش|سويتشات|switch|switches)$/]
  ];
  const unitOf = (tok) => { for (const [u, re] of UNIT) if (re.test(tok)) return u; return null; };
  /** Extract typed numeric values from the question. */
  const PREV = [[/^(بزاويه|زاويه|angle|hfov|fov)$/, 'deg'], [/^(بارتفاع|ارتفاع|وارتفاع|height|سقف|السقف)$/, 'h'], [/^(مسافه|بمسافه|بعد|distance)$/, 'm'], [/^(طول|بطول|length)$/, 'm'], [/^(عرض|بعرض|width)$/, 'm'],
    [/^(مساحه|بمساحه|مساحتها|مساحته|area)$/, 'm2'], [/^(حمل|load)$/, 'kw'], [/^(دقه|resolution)$/, 'px']];
  const SKIP_PREV = /^(raid|cat|class|tier|ip|h|wifi|fi|iec|tia|en|nfpa|sbc|ieee|iso|om|os|rated|ipv|poe|level|lvl|b)$/;
  Q.extract = function (text) {
    const words = Q.norm(text).split(' ');
    const vals = [];
    for (let i = 0; i < words.length; i++) {
      if (!/^\d+(\.\d+)?$/.test(words[i])) continue;
      const prev = words[i - 1] || '';
      if (SKIP_PREV.test(prev)) continue;
      let v = parseFloat(words[i]), u = null;
      const two = ((words[i + 1] || '') + ' ' + (words[i + 2] || '')).trim();
      u = unitOf(two) || unitOf(words[i + 1] || '');
      if (words[i + 1] === 'ميجا' && /^(بكسل|pixel)/.test(words[i + 2] || '')) u = 'mp';
      if (!u && [1280, 1920, 2048, 2560, 2592, 2688, 3840, 4096].includes(v)) u = 'px';
      if (!u) for (const [re, uu] of PREV) if (re.test(prev) || re.test(words[i - 2] || '')) { u = uu; break; }
      if (u === 'months') { v *= 30; u = 'days'; } if (u === 'weeks') { v *= 7; u = 'days'; }
      if (u === 'ma') { v /= 1000; u = 'a'; }
      if (u === 'mp') { v = v >= 8 ? 3840 : v >= 5 ? 2592 : v >= 4 ? 2560 : v >= 3 ? 2048 : 1920; u = 'px'; }
      const ctx = ' ' + words.slice(Math.max(0, i - 3), i + 4).join(' ') + ' ';
      if (u === 'h' && !/^(ساعه|ساعات|hours?|hr|hrs)$/.test(words[i + 1] || '') && (PREV[1][0].test(prev) || PREV[1][0].test(words[i - 2] || ''))) u = 'm', vals.push({ v, u, ctx, i, height: true }); else vals.push({ v, u, ctx, i, height: u === 'm' && PREV[1][0].test(prev) });
    }
    return vals;
  };

  // ---------- intent bank ----------
  const I = (id, sys, op, ar, en, forms, slots, kind = 'calc', follow = []) => ({ id, sys, op, ar, en, forms, slots, kind, follow });
  const S = (id, ar, en, unit, def, type, kw) => ({ id, ar, en, unit, def, type: type || unit, kw: kw || [] });
  const CALC = [
    I('cctv.storage', 'CCTV', 'storage', 'سعة تخزين الكاميرات', 'CCTV storage sizing', [
      'كم مساحة تخزين احتاج للكاميرات', 'كم تيرا احتاج لتسجيل الكاميرات', 'كم تخزين احتاج للتسجيل', 'حجم التخزين للكاميرات', 'حجم تخزين الكاميرا', 'ابي حجم الهاردسك للكاميرات', 'كم هارد للتسجيل مدة شهر', 'حساب سعة التخزين للكاميرات', 'سعة التخزين لـ 100 كاميرا 4 ميجا 30 يوم',
      'how much storage for cameras', 'cctv storage calculation', 'nvr hard disk size for retention', 'storage for 64 cameras 30 days', 'وش حجم التخزين المطلوب للمراقبه'],
      [S('cams', 'عدد الكاميرات', 'Cameras', '', 100, 'cams'), S('mbps', 'معدل البت', 'Bitrate', 'Mbps', 4, 'mbps'), S('days', 'مدة الاحتفاظ', 'Retention', KL.tt('يوم', 'days'), 30, 'days'), S('duty', 'نسبة التسجيل', 'Recording duty', '%', 100, 'pct')], 'calc', ['cctv.raid', 'cctv.nvr', 'cctv.retention']),
    I('cctv.retention', 'CCTV', 'retention', 'مدة الاحتفاظ من سعة متاحة', 'Retention from available storage', [
      'كم يوم يكفي التخزين', 'كم يوم احتفاظ مع 100 تيرا', 'مدة التسجيل المتاحه بالهارد', 'how many days retention with storage', 'retention days from tb', 'كم يوم تسجيل يعطيني هارد'],
      [S('tb', 'السعة المتاحة', 'Available storage', 'TB', 100, 'tb'), S('cams', 'عدد الكاميرات', 'Cameras', '', 100, 'cams'), S('mbps', 'معدل البت', 'Bitrate', 'Mbps', 4, 'mbps')], 'calc', ['cctv.storage']),
    I('cctv.fov', 'CCTV', 'fov', 'كثافة البكسل ومستوى DORI', 'Pixel density and DORI', [
      'كم كثافة البكسل للكاميرا', 'هل الكاميرا تميز الوجه على مسافة 10 متر', 'حساب ppm للكاميرا', 'عرض المشهد للكاميرا', 'الكاميرا 1920 بزاويه 90 على 10 م', 'وش مستوى dori',
      'pixels per meter camera', 'camera field of view width', 'dori calculation 2mp 10 m', 'can the camera identify faces at 15 m'],
      [S('d', 'المسافة للهدف', 'Distance to target', 'm', 10, 'm', ['مسافه', 'بعد', 'distance', 'على']), S('hfov', 'زاوية الرؤية الأفقية', 'Horizontal FOV', '°', 90, 'deg'), S('px', 'الدقة الأفقية', 'Horizontal pixels', 'px', 1920, 'px')], 'calc', ['cctv.dori', 'cctv.storage']),
    I('cctv.dori', 'CCTV', 'dori', 'أقصى مسافة لمستوى DORI', 'Max distance for a DORI level', [
      'اقصى مسافة للتعرف على الوجه', 'على كم متر تميز الكاميرا', 'max distance for identification', 'dori distance identify', 'كم مسافة الكشف للكاميرا'],
      [S('px', 'الدقة الأفقية', 'Horizontal pixels', 'px', 1920, 'px'), S('hfov', 'زاوية الرؤية', 'HFOV', '°', 90, 'deg'), S('ppm', 'الكثافة المطلوبة', 'Target density', 'px/m', 250, 'ppm')], 'calc', ['cctv.fov']),
    I('cctv.parking', 'CCTV', 'parking', 'كاميرات المواقف', 'Parking cameras', [
      'كم كاميرا احتاج لمواقف', 'كم كاميرا لمواقف مساحتها 2000 متر', 'عدد كاميرات الباركنج', 'كاميرات القبو للمواقف', 'how many cameras for parking', 'cameras for 2000 sqm car park', 'ابي عدد الكاميرات للمواقف'],
      [S('area', 'مساحة المواقف', 'Parking area', 'm²', 2000, 'm2'), S('per', 'مساحة لكل كاميرا', 'Area per camera', 'm²', 280, 'none')], 'calc', ['cctv.storage', 'cctv.fov']),
    I('cctv.perimeter', 'Perimeter', 'perimeter', 'حماية السور والكاميرات المحيطية', 'Perimeter zones and cameras', [
      'كم كاميرا للسور', 'سور طوله 1200 متر كم كاميرا', 'كاميرات السور', 'مناطق كشف السور', 'perimeter cameras for fence', 'how many zones for perimeter', 'حماية محيط الموقع'],
      [S('len', 'طول السور', 'Perimeter length', 'm', 1200, 'm'), S('spacing', 'تباعد الكاميرات', 'Camera spacing', 'm', 50, 'none')], 'calc', ['cctv.storage']),
    I('cctv.nvr', 'CCTV', 'nvr', 'عدد المسجلات NVR', 'Number of recorders', [
      'كم nvr احتاج', 'كم مسجل للكاميرات', 'عدد اجهزة التسجيل', 'how many nvr', 'recorders for 200 cameras'],
      [S('cams', 'عدد الكاميرات', 'Cameras', '', 186, 'cams'), S('ch', 'قنوات المسجل', 'Recorder channels', '', 64, 'none'), S('mbps', 'معدل البت', 'Bitrate', 'Mbps', 4, 'mbps')], 'calc', ['cctv.storage']),
    I('cctv.raid', 'CCTV', 'raid', 'مقارنة RAID5 و RAID6 و RAID10', 'RAID comparison', [
      'raid5 ولا raid6', 'الفرق بين raid5 و raid6', 'وش الافضل raid', 'raid5 vs raid6', 'compare raid levels', 'مقارنه الريد'],
      [S('tb', 'السعة المطلوبة', 'Required capacity', 'TB', 142.6, 'tb'), S('disks', 'عدد الأقراص', 'Disks', '', 12, 'none'), S('disk', 'سعة القرص', 'Disk size', 'TB', 16, 'none')], 'calc', ['cctv.storage']),
    I('net.poe', 'Switching', 'poe', 'ميزانية PoE للسويتش', 'Switch PoE budget', [
      'كم poe احتاج لـ 20 كاميرا', 'اي سويتش poe يناسب 20 كاميرا', 'ميزانية الطاقه للسويتش', 'حمل poe', 'poe budget for 24 cameras', 'which poe switch for 20 cameras', 'الكاميرات تفصل ليلا'],
      [S('cams', 'كاميرات (Class 3)', 'Cameras (Class 3)', '', 20, 'cams'), S('aps', 'نقاط Wi-Fi (Class 4)', 'APs (Class 4)', '', 0, 'none'), S('phones', 'هواتف (Class 2)', 'Phones (Class 2)', '', 0, 'none')], 'calc', ['net.uplink']),
    I('net.uplink', 'Switching', 'uplink', 'سعة الـ Uplink ونسبة الاشتراك', 'Uplink and oversubscription', [
      'هل uplink 10 جيجا يكفي', 'نسبة الاشتراك للسويتش', 'oversubscription ratio', 'uplink capacity check', 'كم uplink احتاج'],
      [S('ports', 'المنافذ', 'Ports', '', 48, 'outlets'), S('mbps', 'سرعة المنفذ', 'Port speed', 'Mbps', 1000, 'none'), S('conc', 'التزامن', 'Concurrency', '%', 20, 'pct'), S('up', 'سعة الـ Uplink', 'Uplink', 'Mbps', 10000, 'none')], 'calc', ['net.poe']),
    I('net.cable', 'Network', 'cables', 'بكرات الكابل', 'Cable reels', [
      'كم بكره كابل احتاج', 'كم رول كيبل', 'عدد بكرات cat6', 'how many cable boxes', 'cable reels for 24 outlets', 'كمية الكابلات للمخارج'],
      [S('n', 'عدد المخارج', 'Outlets', '', 24, 'outlets'), S('avg', 'متوسط طول المسار', 'Average run', 'm', 45, 'm')], 'calc', ['net.link']),
    I('net.link', 'Network', 'length', 'فحص طول الكابل', 'Cable length check', [
      'هل كابل 105 متر مقبول', 'هل طول 95 م مسموح', 'اقصى طول للكابل', 'is 105 m cable acceptable', 'max cat6 length', 'الكابل طويل كم الحد'],
      [S('len', 'طول المسار', 'Run length', 'm', 105, 'm')], 'calc', ['net.tr']),
    I('net.tr', 'Network', 'route', 'عدد غرف الاتصالات للدور', 'Telecom rooms per floor', [
      'كم غرفة اتصالات احتاج', 'كم idf للدور', 'عدد غرف الاتصالات لدور 2000 متر', 'how many telecom rooms per floor', 'idf count for floor'],
      [S('area', 'مساحة الدور', 'Floor area', 'm²', 2000, 'm2')], 'calc', ['net.link']),
    I('net.fiber', 'Network', 'loss', 'ميزانية فقد الألياف', 'Fibre loss budget', [
      'ميزانية فقد الالياف', 'كم الفقد المسموح للفايبر 2 كم', 'fiber loss budget', 'optical loss 2 km single mode', 'حساب فقد الفايبر'],
      [S('km', 'الطول', 'Length', 'km', 2, 'km'), S('conn', 'أزواج الموصلات', 'Connector pairs', '', 2, 'conn'), S('spl', 'اللحامات', 'Splices', '', 4, 'splices')], 'calc', ['net.link']),
    I('net.rack', 'Network', 'rack', 'وحدات الرف', 'Rack units', [
      'كم رف احتاج', 'كم يو للرف', 'حجم الرف للغرفه', 'how many racks', 'rack units calculation'],
      [S('pp', 'لوحات التوصيل', 'Patch panels', '', 8, 'none'), S('sw', 'السويتشات', 'Switches', '', 6, 'switches'), S('cm', 'منظمات الكابل', 'Cable managers', '', 8, 'none')], 'calc', ['net.cable']),
    I('net.ip', 'Switching', 'ip', 'خطة العناوين', 'IP addressing plan', [
      'كم subnet احتاج', 'خطة الايبي', 'ip plan for devices', 'how many /24 subnets', 'عدد العناوين'],
      [S('n', 'الأجهزة', 'Endpoints', '', 900, 'devices')], 'calc', []),
    I('wifi.count', 'Wi-Fi', 'wifi', 'عدد نقاط Wi-Fi', 'Wi-Fi access points', [
      'كم نقطة واي فاي احتاج', 'كم اكسس بوينت لمكتب 2000 متر', 'عدد نقاط الوصول', 'how many access points', 'wifi aps for 2000 sqm and 150 users', 'ابي عدد الوايفاي'],
      [S('area', 'المساحة', 'Area', 'm²', 2000, 'm2'), S('users', 'المستخدمون', 'Users', '', 150, 'users')], 'calc', []),
    I('fire.battery', 'Fire', 'battery', 'بطارية لوحة الحريق', 'Fire panel battery', [
      'كم بطارية لوحة الحريق', 'حساب بطاريات الحريق', 'سعة البطاريه للوحه', 'fire alarm battery calculation', 'battery ah for fire panel', 'بطارية الانذار كم امبير'],
      [S('sb', 'تيار الاحتياط', 'Standby current', 'A', 0.5, 'a'), S('al', 'تيار الإنذار', 'Alarm current', 'A', 3, 'a'), S('min', 'زمن الإنذار', 'Alarm time', 'min', 5, 'min'), S('h', 'زمن الاحتياط', 'Standby time', 'h', 24, 'h')], 'calc', ['fire.nac']),
    I('fire.nac', 'Fire', 'nac', 'هبوط الجهد في دائرة التنبيه', 'NAC voltage drop', [
      'هبوط الجهد لدائرة السارينات', 'حساب هبوط الجهد للحريق', 'voltage drop nac', 'nac circuit 150 m', 'هل الكابل 1.5 يكفي للسارينات'],
      [S('i', 'التيار', 'Current', 'A', 2, 'a'), S('len', 'الطول (اتجاه واحد)', 'Length (one way)', 'm', 150, 'm'), S('mm2', 'مقطع الكابل', 'Conductor size', 'mm²', 1.5, 'mm2')], 'calc', ['fire.battery']),
    I('fire.grid', 'Fire', 'grid', 'عدد كواشف الدخان لغرفة', 'Smoke detectors for a room', [
      'كم كاشف دخان لغرفه 20 في 15', 'عدد الكواشف لصالة', 'توزيع كواشف الدخان', 'smoke detectors for 20 x 15 room', 'detector spacing calculation', 'كم كاشف احتاج'],
      [S('L', 'الطول', 'Length', 'm', 20, 'm'), S('W', 'العرض', 'Width', 'm', 15, 'm')], 'calc', ['fire.battery']),
    I('fire.mcp', 'Fire', 'callpoints', 'كواسر الزجاج', 'Manual call points', [
      'كم كاسر زجاج للدور', 'عدد كواسر الحريق', 'manual call points per floor', 'mcp count'],
      [S('area', 'مساحة الدور', 'Floor area', 'm²', 1500, 'm2'), S('exits', 'المخارج', 'Exits', '', 2, 'none')], 'calc', ['fire.grid']),
    I('pa.speakers', 'PA/VA', 'speaker', 'عدد السماعات والمضخم', 'Speakers and amplifier', [
      'كم سماعه احتاج لصاله 300 متر', 'عدد السماعات للقاعه', 'كم مضخم للسماعات', 'how many ceiling speakers', 'speakers for 300 sqm hall', 'توزيع سماعات السقف'],
      [S('area', 'المساحة', 'Area', 'm²', 300, 'm2'), S('h', 'ارتفاع السقف', 'Ceiling height', 'm', 3, 'm', ['ارتفاع', 'سقف', 'height', 'ceiling']), S('tap', 'قدرة التفريعة', 'Tap', 'W', 3, 'w')], 'calc', ['pa.spl']),
    I('pa.spl', 'PA/VA', 'spl', 'مستوى الصوت عند المستمع', 'SPL at the listener', [
      'كم مستوى الصوت للسماعه', 'spl على 3 متر', 'sound pressure level calculation', 'سماعه 90 db و 3 واط على 3 متر'],
      [S('sens', 'الحساسية', 'Sensitivity', 'dB', 90, 'db'), S('w', 'القدرة', 'Power', 'W', 3, 'w'), S('d', 'المسافة', 'Distance', 'm', 3, 'm')], 'calc', ['pa.speakers']),
    I('pwr.ups', 'EPMS', 'ups', 'حجم UPS', 'UPS sizing', [
      'كم ups احتاج', 'كم يو بي اس احتاج', 'حجم يو بي اس', 'يو بي اس كم كيلو', 'كم يو بي اس', 'حجم اليو بي اس لحمل 6 كيلو', 'ups لغرفة الاتصالات', 'ups size for 6 kw', 'what kva ups'],
      [S('kw', 'الحمل', 'Load', 'kW', 6, 'kw'), S('g', 'النمو', 'Growth', '%', 25, 'pct'), S('pf', 'معامل القدرة', 'Power factor', '', 0.9, 'none')], 'calc', ['pwr.runtime', 'pwr.heat']),
    I('pwr.runtime', 'EPMS', 'runtime', 'زمن تشغيل UPS', 'UPS runtime', [
      'كم يشتغل اليو بي اس', 'زمن البطاريات للحمل', 'ups runtime for load', 'backup time'],
      [S('wh', 'سعة البطاريات', 'Battery energy', 'Wh', 4800, 'none'), S('w', 'الحمل', 'Load', 'W', 2000, 'w')], 'calc', ['pwr.ups']),
    I('pwr.heat', 'EPMS', 'thermal', 'الحمل الحراري والتبريد', 'Heat load and cooling', [
      'كم تبريد احتاج لغرفه 10 كيلو', 'الحمل الحراري للاجهزه', 'كم طن تبريد', 'heat load btu', 'cooling for 10 kw'],
      [S('kw', 'الحمل', 'Load', 'kW', 10, 'kw')], 'calc', ['pwr.ups']),
    I('dc.power', 'DCIM', 'power', 'قدرة وتبريد مركز البيانات', 'Data centre power and cooling', [
      'قدرة مركز بيانات 200 رف', 'كم كهرباء لداتا سنتر', 'pue لمركز البيانات', 'data center power 200 racks 8 kw', 'تبريد الداتا سنتر'],
      [S('racks', 'الرفوف', 'Racks', '', 200, 'racks'), S('kw', 'حمل الرف', 'Rack load', 'kW', 8, 'kw'), S('pue', 'PUE', 'PUE', '', 1.5, 'none')], 'calc', ['pwr.ups']),
    I('acs.ctl', 'ACS', 'controllers', 'متحكمات الأبواب', 'Door controllers', [
      'كم متحكم للابواب', 'عدد كنترولرات الدخول', 'door controllers for 64 doors', 'access controllers count'],
      [S('doors', 'الأبواب', 'Doors', '', 64, 'doors'), S('per', 'أبواب لكل متحكم', 'Doors per controller', '', 4, 'none')], 'calc', [])
  ];
  // project-aware intents
  const PROJ = [
    I('proj.summary', 'General', 'summary', 'ملخص المشروع', 'Project summary', ['ملخص المشروع', 'اعطني ملخص التصميم', 'وش فيه المشروع', 'project summary', 'overview of the design', 'كم جهاز في المشروع'], [], 'project'),
    I('proj.whatif.floors', 'General', 'floors', 'ماذا لو تغيّر عدد الأدوار', 'What if floors change', ['ماذا لو زدنا 3 ادوار', 'لو اضفنا دورين', 'لو صار المبنى 15 دور', 'what if we add 3 floors', 'add two floors impact', 'زياده الادوار وش تأثيرها'],
      [S('floors', 'عدد الأدوار المضافة أو الجديد', 'Floors to add / new total', '', 3, 'floors')], 'project'),
    I('proj.whatif.rooms', 'General', 'rooms', 'ماذا لو تغيّر عدد الغرف', 'What if rooms change', ['ماذا لو صار الفندق 250 غرفه', 'لو زادت الغرف', 'what if 250 keys', 'increase rooms impact'],
      [S('rooms', 'عدد الغرف', 'Rooms', '', 250, 'rooms')], 'project'),
    I('proj.whatif.retention', 'CCTV', 'whatifRetention', 'ماذا لو تغيرت مدة الاحتفاظ', 'What if retention changes', ['لو رفعنا الاحتفاظ الى 60 يوم', 'ماذا لو 90 يوم تسجيل', 'what if retention 60 days'],
      [S('days', 'مدة الاحتفاظ', 'Retention', KL.tt('يوم', 'days'), 60, 'days')], 'project'),
    I('proj.floorData', 'Network', 'floorData', 'أجهزة دور محدد', 'Devices on a level', ['كم نقطة بيانات في الدور الخامس', 'اجهزة الدور الارضي', 'devices on level 5', 'كم جهاز في الدور 3', 'ما في الدور الاول'],
      [S('floor', 'الدور', 'Level', '', 5, 'floors')], 'project')
  ];
  // generic per-system operations (answered from the model, catalogue and lifecycle data)
  const OPS = {
    count: [['كم عدد {s}', 'كم {s} في المشروع', 'وش عدد {s}', 'كمية {s}', 'كم جهاز {s} نحتاج'], ['how many {s}', '{s} quantity', 'number of {s} devices', 'count of {s}']],
    cost: [['كم تكلفة {s}', 'سعر {s}', 'ميزانية {s}', 'كم يكلف {s}'], ['cost of {s}', '{s} price', '{s} budget', 'how much does {s} cost']],
    spec: [['مواصفات {s}', 'وش مواصفة {s}', 'المعيار المرجعي {s}'], ['{s} specification', 'standard for {s}', '{s} spec']],
    install: [['كم ساعة تركيب {s}', 'مدة تركيب {s}', 'كم يحتاج تركيب {s}'], ['{s} installation hours', 'how long to install {s}']],
    testing: [['كيف اختبر {s}', 'اختبار {s}', 'اجراءات فحص {s}', 'تشغيل واختبار {s}'], ['how to test {s}', '{s} testing procedure', '{s} commissioning']],
    acceptance: [['معايير قبول {s}', 'متى اقبل {s}', 'القيم المتوقعه لاختبار {s}'], ['{s} acceptance criteria', 'expected test values for {s}']],
    ppm: [['صيانه {s}', 'جدول صيانة {s}', 'كل كم صيانة {s}', 'الصيانه الوقائيه {s}'], ['{s} maintenance', '{s} ppm schedule', 'how often to maintain {s}']],
    trouble: [['عطل {s}', '{s} ما يشتغل', 'مشكلة في {s}', 'استكشاف اعطال {s}'], ['{s} not working', 'troubleshoot {s}', '{s} fault']],
    handover: [['مستندات تسليم {s}', 'وش اسلم في {s}', 'تسليم {s}'], ['{s} handover documents', 'handover for {s}']],
    warranty: [['ضمان {s}', 'كم مدة ضمان {s}'], ['{s} warranty', 'warranty period for {s}']],
    spares: [['قطع غيار {s}', 'كم قطع غيار {s}'], ['{s} spare parts', 'spares for {s}']],
    amc: [['عقد صيانة {s}', 'تكلفة الصيانه السنويه {s}'], ['{s} amc cost', 'annual maintenance contract {s}']],
    training: [['تدريب {s}', 'كم ساعة تدريب {s}'], ['{s} training', 'training hours for {s}']],
    density: [['كيف حسبت {s}', 'قاعدة حساب {s}', 'كثافة {s}'], ['how was {s} calculated', '{s} design rule', '{s} density']],
    perFloor: [['{s} لكل دور', 'توزيع {s} على الادوار', 'كم {s} في كل دور'], ['{s} per floor', '{s} by level']]
  };
  const OPNAME = { count: ['الكمية', 'Quantity'], cost: ['التكلفة', 'Cost'], spec: ['المواصفة والمعيار', 'Specification'], install: ['ساعات التركيب', 'Installation hours'], testing: ['الاختبار والتشغيل', 'Testing'],
    acceptance: ['معايير القبول', 'Acceptance criteria'], ppm: ['الصيانة الوقائية', 'Preventive maintenance'], trouble: ['استكشاف الأعطال', 'Troubleshooting'], handover: ['مستندات التسليم', 'Handover'],
    warranty: ['الضمان', 'Warranty'], spares: ['قطع الغيار', 'Spares'], amc: ['عقد الصيانة السنوي', 'AMC'], training: ['التدريب', 'Training'], density: ['قاعدة الحساب', 'Design rule'], perFloor: ['التوزيع على الأدوار', 'Per level'] };
  Q.build = function () {
    Q._building = true;
    Object.assign(OPS, Q.extraOps || {}); Object.assign(OPNAME, Q.extraOpNames || {}); Object.assign(OPWORDS, Q.extraOpWords || {});
    for (const [k, w] of Object.entries(Q.extraSysWords || {})) Q.sysWords[k] = Array.from(new Set((Q.sysWords[k] || []).concat(w)));
    const list = CALC.concat(Q.extraCalc || [], PROJ);
    const forms = KL.data.forms || {};
    // merge imported training phrases for calc intents
    const map = { 'cctv.storage': 'CCTV|storage', 'cctv.fov': 'CCTV|fov', 'cctv.parking': 'CCTV|parking', 'cctv.retention': 'CCTV|retention', 'cctv.raid': 'CCTV|raid', 'net.poe': 'Switching|poe',
      'net.link': 'Network|length', 'net.cable': 'Network|reels', 'net.fiber': 'Network|loss', 'wifi.count': 'Wi-Fi|wifi', 'fire.battery': 'Fire|battery', 'fire.nac': 'Fire|nac', 'fire.grid': 'Fire|grid',
      'pa.spl': 'PA/VA|spl', 'pa.speakers': 'PA/VA|speaker', 'pwr.ups': 'DCIM|ups', 'pwr.heat': 'DCIM|thermal', 'dc.power': 'DCIM|power', 'net.uplink': 'Switching|uplink', 'net.rack': 'DCIM|rack', 'net.tr': 'Network|route' };
    for (const it of list) { const k = map[it.id]; if (k && forms[k]) it.forms = Array.from(new Set(it.forms.concat(forms[k]))); }
    const sysIds = (KL.data.systems || []).map((s) => s.id);
    const opMap = { count: 'count', cost: 'cost', spec: 'specification', install: 'installation', testing: 'testing', acceptance: 'acceptance', ppm: 'ppm', trouble: 'trouble', handover: 'handover', warranty: 'extended warranty', spares: 'spares', amc: 'amc', training: 'training', density: 'density', perFloor: 'countFloor' };
    for (const sid of sysIds) {
      const s = KL.sys(sid);
      const names = [s.ar, s.en];
      for (const [op, [ar, en]] of Object.entries(OPS)) {
        const f = [];
        for (const t of ar) f.push(t.replace('{s}', s.ar), t.replace('{s}', names[2] || s.ar));
        for (const t of en) f.push(t.replace('{s}', s.en), t.replace('{s}', names[3] || s.en));
        const imp = forms[sid + '|' + opMap[op]] || [];
        list.push(I(`${sid}.${op}`, sid, op, `${OPNAME[op][0]} — ${s.ar}`, `${OPNAME[op][1]} — ${s.en}`, Array.from(new Set(f.concat(imp))), op === 'perFloor' ? [] : [], 'system'));
      }
    }
    list.forEach((it) => { it.toks = it.forms.map((x) => new Set(Q.tokens(x).filter((t) => !STOP.has(t)))); it.nameToks = new Set(Q.tokens(it.ar + ' ' + it.en).filter((t) => !STOP.has(t))); });
    Q.intents = list;
    Q.byId = Object.fromEntries(list.map((x) => [x.id, x]));
    Q.vocab = new Set(); list.forEach((it) => it.toks.forEach((t) => t.forEach((w) => Q.vocab.add(w)))); Object.values(Q.sysWords).flat().forEach((w) => Q.tokens(w).forEach((t) => Q.vocab.add(t)));
    Q._building = false;
    return list;
  };

  // ---------- classification ----------
  const OPWORDS = {
    count: ['كم عدد', 'عدد', 'كميه', 'كم', 'how many', 'quantity', 'count'], cost: ['تكلفه', 'سعر', 'ميزانيه', 'يكلف', 'cost', 'price', 'budget', 'ريال'],
    spec: ['مواصفه', 'مواصفات', 'معيار', 'spec', 'specification', 'standard'], install: ['تركيب', 'install', 'installation'], testing: ['اختبار', 'اختبر', 'فحص', 'test', 'testing', 'commissioning', 'تشغيل'],
    acceptance: ['قبول', 'متوقعه', 'acceptance', 'expected'], ppm: ['صيانه', 'maintenance', 'ppm'], trouble: ['عطل', 'اعطال', 'مشكله', 'يشتغل', 'fault', 'troubleshoot', 'not working', 'تفصل', 'يفصل'],
    handover: ['تسليم', 'handover', 'مستندات'], warranty: ['ضمان', 'warranty'], spares: ['غيار', 'spare', 'spares'], amc: ['عقد', 'amc', 'سنوي'], training: ['تدريب', 'training'],
    density: ['قاعده', 'كيف حسبت', 'كثافه', 'rule', 'density', 'calculated'], perFloor: ['لكل دور', 'كل دور', 'per floor', 'by level', 'توزيع']
  };
  const has = (n, w) => (' ' + n + ' ').includes(' ' + w + ' ') || (w.length > 3 && n.includes(w));
  Q.classify = function (text) {
    if (!Q.intents) Q.build();
    const n = Q.norm(text), toks = new Set(Q.tokens(text).filter((t) => !STOP.has(t)));
    const hasW = (w) => has(n, Q.norm(w)) || (!w.includes(' ') && toks.has(stem(Q.norm(w))));
    const vals = Q.extract(text);
    const sysHit = {};
    for (const [sid, words] of Object.entries(Q.sysWords)) { let c = 0; for (const w of words) if (hasW(w)) c += w.length > 4 ? 1.2 : 1; if (c) sysHit[sid] = c; }
    for (const s of KL.data.systems) if (has(n, Q.norm(s.ar)) || has(n, Q.norm(s.en))) sysHit[s.id] = (sysHit[s.id] || 0) + 2;
    const opHit = {};
    for (const [op, words] of Object.entries(OPWORDS)) { let c = 0; for (const w of words) if (has(n, Q.norm(w))) c += w.includes(' ') ? 1.5 : 1; if (c) opHit[op] = c; }
    const scored = Q.intents.map((it) => {
      let best = 0;
      for (const ft of it.toks) {
        if (!ft.size) continue;
        let inter = 0; for (const t of toks) if (ft.has(t)) inter++;
        const sc = inter / Math.sqrt(ft.size * Math.max(1, toks.size));
        if (sc > best) best = sc;
      }
      let nameInter = 0; for (const t of toks) if (it.nameToks.has(t)) nameInter++;
      let score = best * 4 + nameInter * 0.3;
      if (sysHit[it.sys]) score += 0.6 + 0.3 * Math.min(3, sysHit[it.sys]);
      if (it.kind === 'system' && opHit[it.op]) score += 0.9 * opHit[it.op];
      if (it.kind === 'system' && !sysHit[it.sys]) score -= 1;
      // typed numbers favour calculators whose slots accept them
      if (it.kind !== 'system' && vals.length) { const types = new Set(it.slots.map((s) => s.type)); let m = 0; for (const v of vals) if (v.u && types.has(v.u === 'm2' ? 'm2' : v.u)) m++; score += m * 0.45; }
      if (it.kind === 'system' && vals.length && it.op === 'count' && !opHit.count) score -= 0.4;
      if (Q.boost) score += Q.boost(it, n, hasW, vals);
      return { it, score };
    }).sort((a, b) => b.score - a.score);
    const top = scored[0], second = scored[1] || { score: 0 };
    const conf = top.score <= 0 ? 0 : KL.clamp(0.42 + (top.score - second.score) / (top.score + 0.4) * 0.9 + Math.min(0.25, top.score / 20), 0.05, 0.99);
    return { best: top.it, score: top.score, conf, alts: scored.slice(1, 4).map((x) => x.it), vals, sysHit };
  };

  // ---------- slot filling ----------
  Q.fill = function (intent, vals, ctx) {
    const used = new Set(), out = {}, src = {};
    for (const s of intent.slots) {
      let pickV = null;
      // keyword-directed first (e.g. "ارتفاع" for height)
      const isH = s.kw.some((k) => /ارتفاع|height/.test(k));
      if (isH) { for (const v of vals) if (!used.has(v.i) && v.height) { pickV = v; break; } }
      else for (const v of vals) if (!used.has(v.i) && v.u === s.type && s.kw.some((k) => v.ctx.includes(' ' + Q.norm(k) + ' '))) { pickV = v; break; }
      if (!pickV && !isH) for (const v of vals) if (!used.has(v.i) && v.u === s.type && !v.height) { pickV = v; break; }
      if (!pickV && s.type === 'm2') for (const v of vals) if (!used.has(v.i) && v.u === 'm' && !v.height && v.v >= 30) { pickV = v; break; }
      if (pickV) { used.add(pickV.i); out[s.id] = pickV.v; src[s.id] = 'q'; continue; }
      const pv = ctx && ctx.model ? Q.fromProject(intent, s, ctx.model) : undefined;
      if (pv !== undefined && pv !== null) { out[s.id] = pv; src[s.id] = 'p'; } else { out[s.id] = s.def; src[s.id] = 'd'; }
    }
    // dimension pairs like "20 في 15" / "20 x 15"
    if (intent.id === 'fire.grid') { const m = Q.norm(ctx && ctx.text || '').match(/(\d+(?:\.\d+)?)\s*(?:م|m)?\s*(?:في|x|×|\*|by)\s*(\d+(?:\.\d+)?)/); if (m) { out.L = +m[1]; out.W = +m[2]; src.L = src.W = 'q'; } }
    // unassigned plain numbers fill remaining default slots in order
    const free = vals.filter((v) => !used.has(v.i) && !v.u);
    for (const s of intent.slots) { if (!free.length) break; if (src[s.id] !== 'q' && (s.type === 'none' || ['cams', 'outlets', 'doors', 'devices', 'switches', 'racks', 'users', 'floors', 'rooms'].includes(s.type))) { out[s.id] = free.shift().v; src[s.id] = 'q'; } }
    return { values: out, src };
  };
  Q.fromProject = function (intent, s, m) {
    const p = m.p, D = KL.design;
    const map = {
      'cctv.storage': { cams: m.camAll, mbps: p.bitrate, days: p.retention }, 'cctv.nvr': { cams: m.camAll, mbps: p.bitrate }, 'cctv.retention': { cams: m.camAll, mbps: p.bitrate, tb: m.storage.capTB },
      'cctv.raid': { tb: m.storage.reqTB }, 'cctv.perimeter': { len: p.perimeterM || undefined }, 'acs.ctl': { doors: m.doors }, 'pa.speakers': { h: p.height },
      'dc.power': { racks: p.racks || undefined, kw: p.rackKW, pue: p.pue }, 'proj.whatif.retention': {}, 'net.ip': { n: KL.sum(m.levels, (l) => l.linksAll || 0) },
      'proj.whatif.rooms': { rooms: p.keys || p.beds || undefined }
    };
    const v = (map[intent.id] || {})[s.id];
    return v === 0 && s.id === 'tb' ? undefined : v;
  };

  // ---------- answers ----------
  const tt = (ar, en) => KL.tt(ar, en);
  const inp = (intent, f) => intent.slots.map((s) => ({ label: KL.L(s), value: f.values[s.id], unit: s.unit, src: f.src[s.id] }));
  const sysQty = (m, sid) => KL.design.sysTotal(m, sid);
  Q.answer = function (intent, f, ctx) {
    const v = f.values, m = ctx && ctx.model;
    const A = { intent, title: KL.L(intent), sys: intent.sys, inputs: inp(intent, f), steps: [], notes: [], refs: [], follow: (intent.follow || []).map((id) => Q.byId[id]).filter(Boolean) };
    const C = KL.calc;
    switch (intent.id) {
      case 'cctv.storage': { const r = C.storage(v.cams, v.mbps, v.days, (v.duty ?? 100) / 100, 0.1); A.steps = r.steps; A.main = `${KL.fmt(r.rawTB, 1)} TB`; A.mainLabel = tt('تخزين خام', 'Raw storage');
        A.kpis = [[tt('المطلوب مع الهامش', 'Required with headroom'), `${KL.fmt(r.reqTB, 1)} TB`], [tt('الاختيار التجاري', 'Commercial choice'), `${r.arrays} × NVR · 12 × ${r.diskTB} TB · RAID6`], [tt('عرض النطاق الداخل', 'Ingest bandwidth'), `${KL.fmt(r.peakMbps)} Mbps`]];
        A.notes = [tt('تسجيل مستمر 24/7 وضغط H.265 وسعة عشرية (1 TB = 1000 GB)، وهامش 10% للنمو.', '24/7 recording, H.265, decimal capacity (1 TB = 1000 GB) and 10% headroom.'), tt('مدة الاحتفاظ يتحقق منها الاستشاري مع اشتراطات الجهة المختصة.', 'Confirm retention with the authority having jurisdiction.')]; A.refs = ['IEC 62676-4']; break; }
      case 'cctv.retention': { const per = v.mbps * 86400 / 8 / 1000 * v.cams / 1000; const d = v.tb / per;
        A.steps = [{ ar: 'الاستهلاك اليومي', en: 'Daily consumption', f: 'TB/day = N × Mbps × 86400 ÷ 8 ÷ 10⁶', s: `= ${v.cams} × ${v.mbps} × 86400 ÷ 8 ÷ 10⁶`, r: `${KL.fmt(per, 2)} TB/day` }, { ar: 'أيام الاحتفاظ', en: 'Retention days', f: 'days = TB ÷ TB/day', s: `= ${KL.fmt(v.tb)} ÷ ${KL.fmt(per, 2)}`, r: `${KL.fmt(Math.floor(d))} ${tt('يوم', 'days')}` }];
        A.main = `${KL.fmt(Math.floor(d))} ${tt('يوم', 'days')}`; A.mainLabel = tt('مدة الاحتفاظ الممكنة', 'Achievable retention'); A.refs = ['IEC 62676-4']; break; }
      case 'cctv.fov': { const r = C.fov(v.d, v.hfov, v.px); A.steps = r.steps; A.main = `${KL.fmt(r.ppm, 1)} px/m`; A.mainLabel = tt('كثافة البكسل', 'Pixel density');
        A.kpis = [[tt('عرض المشهد', 'Scene width'), `${KL.fmt(r.width, 2)} m`], [tt('المستوى', 'Level'), KL.L(r.cls)]]; A.dori = r.cls.lvl; A.refs = ['IEC 62676-4 (DORI)']; break; }
      case 'cctv.dori': { const r = C.doriDistance(v.px, v.hfov, v.ppm); A.steps = r.steps; A.main = `${KL.fmt(r.distance, 1)} m`; A.mainLabel = tt('أقصى مسافة', 'Maximum distance'); A.refs = ['IEC 62676-4']; break; }
      case 'cctv.parking': { const per = v.per || KL.rule('parkingCameraM2', m && m.project); const r = C.parking(v.area, per); A.steps = r.steps; A.main = `${r.cams} ${tt('كاميرا', 'cameras')}`; A.mainLabel = tt('كاميرات المواقف', 'Parking cameras');
        A.inputs[1].value = per; A.notes = [tt('أضف كاميرات للمداخل والمخارج ومنحدرات السيارات وقارئ اللوحات عند الحاجة.', 'Add cameras at entries, exits, ramps and ANPR lanes as needed.')]; break; }
      case 'cctv.perimeter': { const r = C.perimeter(v.len, KL.rule('perimeterM', m && m.project), v.spacing || 50); A.steps = r.steps; A.main = `${r.cams} ${tt('كاميرا', 'cameras')} · ${r.zones} ${tt('منطقة', 'zones')}`; A.mainLabel = tt('حماية السور', 'Perimeter'); A.inputs[1].value = v.spacing || 50; break; }
      case 'cctv.nvr': { const r = C.nvr(v.cams, v.ch || 64, v.mbps); A.steps = r.steps; A.main = `${r.n} NVR`; A.mainLabel = tt('عدد المسجلات', 'Recorders'); break; }
      case 'cctv.raid': { const r = C.raidCompare(v.tb, v.disks || 12, v.disk || 16); A.steps = r.steps; A.main = 'RAID6'; A.mainLabel = tt('التوصية', 'Recommendation');
        A.notes = [tt('RAID6 هو المعتاد للتسجيل لأنه يتحمل تعطل قرصين أثناء إعادة البناء الطويلة للأقراص الكبيرة.', 'RAID6 is typical for surveillance: it survives two failures during long rebuilds of large disks.')]; break; }
      case 'net.poe': { const rows = [{ n: v.cams || 0, cls: 3 }, { n: v.aps || 0, cls: 4 }, { n: v.phones || 0, cls: 2 }].filter((r) => r.n); const r = C.poe(rows.length ? rows : [{ n: 1, cls: 3 }], 0.2); A.steps = r.steps;
        A.main = `${KL.fmt(r.budgetW, 1)} W`; A.mainLabel = tt('ميزانية PoE المطلوبة', 'Required PoE budget'); A.kpis = [[tt('السويتش المناسب', 'Suitable switch'), r.switchW ? `${r.ports <= 24 ? 24 : 48}-port · ${r.switchW} W` : tt('وزّع الأحمال', 'split loads')]];
        A.notes = [tt('إذا كانت الكاميرات تفصل ليلًا فالسبب غالبًا تشغيل الأشعة تحت الحمراء ورفع الاستهلاك فوق ميزانية السويتش.', 'Cameras dropping at night usually means IR raises draw above the switch budget.')]; A.refs = ['IEEE 802.3af/at/bt']; break; }
      case 'net.uplink': { const r = C.uplink(v.ports, v.mbps, (v.conc ?? 20) / 100, v.up); A.steps = r.steps; A.main = `${KL.fmt(r.ratio, 1)} : 1`; A.mainLabel = tt('نسبة الاشتراك', 'Oversubscription'); A.verdict = r.pass; break; }
      case 'net.cable': { const r = C.cable(v.n, v.avg); A.steps = r.steps; A.main = `${r.reels} ${tt('بكرة', 'reels')}`; A.mainLabel = tt('بكرات 305 م', '305 m reels'); A.kpis = [[tt('الطول الكلي', 'Total length'), `${KL.fmt(r.total)} m`]]; break; }
      case 'net.link': { const r = C.linkCheck(v.len, KL.rule('linkMax', m && m.project)); A.steps = r.steps; A.verdict = r.pass; A.main = r.pass ? tt('مقبول', 'Pass') : tt('مرفوض', 'Fail'); A.mainLabel = tt('النتيجة', 'Result');
        A.notes = [tt('الحد 90 م للرابط الدائم و100 م للقناة شاملة أسلاك التوصيل (TIA-568).', '90 m permanent link, 100 m channel including cords (TIA-568).')]; A.refs = ['ANSI/TIA-568']; break; }
      case 'net.tr': { const r = C.telecomRooms(v.area, KL.rule('linkMax', m && m.project)); A.steps = r.steps; A.main = `${r.n}`; A.mainLabel = tt('غرف الاتصالات', 'Telecom rooms'); A.refs = ['ANSI/TIA-569']; break; }
      case 'net.fiber': { const r = C.fiberLoss(v.km, 0.35, v.conn, v.spl); A.steps = r.steps; A.main = `${KL.fmt(r.budget, 2)} dB`; A.mainLabel = tt('أقصى فقد مسموح', 'Maximum allowed loss'); A.refs = ['ANSI/TIA-568.3']; break; }
      case 'net.rack': { const r = C.rack(v.pp, v.sw, v.cm, 4, KL.rule('rackRU'), KL.rule('rackFill') / 100); A.steps = r.steps; A.main = `${r.racks} × 42U`; A.mainLabel = tt('الرفوف', 'Racks'); break; }
      case 'net.ip': { const r = C.ipPlan(v.n); A.steps = r.steps; A.main = `${r.subnets} × /24`; A.mainLabel = tt('الشبكات الفرعية', 'Subnets'); break; }
      case 'wifi.count': { const r = C.wifi(v.area, v.users, KL.rule('areaAP', m && m.project), KL.rule('usersAP', m && m.project)); A.steps = r.steps; A.main = `${r.n} AP`; A.mainLabel = tt('نقاط Wi-Fi', 'Access points');
        A.notes = [tt('يُعتمد العدد النهائي بعد مسح تنبؤي وموقعي.', 'Confirm with predictive and on-site surveys.')]; A.refs = ['IEEE 802.11']; break; }
      case 'fire.battery': { const r = C.battery(v.sb, v.al, v.min, v.h, 1.2); A.steps = r.steps; A.main = `${KL.fmt(r.ah, 1)} Ah`; A.mainLabel = tt('السعة المطلوبة', 'Required capacity');
        A.kpis = [[tt('الاختيار', 'Selection'), r.sel ? `2 × 12 V ${r.sel} Ah` : tt('بطاريات خارجية', 'external')]]; A.refs = ['NFPA 72', 'SBC 801']; break; }
      case 'fire.nac': { const c = C.lists.cableMm2.find((x) => x.mm2 >= v.mm2) || C.lists.cableMm2[0]; const r = C.vdrop(v.i, v.len, c.ohm, 24, 16); A.steps = r.steps; A.verdict = r.pass;
        A.main = `${KL.fmt(r.drop, 2)} V (${KL.fmt(r.pct, 1)}%)`; A.mainLabel = tt('هبوط الجهد', 'Voltage drop');
        if (!r.pass && r.suggest) A.notes = [tt(`يتجاوز الحد 10%؛ المقطع المقترح ${r.suggest.mm2} مم² أو تقسيم الدائرة.`, `Exceeds 10%; use ${r.suggest.mm2} mm² or split the circuit.`)]; A.refs = ['NFPA 72']; break; }
      case 'fire.grid': { const r = C.detectorGrid(v.L, v.W, KL.rule('fireSpacing', m && m.project)); A.steps = r.steps; A.verdict = r.pass; A.main = `${r.n} ${tt('كاشف', 'detectors')}`; A.mainLabel = tt('كواشف الدخان', 'Smoke detectors');
        A.notes = [tt('سقف مستوٍ دون عوائق؛ الكمرات والارتفاعات العالية تحتاج دراسة خاصة.', 'Flat smooth ceiling; beams and high ceilings need specific study.')]; A.refs = ['NFPA 72', 'SBC 801']; break; }
      case 'fire.mcp': { const r = C.callPoints(v.area, v.exits || 2, 61); A.steps = r.steps; A.main = `${r.n}`; A.mainLabel = tt('كواسر الزجاج', 'Call points'); A.refs = ['NFPA 72']; break; }
      case 'pa.speakers': { const r = C.speakers(v.area, v.h, KL.rule('voiceAngle', m && m.project), KL.rule('listenerH', m && m.project), v.tap); A.steps = r.steps; A.main = `${r.n} ${tt('سماعة', 'speakers')}`; A.mainLabel = tt('سماعات السقف', 'Ceiling speakers');
        A.kpis = [[tt('المضخم', 'Amplifier'), `${r.amp || '>2000'} W`]]; A.refs = ['EN 54-24', 'IEC 60268-16']; break; }
      case 'pa.spl': { const r = C.spl(v.sens, v.w, v.d); A.steps = r.steps; A.main = `${KL.fmt(r.spl, 1)} dB`; A.mainLabel = 'SPL'; break; }
      case 'pwr.ups': { const r = C.ups(v.kw, (v.g ?? 25) / 100, v.pf || 0.9); A.steps = r.steps; A.main = r.sel ? `${r.sel} kVA` : `${KL.fmt(r.kva)} kVA`; A.mainLabel = tt('حجم UPS', 'UPS size'); break; }
      case 'pwr.runtime': { const r = C.runtime(v.wh, v.w); A.steps = r.steps; A.main = `${KL.fmt(r.min, 0)} min`; A.mainLabel = tt('زمن التشغيل', 'Runtime'); break; }
      case 'pwr.heat': { const r = C.heat(v.kw * 1000); A.steps = r.steps; A.main = `${KL.fmt(r.tr, 2)} TR`; A.mainLabel = tt('التبريد', 'Cooling'); A.kpis = [['BTU/h', KL.fmt(r.btu)]]; break; }
      case 'dc.power': { const r = C.dcPower(v.racks, v.kw, v.pue); A.steps = r.steps; A.main = `${KL.fmt(r.facilityKW)} kW`; A.mainLabel = tt('حمل المنشأة', 'Facility load'); A.kpis = [[tt('حمل تقنية المعلومات', 'IT load'), `${KL.fmt(r.itKW)} kW`], [tt('التبريد', 'Cooling'), `${KL.fmt(r.coolingTR)} TR`]]; A.refs = ['ANSI/TIA-942', 'ASHRAE TC9.9']; break; }
      case 'acs.ctl': { const r = C.controllers(v.doors, v.per || 4); A.steps = r.steps; A.main = `${r.n}`; A.mainLabel = tt('متحكمات', 'Controllers'); break; }
      default: if (Q.calcHandlers && Q.calcHandlers[intent.id]) { Q.calcHandlers[intent.id](A, v, m, C); break; } return Q.projectAnswer(intent, f, ctx, A);
    }
    return A;
  };

  Q.projectAnswer = function (intent, f, ctx, A) {
    const m = ctx && ctx.model;
    if (!m) { A.main = tt('افتح مشروعًا', 'Open a project'); A.mainLabel = tt('هذا السؤال يحتاج مشروعًا مفتوحًا', 'This question needs an open project'); A.needsProject = true; return A; }
    const v = f.values, p = m.p, project = m.project;
    const boq = KL.boq.build(m);
    const g = (sid) => boq.groups.find((x) => x.sys === sid);
    if (intent.id === 'proj.summary') {
      A.main = `${KL.fmt(m.devicesTotal)} ${tt('جهاز', 'devices')}`; A.mainLabel = KL.L(m.tpl);
      A.kpis = [[tt('الأدوار', 'Levels'), KL.design.levelLabel(m)], [tt('الأنظمة', 'Systems'), project.systems.length], [tt('التكلفة التقديرية', 'Estimated cost'), `${KL.compact(boq.total)} SAR`]];
      A.table = { head: [tt('النظام', 'System'), tt('الكمية', 'Qty'), tt('التكلفة', 'Cost')], rows: boq.groups.filter((x) => x.sys !== 'General').map((x) => [KL.L(x), KL.fmt(sysQty(m, x.sys) || KL.sum(x.rows, (r) => r.unit === 'ea' ? r.qty : 0)), KL.money(x.subtotal)]) };
      return A;
    }
    if (intent.id.startsWith('proj.whatif')) {
      const np = JSON.parse(JSON.stringify(project));
      let desc = '';
      if (intent.id === 'proj.whatif.floors') { const cur = np.params.typicalFloors || 1; const nv = v.floors > cur * 0.6 && /(يصير|صار|يكون|اصبح|total|become)/.test(Q.norm(ctx.text || '')) ? v.floors : cur + v.floors; np.params.typicalFloors = nv; desc = `${cur} → ${nv}`; A.inputs = [{ label: tt('الأدوار المتكررة', 'Typical floors'), value: desc, unit: '', src: 'q' }]; }
      if (intent.id === 'proj.whatif.rooms') { const key = m.tpl.id === 'hospital' ? 'beds' : m.tpl.id === 'compound' ? 'villas' : m.tpl.id === 'residential' ? 'aptPerFloor' : 'keys'; const cur = np.params[key] || 0; np.params[key] = v.rooms; desc = `${cur} → ${v.rooms}`; A.inputs = [{ label: tt('العدد', 'Count'), value: desc, unit: '', src: 'q' }]; }
      if (intent.id === 'proj.whatif.retention') { const cur = np.params.retention; np.params.retention = v.days; desc = `${cur} → ${v.days}`; A.inputs = [{ label: tt('مدة الاحتفاظ', 'Retention'), value: desc, unit: tt('يوم', 'days'), src: 'q' }]; }
      const m2 = KL.design.generate(np), b2 = KL.boq.build(m2);
      const delta = KL.boq.delta(m, m2).slice(0, 10);
      A.main = `${b2.total - boq.total >= 0 ? '+' : ''}${KL.compact(b2.total - boq.total)} SAR`; A.mainLabel = tt('أثر التكلفة', 'Cost impact');
      A.kpis = [[tt('الأجهزة', 'Devices'), `${KL.fmt(m.devicesTotal)} → ${KL.fmt(m2.devicesTotal)}`], [tt('التخزين', 'Storage'), `${KL.fmt(m.storage.capTB)} → ${KL.fmt(m2.storage.capTB)} TB`], [tt('الإجمالي', 'Total'), `${KL.compact(boq.total)} → ${KL.compact(b2.total)}`]];
      A.table = { head: [tt('البند', 'Item'), tt('النظام', 'System'), tt('من', 'From'), tt('إلى', 'To'), 'Δ'], rows: delta.map((d) => [KL.L(KL.data.catalog[d.code] || { ar: d.code, en: d.code }), d.sys === 'General' ? tt('عام', 'General') : Q.sysName(d.sys), KL.fmt(d.from), KL.fmt(d.to), (d.d > 0 ? '+' : '') + KL.fmt(d.d)]) };
      A.whatif = np.params; A.notes = [tt('هذا سيناريو للمقارنة فقط ولا يغيّر المشروع. اضغط «تطبيق على المشروع» لاعتماده.', 'Scenario only; the project is unchanged until you apply it.')];
      return A;
    }
    if (intent.id === 'proj.floorData') {
      const q = Q.norm(ctx.text || '');
      let lv = null;
      if (/ارضي|ground|\bg\b/.test(q)) lv = m.levels.find((l) => l.id === 'G');
      else if (/قبو|basement|\bb ?\d/.test(q)) lv = m.levels.find((l) => l.id === 'B' + (f.values.floor && f.src.floor === 'q' ? f.values.floor : 1));
      else if (/سطح|roof/.test(q)) lv = m.levels.find((l) => l.id === 'RF');
      else { const ordinals = { 'الاول': 1, 'الثاني': 2, 'الثالث': 3, 'الرابع': 4, 'الخامس': 5, 'السادس': 6, 'السابع': 7, 'الثامن': 8, 'التاسع': 9, 'العاشر': 10 }; let n = f.src.floor === 'q' ? f.values.floor : null; for (const [w, k] of Object.entries(ordinals)) if (q.includes(Q.norm(w))) n = k; if (n !== null) lv = m.levels.find((l) => l.id === KL.pad(n)); }
      lv = lv || m.levels.find((l) => l.kind === 'typical') || m.levels[0];
      A.title = `${tt('أجهزة', 'Devices on')} ${KL.L(lv.name)}`; A.inputs = [{ label: tt('الدور', 'Level'), value: KL.L(lv.name), unit: '', src: 'q' }];
      const rows = Object.entries(lv.count).map(([k, n]) => [Q.sysName(k.split(':')[0]) + (k.includes(':') ? ' · ' + k.split(':')[1] : ''), KL.fmt(n)]).sort((a, b) => a[0].localeCompare(b[0]));
      A.table = { head: [tt('النظام', 'System'), tt('العدد', 'Qty')], rows }; A.main = KL.fmt(KL.sum(Object.values(lv.count))); A.mainLabel = tt('إجمالي الأجهزة في الدور', 'Devices on level');
      A.kpis = [[tt('المساحة', 'Area'), `${KL.fmt(lv.area)} m²`], [tt('أطول مسار', 'Longest run'), `${KL.fmt(lv.longest, 0)} m`]]; A.level = lv.id;
      return A;
    }
    // ---- generic system operations
    const sid = intent.sys, s = KL.sys(sid), grp = g(sid), qty = sysQty(m, sid) || (grp ? KL.sum(grp.rows, (r) => r.unit === 'ea' ? r.qty : 0) : 0);
    const inf = KL.life.info(sid);
    A.title = `${KL.L(OPNAME[intent.op] ? { ar: OPNAME[intent.op][0], en: OPNAME[intent.op][1] } : intent)} — ${KL.L(s)}`;
    if (!project.systems.includes(sid)) A.notes.push(tt('هذا النظام غير مفعّل في المشروع الحالي؛ القيم مبنية على قواعد عامة.', 'This system is not enabled in the project; values use general rules.'));
    const perLevelRows = () => m.levels.map((l) => [KL.L(l.name), KL.fmt(KL.sum(Object.entries(l.count).filter(([k]) => k.split(':')[0] === sid), ([, n]) => n))]).filter((r) => r[1] !== '0');
    switch (intent.op) {
      case 'count': case 'perFloor':
        A.main = KL.fmt(qty); A.mainLabel = tt('الكمية في المشروع', 'Project quantity');
        A.steps = [{ ar: 'المجموع على الأدوار', en: 'Sum over levels', f: 'N = Σ N_level', s: perLevelRows().slice(0, 6).map((r) => r[1]).join(' + ') + (perLevelRows().length > 6 ? ' + …' : ''), r: KL.fmt(qty) }];
        A.table = { head: [tt('الدور', 'Level'), tt('العدد', 'Qty')], rows: perLevelRows() };
        if (grp) A.table2 = { head: [tt('البند', 'Item'), tt('الكمية', 'Qty')], rows: grp.rows.map((r) => [KL.L(r), `${KL.fmt(r.qty)} ${r.unit}`]) };
        break;
      case 'cost': {
        const sub = grp ? grp.subtotal : 0; A.main = `${KL.money(sub)} SAR`; A.mainLabel = tt('تكلفة النظام قبل الإضافات', 'System subtotal');
        A.steps = grp ? grp.rows.map((r) => ({ ar: r.ar, en: r.en, f: 'qty × rate', s: `${KL.fmt(r.qty)} × ${KL.fmt(r.rate)}`, r: `${KL.money(r.total)} SAR` })) : [];
        A.notes = [tt('أسعار تقديرية قابلة للتعديل من مكتبة الأسعار؛ لا تشمل الضريبة.', 'Indicative editable rates; VAT excluded.')]; break; }
      case 'spec': A.main = s.item || '—'; A.mainLabel = tt('البند الرئيسي', 'Main item'); A.table = { head: [tt('البند', 'Item'), tt('الوصف', 'Description')], rows: (grp ? grp.rows : []).map((r) => [r.code, KL.L(r)]) }; A.refs = [s.ref]; A.notes = [KL.L(KL.data.catalog[s.item] || {})]; break;
      case 'install': { const h = Math.round(qty * 0.6); A.main = `${KL.fmt(h)} h`; A.mainLabel = tt('ساعات التركيب', 'Installation hours'); A.steps = [{ ar: 'ساعات التركيب', en: 'Installation hours', f: 'H = N × 0.6 h', s: `= ${KL.fmt(qty)} × 0.6`, r: `${KL.fmt(h)} h` }, { ar: 'المدة بفريق 4 فنيين', en: 'Duration with a 4-person crew', f: 'days = H ÷ (4 × 8)', s: `= ${KL.fmt(h)} ÷ 32`, r: `${KL.fmt(Math.ceil(h / 32))} ${tt('يوم عمل', 'working days')}` }]; break; }
      case 'testing': A.main = `${KL.fmt(Math.round(qty * 0.15 + 8))} h`; A.mainLabel = tt('ساعات الاختبار', 'Testing hours'); A.list = inf.proc; A.acc = inf.acc; A.refs = [s.ref]; break;
      case 'acceptance': A.main = tt('معايير القبول', 'Acceptance'); A.mainLabel = KL.L(s); A.acc = inf.acc; A.list = inf.proc; A.refs = [s.ref]; break;
      case 'ppm': { const rows = inf.ppm.map(([fq, task, exp]) => [KL.L(KL.life.freq[fq]), task, exp]); A.table = { head: [tt('التكرار', 'Frequency'), tt('المهمة', 'Task'), tt('القيمة المتوقعة', 'Expected')], rows };
        const visits = KL.sum(inf.ppm, ([fq]) => KL.life.freq[fq].months.length); const hrs = Math.round(qty * (s.ppmMin || 45) / 60 / 10 * visits); A.main = `${visits} ${tt('زيارة/سنة', 'visits/yr')}`; A.mainLabel = tt('الصيانة الوقائية', 'Preventive maintenance');
        A.steps = [{ ar: 'ساعات الصيانة السنوية التقديرية', en: 'Estimated annual PPM hours', f: 'H = N × min/60 × visits × 10% sampled', s: `= ${KL.fmt(qty)} × ${s.ppmMin || 45}/60 × ${visits} × 0.1`, r: `${KL.fmt(hrs)} h` }]; break; }
      case 'trouble': A.main = tt('خطوات الفحص', 'Checks'); A.mainLabel = KL.L(s); A.list = Q.trouble(sid); break;
      case 'handover': A.main = `${KL.life.handoverDocs.length}`; A.mainLabel = tt('مستند تسليم', 'handover documents'); A.list = KL.life.handoverDocs.map((d) => KL.tt(d[1], d[2])); break;
      case 'warranty': A.table = { head: [tt('البند', 'Item'), tt('المدة', 'Period')], rows: KL.life.warranty(project).map((w) => [KL.L(w), `${w.v} ${w.unit}`]) }; A.main = `${KL.life.warranty(project)[0].v} ${tt('شهرًا', 'months')}`; A.mainLabel = tt('فترة إصلاح العيوب', 'DLP'); break;
      case 'spares': { const n = Math.max(1, Math.ceil(qty * KL.rule('spares', project) / 100)); A.main = `${n}`; A.mainLabel = tt('قطع غيار', 'spare units'); A.steps = [{ ar: 'قطع الغيار', en: 'Spares', f: 'n = ⌈N × spares%⌉', s: `= ⌈${KL.fmt(qty)} × ${KL.rule('spares', project)}%⌉`, r: `${n}` }]; break; }
      case 'amc': { const sub = grp ? grp.subtotal : 0, y = sub * KL.rule('amc', project) / 100; A.main = `${KL.money(y)} SAR/${tt('سنة', 'yr')}`; A.mainLabel = tt('عقد الصيانة السنوي', 'Annual maintenance'); A.steps = [{ ar: 'تكلفة العقد السنوي', en: 'AMC cost', f: 'AMC = subtotal × amc%', s: `= ${KL.money(sub)} × ${KL.rule('amc', project)}%`, r: `${KL.money(y)} SAR` }]; break; }
      case 'training': A.main = '8 h'; A.mainLabel = tt('تدريب المشغلين', 'Operator training'); A.list = [tt('تشغيل يومي ومراقبة الإنذارات', 'Daily operation and alarm handling'), tt('الصيانة الأولية وتبديل القطع', 'First-line maintenance and replacement'), tt('النسخ الاحتياطي والاستعادة', 'Backup and restore'), tt('إجراءات الطوارئ والتصعيد', 'Emergency and escalation procedures')]; break;
      case 'density': A.main = KL.fmt(qty); A.mainLabel = tt('الكمية الناتجة', 'Resulting quantity'); A.list = Q.densityText(sid, project); break;
      default: if (Q.opHandlers && Q.opHandlers[intent.op]) Q.opHandlers[intent.op](A, { sid, s, qty, grp, inf, m, project, boq });
    }
    return A;
  };
  Q.densityText = function (sid, project) {
    const r = (k) => `${KL.rule(k, project)} ${KL.data.rules[k] ? KL.data.rules[k].unit : ''}`;
    const T = KL.tt;
    const map = {
      'Network': [T(`مكاتب: محطة عمل لكل ${r('deskM2')} × ${r('officeOutlets')}`, `Offices: a workstation per ${r('deskM2')} × ${r('officeOutlets')}`), T(`غرف فندقية: ${r('guestOutlets')} (+1 للأجنحة)`, `Guest rooms: ${r('guestOutlets')} (+1 suites)`), T('شقق: مخرج لكل 30 م² + 2', 'Apartments: one per 30 m² + 2'), T('كل نقطة Wi-Fi وكاميرا وهاتف لها رابط نحاسي معتمد', 'Every AP, camera and phone gets a certified link')],
      'Wi-Fi': [T(`تغطية: ${r('areaAP')}، مستودعات ${r('warehouseAP')}`, `Coverage: ${r('areaAP')}, warehouses ${r('warehouseAP')}`), T(`سعة: ${r('usersAP')}`, `Capacity: ${r('usersAP')}`), T('غرف الفندق: نقطة لكل 3 غرف في الممر', 'Hotel rooms: one AP per 3 rooms in the corridor')],
      'CCTV': [T(`الممرات: كاميرا كل ${r('corridorM')}`, `Corridors: one every ${r('corridorM')}`), T(`المواقف: كاميرا لكل ${r('parkingCameraM2')}`, `Parking: one per ${r('parkingCameraM2')}`), T('المداخل: 2 + كاميرا لكل 150 م²', 'Entrances: 2 + one per 150 m²'), T('السور: كاميرا كل 50 م', 'Perimeter: one every 50 m')],
      'Fire': [T(`شبكة كواشف بتباعد ${r('fireSpacing')} وقاعدة 0.7S`, `Detector grid at ${r('fireSpacing')} with 0.7S rule`), T('كواشف حرارة في المواقف وغرف المعدات والمطابخ', 'Heat detectors in parking, plant and kitchens'), T('كواسر زجاج عند المخارج وبحد 61 م للمسافة', 'Call points at exits within 61 m travel'), T('قاعدة إنذار صوتي في كل غرفة نوم', 'Sounder base in every sleeping room')],
      'PA/VA': [T(`نصف القطر r = (H − ${r('listenerH')}) × tan(${r('voiceAngle')}/2) وتباعد 2r`, `r = (H − ${r('listenerH')}) × tan(${r('voiceAngle')}/2), spacing 2r`), T('أبواق للمواقف والمستودعات: بوق لكل 400 م²', 'Horns in parking/warehouses: one per 400 m²'), T(`مضخم = مجموع التفريعات × 1.2 (${r('tapW')} لكل سماعة)`, `Amplifier = Σ taps × 1.2 (${r('tapW')} each)`)],
      'ACS': [T('باب لكل غرفة اتصالات ومدخل ودرج سفلي وغرفة معدات ومكتب', 'A door per telecom room, entry, lower stair, plant room and office'), T(`متحكم لكل ${r('controllerDoors')}`, `A controller per ${r('controllerDoors')}`)]
    };
    return map[sid] || [T('الكمية محسوبة من نوع الفراغ ومساحته حسب قواعد التصميم القابلة للتعديل.', 'Quantity derived from space use and area using editable design rules.')];
  };
  Q.trouble = function (sid) {
    const T = KL.tt;
    const map = {
      'CCTV': [T('تحقق من تغذية PoE للمنفذ وميزانية السويتش (خاصة ليلًا مع الأشعة تحت الحمراء)', 'Check PoE on the port and switch budget (especially at night with IR)'), T('اختبر الكابل بجهاز فحص وتأكد من الطول ≤ 90 م', 'Test the cable and confirm length ≤ 90 m'), T('راجع عنوان IP والتعارض و VLAN', 'Check IP address conflicts and VLAN'), T('تحقق من سعة الأقراص وحالة RAID في المسجل', 'Check recorder disks and RAID state'), T('حدّث البرنامج الثابت ووقت NTP', 'Update firmware and NTP time')],
      'Network': [T('فحص الرابط بجهاز Certifier ومقارنة بالنتيجة الأصلية', 'Re-certify the link and compare with the original result'), T('تحقق من أسلاك التوصيل والمنفذ في لوحة التوصيل', 'Check patch cords and panel port'), T('راجع حالة المنفذ في السويتش والأخطاء', 'Review switch port status and errors')],
      'Fire': [T('اقرأ رسالة العطل في اللوحة وحدد الحلقة والعنوان', 'Read the panel fault and identify loop and address'), T('افحص العوازل والتوصيلات في الحلقة', 'Check isolators and loop terminations'), T('قس جهد البطاريات وحالة الشاحن', 'Measure battery voltage and charger'), T('نظف أو استبدل الكاشف المتسخ', 'Clean or replace a dirty detector')],
      'Wi-Fi': [T('تحقق من تغذية PoE وحالة النقطة في المتحكم', 'Check PoE and AP status in the controller'), T('راجع القنوات والتداخل', 'Review channels and interference'), T('قس RSSI و SNR في المنطقة', 'Measure RSSI and SNR in the area')],
      'PA/VA': [T('افحص إنذار خط السماعات في المضخم', 'Check the line fault on the amplifier'), T('قس مقاومة الخط وتحقق من التفريعات', 'Measure line impedance and taps'), T('تحقق من أولويات المصادر', 'Check source priorities')]
    };
    return map[sid] || [T('تحقق من التغذية والاتصال', 'Check power and connectivity'), T('راجع سجل الأحداث والأعطال في النظام', 'Review the event and fault log'), T('تواصل مع الدعم حسب مستوى الخدمة', 'Escalate per the SLA')];
  };

  /** Full pipeline: classify → fill → answer. */
  Q.ask = function (text, ctx) {
    ctx = Object.assign({}, ctx, { text });
    const c = Q.classify(text);
    const f = Q.fill(c.best, c.vals, ctx);
    const A = Q.answer(c.best, f, ctx);
    A.conf = c.conf; A.alts = c.alts; A.question = text; A.values = f.values; A.src = f.src;
    return A;
  };
  Q.run = function (id, values, ctx) {
    if (!Q.intents) Q.build();
    const it = Q.byId[id];
    const f = { values: {}, src: {} };
    for (const s of it.slots) { f.values[s.id] = values[s.id] ?? s.def; f.src[s.id] = values[s.id] !== undefined ? 'q' : 'd'; }
    const A = Q.answer(it, f, ctx || {}); A.conf = 1; A.alts = []; A.values = f.values; A.src = f.src; A.question = KL.L(it);
    return A;
  };
  Q.toText = function (A) {
    const L = [];
    L.push(`${A.title}`); if (A.question) L.push(`${KL.tt('السؤال', 'Question')}: ${A.question}`);
    if (A.inputs && A.inputs.length) { L.push(''); L.push(KL.tt('المدخلات:', 'Inputs:')); for (const i of A.inputs) L.push(`- ${i.label}: ${i.value} ${i.unit || ''}`); }
    if (A.steps && A.steps.length) { L.push(''); L.push(KL.tt('الحساب:', 'Calculation:')); A.steps.forEach((s, n) => L.push(`${n + 1}) ${KL.L(s)}: ${s.f}  ${s.s}  → ${s.r}`)); }
    if (A.main) { L.push(''); L.push(`${A.mainLabel || ''}: ${A.main}`); }
    (A.kpis || []).forEach(([k, v]) => L.push(`${k}: ${v}`));
    if (A.acc) L.push(`${KL.tt('معايير القبول', 'Acceptance')}: ${A.acc}`);
    (A.list || []).forEach((x) => L.push(`• ${x}`));
    if (A.table) { L.push(''); L.push(A.table.head.join(' | ')); A.table.rows.forEach((r) => L.push(r.join(' | '))); }
    (A.notes || []).forEach((n) => L.push(`* ${n}`));
    if (A.refs && A.refs.length) L.push(`${KL.tt('المراجع', 'References')}: ${A.refs.join(' · ')}`);
    return L.join('\n');
  };
  Q.categories = function () {
    if (!Q.intents) Q.build();
    const cats = {};
    for (const it of Q.intents) { const k = it.kind === 'calc' ? 'calc:' + it.sys : it.kind === 'project' ? 'project' : 'sys:' + it.sys; (cats[k] = cats[k] || []).push(it); }
    return cats;
  };
})(typeof window !== 'undefined' ? window.KL : globalThis.KL);
