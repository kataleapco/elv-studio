/* Printable project report (cover, floors, BOQ, calculations, T&C, O&M) and the report builder view. */
(function (KL) {
  const U = KL.ui, esc = KL.esc, I = (n, s) => U.icon(n, s), V = KL.views = KL.views || {}, app = KL.app;
  const SECTIONS = [
    ['cover', 'الغلاف والفهرس', 'Cover and contents'], ['summary', 'الملخص التنفيذي', 'Executive summary'], ['basis', 'أسس التصميم والمعايير', 'Design basis and standards'],
    ['systems', 'وصف الأنظمة والتفسير الهندسي', 'Systems description'], ['plans', 'مخططات الأدوار', 'Floor plans'], ['riser', 'الرايزر', 'Riser diagram'],
    ['calcs', 'الحسابات والمعادلات', 'Calculations'], ['boq', 'جدول الكميات', 'Bill of quantities'], ['boqLevels', 'الكميات لكل دور', 'Quantities per level'],
    ['itp', 'خطة الاختبار ومعايير القبول', 'Inspection & test plan'], ['tests', 'نموذج اختبار', 'Test sheet'], ['testsAll', 'نماذج اختبار كل الأنظمة', 'Test sheets — all systems'], ['specs', 'المواصفات الفنية المختصرة', 'Outline specifications'], ['handover', 'التسليم', 'Handover'],
    ['ppm', 'الصيانة الوقائية', 'Preventive maintenance'], ['sla', 'الضمان ومستوى الخدمة', 'Warranty and SLA'], ['assumptions', 'سجل الفرضيات', 'Assumptions register'], ['qa', 'أسئلة المحاكي المحفوظة', 'Saved simulator answers'], ['pac', 'شهادة الاستلام الابتدائي', 'Provisional acceptance certificate']
  ];
  const DEF = { cover: true, summary: true, basis: true, systems: true, plans: true, riser: true, calcs: true, boq: true, boqLevels: false, itp: true, tests: false, testsAll: false, specs: false, pac: false, handover: true, ppm: true, sla: true, assumptions: true, qa: true };
  app.reportOpts = app.reportOpts || { sections: Object.assign({}, DEF), paper: 'a4', orient: 'portrait', levels: null };

  const sysDesc = (m, sid) => {
    const s = KL.sys(sid), n = KL.design.sysTotal(m, sid), T = KL.tt, lv = m.levels.filter((l) => KL.sum(Object.entries(l.count).filter(([k]) => k.split(':')[0] === sid), ([, v]) => v) > 0).length;
    const base = T(`يضم نظام ${s.ar} في هذا المشروع ${KL.fmt(n)} جهازًا موزعة على ${lv} مستوى. `, `The ${s.en} system comprises ${KL.fmt(n)} devices across ${lv} levels. `);
    const rules = KL.qa.densityText(sid, m.project).join('؛ ');
    return base + T('أساس الحساب: ', 'Basis: ') + rules + T('. المرجع: ', '. Reference: ') + s.ref + '.';
  };

  U.reportHTML = function (c, opts) {
    const p = c.project, m = c.model, b = c.boq, T = KL.tt, S = opts.sections;
    const levels = (opts.levels && opts.levels.length ? m.levels.filter((l) => opts.levels.includes(l.id)) : m.levels);
    const head = (t) => `<div class="rhead"><span>KataLeap ELV Studio · ${esc(p.name)}</span><span>${esc(p.info.number)} · Rev ${esc(p.rev)} · ${esc(t)}</span></div>`;
    let pages = [], n = 0;
    const page = (title, body) => { n++; pages.push(`<section class="rpt-page">${head(title)}${body}<div class="rfoot"><span>Powered by KataLeap · © ${new Date().getFullYear()} KataLeap · ${T('القيم الافتراضية يعتمدها الاستشاري', 'defaults to be approved by the consultant')}</span><span>${n}</span></div></section>`); };
    const tbl = (head, rows, numFrom = 1) => `<table><tr>${head.map((h, i) => `<th>${esc(h)}</th>`).join('')}</tr>${rows.map((r) => `<tr>${r.map((x, i) => `<td class="${i >= numFrom && /^[\d,.\-+%]+( [A-Za-z²/%]+)?$/.test(String(x)) ? 'num' : ''}">${esc(x)}</td>`).join('')}</tr>`).join('')}</table>`;
    const toc = SECTIONS.filter(([k]) => S[k] && k !== 'cover').map(([, ar, en], i) => `<tr><td style="width:30px" class="num">${KL.pad(i + 1)}</td><td>${esc(T(ar, en))}</td></tr>`).join('');
    if (S.cover && opts.cover !== false) {
      n++;
      pages.push(`<section class="rpt-page" style="display:flex;flex-direction:column">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #0B1220;padding-bottom:14px"><div style="display:flex;gap:10px;align-items:center"><span class="logo" style="background:#0B1220;color:#67E8F9">KL</span><div><b style="font-size:16px">KataLeap ELV Studio</b><div style="font-size:11px;color:#4A5568">${T('تقرير التصميم', 'Design report')}</div></div></div><div class="mono" style="font-size:11px;color:#4A5568;text-align:end">${esc(p.info.number)}<br>Rev ${esc(p.rev)} · ${KL.today()}</div></div>
        <div style="display:flex;gap:24px;margin-top:28px;align-items:flex-start"><div style="flex:1"><div style="color:#0E7490;font-weight:600">${T('تقرير التصميم الشامل', 'Comprehensive design report')}</div><h1 style="margin:8px 0 6px;font-size:38px">${T('أنظمة التيار الضعيف', 'ELV / low-current systems')}</h1><div style="font-size:24px;font-weight:500">${esc(p.name)}</div><p style="color:#4A5568">${esc(KL.L(m.tpl))} — ${esc(KL.L(m.tpl, 'blurb'))}</p></div>
        <div style="width:220px;height:150px;border-radius:10px;overflow:hidden;flex:none">${U.visual(p.tpl)}</div></div>
        ${tbl([T('البند', 'Item'), T('القيمة', 'Value')], [[T('المالك', 'Owner'), p.info.owner || T('[اسم المالك]', '[Owner]')], [T('الموقع', 'Location'), p.info.location || T('[الموقع]', '[Location]')], [T('الاستشاري', 'Consultant'), p.info.consultant || T('[الاستشاري]', '[Consultant]')], [T('الأدوار', 'Levels'), KL.design.levelLabel(m)], [T('المسطح', 'Gross area'), KL.fmt(m.totalArea) + ' m²'], [T('الأنظمة', 'Systems'), String(p.systems.length)], [T('إجمالي الأجهزة', 'Devices'), KL.fmt(m.devicesTotal)], [T('التكلفة التقديرية', 'Estimated cost'), KL.money(b.total) + ' SAR']], 9)}
        <h2 style="margin-top:22px">${T('المحتويات', 'Contents')}</h2><table>${toc}</table>
        <div style="margin-top:auto;display:flex;justify-content:space-between;font-size:11px;color:#4A5568;padding-top:20px"><div>${T('التصميم', 'Design')}: ${esc(p.info.designer || 'KataLeap')}<br><br>________________</div><div>${T('المراجعة', 'Checked')}<br><br>________________</div><div>${T('الاعتماد', 'Approved')}<br><br>________________</div></div></section>`);
    }
    if (S.summary) page(T('الملخص', 'Summary'), `<h2>${T('الملخص التنفيذي', 'Executive summary')}</h2><p>${T(`مشروع ${esc(p.name)} من نوع ${esc(KL.L(m.tpl))} بمسطح ${KL.fmt(m.totalArea)} م² و${m.levels.length} مستوى. يضم التصميم ${p.systems.length} نظامًا و${KL.fmt(m.devicesTotal)} جهازًا، بتكلفة تقديرية ${KL.money(b.total)} ريال.`, `${esc(p.name)} is a ${esc(KL.L(m.tpl))} of ${KL.fmt(m.totalArea)} m² over ${m.levels.length} levels, with ${p.systems.length} systems, ${KL.fmt(m.devicesTotal)} devices and an estimated cost of SAR ${KL.money(b.total)}.`)}</p>
      ${tbl([T('النظام', 'System'), T('الأجهزة', 'Devices'), T('التكلفة (ر.س)', 'Cost (SAR)')], b.groups.filter((g) => g.sys !== 'General').map((g) => [KL.L(g), KL.fmt(KL.design.sysTotal(m, g.sys)), KL.money(g.subtotal)]))}
      <h3>${T('تنبيهات التصميم', 'Design alerts')}</h3><ul>${m.alerts.map((a) => `<li>${esc(KL.L(a))}</li>`).join('')}</ul>`);
    if (S.basis) page(T('أسس التصميم', 'Design basis'), `<h2>${T('أسس التصميم والمعايير', 'Design basis and standards')}</h2>
      ${tbl([T('المعيار', 'Standard'), T('النطاق', 'Scope')], [['ANSI/TIA-568 / 569 / 606 / 607', T('الكابلات والمسارات والترقيم والتأريض', 'Cabling, pathways, labelling, bonding')], ['ANSI/TIA-942 · BICSI 002', T('مراكز البيانات', 'Data centres')], ['NFPA 72 · SBC 801', T('إنذار الحريق', 'Fire alarm')], ['EN 54-16/24 · IEC 60268-16', T('الإخلاء الصوتي ووضوح الكلام', 'Voice alarm and intelligibility')], ['IEC 62676-4', T('المراقبة بالفيديو DORI', 'Video surveillance DORI')], ['IEEE 802.3af/at/bt · 802.11', T('PoE والشبكات اللاسلكية', 'PoE and Wi-Fi')], ['IEC 62305 · IEC 60364', T('الصواعق والتأريض', 'Lightning and earthing')]], 9)}
      <h3>${T('قواعد التصميم المستخدمة', 'Design rules used')}</h3>${tbl([T('القاعدة', 'Rule'), T('القيمة', 'Value'), T('الوحدة', 'Unit')], KL.life.assumptions(p).slice(0, 32).map((a) => [KL.tt(a.ar, a.key), String(a.value), a.unit]), 1)}`);
    if (S.systems) page(T('الأنظمة', 'Systems'), `<h2>${T('وصف الأنظمة والتفسير الهندسي', 'Systems description and engineering rationale')}</h2>${p.systems.map((sid) => `<h3>${esc(KL.L(KL.sys(sid)))}</h3><p>${esc(sysDesc(m, sid))}</p>`).join('')}`);
    if (S.plans) for (const lv of levels) {
      const keys = Array.from(new Set(lv.devices.map((d) => d.key)));
      const counts = Object.entries(lv.count).map(([k, v]) => [U.devName(k), KL.fmt(v)]);
      page(KL.L(lv.name), `<h2>${esc(KL.L(lv.name))} — ${T('اللوحة', 'Sheet')} E-ELV-${100 + m.levels.indexOf(lv) + 1}</h2><div class="plan-print">${U.planSVG(m, lv, {})}</div>
        <div style="display:flex;gap:16px;margin-top:10px;align-items:flex-start"><div style="flex:1"><h3>${T('وسيلة الإيضاح', 'Legend')}</h3><div class="legend" style="color:#0B1220">${U.legendItems(keys)}</div></div><div style="flex:1">${tbl([T('الجهاز', 'Device'), T('العدد', 'Qty')], counts)}</div></div>
        <p style="font-size:11px;color:#4A5568">${T(`المساحة ${KL.fmt(lv.area)} م² · أطول مسار نحاسي ${KL.fmt(lv.longest, 0)} م · مخطط تخطيطي يحتاج التنسيق مع المخططات المعمارية`, `Area ${KL.fmt(lv.area)} m² · longest copper run ${KL.fmt(lv.longest, 0)} m · schematic layout to be coordinated with architectural drawings`)}</p>`);
    }
    if (S.riser) page(T('الرايزر', 'Riser'), `<h2>${T('مخطط الرايزر', 'Riser diagram')}</h2>${U.riserSVG(m, p.systems.filter((s) => KL.design.drawnSystems.includes(s)).slice(0, 7))}`);
    if (S.calcs) page(T('الحسابات', 'Calculations'), `<h2>${T('الحسابات والمعادلات', 'Calculations')}</h2>${m.calcs.map((x) => `<h3>${esc(KL.L(x))} = ${esc(x.main)}</h3>${U.formula(x.steps)}`).join('')}`);
    if (S.boq) page('BOQ', `<h2>${T('جدول الكميات', 'Bill of quantities')}</h2><table><tr><th>${T('البند', 'No.')}</th><th>${T('الرمز', 'Code')}</th><th>${T('الوصف', 'Description')}</th><th>${T('الوحدة', 'Unit')}</th><th>${T('الكمية', 'Qty')}</th><th>${T('السعر', 'Rate')}</th><th>${T('الإجمالي', 'Total')}</th></tr>
      ${b.groups.map((g) => `<tr><td colspan="7" style="background:#F1F5F9;font-weight:600">${esc(KL.L(g))}</td></tr>` + g.rows.map((r) => `<tr><td>${r.no}</td><td>${esc(r.code)}</td><td>${esc(KL.L(r))}</td><td>${r.unit}</td><td class="num">${KL.fmt(r.qty)}</td><td class="num">${KL.fmt(r.rate)}</td><td class="num">${KL.money(r.total)}</td></tr>`).join('')).join('')}
      ${[[T('المجموع', 'Subtotal'), b.subtotal], [T('قطع الغيار', 'Spares'), b.spares], [T('الطوارئ', 'Contingency'), b.contingency], [T('هامش الربح', 'Profit'), b.profit]].concat(b.vat ? [[T('ضريبة 15%', 'VAT 15%'), b.vat]] : []).concat([[T('الإجمالي (ر.س)', 'Total (SAR)'), b.total]]).map(([k, v]) => `<tr><td colspan="6" style="font-weight:600">${k}</td><td class="num" style="font-weight:600">${KL.money(v)}</td></tr>`).join('')}</table>`);
    if (S.boqLevels) for (const lv of levels) {
      const rows = []; for (const g of b.groups) for (const r of g.rows) { const q = Math.round((r.perLevel || {})[lv.id] || 0); if (q) rows.push([r.code, KL.L(r), r.unit, KL.fmt(q), KL.money(q * r.rate)]); }
      if (rows.length) page(KL.L(lv.name), `<h2>${T('كميات', 'Quantities —')} ${esc(KL.L(lv.name))}</h2>${tbl([T('الرمز', 'Code'), T('الوصف', 'Description'), T('الوحدة', 'Unit'), T('الكمية', 'Qty'), T('الإجمالي', 'Total')], rows, 3)}`);
    }
    if (S.itp) page(T('الاختبار', 'Testing'), `<h2>${T('خطة الفحص والاختبار ITP', 'Inspection and test plan')}</h2>${tbl([T('المرحلة', 'Stage'), T('الوصف', 'Description'), T('الإنجاز', 'Progress')], KL.life.stages.map((s) => [`${s.id} · ${KL.L(s)}`, KL.L(s.d), ((p.stages || {})[s.id] || 0) + '%']), 2)}
      <h3>${T('معايير القبول والقيم المتوقعة لكل نظام', 'Acceptance criteria per system')}</h3>${tbl([T('النظام', 'System'), T('معايير القبول', 'Acceptance criteria'), T('المرجع', 'Reference')], p.systems.map((sid) => { const inf = KL.life.info(sid); return [KL.L(KL.sys(sid)), inf.acc, inf.ref]; }), 9)}`);
    if (S.tests) {
      const key = opts.testKey || (p.systems[0] + '|' + (m.levels.find((l) => l.kind === 'typical') || m.levels[0]).id);
      const [sid, lid] = key.split('|'), rows = KL.life.testRows(m, sid, lid), t = (p.tests || {})[key] || {};
      page(T('نموذج اختبار', 'Test sheet'), `<h2>${T('نموذج اختبار', 'Test sheet')} — ${esc(KL.L(KL.sys(sid)))} · ${esc(lid)}</h2><p>${esc(KL.life.info(sid).acc)}</p>${tbl([T('الرمز', 'Tag'), T('البند', 'Item'), T('المتوقع', 'Expected'), T('المقاس', 'Measured'), T('النتيجة', 'Result')], rows.map((r) => [r.id, r.item, r.expected, (t[r.id] || {}).v || '', (t[r.id] || {}).r === 'pass' ? '✓' : (t[r.id] || {}).r === 'fail' ? '✗' : '']), 9)}
        <div style="display:flex;justify-content:space-between;margin-top:18px;font-size:11px"><span>${T('الفاحص', 'Tested by')}: ________</span><span>${T('الشاهد', 'Witness')}: ________</span><span>${T('التاريخ', 'Date')}: ________</span></div>`);
    }
    if (S.handover) page(T('التسليم', 'Handover'), `<h2>${T('مستندات التسليم', 'Handover documents')}</h2>${tbl([T('المستند', 'Document'), T('الحالة', 'Status')], KL.life.handoverDocs.map(([k, ar, en]) => [T(ar, en), (p.handover || {})[k] ? T('مستلم ✓', 'Received ✓') : T('قيد الانتظار', 'Pending')]), 9)}
      <h3>${T('قائمة الملاحظات', 'Snag list')}</h3>${(p.snags || []).length ? tbl([T('الملاحظة', 'Snag'), T('الحالة', 'Status')], p.snags.map((s) => [s.t, s.closed ? T('مغلقة', 'Closed') : T('مفتوحة', 'Open')]), 9) : `<p>${T('لا ملاحظات مسجلة.', 'No snags recorded.')}</p>`}`);
    if (S.ppm) page(T('الصيانة', 'Maintenance'), `<h2>${T('الصيانة الوقائية PPM', 'Preventive maintenance')}</h2>${tbl([T('النظام', 'System'), T('التكرار', 'Frequency'), T('المهمة', 'Task'), T('القيمة المتوقعة', 'Expected')], KL.life.ppm(m).flatMap((r) => r.tasks.map((t) => [r.name, t.freq, t.task, t.expected])), 9)}`);
    if (S.sla) page(T('الضمان', 'Warranty'), `<h2>${T('الضمان ومستوى الخدمة', 'Warranty and SLA')}</h2>${tbl([T('البند', 'Item'), T('المدة', 'Period')], KL.life.warranty(p).map((w) => [KL.L(w), `${w.v} ${w.unit}`]), 1)}
      <h3>SLA</h3>${tbl([T('المستوى', 'Priority'), T('الوصف', 'Description'), T('الاستجابة (ساعة)', 'Response (h)'), T('الحل (ساعة)', 'Resolve (h)'), T('الإتاحة', 'Availability'), T('الغرامة', 'Penalty')], KL.life.sla(p).map((s) => [s.id, KL.L(s), String(s.responseH), String(s.resolveH), s.availability + '%', s.penalty + '%']), 2)}
      <p>${T(`عقد الصيانة السنوي التقديري: ${KL.money(b.amcYear)} ريال (${KL.rule('amc', p)}% من قيمة المشروع).`, `Estimated AMC: SAR ${KL.money(b.amcYear)} (${KL.rule('amc', p)}% of contract value).`)}</p>`);
    if (S.assumptions) page(T('الفرضيات', 'Assumptions'), `<h2>${T('سجل الفرضيات', 'Assumptions register')}</h2>${tbl([T('الفرضية', 'Assumption'), T('القيمة', 'Value'), T('الوحدة', 'Unit'), T('الحالة', 'Status')], KL.life.assumptions(p).map((a) => [KL.tt(a.ar, a.key), String(a.value), a.unit, a.changed ? T('معدّلة', 'Changed') : T('افتراضية', 'Default')]), 1)}`);
    if (S.testsAll) {
      const lv = (m.levels.find((l) => l.kind === 'typical') || m.levels.find((l) => l.id === 'G') || m.levels[0]);
      for (const sid of p.systems) {
        const rows = KL.life.testRows(m, sid, lv.id).slice(0, 25); if (!rows.length) continue;
        const t = (p.tests || {})[sid + '|' + lv.id] || {};
        page(T('نماذج الاختبار', 'Test sheets'), `<h2>${T('نموذج اختبار', 'Test sheet')} — ${esc(KL.L(KL.sys(sid)))} · ${esc(KL.L(lv.name))}</h2><p><b>${T('معايير القبول:', 'Acceptance:')}</b> ${esc(KL.life.info(sid).acc)}</p>${tbl([T('الرمز', 'Tag'), T('البند', 'Item'), T('المتوقع', 'Expected'), T('المقاس', 'Measured'), T('النتيجة', 'Result')], rows.map((r) => [r.id, r.item, r.expected, (t[r.id] || {}).v || '', (t[r.id] || {}).r === 'pass' ? '✓' : (t[r.id] || {}).r === 'fail' ? '✗' : '']), 9)}<div style="display:flex;justify-content:space-between;margin-top:18px;font-size:11px"><span>${T('الفاحص', 'Tested by')}: ________</span><span>${T('الشاهد', 'Witness')}: ________</span><span>${T('التاريخ', 'Date')}: ________</span></div>`);
      }
    }
    if (S.specs) page(T('المواصفات', 'Specifications'), `<h2>${T('المواصفات الفنية المختصرة', 'Outline specifications')}</h2>${p.systems.map((sid, i) => { const s = KL.sys(sid), g = b.groups.find((x) => x.sys === sid), inf = KL.life.info(sid);
      return `<h3>${i + 1}. ${esc(KL.L(s))}</h3><p><b>${T('النطاق:', 'Scope:')}</b> ${esc(sysDesc(m, sid))}</p>${g ? `<p><b>${T('البنود الرئيسية:', 'Main items:')}</b></p><ul>${g.rows.map((r) => `<li>${esc(r.code)} — ${esc(KL.L(r))} (${KL.fmt(r.qty)} ${r.unit})</li>`).join('')}</ul>` : ''}<p><b>${T('المعايير:', 'Standards:')}</b> ${esc(s.ref)}. <b>${T('الاختبار والقبول:', 'Testing & acceptance:')}</b> ${esc(inf.acc)}. <b>${T('الضمان:', 'Warranty:')}</b> ${T('حسب بند الضمان في العقد', 'per contract warranty clause')} (${KL.life.warranty(p)[0].v} ${KL.life.warranty(p)[0].unit} DLP).</p><p><b>${T('التقديمات المطلوبة:', 'Submittals:')}</b> ${T('كتالوجات وأوراق بيانات، مخططات ورشة، حسابات، شهادات المطابقة، عينات عند الطلب.', 'catalogues and datasheets, shop drawings, calculations, compliance certificates, samples on request.')}</p>`; }).join('')}`);
    if (S.pac) page(T('شهادة', 'Certificate'), `<div style="border:2px solid #0B1220;padding:18px 22px;margin-top:6px"><h1 style="text-align:center;font-size:24px">${T('شهادة الاستلام الابتدائي', 'Provisional Acceptance Certificate')}</h1><p style="text-align:center;color:#4A5568">${T('أنظمة التيار الضعيف', 'ELV / low-current systems')} — ${esc(p.name)}</p>
      ${tbl([T('البند', 'Item'), T('القيمة', 'Value')], [[T('المشروع', 'Project'), p.name], [T('الموقع', 'Location'), p.info.location || '________'], [T('المالك', 'Owner'), p.info.owner || '________'], [T('الاستشاري', 'Consultant'), p.info.consultant || '________'], [T('المقاول', 'Contractor'), '________'], [T('رقم العقد', 'Contract no.'), '________'], [T('تاريخ الاستلام', 'Acceptance date'), '____ / ____ / ________']], 9)}
      <p>${T('نشهد بأن الأنظمة التالية تم تركيبها واختبارها وتشغيلها وفق المخططات والمواصفات المعتمدة، وتم استلامها استلامًا ابتدائيًا، وتبدأ فترة إصلاح العيوب من تاريخ هذه الشهادة لمدة', 'We certify that the systems below were installed, tested and commissioned per the approved drawings and specifications and are provisionally accepted. The defects liability period starts on the date of this certificate for')} ${KL.life.warranty(p)[0].v} ${esc(KL.life.warranty(p)[0].unit)}.</p>
      ${tbl([T('النظام', 'System'), T('الكمية', 'Quantity'), T('ملاحظات', 'Remarks')], p.systems.map((sid) => [KL.L(KL.sys(sid)), KL.fmt(KL.design.sysTotal(m, sid)), '']), 1)}
      <p>${T('الملاحظات المفتوحة', 'Open snags')}: ${(p.snags || []).filter((s) => !s.closed).length} — ${T('تُغلق خلال 30 يومًا.', 'to be closed within 30 days.')}</p>
      <div style="display:flex;justify-content:space-between;margin-top:34px;font-size:12px">${[T('المقاول', 'Contractor'), T('الاستشاري', 'Consultant'), T('المالك', 'Owner')].map((x) => `<div style="text-align:center">${x}<br><br>________________<br>${T('الاسم والتوقيع والختم', 'Name, signature, stamp')}</div>`).join('')}</div></div>`);
    if (S.qa && (p.savedQA || []).length) page(T('المحاكي', 'Simulator'), `<h2>${T('أسئلة المحاكي المحفوظة', 'Saved simulator answers')}</h2>${p.savedQA.map((s) => { try { const A = KL.qa.run(s.id, s.values || {}, { model: m, text: s.q }); A.question = s.q; return `<div style="margin-bottom:16px;page-break-inside:avoid">${U.answerHTML(A, { print: true })}</div>`; } catch (e) { return ''; } }).join('')}`);
    return `<div class="rpt ${opts.paper === 'a3' ? 'a3' : ''} ${opts.orient === 'landscape' ? 'landscape' : ''}" dir="${document.documentElement.dir}">${pages.join('')}</div>`;
  };

  const DOCS = [
    ['full', 'file', 'تقرير التصميم الشامل', 'Comprehensive design report', 'كل شيء: الغلاف، الأسس، الأنظمة، المخططات، الحسابات، الكميات، الاختبار، الصيانة', 'Everything: cover, basis, systems, plans, calculations, BOQ, testing, maintenance', DEF],
    ['memo', 'book', 'مذكرة أسس التصميم', 'Design basis memo', 'المعايير وقواعد التصميم ووصف الأنظمة وسجل الفرضيات', 'Standards, design rules, systems description, assumptions', { cover: true, basis: true, systems: true, assumptions: true }],
    ['drawings', 'map', 'حزمة المخططات', 'Drawing set', 'مخطط لكل دور مع وسيلة الإيضاح، ومخطط الرايزر', 'A plan per level with legend, plus the riser', { cover: true, plans: true, riser: true }],
    ['calcs', 'calc', 'مذكرة الحسابات', 'Calculation report', 'كل الحسابات بالمعادلة والتعويض والنتيجة', 'All calculations with formula, substitution, result', { cover: true, calcs: true, assumptions: true }],
    ['boq', 'table', 'جدول الكميات والتكلفة', 'Bill of quantities', 'BOQ كامل حسب النظام مع الكميات لكل دور والملخص المالي', 'Full BOQ by system with per-level quantities and summary', { cover: true, boq: true, boqLevels: true }],
    ['specs', 'clip', 'المواصفات الفنية المختصرة', 'Outline specifications', 'لكل نظام: النطاق والبنود والمعايير والاختبار والتقديمات', 'Per system: scope, items, standards, testing, submittals', { cover: true, specs: true }],
    ['itp', 'check', 'خطة الاختبار ونماذج الاختبار', 'ITP and test sheets', 'مراحل L1–L5 ومعايير القبول ونموذج اختبار لكل نظام', 'L1–L5 stages, acceptance criteria and a sheet per system', { cover: true, itp: true, testsAll: true }],
    ['om', 'wrench', 'دليل التشغيل والصيانة', 'O&M manual', 'الصيانة الوقائية والضمان ومستوى الخدمة والفرضيات', 'Preventive maintenance, warranty, SLA, assumptions', { cover: true, ppm: true, sla: true, assumptions: true }],
    ['handover', 'folder', 'ملف التسليم', 'Handover file', 'مستندات التسليم وقائمة الملاحظات وشهادة الاستلام', 'Handover documents, snag list and acceptance certificate', { cover: true, handover: true, pac: true }],
    ['pac', 'cert', 'شهادة الاستلام الابتدائي', 'Provisional acceptance certificate', 'صفحة واحدة جاهزة للتوقيع', 'One page ready to sign', { pac: true }],
    ['qa', 'chat', 'تقرير أسئلة المحاكي', 'Simulator answers report', 'كل الإجابات المحفوظة بمعادلاتها', 'All saved answers with their formulas', { cover: true, qa: true }]
  ];
  const presetOpts = (sec) => ({ sections: Object.assign(Object.fromEntries(SECTIONS.map(([k]) => [k, false])), sec) });
  V.docs = {
    title: () => KL.tt('مركز المستندات', 'Documents centre'),
    render(c) {
      if (!c.project) return `<div class="empty">${KL.tt('أنشئ مشروعًا أولًا.', 'Create a project first.')}</div>`;
      const T = KL.tt, p = c.project;
      return `<div class="note info">${T('اختر المستند واضغط «طباعة / PDF». كل مستند يُبنى من بيانات', 'Pick a document and press “Print / PDF”. Every document is built from')} <b>${esc(p.name)}</b> ${T('الحالية، ويمكنك تخصيص الأقسام من «التقرير والطباعة».', 'as it stands now; customise sections in “Report & print”.')}</div>
        <div class="grid g3">${DOCS.map(([id, ic, ar, en, dar, den]) => `<div class="card doc-card"><div class="row" style="gap:12px"><span class="ic">${I(ic, 22)}</span><div class="flex1"><h2 style="font-size:16px">${esc(T(ar, en))}</h2></div></div><div class="soft" style="font-size:13px;min-height:40px">${esc(T(dar, den))}</div>
          <div class="row" style="gap:6px;margin-top:auto"><button class="btn primary sm" data-print="${id}">${I('print', 14)}${T('طباعة / PDF', 'Print / PDF')}</button><button class="btn sm" data-prev="${id}">${I('eye', 14)}${T('معاينة', 'Preview')}</button></div></div>`).join('')}</div>
        <div class="card"><div class="card-head"><h2>${T('بيانات تظهر في المستندات', 'Details shown on documents')}</h2><a class="btn sm" href="${app.href('params')}">${T('تعديل', 'Edit')}</a></div><div class="grid g4">${[[T('المالك', 'Owner'), p.info.owner], [T('الموقع', 'Location'), p.info.location], [T('الاستشاري', 'Consultant'), p.info.consultant], [T('رقم المستند', 'Document no.'), p.info.number], [T('المراجعة', 'Revision'), p.rev], [T('المصمم', 'Designer'), p.info.designer]].map(([k, v]) => `<div><div class="muted" style="font-size:12px">${k}</div><div>${esc(v || '—')}</div></div>`).join('')}</div></div>`;
    },
    mount(root, c) {
      const find = (id) => DOCS.find((d) => d[0] === id);
      root.querySelectorAll('[data-print]').forEach((b) => b.onclick = () => { const d = find(b.dataset.print); V.report.print(c, presetOpts(d[6])); });
      root.querySelectorAll('[data-prev]').forEach((b) => b.onclick = () => { const d = find(b.dataset.prev); app.reportOpts.sections = Object.assign(Object.fromEntries(SECTIONS.map(([k]) => [k, false])), d[6]); app.go(app.href('report')); });
    }
  };

  V.report = {
    title: () => KL.tt('التقرير والطباعة', 'Report & print'),
    print(c, over) {
      const o = Object.assign({}, app.reportOpts, over || {});
      if (over && over.sections) o.sections = Object.assign(Object.fromEntries(SECTIONS.map(([k]) => [k, false])), over.sections);
      const root = document.getElementById('reportRoot');
      root.innerHTML = U.reportHTML(c, o);
      let st = document.getElementById('pageStyle'); if (!st) { st = document.createElement('style'); st.id = 'pageStyle'; document.head.appendChild(st); }
      st.textContent = `@page { size: ${o.paper === 'a3' ? 'A3' : 'A4'} ${o.orient}; margin: 0; }`;
      document.body.classList.add('printing');
      setTimeout(() => window.print(), 60);
    },
    render(c) {
      const o = app.reportOpts, m = c.model, T = KL.tt;
      return `<div class="split">
        <aside class="side col" style="flex:1 1 260px;max-width:320px">
          <div class="card"><h2 style="margin-bottom:10px">${T('أقسام التقرير', 'Report sections')}</h2>${SECTIONS.map(([k, ar, en]) => `<label class="list-row" style="cursor:pointer;font-size:13px"><input type="checkbox" data-sec="${k}" ${o.sections[k] ? 'checked' : ''}><span>${esc(T(ar, en))}</span></label>`).join('')}</div>
          <div class="card col"><h2>${T('الإخراج', 'Output')}</h2>
            <label class="field">${T('حجم الورق', 'Paper')}<select id="rPaper"><option value="a4" ${o.paper === 'a4' ? 'selected' : ''}>A4</option><option value="a3" ${o.paper === 'a3' ? 'selected' : ''}>A3</option></select></label>
            <label class="field">${T('الاتجاه', 'Orientation')}<select id="rOr"><option value="portrait" ${o.orient === 'portrait' ? 'selected' : ''}>${T('عمودي', 'Portrait')}</option><option value="landscape" ${o.orient === 'landscape' ? 'selected' : ''}>${T('أفقي', 'Landscape')}</option></select></label>
            <label class="field">${T('الأدوار في المخططات', 'Levels in plans')}<select id="rLv" multiple size="6">${m.levels.map((l) => `<option value="${esc(l.id)}" ${!o.levels || o.levels.includes(l.id) ? 'selected' : ''}>${esc(KL.L(l.name))}</option>`).join('')}</select></label>
            <button class="btn primary" id="rPrint">${I('print', 16)}${T('طباعة / حفظ PDF', 'Print / save PDF')}</button>
            <div class="muted" style="font-size:12px">${T('من نافذة الطباعة اختر «حفظ كـ PDF». لغة التقرير هي لغة الواجهة الحالية.', 'Choose “Save as PDF” in the print dialog. The report uses the current interface language.')}</div></div>
        </aside>
        <section class="main"><div class="preview-pane"><div id="rPrev" style="zoom:.62">${U.reportHTML(c, o)}</div></div></section></div>`;
    },
    mount(root, c) {
      const o = app.reportOpts;
      root.querySelectorAll('[data-sec]').forEach((cb) => cb.onchange = () => { o.sections[cb.dataset.sec] = cb.checked; app.refresh(); });
      root.querySelector('#rPaper').onchange = (e) => { o.paper = e.target.value; app.refresh(); };
      root.querySelector('#rOr').onchange = (e) => { o.orient = e.target.value; app.refresh(); };
      root.querySelector('#rLv').onchange = (e) => { o.levels = Array.from(e.target.selectedOptions).map((x) => x.value); app.refresh(); };
      root.querySelector('#rPrint').onclick = () => V.report.print(c);
    }
  };
})(window.KL);
