/* Design engine: project parameters → levels, spaces, schematic geometry, devices, quantities, calculations and alerts. */
(function (KL) {
  const D = (KL.design = {});
  const R = (k, p) => KL.rule(k, p);

  // ---------- parameters ----------
  const P = (key, ar, en, unit, value, min, max, step = 1) => ({ key, ar, en, unit, value, min, max, step });
  D.paramDefs = function (tpl) {
    const g = (k) => tpl.groups.find((x) => x.kind === k);
    const list = [];
    if (g('basement')) list.push(P('basements', 'عدد أدوار القبو', 'Basement levels', KL.tt('دور', 'lvl'), g('basement').count, 0, 6));
    if (g('basement')) list.push(P('basementArea', 'مساحة دور القبو', 'Basement area', 'm²', g('basement').area, 100, 50000, 10));
    if (g('ground')) list.push(P('groundArea', 'مساحة الدور الأرضي', 'Ground floor area', 'm²', g('ground').area, 50, 60000, 10));
    if (g('typical')) list.push(P('typicalFloors', 'عدد الأدوار المتكررة', 'Typical floors', KL.tt('دور', 'lvl'), g('typical').count, 1, 80));
    if (g('typical')) list.push(P('typicalArea', 'مساحة الدور المتكرر', 'Typical floor area', 'm²', g('typical').area, 50, 60000, 10));
    if (tpl.id === 'hotel') list.push(P('keys', 'عدد الغرف (Keys)', 'Guest rooms (keys)', KL.tt('غرفة', 'keys'), tpl.keys || 200, 10, 2000));
    if (tpl.id === 'residential') list.push(P('aptPerFloor', 'شقق في كل دور', 'Apartments per floor', KL.tt('شقة', 'apt'), 2, 1, 12));
    if (tpl.id === 'villa') list.push(P('bedrooms', 'غرف النوم', 'Bedrooms', KL.tt('غرفة', 'rooms'), tpl.bedrooms || 5, 1, 15));
    if (tpl.id === 'compound') list.push(P('villas', 'عدد الفلل', 'Villas', KL.tt('فيلا', 'villas'), tpl.villas || 50, 2, 1000));
    if (tpl.id === 'hospital') list.push(P('beds', 'عدد الأسرّة', 'Beds', KL.tt('سرير', 'beds'), tpl.beds || 100, 10, 2000));
    if (tpl.id === 'data') { list.push(P('racks', 'عدد الرفوف', 'Racks', KL.tt('رف', 'racks'), tpl.racks || 200, 4, 5000)); list.push(P('rackKW', 'متوسط حمل الرف', 'Average rack load', 'kW', tpl.rackKW || 8, 1, 100, 0.5)); list.push(P('pue', 'PUE المستهدف', 'Target PUE', '', 1.5, 1.05, 3, 0.05)); }
    if (tpl.id === 'school') list.push(P('classesPerFloor', 'فصول في الدور المتكرر', 'Classes per typical floor', KL.tt('فصل', 'classes'), 10, 1, 40));
    if (tpl.id === 'mall') list.push(P('shopsPerFloor', 'محلات في الدور', 'Shops per floor', KL.tt('محل', 'shops'), 25, 1, 300));
    list.push(P('height', 'ارتفاع السقف', 'Ceiling height', 'm', tpl.height || 3, 2.4, 20, 0.1));
    list.push(P('perimeterM', 'طول السور', 'Perimeter length', 'm', tpl.perimeterM || 0, 0, 20000, 10));
    list.push(P('retention', 'مدة حفظ التسجيل', 'CCTV retention', KL.tt('يوم', 'days'), R('retention'), 7, 365));
    list.push(P('bitrate', 'معدل بث الكاميرا', 'Camera bitrate', 'Mbps', R('bitrate'), 1, 32, 0.5));
    return list;
  };
  D.defaults = (tpl) => Object.fromEntries(D.paramDefs(tpl).map((p) => [p.key, p.value]));

  D.newProject = function (tplId, name) {
    const tpl = KL.tpl(tplId);
    return {
      id: KL.uid(), name: name || KL.L(tpl), tpl: tplId, params: D.defaults(tpl), systems: tpl.systems.slice(), rules: {},
      info: { owner: '', location: '', consultant: '', number: 'KL-ELV-' + tplId.toUpperCase().slice(0, 3) + '-001', designer: 'KataLeap' },
      rev: 'A', createdAt: new Date().toISOString(), savedQA: [], tests: {}, snags: [], handover: {}, history: []
    };
  };

  // ---------- level construction ----------
  const levelName = (id, kind) => {
    if (id === 'G') return { ar: 'الدور الأرضي', en: 'Ground floor' };
    if (id.startsWith('B')) return { ar: 'القبو ' + id.slice(1), en: 'Basement ' + id.slice(1) };
    if (id === 'RF') return { ar: kind === 'annex' ? 'الملحق العلوي' : 'السطح', en: kind === 'annex' ? 'Roof annex' : 'Roof' };
    if (id === 'VL') return { ar: 'الفلل النموذجية', en: 'Typical villas' };
    return { ar: 'الدور ' + Number(id), en: 'Level ' + Number(id) };
  };
  function buildLevels(project, tpl) {
    const p = project.params, out = [];
    const scaleSpaces = (spaces, f) => spaces.map((s) => Object.assign({}, s, { area: s.area * f }));
    for (const g of tpl.groups) {
      let spaces = g.spaces.map((s) => Object.assign({}, s));
      let area = g.area, count = g.count;
      if (g.kind === 'basement') { count = p.basements ?? count; area = p.basementArea ?? area; }
      if (g.kind === 'ground') area = p.groundArea ?? area;
      if (g.kind === 'typical') { count = p.typicalFloors ?? count; area = p.typicalArea ?? area; }
      const f = area / g.area;
      spaces = scaleSpaces(spaces, f);
      // drivers
      if (tpl.id === 'hotel' && g.kind === 'typical') {
        const perFloor = Math.max(2, Math.round((p.keys || 200) / Math.max(1, count)));
        const suites = perFloor >= 8 ? 2 : 0;
        spaces = spaces.map((s) => s.code === 'guest' ? Object.assign(s, { count: perFloor - suites, area: 32 }) : s.code === 'suite' ? Object.assign(s, { count: suites, area: 60 }) : s);
      }
      if (tpl.id === 'residential' && (g.kind === 'typical' || g.kind === 'ground')) spaces = spaces.map((s) => s.use === 'dwelling' ? Object.assign(s, { count: p.aptPerFloor || 2, area: Math.max(60, (area * 0.92) / (p.aptPerFloor || 2)) }) : s);
      if (tpl.id === 'villa' && g.kind === 'typical') spaces = spaces.map((s) => s.code === 'bedroom' ? Object.assign(s, { count: Math.max(0, (p.bedrooms || 5) - 1) }) : s);
      if (tpl.id === 'compound' && g.kind === 'villa') { spaces = spaces.map((s) => Object.assign(s, { count: p.villas || 50, area: 450 })); area = (p.villas || 50) * 450; }
      if (tpl.id === 'hospital' && g.kind === 'typical') spaces = spaces.map((s) => s.use === 'bed' ? Object.assign(s, { count: KL.ceil((p.beds || 100) / Math.max(1, count)), area: 29 }) : s);
      if (tpl.id === 'school' && g.kind === 'typical') spaces = spaces.map((s) => s.code === 'class' ? Object.assign(s, { count: p.classesPerFloor || 10, area: 52 }) : s);
      if (tpl.id === 'mall' && g.kind !== 'basement') spaces = spaces.map((s) => s.code === 'shop' ? Object.assign(s, { count: p.shopsPerFloor || 25, area: 60 }) : s);
      if (tpl.id === 'data' && g.kind === 'ground') spaces = spaces.map((s) => s.use === 'rack' ? Object.assign(s, { area: Math.max(100, (p.racks || 200) * 5) }) : s);
      const ids = [];
      if (g.kind === 'basement') for (let i = count; i >= 1; i--) ids.push('B' + i);
      else if (g.kind === 'ground') ids.push('G');
      else if (g.kind === 'typical') for (let i = count; i >= 1; i--) ids.push(KL.pad(i));
      else if (g.kind === 'roof' || g.kind === 'annex') ids.push('RF');
      else if (g.kind === 'villa') ids.push('VL');
      for (const id of ids) out.push({ id, kind: g.kind, name: levelName(id, g.kind), area: Math.max(area, KL.sum(spaces, (s) => s.area * s.count) * (g.kind === 'villa' ? 1 : 1.08)), spaces: spaces.map((s) => Object.assign({}, s)) });
    }
    const rank = (l) => l.id === 'RF' ? 1000 : l.id === 'VL' ? -500 : l.id === 'G' ? 0 : l.id.startsWith('B') ? -Number(l.id.slice(1)) : Number(l.id);
    out.sort((a, b) => rank(b) - rank(a));
    out.forEach((l, i) => { l.order = i; l.elev = rank(l); });
    return out;
  }

  // ---------- quantity rules per space instance ----------
  function spaceDevices(sp, lvl, ctx, agg = 1) {
    const A = sp.area, u = sp.use, code = sp.code, has = ctx.has, out = {};
    const add = (sys, n, variant) => { if (!has(sys) || !(n > 0)) return; const k = variant ? sys + ':' + variant : sys; out[k] = (out[k] || 0) + n; };
    const desk = R('deskM2', ctx.p), lowLevel = lvl.id === 'G' || lvl.id.startsWith('B');
    // Network outlets
    const net = { office: KL.ceil(A / desk) * R('officeOutlets', ctx.p), meeting: Math.max(2, KL.ceil(A / 15)), guest: R('guestOutlets', ctx.p) + (A > 45 ? 1 : 0),
      bedroom: R('homeOutlets', ctx.p), living: R('livingOutlets', ctx.p), dwelling: KL.ceil(A / 30) + 2, class: 4, clinical: KL.ceil(A / 12) + 2, bed: 2,
      retail: A > 300 ? KL.ceil(A / 100) : 2, assembly: KL.ceil(A / 120) + 2, entry: 2, telecom: 4, service: 1, plant: 1, industrial: KL.ceil(A / 400),
      warehouse: KL.ceil(A / 600), loading: 2, rack: (ctx.p.racks || 0) * 2 + 4 }[u] || 0;
    add('Network', net);
    // Wi-Fi (large spaces own their APs; small ones accumulate into the level pool)
    const apArea = ['warehouse', 'industrial', 'loading'].includes(u) ? R('warehouseAP', ctx.p) : R('areaAP', ctx.p);
    const wifiUse = ['office', 'meeting', 'class', 'clinical', 'retail', 'assembly', 'entry', 'warehouse', 'industrial', 'loading', 'dwelling', 'living', 'bed', 'service', 'rack'].includes(u);
    if (wifiUse && has('Wi-Fi')) { if (A >= apArea * 0.6) add('Wi-Fi', KL.ceil(A / apArea)); else ctx.wifiPool += A * agg; }
    if (u === 'guest') ctx.guestRooms += agg;
    // CCTV
    const cam = { entry: 2 + Math.floor(A / 150), corridor: KL.ceil((A / 2.4) / R('corridorM', ctx.p)), parking: KL.ceil(A / R('parkingCameraM2', ctx.p)), loading: 2,
      warehouse: KL.ceil(A / 500), industrial: KL.ceil(A / 500), retail: A > 300 ? KL.ceil(A / 300) : 0, assembly: KL.ceil(A / 200), outdoor: Math.max(1, KL.ceil(A / 150)),
      telecom: A >= 20 ? 1 : 0, stairs: lowLevel ? 1 : 0, rack: KL.ceil(A / 120), hazard: 1, service: A >= 60 ? 1 : 0 }[u] || 0;
    add('CCTV', cam);
    // Fire detection
    if (!['outdoor', 'roof'].includes(u)) {
      const L = Math.sqrt(A * 1.5), W = A / L, gr = KL.calc.detectorGrid(L, W, R('fireSpacing', ctx.p));
      const heat = ['parking', 'plant'].includes(u) || code === 'kitchen';
      add('Fire', gr.n, heat ? 'heat' : 'smoke');
      if (['guest', 'bedroom', 'dwelling', 'bed'].includes(u)) add('Fire', 1, 'snd');
    }
    // PA / VA
    if (['corridor', 'entry', 'assembly', 'meeting', 'office', 'retail', 'class', 'clinical', 'service', 'stairs'].includes(u) && !(u === 'retail' && A < 100)) {
      add('PA/VA', u === 'stairs' ? 1 : KL.calc.speakers(A, ctx.p.height || 3, R('voiceAngle', ctx.p), R('listenerH', ctx.p), R('tapW', ctx.p)).n);
    } else if (['parking', 'warehouse', 'industrial', 'loading'].includes(u)) add('PA/VA', KL.ceil(A / 400), 'horn');
    // Access control
    const doors = { telecom: 1, entry: lvl.id === 'G' ? 2 : 1, stairs: lowLevel ? 1 : 0, office: 1, plant: A >= 50 ? 1 : 0, rack: 2, clinical: code === 'surgery' || code === 'er' ? 1 : 0,
      warehouse: 1, loading: 1, service: 1, hazard: 1 }[u] || 0;
    add('ACS', doors);
    // Intrusion
    add('Intrusion', { dwelling: KL.ceil(A / 60), living: 1, bedroom: 1, office: KL.ceil(A / 100), telecom: 1, warehouse: KL.ceil(A / 400), plant: 1, entry: 1, retail: A > 300 ? 2 : 0 }[u] || 0);
    // TV
    const tv = { guest: A > 45 ? 2 : 1, dwelling: KL.ceil(A / 50), bedroom: 1, living: 1, meeting: 1, assembly: KL.ceil(A / 150), entry: 1, bed: 1, clinical: 1 }[u] || 0;
    if (has('IPTV')) add('IPTV', tv); else add('MATV/SMATV', tv);
    // Telephony & clocks & AV
    add('IP-PBX', { guest: 1, office: KL.ceil(A / 20), meeting: 1, clinical: 2, telecom: 1, entry: 1, service: 1, class: 1 }[u] || 0);
    add('Intercom', { dwelling: 1, entry: 1, living: 1, parking: 1 }[u] || 0);
    add('Nurse Call', { bed: 1, clinical: 1 }[u] || 0);
    add('GRMS', u === 'guest' ? 1 : 0);
    add('Smart Home', { bedroom: 1, living: 1, meeting: 1, dwelling: 1, service: ctx.tpl.id === 'villa' ? 1 : 0 }[u] || 0);
    add('BMS', { plant: 6, telecom: 2, service: 1, corridor: 1, parking: 2, rack: 4 }[u] || 0);
    add('Master Clock', { class: 1, meeting: 1, clinical: 1, office: KL.ceil(A / 300), entry: 1, assembly: 1 }[u] || 0);
    add('AV', { meeting: A >= 30 ? 1 : 0, assembly: A >= 150 ? 1 : 0, class: 1 }[u] || 0);
    // Data centre & industrial
    if (u === 'rack') {
      const racks = ctx.p.racks || 0;
      add('DCIM', racks); add('Environmental', KL.ceil(racks / 2)); add('Rack/Containment', racks);
      add('Leak Detection', KL.ceil(A / 100)); add('VESDA', KL.ceil(A / 250)); add('Gas Suppression', 1); add('EPMS', KL.ceil(racks / 10));
    }
    if (u === 'plant' && ['ups', 'battery'].includes(code)) { add('EPMS', 4); add('Leak Detection', 1); add('VESDA', 1); }
    if (u === 'telecom' && code === 'mmr') add('Gas Suppression', 1);
    add('Industrial Ethernet', { industrial: KL.ceil(A / 1500), warehouse: KL.ceil(A / 2000), loading: 1 }[u] || 0);
    add('Gas Detection', { hazard: KL.ceil(A / 25), industrial: 2 }[u] || 0);
    add('SCADA', { industrial: KL.ceil(A / 250), warehouse: 2, hazard: 4 }[u] || 0);
    add('Ex-rated', u === 'hazard' ? KL.ceil(A / 40) : 0);
    add('Earthing', u === 'telecom' ? 2 : u === 'rack' ? (ctx.p.racks || 0) : 0);
    return out;
  }

  // ---------- schematic geometry ----------
  const CORE = ['stairs', 'telecom', 'plant', 'service'];
  function layout(level) {
    const inst = [];
    for (const s of level.spaces) {
      if (s.count > 30) inst.push({ sp: s, agg: s.count, area: s.area * s.count });
      else for (let i = 0; i < s.count; i++) inst.push({ sp: s, agg: 1, area: s.area, i });
    }
    const total = KL.sum(inst, (x) => x.area) || 1;
    const ratio = total < 300 ? 1.3 : total < 2000 ? 2 : 2.2;
    const L = Math.sqrt(total * ratio), Wsp = total / L;
    const nRows = KL.clamp(KL.ceil(inst.length / 11), 2, 4);
    const corr = total >= 250 && level.kind !== 'villa' ? Math.max(2.4, Math.min(4, Wsp * 0.06)) : 0;
    // distribute: core in the row nearest the corridor, balance areas greedily
    const rows = Array.from({ length: nRows }, () => ({ items: [], area: 0 }));
    const sorted = inst.slice().sort((a, b) => (CORE.includes(a.sp.use) - CORE.includes(b.sp.use)) || b.area - a.area);
    for (const x of sorted) { const r = rows.reduce((m, r) => (r.area < m.area ? r : m), rows[0]); r.items.push(x); r.area += x.area; }
    const corrAfter = Math.floor(nRows / 2) - 1; // corridor placed after this row index
    const rooms = []; let y = 0;
    rows.forEach((r, ri) => {
      const depth = Wsp * (r.area / total);
      // core items towards the middle of the row
      const core = r.items.filter((x) => CORE.includes(x.sp.use)), other = r.items.filter((x) => !CORE.includes(x.sp.use));
      const half = Math.ceil(other.length / 2);
      const ordered = other.slice(0, half).concat(core, other.slice(half));
      let x = 0;
      for (const it of ordered) {
        const w = L * (it.area / (r.area || 1));
        rooms.push({ x, y, w, h: depth, sp: it.sp, agg: it.agg, idx: it.i || 0 });
        x += w;
      }
      y += depth;
      if (ri === corrAfter && corr) { level.corridor = { x: 0, y, w: L, h: corr }; y += corr; }
    });
    level.geom = { L, W: y, rooms };
    if (!level.corridor) level.corridor = null;
  }

  const PREFIX = { 'Network': 'DO', 'Wi-Fi': 'AP', 'CCTV': 'CAM', 'Fire': 'SD', 'Fire:heat': 'HD', 'Fire:snd': 'SND', 'Fire:mcp': 'MCP', 'PA/VA': 'SPK', 'PA/VA:horn': 'HRN',
    'ACS': 'DR', 'Intrusion': 'PIR', 'IPTV': 'TV', 'MATV/SMATV': 'TV', 'IP-PBX': 'TEL', 'Intercom': 'IC', 'Nurse Call': 'NC', 'GRMS': 'GR', 'Smart Home': 'SH',
    'BMS': 'BMS', 'Master Clock': 'CLK', 'AV': 'AV', 'DAS/IBS': 'ANT', 'DCIM': 'DCM', 'Environmental': 'ENV', 'Rack/Containment': 'RK', 'Leak Detection': 'LD',
    'VESDA': 'ASD', 'Gas Suppression': 'GS', 'EPMS': 'PM', 'Industrial Ethernet': 'ISW', 'Gas Detection': 'GD', 'SCADA': 'SCA', 'Ex-rated': 'EX', 'Earthing': 'EB', 'Fire:smoke': 'SD' };
  const DRAWN = ['Network', 'Wi-Fi', 'CCTV', 'Fire', 'PA/VA', 'ACS', 'Intrusion', 'IPTV', 'MATV/SMATV', 'IP-PBX', 'Intercom', 'Nurse Call', 'GRMS', 'Smart Home', 'Master Clock', 'AV', 'DAS/IBS', 'Gas Detection', 'VESDA', 'Leak Detection', 'Environmental', 'Industrial Ethernet'];
  D.drawnSystems = DRAWN;

  function placeDevices(level, ctx) {
    const devs = [], seq = {};
    const tag = (key) => { seq[key] = (seq[key] || 0) + 1; return `${PREFIX[key] || PREFIX[key.split(':')[0]] || 'X'}-${level.id}-${KL.pad(seq[key], 3)}`; };
    let trs = level.geom.rooms.filter((r) => r.sp.use === 'telecom');
    if (!trs.length) trs = [level.geom.rooms.find((r) => r.sp.use === 'stairs') || level.geom.rooms[0]].filter(Boolean);
    level.trs = trs.map((r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2, room: r }));
    if (!level.trs.length) level.trs = [{ x: level.geom.L / 2, y: level.geom.W / 2 }];
    level.tr = level.trs[0];
    const phase = (k) => (KL.sum(String(k).split(''), (c) => c.charCodeAt(0)) % 7) / 7;
    const cable = (x, y) => Math.min(...level.trs.map((t) => Math.abs(x - t.x) + Math.abs(y - t.y))) * 1.1 + 6;
    ctx.wifiPool = 0; ctx.guestRooms = 0;
    for (const room of level.geom.rooms) {
      const q = spaceDevices(room.sp, level, ctx, room.agg);
      room.q = q;
      for (const [key, nPer] of Object.entries(q)) {
        const sys = key.split(':')[0];
        if (!DRAWN.includes(sys)) continue;
        const nTot = nPer * room.agg;
        const n = Math.min(nTot, room.agg > 1 ? 40 : 60);
        const cols = Math.max(1, Math.round(Math.sqrt(n * room.w / Math.max(0.5, room.h)))), rowsN = KL.ceil(n / cols);
        const ph = phase(key);
        for (let i = 0; i < n; i++) {
          const c = i % cols, r = Math.floor(i / cols);
          const fx = (c + 0.5 + (ph - 0.5) * 0.55) / cols, fy = (r + 0.5 + (0.5 - ph) * 0.5) / rowsN;
          const x = room.x + KL.clamp(fx, 0.08, 0.92) * room.w, y = room.y + KL.clamp(fy, 0.1, 0.9) * room.h;
          devs.push({ sys, key, x, y, tag: tag(key), room, len: cable(x, y), qty: i === 0 ? nTot - (n - 1) : 1 });
        }
      }
    }
    // level pools along the corridor: Wi-Fi for small rooms & guest rooms, sounders, call points, DAS
    const along = (sys, key, n) => {
      if (!ctx.has(sys) || n <= 0) return;
      const c = level.corridor || { x: 0, y: level.geom.W / 2, w: level.geom.L, h: 0 };
      for (let i = 0; i < n; i++) { const x = c.x + c.w * (i + 0.5) / n, y = c.y + c.h / 2 + (key === 'Fire:mcp' ? -c.h * 0.3 : 0); devs.push({ sys, key, x, y, tag: tag(key), room: null, len: cable(x, y), qty: 1 }); }
    };
    level.pool = {};
    const wifiExtra = KL.ceil(ctx.wifiPool / R('areaAP', ctx.p)) + KL.ceil(ctx.guestRooms / 3);
    if (level.kind !== 'villa') along('Wi-Fi', 'Wi-Fi', wifiExtra);
    if (level.kind !== 'villa' && level.kind !== 'roof') {
      const stairs = KL.sum(level.spaces.filter((s) => s.use === 'stairs'), (s) => s.count) || 1;
      along('Fire', 'Fire:mcp', KL.calc.callPoints(level.area, Math.max(2, stairs), 61).n);
      along('Fire', 'Fire:snd', KL.ceil(level.area / 250));
      along('DAS/IBS', 'DAS/IBS', ['roof'].includes(level.kind) ? 0 : KL.ceil(level.area / 400));
    }
    level.devices = devs;
  }

  // ---------- main generator ----------
  D.generate = function (project) {
    const tpl = KL.tpl(project.tpl);
    const p = Object.assign({}, D.defaults(tpl), project.params);
    p.racks = p.racks || 0;
    const enabled = new Set(project.systems);
    const ctxBase = { tpl, has: (x) => enabled.has(x) };
    const pr = () => Object.assign(Object.create({ rules: project.rules || {} }), p); // params + project rule overrides for KL.rule
    const levels = buildLevels(project, tpl);
    const counts = {}; // key → total
    const perLevel = {}; // key → {lvl: n}
    const inc = (key, lvl, n) => { if (!n) return; counts[key] = (counts[key] || 0) + n; perLevel[key] = perLevel[key] || {}; perLevel[key][lvl] = (perLevel[key][lvl] || 0) + n; };
    for (const lv of levels) {
      const ctx = Object.assign({}, ctxBase, { p: pr() });
      layout(lv);
      placeDevices(lv, ctx);
      lv.count = {};
      for (const d of lv.devices) lv.count[d.key] = (lv.count[d.key] || 0) + d.qty;
      for (const room of lv.geom.rooms) for (const [key, n] of Object.entries(room.q || {})) {
        if (DRAWN.includes(key.split(':')[0])) continue;
        lv.count[key] = (lv.count[key] || 0) + n * room.agg;
      }
      for (const [k, n] of Object.entries(lv.count)) inc(k, lv.id, n);
      // telecom checks
      const copper = lv.devices.filter((d) => ['Network', 'Wi-Fi', 'CCTV', 'IP-PBX', 'Master Clock', 'IPTV'].includes(d.sys));
      lv.longest = copper.length ? Math.max(...copper.map((d) => d.len)) : 0;
      lv.avgRun = copper.length ? KL.sum(copper, (d) => d.len) / copper.length : 0;
      lv.links = KL.sum(Object.entries(lv.count).filter(([k]) => ['Network', 'Wi-Fi', 'CCTV', 'IP-PBX', 'Master Clock', 'Intercom', 'AV'].includes(k.split(':')[0])), ([, n]) => n);
    }
    // aggregated compound villas: multiply counts of VL level by villas handled through agg (already in room.agg = count)
    // ---- derived per level items: switching, patch panels, PoE, cable
    const sysCount = (sys) => KL.sum(Object.entries(counts).filter(([k]) => k.split(':')[0] === sys), ([, n]) => n);
    const items = {}; // code → {qty, sys, perLevel}
    const addItem = (code, sys, qty, lvl) => {
      if (!(qty > 0)) return;
      const it = (items[code + '|' + sys] = items[code + '|' + sys] || { code, sys, qty: 0, perLevel: {} });
      it.qty += qty; if (lvl) it.perLevel[lvl] = (it.perLevel[lvl] || 0) + qty;
    };
    const has = ctxBase.has;
    let totalPoE = 0, worstPoE = { w: 0, lvl: '' }, totalSwitches = 0;
    for (const lv of levels) {
      const c = (k) => lv.count[k] || 0;
      const sysAll = (s) => KL.sum(Object.entries(lv.count).filter(([k]) => k.split(':')[0] === s), ([, n]) => n);
      // primary devices
      for (const [k, n] of Object.entries(lv.count)) {
        const [sys, v] = k.split(':');
        const s = KL.sys(sys);
        let code = s.item;
        if (sys === 'Fire') code = v === 'mcp' ? 'MCP' : v === 'snd' ? 'SND' : 'SD';
        if (sys === 'Network') code = 'RJ45';
        if (code) addItem(code, sys, n, lv.id);
      }
      // links for endpoints also need certified permanent links
      if (has('Network')) {
        const endpoints = c('Wi-Fi') + c('CCTV') + c('IP-PBX') + c('Master Clock') + sysAll('AV') + c('Intercom');
        addItem('RJ45', 'Network', endpoints, lv.id);
        const links = c('Network') + endpoints;
        addItem('PP', 'Network', KL.ceil(links / R('patchPorts', project)), lv.id);
        addItem('CAT6-M', 'Network', Math.round(links * (lv.avgRun || 30) * 1.1), lv.id);
        addItem('TRAY', 'Network', Math.round(lv.area / 8), lv.id);
        lv.linksAll = links;
      }
      if (has('Switching')) {
        const ports = (lv.linksAll || 0) + sysAll('ACS') / 4;
        const sw = Math.max(ports > 0 ? 1 : 0, KL.ceil(ports * (1 + R('reserve', project) / 100) / 24));
        addItem('SWITCH', 'Switching', sw, lv.id); totalSwitches += sw; lv.switches = sw;
        const poe = c('Wi-Fi') * 30 + c('CCTV') * 15.4 + c('IP-PBX') * 7 + c('Master Clock') * 7 + c('Intercom') * 15.4;
        lv.poeW = poe * 1.2; totalPoE += lv.poeW;
        if (sw && lv.poeW / sw > worstPoE.w) worstPoE = { w: lv.poeW / sw, lvl: lv.id };
      }
      if (has('Fire')) addItem('ISO', 'Fire', KL.ceil(sysAll('Fire') / 20), lv.id);
      if (has('DAS/IBS') && c('DAS/IBS')) { /* primary already */ }
      if (has('CBS')) addItem('CBS', 'CBS', KL.ceil(lv.area / 400), lv.id);
    }
    // building level items
    const camTotal = sysCount('CCTV'), perimeter = p.perimeterM || 0;
    if (perimeter > 0 && has('Perimeter')) addItem('PER', 'Perimeter', KL.calc.perimeter(perimeter, R('perimeterM', project)).zones, 'G');
    if (perimeter > 0 && has('CCTV')) addItem('CAM', 'CCTV', KL.calc.perimeter(perimeter, R('perimeterM', project), 50).cams, 'G');
    const camAll = camTotal + (perimeter > 0 && has('CCTV') ? KL.calc.perimeter(perimeter, 35, 50).cams : 0);
    const storage = KL.calc.storage(camAll, p.bitrate, p.retention, R('duty', project), 0.1);
    if (has('CCTV') && camAll) { addItem('NVR', 'CCTV', KL.calc.nvr(camAll, 64, p.bitrate).n); addItem('HDD', 'CCTV', KL.ceil(storage.disks * storage.diskTB / 10)); }
    const doors = sysCount('ACS');
    if (has('ACS') && doors) addItem('ACSCTL', 'ACS', KL.calc.controllers(doors, R('controllerDoors', project)).n);
    const fireDev = sysCount('Fire');
    const panels = fireDev ? Math.max(1, KL.ceil(fireDev / 1000)) : 0;
    if (has('Fire') && fireDev) addItem('FACP', 'Fire', panels);
    const spk = sysCount('PA/VA');
    const ampW = spk * R('tapW', project) * 1.2;
    if (has('PA/VA') && spk) addItem('AMP', 'PA/VA', Math.max(1, KL.ceil(ampW / 480)));
    const parkingArea = KL.sum(levels, (l) => KL.sum(l.spaces.filter((s) => s.use === 'parking'), (s) => s.area * s.count));
    const gates = KL.sum(levels, (l) => KL.sum(l.spaces.filter((s) => s.code === 'serviceGate' || (s.code === 'entry' && tpl.id === 'compound')), (s) => s.count));
    if (has('Parking') && (parkingArea || gates)) addItem('ANPR', 'Parking', Math.max(gates, parkingArea ? 2 * Math.max(1, KL.ceil(parkingArea / 6000)) : 0), 'G');
    if (has('Lightning')) { const top = levels[0]; addItem('SPD', 'Lightning', KL.ceil((top ? top.area : 500) / 250) + 2, top ? top.id : 'RF'); }
    if (has('Earthing')) addItem('BOND', 'Earthing', levels.length * 2);
    const itLoadKW = (totalSwitches * 150 + (has('CCTV') ? KL.calc.nvr(camAll).n * 400 : 0) + totalPoE + 1500) / 1000;
    const upsCalc = KL.calc.ups(itLoadKW, 0.25, 0.9);
    if (has('Switching')) addItem('UPS', 'Switching', Math.max(1, KL.ceil(upsCalc.kva / 10)));
    // backbone fibre
    if (has('Network')) {
      const fibre = KL.sum(levels, (l) => (Math.abs(l.elev) * 4 + 30) * 2);
      addItem('FIBRE', 'Network', Math.round(fibre));
    }
    // labour & services
    const deviceTotal = KL.sum(Object.values(items).filter((i) => KL.data.catalog[i.code] && KL.data.catalog[i.code].unit === 'ea'), (i) => i.qty);
    const sysN = project.systems.length;
    addItem('LABOUR', 'General', Math.round(deviceTotal * 0.6));
    addItem('PROGRAM', 'General', Math.round(deviceTotal * 0.08 + sysN * 16));
    addItem('TEST', 'General', Math.round(deviceTotal * 0.15 + sysN * 8));
    addItem('TRAIN', 'General', sysN * 4);

    // ---- calculations sheet
    const typical = levels.find((l) => l.kind === 'typical') || levels.find((l) => l.id === 'G') || levels[0];
    const calcs = [];
    const push = (id, sys, ar, en, r, main) => calcs.push({ id, sys, ar, en, steps: r.steps, main });
    if (has('CCTV') && camAll) {
      push('storage', 'CCTV', 'تخزين تسجيلات الكاميرات', 'CCTV recording storage', storage, `${KL.fmt(storage.capTB)} TB`);
      push('nvr', 'CCTV', 'عدد المسجلات', 'Recorders', KL.calc.nvr(camAll, 64, p.bitrate), `${KL.calc.nvr(camAll, 64, p.bitrate).n} NVR`);
      const fov = KL.calc.fov(18, 34, 2560);
      push('fov', 'CCTV', 'كثافة البكسل لكاميرا ممر نموذجية', 'Pixel density for a typical corridor camera', fov, `${KL.fmt(fov.ppm)} px/m`);
    }
    if (has('Switching') && worstPoE.w) {
      const sw = levels.find((l) => l.id === worstPoE.lvl);
      const rows = [{ n: sw.count['Wi-Fi'] || 0, cls: 4 }, { n: sw.count['CCTV'] || 0, cls: 3 }, { n: sw.count['IP-PBX'] || 0, cls: 2 }].filter((r) => r.n);
      if (rows.length) { const r = KL.calc.poe(rows, 0.2); push('poe', 'Switching', `ميزانية PoE — ${KL.L(sw.name)}`, `PoE budget — ${KL.L(sw.name)}`, r, `${KL.fmt(r.budgetW, 0)} W`); }
    }
    if (has('Fire') && fireDev) {
      const perPanel = fireDev / panels, snd = sysCount('Fire') ? (counts['Fire:snd'] || 0) / panels : 0;
      const b = KL.calc.battery(0.15 + perPanel * 0.0003, 0.6 + snd * 0.02 + perPanel * 0.0005, R('alarmMinutes', project), R('standbyHours', project), 1.2);
      push('battery', 'Fire', 'بطارية لوحة الحريق', 'Fire panel battery', b, b.sel ? `${b.sel} Ah` : `${KL.fmt(b.ah, 1)} Ah`);
      const L = Math.sqrt(typical.area * 2), nac = KL.calc.vdrop(Math.max(0.5, (typical.count['Fire:snd'] || 4) * 0.02 * 2), Math.round(L * 1.2), 7.41, 24, 16);
      push('nac', 'Fire', 'هبوط الجهد في دائرة التنبيه', 'NAC voltage drop', nac, `${KL.fmt(nac.pct, 1)} %`);
      const big = typical.spaces.slice().sort((a, b) => b.area - a.area)[0];
      if (big) { const Lb = Math.sqrt(big.area * 1.5); const gr = KL.calc.detectorGrid(Lb, big.area / Lb, R('fireSpacing', project)); push('grid', 'Fire', `توزيع الكواشف — ${KL.L(big)}`, `Detector grid — ${KL.L(big)}`, gr, `${gr.n}`); }
    }
    if (has('PA/VA') && spk) {
      const big = levels.flatMap((l) => l.spaces).filter((s) => ['assembly', 'meeting', 'entry', 'retail', 'class', 'office'].includes(s.use)).sort((a, b) => b.area - a.area)[0];
      if (big) { const r = KL.calc.speakers(big.area, p.height, R('voiceAngle', project), R('listenerH', project), R('tapW', project)); push('speakers', 'PA/VA', `سماعات — ${KL.L(big)}`, `Speakers — ${KL.L(big)}`, r, `${r.n} × ${R('tapW', project)} W`); }
      const amp = { steps: [{ ar: 'قدرة المضخمات للمشروع', en: 'Project amplifier power', f: 'P = N × tap × 1.2', s: `= ${spk} × ${R('tapW', project)} × 1.2`, r: `${KL.fmt(ampW, 0)} W → ${Math.max(1, KL.ceil(ampW / 480))} × 480 W` }] };
      push('amp', 'PA/VA', 'المضخمات', 'Amplifiers', amp, `${KL.fmt(ampW, 0)} W`);
    }
    if (has('Network')) {
      const links = KL.sum(levels, (l) => l.linksAll || 0);
      const cab = KL.calc.cable(links, KL.sum(levels, (l) => (l.avgRun || 0) * (l.linksAll || 0)) / Math.max(1, links) || 40);
      push('cable', 'Network', 'كابلات Cat6A', 'Copper cabling', cab, `${cab.reels} reels`);
      const tr = KL.calc.telecomRooms(typical.area, R('linkMax', project));
      push('tr', 'Network', `غرف الاتصالات — ${KL.L(typical.name)}`, `Telecom rooms — ${KL.L(typical.name)}`, tr, `${tr.n}`);
      const km = KL.sum(levels, (l) => Math.abs(l.elev) * 4 + 30) / 1000;
      const fl = KL.calc.fiberLoss(Math.max(0.1, km), 0.35, 2, 2);
      push('fibre', 'Network', 'ميزانية فقد ألياف العمود الفقري', 'Backbone fibre loss budget', fl, `${KL.fmt(fl.budget, 2)} dB`);
      const ip = KL.calc.ipPlan(KL.sum(levels, (l) => l.linksAll || 0));
      push('ip', 'Switching', 'خطة العناوين', 'IP addressing', ip, `${ip.subnets} × /24`);
    }
    if (has('Wi-Fi')) {
      const occ = KL.sum(levels, (l) => l.area * (l.kind === 'basement' ? 0.2 : 0.75));
      const users = tpl.id === 'hotel' ? (p.keys || 200) * 2 : tpl.id === 'office' ? KL.sum(levels, (l) => l.area) / 10 : occ / 12;
      const w = KL.calc.wifi(occ, users, R('areaAP', project), R('usersAP', project));
      push('wifi', 'Wi-Fi', 'التحقق من عدد نقاط Wi-Fi', 'Wi-Fi sanity check', w, `${w.n} AP`);
    }
    push('ups', 'Switching', 'UPS لغرف الاتصالات', 'UPS for telecom rooms', upsCalc, `${upsCalc.sel || KL.fmt(upsCalc.kva)} kVA`);
    const heat = KL.calc.heat(itLoadKW * 1000 / Math.max(1, levels.length) + 500);
    push('heat', 'Switching', 'الحمل الحراري لغرفة اتصالات', 'Heat load per telecom room', heat, `${KL.fmt(heat.tr, 2)} TR`);
    if (has('ACS') && doors) { const c = KL.calc.controllers(doors, R('controllerDoors', project)); push('acs', 'ACS', 'متحكمات الأبواب', 'Door controllers', c, `${c.n}`); }
    if (perimeter > 0) { const r = KL.calc.perimeter(perimeter, R('perimeterM', project), 50); push('perimeter', 'Perimeter', 'حماية السور', 'Perimeter protection', r, `${r.zones} / ${r.cams}`); }
    if (parkingArea) { const r = KL.calc.parking(parkingArea, R('parkingCameraM2', project)); push('parking', 'CCTV', 'كاميرات المواقف', 'Parking cameras', r, `${r.cams}`); }
    if (tpl.id === 'data') { const r = KL.calc.dcPower(p.racks, p.rackKW, p.pue); push('dc', 'DCIM', 'قدرة وتبريد مركز البيانات', 'Data centre power and cooling', r, `${KL.fmt(r.facilityKW)} kW`); const u = KL.calc.ups(r.itKW, 0.2, 0.95); push('dcups', 'EPMS', 'UPS قاعة البيانات', 'White-space UPS', u, `${u.sel || KL.fmt(u.kva)} kVA`); }

    // ---- alerts
    const alerts = [];
    for (const lv of levels) if (lv.kind !== 'villa' && lv.longest > R('linkMax', project)) alerts.push({ sev: 'danger', lvl: lv.id, ar: `${KL.L(lv.name)}: أبعد مخرج ${KL.fmt(lv.longest, 0)} م والحد ${R('linkMax', project)} م. اقتراح: غرفة اتصالات إضافية أو ألياف للمخارج البعيدة.`, en: `${KL.L(lv.name)}: farthest outlet ${KL.fmt(lv.longest, 0)} m, limit ${R('linkMax', project)} m. Add a telecom room or fibre to remote outlets.` });
    if (worstPoE.w > 370) alerts.push({ sev: 'warn', lvl: worstPoE.lvl, ar: `حمل PoE للسويتش في ${worstPoE.lvl} يبلغ ${KL.fmt(worstPoE.w, 0)} W أعلى من 370 W. اقتراح: سويتش بميزانية 740 W أو توزيع الأحمال.`, en: `PoE per switch on ${worstPoE.lvl} is ${KL.fmt(worstPoE.w, 0)} W above 370 W. Use 740 W switches or split loads.` });
    const bat = calcs.find((c) => c.id === 'battery');
    if (bat) alerts.push({ sev: 'ok', ar: `بطاريات لوحة الحريق محسوبة: ${bat.main}.`, en: `Fire panel batteries sized: ${bat.main}.` });
    if (storage.capTB > 400) alerts.push({ sev: 'warn', ar: `سعة التخزين ${KL.fmt(storage.capTB)} TB كبيرة؛ راجع معدل البت أو التسجيل بالحركة.`, en: `Storage ${KL.fmt(storage.capTB)} TB is large; review bitrate or motion recording.` });
    if (!alerts.some((a) => a.sev === 'danger')) alerts.push({ sev: 'ok', ar: 'كل المسارات النحاسية ضمن حد 90 م.', en: 'All copper links within the 90 m limit.' });

    const devicesTotal = KL.sum(Object.values(items).filter((i) => i.sys !== 'General' && KL.data.catalog[i.code] && KL.data.catalog[i.code].unit === 'ea'), (i) => i.qty);
    const totalArea = KL.sum(levels, (l) => l.kind === 'villa' ? l.area : l.area);
    return { project, tpl, p, levels, counts, perLevel, items: Object.values(items), calcs, alerts, storage, camAll, doors, fireDev, spk, totalArea, devicesTotal,
      kpi: { devices: devicesTotal, outlets: (items['RJ45|Network'] || { qty: 0 }).qty, levels: levels.length, systems: project.systems.length } };
  };

  D.levelLabel = (model) => {
    const b = model.levels.filter((l) => l.id.startsWith('B')).length, t = model.levels.filter((l) => /^\d+$/.test(l.id)).length;
    const parts = []; if (b) parts.push('B' + b); if (model.levels.some((l) => l.id === 'G')) parts.push('G'); if (t) parts.push(t); if (model.levels.some((l) => l.id === 'RF')) parts.push('R');
    return parts.join(' + ');
  };
  D.sysTotal = (model, sys) => KL.sum(Object.entries(model.counts).filter(([k]) => k.split(':')[0] === sys), ([, n]) => n);
})(typeof window !== 'undefined' ? window.KL : globalThis.KL);
