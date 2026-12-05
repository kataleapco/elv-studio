/* Engineering formula library. Every function returns its result plus the worked steps
   (label, symbolic formula, substitution, result) so the UI can show and print the derivation. */
(function (KL) {
  const f = (n, d = 2) => KL.fmt(n, d);
  const step = (ar, en, formula, subst, result) => ({ ar, en, f: formula, s: subst, r: result });
  const pick = (need, list) => list.find((x) => x >= need - 1e-9) ?? null;
  const C = (KL.calc = {});

  C.lists = {
    batteryAh: [7, 12, 17, 18, 24, 26, 38, 40, 55, 65, 100],
    diskTB: [4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24],
    upsKVA: [1, 1.5, 2, 3, 6, 10, 15, 20, 30, 40, 60, 80, 100, 120, 160, 200, 250, 300, 400, 500, 600, 800, 1000],
    poeSwitchW: [124, 185, 370, 740, 1440],
    ampW: [60, 120, 240, 360, 480, 650, 1000, 1500, 2000],
    cableMm2: [{ mm2: 1.5, ohm: 12.1 }, { mm2: 2.5, ohm: 7.41 }, { mm2: 4, ohm: 4.61 }, { mm2: 6, ohm: 3.08 }],
    pse: { 0: 15.4, 1: 4, 2: 7, 3: 15.4, 4: 30, 5: 45, 6: 60, 7: 75, 8: 90 }
  };
  C.dori = (ppm) => ppm >= 250 ? { ar: 'تعرّف هوية', en: 'Identify', lvl: 4 } : ppm >= 125 ? { ar: 'تمييز', en: 'Recognize', lvl: 3 }
    : ppm >= 62.5 ? { ar: 'مراقبة', en: 'Observe', lvl: 2 } : ppm >= 25 ? { ar: 'كشف', en: 'Detect', lvl: 1 } : { ar: 'أقل من الكشف', en: 'Below detect', lvl: 0 };

  /** Camera field of view and pixel density (IEC 62676-4 DORI). */
  C.fov = function (d, hfov, px) {
    const w = 2 * d * Math.tan((hfov / 2) * Math.PI / 180);
    const ppm = px / w;
    const cls = C.dori(ppm);
    return { width: w, ppm, cls, steps: [
      step('عرض المشهد عند الهدف', 'Scene width at target', 'W = 2 · d · tan(HFOV / 2)', `= 2 × ${f(d)} × tan(${f(hfov)}° / 2)`, `${f(w)} m`),
      step('كثافة البكسل', 'Pixel density', 'PPM = Hpx / W', `= ${f(px, 0)} / ${f(w)}`, `${f(ppm, 1)} px/m`),
      step('مستوى DORI', 'DORI class', 'Identify ≥ 250 · Recognize ≥ 125 · Observe ≥ 62.5 · Detect ≥ 25', `${f(ppm, 1)} px/m`, KL.L(cls))
    ] };
  };
  /** Maximum distance that still achieves a target pixel density. */
  C.doriDistance = function (px, hfov, target) {
    const w = px / target;
    const d = w / (2 * Math.tan((hfov / 2) * Math.PI / 180));
    return { distance: d, width: w, steps: [
      step('العرض المسموح للمشهد', 'Allowed scene width', 'W = Hpx / PPMtarget', `= ${f(px, 0)} / ${f(target, 0)}`, `${f(w)} m`),
      step('أقصى مسافة', 'Maximum distance', 'd = W / (2 · tan(HFOV/2))', `= ${f(w)} / (2 × tan(${f(hfov)}°/2))`, `${f(d)} m`)
    ] };
  };
  /** CCTV recording storage (decimal TB) with RAID6 array selection. */
  C.storage = function (cams, mbps, days, duty = 1, headroom = 0.1, disksPerArray = 12, raid = 'RAID6') {
    const perCam = mbps * 86400 / 8 / 1000; // GB/day
    const raw = perCam * cams * days * duty / 1000; // TB
    const req = raw * (1 + headroom);
    const parity = raid === 'RAID5' ? 1 : raid === 'RAID10' ? disksPerArray / 2 : raid === 'none' ? 0 : 2;
    const useful = disksPerArray - parity;
    const arrays = Math.max(1, KL.ceil(req / (useful * 24)));
    const disk = pick(req / (useful * arrays), C.lists.diskTB) || 24;
    const cap = arrays * useful * disk;
    return { perCamGB: perCam, rawTB: raw, reqTB: req, arrays, diskTB: disk, disks: arrays * disksPerArray, capTB: cap, peakMbps: cams * mbps, steps: [
      step('حجم التسجيل لكل كاميرا يوميًا', 'Recording per camera per day', 'GB/day = Mbps × 86400 ÷ 8 ÷ 1000', `= ${f(mbps)} × 86400 ÷ 8 ÷ 1000`, `${f(perCam, 1)} GB`),
      step('التخزين الخام', 'Raw storage', 'Raw = GB/day × N × days × duty ÷ 1000', `= ${f(perCam, 1)} × ${f(cams, 0)} × ${f(days, 0)} × ${f(duty)} ÷ 1000`, `${f(raw, 1)} TB`),
      step('المطلوب مع هامش النمو', 'Required with headroom', 'Req = Raw × (1 + h)', `= ${f(raw, 1)} × (1 + ${f(headroom)})`, `${f(req, 1)} TB`),
      step(`اختيار المصفوفة ${raid}`, `${raid} array selection`, `Usable = arrays × (disks − parity) × disk TB`, `= ${arrays} × (${disksPerArray} − ${parity}) × ${disk} TB`, `${f(cap, 0)} TB ${cap >= req ? '✓' : '✗'}`)
    ] };
  };
  /** PoE budget at the switch (PSE class power) with reserve and switch selection. */
  C.poe = function (rows, margin = 0.2) {
    const base = KL.sum(rows, (r) => r.n * (C.lists.pse[r.cls] ?? 15.4));
    const budget = base * (1 + margin);
    const sw = pick(budget, C.lists.poeSwitchW);
    const desc = rows.map((r) => `${f(r.n, 0)} × ${f(C.lists.pse[r.cls] ?? 15.4, 1)}`).join(' + ');
    return { baseW: base, budgetW: budget, switchW: sw, ports: KL.sum(rows, (r) => r.n), steps: [
      step('قدرة الأجهزة عند السويتش', 'Device power at PSE', 'P = Σ (n × P_class)', `= ${desc}`, `${f(base, 1)} W`),
      step('مع الهامش الاحتياطي', 'With reserve', 'P_budget = P × (1 + r)', `= ${f(base, 1)} × (1 + ${f(margin)})`, `${f(budget, 1)} W`),
      step('ميزانية PoE للسويتش', 'Switch PoE budget', 'select ≥ P_budget', `${f(budget, 1)} W`, sw ? `${sw} W` : KL.tt('أكثر من سويتش', 'split across switches'))
    ] };
  };
  C.uplink = function (ports, mbps, conc, upMbps) {
    const edge = ports * mbps, demand = edge * conc, ratio = edge / upMbps;
    return { edge, demand, ratio, pass: demand <= upMbps, steps: [
      step('سعة المنافذ الطرفية', 'Edge capacity', 'E = ports × Mbps', `= ${f(ports, 0)} × ${f(mbps, 0)}`, `${f(edge, 0)} Mbps`),
      step('الطلب المتزامن', 'Concurrent demand', 'D = E × concurrency', `= ${f(edge, 0)} × ${f(conc)}`, `${f(demand, 0)} Mbps`),
      step('نسبة الاشتراك الزائد', 'Oversubscription', 'E : Uplink', `= ${f(edge, 0)} : ${f(upMbps, 0)}`, `${f(ratio, 1)} : 1 ${demand <= upMbps ? '✓' : '✗'}`)
    ] };
  };
  /** Fire alarm standby battery (NFPA 72 method). */
  C.battery = function (standbyA, alarmA, alarmMin = 5, standbyH = 24, factor = 1.2) {
    const ah = (standbyA * standbyH + alarmA * alarmMin / 60) * factor;
    const sel = pick(ah, C.lists.batteryAh);
    return { ah, sel, steps: [
      step('سعة الاحتياط', 'Standby capacity', 'C1 = I_standby × t_standby', `= ${f(standbyA, 3)} A × ${f(standbyH, 0)} h`, `${f(standbyA * standbyH, 2)} Ah`),
      step('سعة الإنذار', 'Alarm capacity', 'C2 = I_alarm × t_alarm', `= ${f(alarmA, 3)} A × ${f(alarmMin, 0)}/60 h`, `${f(alarmA * alarmMin / 60, 2)} Ah`),
      step('مع معامل التقادم', 'With ageing factor', 'C = (C1 + C2) × k', `= (${f(standbyA * standbyH, 2)} + ${f(alarmA * alarmMin / 60, 2)}) × ${f(factor)}`, `${f(ah, 2)} Ah`),
      step('البطارية التجارية', 'Commercial battery', 'select ≥ C', `${f(ah, 2)} Ah`, sel ? `2 × 12 V ${sel} Ah` : KL.tt('مجموعة خارجية', 'external bank'))
    ] };
  };
  /** Two-wire voltage drop at the end of a circuit. */
  C.vdrop = function (I, L, ohmKm, V = 24, Vmin = 16, limitPct = 10) {
    const drop = 2 * L * ohmKm / 1000 * I, pct = drop / V * 100, end = V - drop;
    const pass = pct <= limitPct && end >= Vmin;
    const better = C.lists.cableMm2.find((c) => (2 * L * c.ohm / 1000 * I) / V * 100 <= limitPct);
    return { drop, pct, end, pass, suggest: better, steps: [
      step('هبوط الجهد', 'Voltage drop', 'Vd = 2 × L × R × I / 1000', `= 2 × ${f(L, 0)} × ${f(ohmKm)} × ${f(I)} / 1000`, `${f(drop)} V`),
      step('النسبة من جهد التغذية', 'Percentage of supply', '% = Vd / V × 100', `= ${f(drop)} / ${f(V, 0)} × 100`, `${f(pct, 1)} %`),
      step('الجهد عند آخر جهاز', 'Voltage at last device', 'V_end = V − Vd', `= ${f(V, 1)} − ${f(drop)}`, `${f(end)} V ${pass ? '✓' : '✗'}`)
    ] };
  };
  /** Point detector grid for a rectangular flat ceiling. */
  C.detectorGrid = function (L, W, S = 9.1) {
    const cols = KL.ceil(L / S), rows = KL.ceil(W / S), n = cols * rows;
    const dx = L / cols / 2, dy = W / rows / 2, corner = Math.sqrt(dx * dx + dy * dy);
    return { cols, rows, n, corner, pass: corner <= 0.7 * S + 1e-9, steps: [
      step('عدد الأعمدة', 'Columns', 'nx = ⌈L / S⌉', `= ⌈${f(L, 1)} / ${f(S, 1)}⌉`, `${cols}`),
      step('عدد الصفوف', 'Rows', 'ny = ⌈W / S⌉', `= ⌈${f(W, 1)} / ${f(S, 1)}⌉`, `${rows}`),
      step('عدد الكواشف', 'Detectors', 'N = nx × ny', `= ${cols} × ${rows}`, `${n}`),
      step('فحص المسافة لأبعد نقطة', 'Farthest point check', 'r = √((L/2nx)² + (W/2ny)²) ≤ 0.7S', `= √(${f(dx)}² + ${f(dy)}²)`, `${f(corner)} m ${corner <= 0.7 * S + 1e-9 ? '≤' : '>'} ${f(0.7 * S)} m`)
    ] };
  };
  C.spl = function (sens, P, d) {
    const spl = sens + 10 * Math.log10(P) - 20 * Math.log10(d);
    return { spl, steps: [step('مستوى الصوت عند المستمع', 'SPL at listener', 'SPL = S + 10·log₁₀(P) − 20·log₁₀(d)', `= ${f(sens, 1)} + 10·log(${f(P)}) − 20·log(${f(d)})`, `${f(spl, 1)} dB`)] };
  };
  /** Ceiling speaker quantity by coverage plus amplifier sizing. */
  C.speakers = function (area, H, angle = 90, ear = 1.2, tap = 3, margin = 0.2, overlap = false) {
    const r = Math.max(0.5, (H - ear) * Math.tan((angle / 2) * Math.PI / 180));
    const spacing = overlap ? r * Math.SQRT2 : r * 2; // overlap = minimum-overlap, default = edge-to-edge
    const per = spacing * spacing;
    const n = Math.max(1, KL.ceil(area / per));
    const amp = n * tap * (1 + margin);
    const sel = pick(amp, C.lists.ampW);
    return { r, spacing, n, ampW: amp, amp: sel, steps: [
      step('نصف قطر التغطية عند الأذن', 'Coverage radius at ear height', 'r = (H − h_ear) × tan(θ/2)', `= (${f(H, 1)} − ${f(ear, 1)}) × tan(${f(angle, 0)}°/2)`, `${f(r)} m`),
      overlap ? step('التباعد (تغطية متداخلة)', 'Spacing (minimum overlap)', 's = r × √2', `= ${f(r)} × 1.414`, `${f(spacing)} m`)
        : step('التباعد (حافة لحافة)', 'Spacing (edge to edge)', 's = 2r', `= 2 × ${f(r)}`, `${f(spacing)} m`),
      step('عدد السماعات', 'Speakers', 'N = ⌈A / s²⌉', `= ⌈${f(area, 0)} / ${f(per, 1)}⌉`, `${n}`),
      step('قدرة المضخم', 'Amplifier power', 'P = N × tap × (1 + r)', `= ${n} × ${f(tap)} × (1 + ${f(margin)})`, `${f(amp, 0)} W → ${sel || '>2000'} W`)
    ] };
  };
  C.ups = function (kW, growth = 0.25, pf = 0.9) {
    const kw2 = kW * (1 + growth), kva = kw2 / pf, sel = pick(kva, C.lists.upsKVA);
    return { kw: kw2, kva, sel, steps: [
      step('الحمل مع النمو', 'Load with growth', 'P = P0 × (1 + g)', `= ${f(kW)} × (1 + ${f(growth)})`, `${f(kw2)} kW`),
      step('القدرة الظاهرية', 'Apparent power', 'S = P / PF', `= ${f(kw2)} / ${f(pf)}`, `${f(kva)} kVA`),
      step('حجم UPS التجاري', 'Commercial UPS', 'select ≥ S', `${f(kva)} kVA`, sel ? `${sel} kVA` : KL.tt('UPS متوازي', 'parallel UPS'))
    ] };
  };
  C.runtime = function (batteryWh, loadW, eff = 0.9, dod = 0.8) {
    const min = batteryWh * eff * dod / loadW * 60;
    return { min, steps: [step('زمن التشغيل الاحتياطي', 'Backup runtime', 't = Wh × η × DoD / P × 60', `= ${f(batteryWh, 0)} × ${f(eff)} × ${f(dod)} / ${f(loadW, 0)} × 60`, `${f(min, 0)} min`)] };
  };
  C.heat = function (W) {
    const btu = W * 3.412141633, tr = btu / 12000;
    return { btu, tr, steps: [
      step('الحمل الحراري', 'Heat load', 'BTU/h = W × 3.412', `= ${f(W, 0)} × 3.412`, `${f(btu, 0)} BTU/h`),
      step('طن التبريد', 'Refrigeration tons', 'TR = BTU/h ÷ 12000', `= ${f(btu, 0)} ÷ 12000`, `${f(tr)} TR`)
    ] };
  };
  C.dcPower = function (racks, kwRack, pue = 1.5) {
    const it = racks * kwRack, fac = it * pue, tr = it * 3412.141633 / 12000;
    return { itKW: it, facilityKW: fac, coolingTR: tr, steps: [
      step('حمل تقنية المعلومات', 'IT load', 'P_IT = racks × kW/rack', `= ${f(racks, 0)} × ${f(kwRack, 1)}`, `${f(it, 0)} kW`),
      step('حمل المنشأة', 'Facility load', 'P_fac = P_IT × PUE', `= ${f(it, 0)} × ${f(pue, 2)}`, `${f(fac, 0)} kW`),
      step('التبريد المطلوب للحمل التقني', 'Cooling for IT heat', 'TR = P_IT × 3412 ÷ 12000', `= ${f(it, 0)} × 3412 ÷ 12000`, `${f(tr, 0)} TR`)
    ] };
  };
  C.cable = function (outlets, avgRun, slack = 0.1, reel = 305) {
    const per = avgRun * (1 + slack), runs = Math.floor(reel / per), reels = runs > 0 ? KL.ceil(outlets / runs) : outlets, total = outlets * per;
    return { per, runs, reels, total, steps: [
      step('طول المسار مع السماح', 'Run length with slack', 'l = L_avg × (1 + s)', `= ${f(avgRun, 1)} × (1 + ${f(slack)})`, `${f(per, 1)} m`),
      step('مسارات لكل بكرة', 'Runs per reel', 'n = ⌊305 / l⌋', `= ⌊${reel} / ${f(per, 1)}⌋`, `${runs}`),
      step('عدد البكرات', 'Reels', 'R = ⌈outlets / n⌉', `= ⌈${f(outlets, 0)} / ${runs}⌉`, `${reels}`)
    ] };
  };
  C.fiberLoss = function (km, att = 0.35, pairs = 2, splices = 4, pairLoss = 0.75, spliceLoss = 0.3) {
    const b = km * att + pairs * pairLoss + splices * spliceLoss;
    return { budget: b, steps: [step('ميزانية فقد الألياف', 'Fibre loss budget', 'A = km × α + n_c × 0.75 + n_s × 0.3', `= ${f(km)} × ${f(att)} + ${pairs} × ${f(pairLoss)} + ${splices} × ${f(spliceLoss)}`, `${f(b)} dB`)] };
  };
  C.wifi = function (area, users, perArea = 150, perUsers = 30) {
    const a = KL.ceil(area / perArea), u = KL.ceil(users / perUsers), n = Math.max(a, u, 1);
    return { byArea: a, byUsers: u, n, steps: [
      step('حسب التغطية', 'By coverage', 'N_a = ⌈A / A_ap⌉', `= ⌈${f(area, 0)} / ${f(perArea, 0)}⌉`, `${a}`),
      step('حسب السعة', 'By capacity', 'N_u = ⌈users / U_ap⌉', `= ⌈${f(users, 0)} / ${f(perUsers, 0)}⌉`, `${u}`),
      step('العدد المعتمد', 'Selected', 'N = max(N_a, N_u)', `= max(${a}, ${u})`, `${n} AP`)
    ] };
  };
  C.rack = function (panels, switches, managers, extraRU = 4, ru = 42, fill = 0.65) {
    const used = panels + switches + managers + extraRU, avail = Math.floor(ru * fill), racks = Math.max(1, KL.ceil(used / avail));
    return { used, racks, steps: [
      step('الوحدات المستخدمة', 'Rack units used', 'RU = PP + SW + CM + extra', `= ${panels} + ${switches} + ${managers} + ${extraRU}`, `${used} RU`),
      step('عدد الرفوف', 'Racks', 'n = ⌈RU / (42 × fill)⌉', `= ⌈${used} / (${ru} × ${f(fill)})⌉`, `${racks}`)
    ] };
  };
  C.linkCheck = function (len, max = 90) {
    return { pass: len <= max, steps: [step('فحص طول الرابط الدائم', 'Permanent link length', 'L ≤ 90 m (channel ≤ 100 m)', `${f(len, 1)} m`, len <= max ? KL.tt('مقبول ✓', 'Pass ✓') : KL.tt('مرفوض ✗ — أضف غرفة اتصالات أو ألياف', 'Fail ✗ — add TR or fibre'))] };
  };
  C.parking = function (area, m2PerCam = 280, bayM2 = 25) {
    const cams = KL.ceil(area / m2PerCam), bays = Math.floor(area / bayM2);
    return { cams, bays, steps: [
      step('عدد الكاميرات', 'Cameras', 'N = ⌈A / A_cam⌉', `= ⌈${f(area, 0)} / ${f(m2PerCam, 0)}⌉`, `${cams}`),
      step('عدد المواقف التقريبي', 'Approximate bays', 'bays = ⌊A / 25⌋', `= ⌊${f(area, 0)} / ${bayM2}⌋`, `${bays}`)
    ] };
  };
  C.perimeter = function (len, zone = 35, camSpacing = 50) {
    const zones = KL.ceil(len / zone), cams = KL.ceil(len / camSpacing);
    return { zones, cams, steps: [
      step('مناطق كشف السور', 'Perimeter zones', 'Z = ⌈L / L_zone⌉', `= ⌈${f(len, 0)} / ${f(zone, 0)}⌉`, `${zones}`),
      step('كاميرات السور', 'Perimeter cameras', 'N = ⌈L / s⌉', `= ⌈${f(len, 0)} / ${f(camSpacing, 0)}⌉`, `${cams}`)
    ] };
  };
  C.controllers = function (doors, per = 4) {
    const n = KL.ceil(doors / per);
    return { n, steps: [step('متحكمات الأبواب', 'Door controllers', 'n = ⌈doors / doors_per_controller⌉', `= ⌈${f(doors, 0)} / ${per}⌉`, `${n}`)] };
  };
  C.nvr = function (cams, perNvr = 64, mbps = 4, inMbps = 320) {
    const byCh = KL.ceil(cams / perNvr), byBw = KL.ceil(cams * mbps / inMbps), n = Math.max(byCh, byBw, 1);
    return { n, steps: [
      step('حسب القنوات', 'By channels', 'n₁ = ⌈N / ch⌉', `= ⌈${f(cams, 0)} / ${perNvr}⌉`, `${byCh}`),
      step('حسب عرض النطاق الداخل', 'By ingest bandwidth', 'n₂ = ⌈N × Mbps / BW_in⌉', `= ⌈${f(cams, 0)} × ${f(mbps)} / ${inMbps}⌉`, `${byBw}`),
      step('عدد المسجلات', 'Recorders', 'n = max(n₁, n₂)', `= max(${byCh}, ${byBw})`, `${n}`)
    ] };
  };
  C.callPoints = function (floorArea, exits = 2, travel = 61) {
    const side = Math.sqrt(floorArea), byTravel = KL.ceil((side * 2) / travel), n = Math.max(exits, byTravel);
    return { n, steps: [step('كواسر الزجاج للدور', 'Manual call points per floor', 'n = max(exits, ⌈2√A / 61⌉)', `= max(${exits}, ⌈2 × ${f(side, 1)} / ${travel}⌉)`, `${n}`)] };
  };
  C.telecomRooms = function (floorArea, max = 90, vertical = 6) {
    const L = Math.sqrt(floorArea * 2), W = floorArea / L, run = (L / 2 + W / 2) * 1.1 + vertical;
    const n = Math.max(1, KL.ceil(run / max));
    return { run, n, steps: [
      step('أبعاد الدور التقريبية', 'Approximate floor plate', 'L = √(2A), W = A / L', `L = √(2 × ${f(floorArea, 0)})`, `${f(L, 1)} × ${f(W, 1)} m`),
      step('أطول مسار من غرفة مركزية', 'Longest run from a central TR', 'l = (L/2 + W/2) × 1.1 + 6', `= (${f(L / 2, 1)} + ${f(W / 2, 1)}) × 1.1 + ${vertical}`, `${f(run, 1)} m`),
      step('عدد غرف الاتصالات', 'Telecom rooms', 'n = ⌈l / 90⌉', `= ⌈${f(run, 1)} / ${max}⌉`, `${n}`)
    ] };
  };
  C.raidCompare = function (reqTB, disks = 12, diskTB = 16) {
    const r5 = (disks - 1) * diskTB, r6 = (disks - 2) * diskTB, r10 = disks / 2 * diskTB;
    return { r5, r6, r10, steps: [
      step('RAID5 — يتحمل تعطل قرص واحد', 'RAID5 — tolerates 1 disk', 'U = (n − 1) × D', `= (${disks} − 1) × ${diskTB}`, `${f(r5, 0)} TB ${r5 >= reqTB ? '✓' : '✗'}`),
      step('RAID6 — يتحمل تعطل قرصين', 'RAID6 — tolerates 2 disks', 'U = (n − 2) × D', `= (${disks} − 2) × ${diskTB}`, `${f(r6, 0)} TB ${r6 >= reqTB ? '✓' : '✗'}`),
      step('RAID10 — أداء أعلى', 'RAID10 — higher performance', 'U = n/2 × D', `= ${disks}/2 × ${diskTB}`, `${f(r10, 0)} TB ${r10 >= reqTB ? '✓' : '✗'}`)
    ] };
  };
  C.ipPlan = function (endpoints, growth = 0.3) {
    const need = KL.ceil(endpoints * (1 + growth)), subnets = KL.ceil(need / 250);
    return { need, subnets, steps: [
      step('العناوين المطلوبة مع النمو', 'Addresses with growth', 'n = ⌈E × (1 + g)⌉', `= ⌈${f(endpoints, 0)} × (1 + ${f(growth)})⌉`, `${need}`),
      step('شبكات /24', '/24 subnets', 's = ⌈n / 250⌉', `= ⌈${need} / 250⌉`, `${subnets}`)
    ] };
  };
})(typeof window !== 'undefined' ? window.KL : globalThis.KL);
