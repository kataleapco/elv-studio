/* BOQ, testing & commissioning, handover, maintenance, warranty, SLA. */
(function (KL) {
  const U = KL.ui, esc = KL.esc, I = (n, s) => U.icon(n, s), V = KL.views = KL.views || {}, app = KL.app;
  const F = (app.boqFilter = app.boqFilter || { sys: '', lvl: '', q: '' });

  V.boq = {
    title: () => KL.tt('جدول الكميات BOQ', 'Bill of quantities'),
    render(c) {
      const b = c.boq, m = c.model, T = KL.tt;
      const q = KL.qa.norm(F.q || '');
      const rowsOf = (g) => g.rows.map((r) => Object.assign({}, r, { qv: F.lvl ? Math.round((r.perLevel || {})[F.lvl] || 0) : r.qty })).filter((r) => r.qv > 0 && (!q || KL.qa.norm(r.code + ' ' + KL.L(r)).includes(q)));
      const groups = b.groups.filter((g) => !F.sys || g.sys === F.sys).map((g) => ({ g, rows: rowsOf(g) })).filter((x) => x.rows.length);
      const shown = KL.sum(groups, (x) => KL.sum(x.rows, (r) => r.qv * r.rate));
      const lvMax = Math.max(1, ...Object.values(b.levelTotals));
      return `<div class="row between"><div class="row" style="gap:8px">
          <select id="fSys" style="width:auto"><option value="">${T('كل الأنظمة', 'All systems')}</option>${b.groups.map((g) => `<option value="${esc(g.sys)}" ${F.sys === g.sys ? 'selected' : ''}>${esc(KL.L(g))}</option>`).join('')}</select>
          <select id="fLvl" style="width:auto"><option value="">${T('كل الأدوار', 'All levels')}</option>${m.levels.map((l) => `<option value="${esc(l.id)}" ${F.lvl === l.id ? 'selected' : ''}>${esc(KL.L(l.name))}</option>`).join('')}</select>
          <input type="search" id="fQ" placeholder="${T('بحث في البنود', 'Search items')}" value="${esc(F.q)}" style="width:200px"></div>
        <div class="row" style="gap:8px"><button class="btn" id="csv">${I('download', 16)}CSV</button><button class="btn" id="xls">${I('download', 16)}Excel</button><button class="btn primary" id="prB">${I('print', 16)}${T('طباعة', 'Print')}</button></div></div>
      <div class="split">
        <div class="main card flush"><div class="tbl-wrap"><table class="tbl"><tr><th>${T('البند', 'No.')}</th><th>${T('الرمز', 'Code')}</th><th>${T('الوصف', 'Description')}</th><th>${T('الوحدة', 'Unit')}</th><th class="num">${T('الكمية', 'Qty')}</th><th class="num">${T('سعر الوحدة', 'Rate')}</th><th class="num">${T('الإجمالي (ر.س)', 'Total (SAR)')}</th></tr>
          ${groups.map(({ g, rows }) => `<tr class="group"><td colspan="6"><span class="row" style="gap:8px"><i class="dot" style="background:${g.color}"></i>${esc(KL.L(g))}</span></td><td class="num">${KL.money(KL.sum(rows, (r) => r.qv * r.rate))}</td></tr>` + rows.map((r) => `<tr><td class="mono">${r.no}</td><td class="mono">${esc(r.code)}</td><td>${esc(KL.L(r))}</td><td>${esc(r.unit)}</td><td class="num">${KL.fmt(r.qv)}</td><td class="num"><input type="number" step="any" data-price="${esc(r.code)}" value="${r.rate}" style="width:90px;text-align:end"></td><td class="num">${KL.money(r.qv * r.rate)}</td></tr>`).join('')).join('')}
          <tr class="total"><td colspan="6">${F.sys || F.lvl || F.q ? T('مجموع المعروض', 'Shown subtotal') : T('المجموع', 'Subtotal')}</td><td class="num">${KL.money(shown)}</td></tr></table></div></div>
        <aside class="side col">
          <div class="card"><h2 style="margin-bottom:10px">${T('الملخص المالي', 'Commercial summary')}</h2>
            ${[[T('المجموع', 'Subtotal'), b.subtotal], [T('قطع الغيار', 'Spares') + ` ${b.pct.spares}%`, b.spares], [T('الطوارئ', 'Contingency') + ` ${b.pct.contingency}%`, b.contingency], [T('هامش الربح', 'Profit') + ` ${b.pct.profit}%`, b.profit]].concat(b.vat ? [[T('ضريبة القيمة المضافة 15%', 'VAT 15%'), b.vat]] : []).map(([k, v]) => `<div class="row between" style="padding:6px 0;border-bottom:1px solid var(--line)"><span class="soft">${k}</span><span class="mono">${KL.money(v)}</span></div>`).join('')}
            <div class="row between" style="padding:10px 0 0"><b>${T('الإجمالي', 'Total')}</b><b class="mono" style="font-size:20px;color:var(--accent-text)">${KL.money(b.total)} <small class="muted">SAR</small></b></div>
            <div class="row between muted" style="font-size:12px;margin-top:6px"><span>${T('عقد صيانة سنوي تقديري', 'Estimated AMC / year')}</span><span class="mono">${KL.money(b.amcYear)}</span></div>
            <div class="muted" style="font-size:12px;margin-top:8px">${T('الأسعار تقديرية وقابلة للتعديل مباشرة من الجدول أو من المكتبة.', 'Rates are indicative; edit them in the table or the library.')}</div></div>
          <div class="card"><h2 style="margin-bottom:10px">${T('التكلفة حسب الدور', 'Cost by level')}</h2>${m.levels.map((l) => `<div class="stack-row" style="margin-bottom:4px"><span class="lv">${esc(l.id)}</span><span class="bars" style="cursor:default"><i style="width:${((b.levelTotals[l.id] || 0) / lvMax * 100).toFixed(1)}%;background:var(--accent)"></i></span><span class="tot" style="width:64px">${KL.compact(b.levelTotals[l.id] || 0)}</span></div>`).join('')}</div>
        </aside></div>`;
    },
    mount(root, c) {
      root.querySelector('#fSys').onchange = (e) => { F.sys = e.target.value; app.refresh(); };
      root.querySelector('#fLvl').onchange = (e) => { F.lvl = e.target.value; app.refresh(); };
      root.querySelector('#fQ').onchange = (e) => { F.q = e.target.value; app.refresh(); };
      root.querySelectorAll('[data-price]').forEach((inp) => inp.onchange = () => { const pr = KL.store.prices(); pr[inp.dataset.price] = +inp.value; KL.store.savePrices(pr); U.invalidate(); U.toast(KL.tt('تم تحديث السعر في المكتبة', 'Price updated in the library')); app.refresh(); });
      const name = U.safeName(c.project.name) + '-BOQ';
      root.querySelector('#csv').onclick = () => U.download(name + '.csv', KL.boq.csv(c.boq), 'text/csv;charset=utf-8');
      root.querySelector('#xls').onclick = () => U.download(name + '.xls', KL.boq.xls(c.boq, c.model), 'application/vnd.ms-excel');
      root.querySelector('#prB').onclick = () => KL.views.report.print(c, { sections: { boq: true, boqLevels: true }, cover: false });
    }
  };

  // ---------- testing, commissioning & handover ----------
  V.tc = {
    title: () => KL.tt('الاختبار والتشغيل والتسليم', 'Testing, commissioning & handover'),
    render(c) {
      const p = c.project, m = c.model, T = KL.tt;
      const sid = app.tcSys && p.systems.includes(app.tcSys) ? app.tcSys : p.systems[0];
      const lvId = app.tcLvl && m.levels.find((l) => l.id === app.tcLvl) ? app.tcLvl : (m.levels.find((l) => l.kind === 'typical') || m.levels[0]).id;
      const inf = KL.life.info(sid), rows = KL.life.testRows(m, sid, lvId);
      const tests = (p.tests[sid + '|' + lvId] = p.tests[sid + '|' + lvId] || {});
      const passed = Object.values(tests).filter((t) => t.r === 'pass').length, failed = Object.values(tests).filter((t) => t.r === 'fail').length;
      const stages = p.stages || {};
      const ho = p.handover || {};
      return `<section class="grid" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px">${KL.life.stages.map((s) => { const v = stages[s.id] || 0; return `<button class="stage ${v > 0 && v < 100 ? 'run' : ''}" data-stage="${s.id}" title="${esc(KL.L(s.d))}"><div class="row between" style="font-size:12px"><span class="mono muted">${s.id}</span><span style="color:${v === 100 ? 'var(--ok)' : v ? 'var(--accent-text)' : 'var(--muted)'}">${v === 100 ? T('مكتمل', 'Done') : v ? v + '%' : T('لم يبدأ', 'Not started')}</span></div><div style="font-weight:600;margin:4px 0 8px">${esc(KL.L(s))}</div><div class="bar"><i style="width:${v}%;background:${v === 100 ? 'var(--ok)' : 'var(--accent)'}"></i></div></button>`; }).join('')}</section>
      <div class="muted" style="font-size:12px">${T('اضغط على المرحلة لتحديث نسبة الإنجاز (0 → 25 → 50 → 75 → 100).', 'Click a stage to advance its progress (0 → 25 → 50 → 75 → 100).')}</div>
      <div class="split">
        <div class="main col">
          <div class="card"><div class="card-head"><div class="row" style="gap:8px"><select id="tcSys" style="width:auto">${p.systems.map((s) => `<option value="${esc(s)}" ${s === sid ? 'selected' : ''}>${esc(KL.L(KL.sys(s)))}</option>`).join('')}</select><select id="tcLvl" style="width:auto">${m.levels.map((l) => `<option value="${esc(l.id)}" ${l.id === lvId ? 'selected' : ''}>${esc(KL.L(l.name))}</option>`).join('')}</select></div>
            <div class="row" style="gap:6px"><span class="chip ok">${passed} ${T('ناجح', 'pass')}</span><span class="chip danger">${failed} ${T('مرفوض', 'fail')}</span><span class="chip">${rows.length} ${T('بند', 'items')}</span><button class="btn sm" id="prT">${I('print', 14)}${T('طباعة النموذج', 'Print sheet')}</button></div></div>
            <div class="note ok" style="margin-bottom:10px"><b>${T('معايير القبول:', 'Acceptance:')}</b> ${esc(inf.acc)}</div>
            <div class="tbl-wrap"><table class="tbl"><tr><th>${T('الرمز', 'Tag')}</th><th>${T('البند', 'Item')}</th><th>${T('التصميم', 'Design')}</th><th>${T('القيمة المتوقعة', 'Expected')}</th><th>${T('المقاس', 'Measured')}</th><th>${T('النتيجة', 'Result')}</th></tr>
              ${rows.map((r) => { const t = tests[r.id] || {}; return `<tr><td class="mono">${esc(r.id)}</td><td>${esc(r.item)}</td><td class="mono">${esc(r.design)}</td><td class="mono">${esc(r.expected)}</td><td><input type="text" data-meas="${esc(r.id)}" value="${esc(t.v || '')}" style="width:110px"></td><td><div class="seg"><button data-res="${esc(r.id)}|pass" class="${t.r === 'pass' ? 'on' : ''}">✓</button><button data-res="${esc(r.id)}|fail" class="${t.r === 'fail' ? 'on' : ''}">✗</button></div></td></tr>`; }).join('') || `<tr><td colspan="6" class="empty">${T('لا أجهزة لهذا النظام في هذا الدور.', 'No devices for this system on this level.')}</td></tr>`}</table></div></div>
          <div class="card"><h2 style="margin-bottom:8px">${T('إجراء الاختبار', 'Test procedure')} — ${esc(KL.L(KL.sys(sid)))}</h2><ol style="margin:0;padding-inline-start:20px;line-height:1.9">${inf.proc.map((x) => `<li>${esc(x)}</li>`).join('')}</ol><div class="muted" style="font-size:12px;margin-top:8px">${T('المرجع:', 'Reference:')} ${esc(inf.ref)}</div></div>
        </div>
        <aside class="side col">
          <div class="card"><div class="card-head"><h2>${T('مستندات التسليم', 'Handover documents')}</h2><span class="chip ${U.handoverPct(p) >= 80 ? 'ok' : 'warn'}">${U.handoverPct(p)}%</span></div>${KL.life.handoverDocs.map(([k, ar, en]) => `<label class="list-row" style="cursor:pointer;font-size:13px"><input type="checkbox" data-ho="${k}" ${ho[k] ? 'checked' : ''}><span class="flex1">${esc(KL.tt(ar, en))}</span></label>`).join('')}</div>
          <div class="card"><div class="card-head"><h2>${T('قائمة الملاحظات Snag', 'Snag list')}</h2><span class="chip">${(p.snags || []).filter((s) => !s.closed).length} ${T('مفتوحة', 'open')}</span></div>
            <form id="snagF" class="row nowrap" style="gap:6px;margin-bottom:8px"><input type="text" name="t" placeholder="${T('أضف ملاحظة…', 'Add a snag…')}"><button class="btn sm primary" type="submit">${I('plus', 14)}</button></form>
            ${(p.snags || []).map((s, i) => `<label class="list-row" style="font-size:13px"><input type="checkbox" data-snag="${i}" ${s.closed ? 'checked' : ''}><span class="flex1" style="${s.closed ? 'text-decoration:line-through;color:var(--muted)' : ''}">${esc(s.t)}</span><button class="btn sm icon" data-snagdel="${i}" aria-label="delete">${I('x', 14)}</button></label>`).join('') || `<div class="muted" style="font-size:13px">${T('لا ملاحظات', 'No snags')}</div>`}</div>
        </aside></div>`;
    },
    mount(root, c) {
      const p = c.project;
      root.querySelector('#tcSys').onchange = (e) => { app.tcSys = e.target.value; app.refresh(); };
      root.querySelector('#tcLvl').onchange = (e) => { app.tcLvl = e.target.value; app.refresh(); };
      const key = () => (app.tcSys && p.systems.includes(app.tcSys) ? app.tcSys : p.systems[0]) + '|' + root.querySelector('#tcLvl').value;
      root.querySelectorAll('[data-meas]').forEach((inp) => inp.onchange = () => { const t = p.tests[key()] = p.tests[key()] || {}; t[inp.dataset.meas] = Object.assign(t[inp.dataset.meas] || {}, { v: inp.value }); KL.store.put(p); });
      root.querySelectorAll('[data-res]').forEach((b) => b.onclick = () => { const [id, r] = b.dataset.res.split('|'); const t = p.tests[key()] = p.tests[key()] || {}; t[id] = Object.assign(t[id] || {}, { r: t[id] && t[id].r === r ? '' : r }); KL.store.put(p); app.refresh(); });
      root.querySelectorAll('[data-stage]').forEach((b) => b.onclick = () => { p.stages = p.stages || {}; const v = p.stages[b.dataset.stage] || 0; p.stages[b.dataset.stage] = v >= 100 ? 0 : v + 25; KL.store.put(p); app.refresh(); });
      root.querySelectorAll('[data-ho]').forEach((cb) => cb.onchange = () => { p.handover = p.handover || {}; p.handover[cb.dataset.ho] = cb.checked; KL.store.put(p); app.refresh(); });
      root.querySelector('#snagF').onsubmit = (e) => { e.preventDefault(); const t = e.target.t.value.trim(); if (!t) return; p.snags = (p.snags || []).concat([{ t, closed: false, at: KL.today() }]); KL.store.put(p); app.refresh(); };
      root.querySelectorAll('[data-snag]').forEach((cb) => cb.onchange = () => { p.snags[+cb.dataset.snag].closed = cb.checked; KL.store.put(p); app.refresh(); });
      root.querySelectorAll('[data-snagdel]').forEach((b) => b.onclick = (e) => { e.preventDefault(); p.snags.splice(+b.dataset.snagdel, 1); KL.store.put(p); app.refresh(); });
      root.querySelector('#prT').onclick = () => KL.views.report.print(c, { sections: { tests: true }, cover: false, testKey: key() });
    }
  };

  // ---------- maintenance, warranty, SLA ----------
  V.om = {
    title: () => KL.tt('الصيانة والضمان ومستوى الخدمة', 'Maintenance, warranty & SLA'),
    render(c) {
      const p = c.project, m = c.model, b = c.boq, T = KL.tt;
      const ppm = KL.life.ppm(m), cal = KL.life.calendar(m), sla = KL.life.sla(p), war = KL.life.warranty(p), asm = KL.life.assumptions(p);
      const months = KL.lang === 'ar' ? ['ينا', 'فبر', 'مار', 'أبر', 'ماي', 'يون', 'يول', 'أغس', 'سبت', 'أكت', 'نوف', 'ديس'] : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const visits = KL.sum(ppm, (r) => KL.sum(r.tasks, (t) => KL.life.freq[t.fq].months.length));
      return `<section class="grid g4">
        <div class="kpi"><small>${T('زيارات الصيانة السنوية', 'Annual PPM visits')}</small><b>${visits}</b><span>${ppm.length} ${T('نظامًا', 'systems')}</span></div>
        <div class="kpi"><small>${T('عقد الصيانة السنوي التقديري', 'Estimated AMC')}</small><b>${KL.compact(b.amcYear)}</b><span>${KL.rule('amc', p)}% ${T('من قيمة المشروع', 'of contract value')}</span></div>
        <div class="kpi"><small>${T('الإتاحة المستهدفة', 'Target availability')}</small><b>${sla[0].availability}%</b><span>P1 · 24/7</span></div>
        <div class="kpi"><small>${T('فترة إصلاح العيوب', 'Defects liability')}</small><b>${war[0].v}</b><span>${esc(war[0].unit)}</span></div></section>
      <div class="card"><div class="card-head"><h2>${T('التقويم السنوي للصيانة الوقائية', 'Annual preventive maintenance calendar')}</h2><div class="row" style="gap:10px;font-size:12px">${['M', 'Q', 'S', 'A'].map((k) => `<span class="row" style="gap:5px"><i class="calendar"><span class="c ${k}" style="width:14px;height:14px;display:inline-block"></span></i>${esc(KL.L(KL.life.freq[k]))}</span>`).join('')}</div></div>
        <div class="tbl-wrap"><div class="calendar"><span></span>${months.map((x) => `<span class="muted" style="text-align:center;font-size:11px">${x}</span>`).join('')}${cal.map((r) => `<span class="row nowrap" style="gap:6px;font-size:12px">${U.sysDot(r.sys)}${esc(r.name)}</span>${r.cells.map((x) => `<span class="c ${x}">${x || '·'}</span>`).join('')}`).join('')}</div></div></div>
      <div class="card"><h2 style="margin-bottom:10px">${T('جدول الصيانة الوقائية PPM', 'PPM schedule')}</h2><div class="tbl-wrap"><table class="tbl"><tr><th>${T('النظام', 'System')}</th><th>${T('التكرار', 'Frequency')}</th><th>${T('المهمة', 'Task')}</th><th>${T('القيمة المتوقعة / حد القبول', 'Expected value / limit')}</th><th class="num">${T('الكمية', 'Qty')}</th></tr>
        ${ppm.map((r) => r.tasks.map((t, i) => `<tr>${i === 0 ? `<td rowspan="${r.tasks.length}"><span class="row nowrap" style="gap:6px">${U.sysDot(r.sys)}${esc(r.name)}</span></td>` : ''}<td><span class="chip">${esc(t.freq)}</span></td><td>${esc(t.task)}</td><td>${esc(t.expected)}</td>${i === 0 ? `<td class="num" rowspan="${r.tasks.length}">${KL.fmt(KL.design.sysTotal(m, r.sys))}</td>` : ''}</tr>`).join('')).join('')}</table></div></div>
      <div class="grid g2">
        <div class="card"><h2 style="margin-bottom:10px">${T('مستوى الخدمة SLA', 'Service level agreement')}</h2><div class="tbl-wrap"><table class="tbl"><tr><th>${T('المستوى', 'Priority')}</th><th>${T('الوصف', 'Description')}</th><th class="num">${T('الاستجابة', 'Response')}</th><th class="num">${T('الحل', 'Resolve')}</th><th class="num">${T('الإتاحة', 'Avail.')}</th><th class="num">${T('غرامة', 'Penalty')}</th></tr>
          ${sla.map((s, i) => `<tr><td class="mono">${s.id}</td><td>${esc(KL.L(s))}</td><td class="num"><input type="number" step="any" data-sla="${i}|responseH" value="${s.responseH}" style="width:64px"> h</td><td class="num"><input type="number" step="any" data-sla="${i}|resolveH" value="${s.resolveH}" style="width:64px"> h</td><td class="num">${s.availability}%</td><td class="num">${s.penalty}%</td></tr>`).join('')}</table></div>
          <div class="muted" style="font-size:12px;margin-top:8px">${T('التصعيد:', 'Escalation:')} ${esc(sla[0].escalation)} · ${T('ساعات الخدمة:', 'Hours:')} ${esc(sla[0].hours)}</div></div>
        <div class="card"><h2 style="margin-bottom:10px">${T('الضمان (قابل للتعديل)', 'Warranty (editable)')}</h2>${war.map((w) => `<div class="row between" style="padding:6px 0;border-bottom:1px solid var(--line)"><span class="soft">${esc(KL.L(w))}</span><span><input type="number" data-war="${w.k}" value="${w.v}" style="width:72px;text-align:end"> ${esc(w.unit)}</span></div>`).join('')}
          <div class="muted" style="font-size:12px;margin-top:10px">${T('يشمل الضمان عيوب المواد والتركيب، ولا يشمل سوء الاستخدام أو التعديل من غير المعتمدين أو الكوارث.', 'Covers material and workmanship defects; excludes misuse, unauthorised modification and force majeure.')}</div></div>
      </div>
      <div class="card"><div class="card-head"><h2>${T('سجل الفرضيات والقيم المتوقعة', 'Assumptions register')}</h2><a href="${app.href('params')}" style="font-size:13px">${T('تعديل قواعد المشروع', 'Edit project rules')}</a></div><div class="tbl-wrap"><table class="tbl"><tr><th>${T('الفرضية', 'Assumption')}</th><th class="num">${T('القيمة', 'Value')}</th><th>${T('الوحدة', 'Unit')}</th><th>${T('الحالة', 'Status')}</th></tr>
        ${asm.map((a) => `<tr><td>${esc(KL.tt(a.ar, a.key))}</td><td class="num">${esc(a.value)}</td><td class="mono" style="font-size:12px">${esc(a.unit)}</td><td>${a.changed ? `<span class="chip warn">${T('معدّلة', 'Changed')}</span>` : `<span class="chip">${T('افتراضية', 'Default')}</span>`}</td></tr>`).join('')}</table></div></div>`;
    },
    mount(root, c) {
      const p = c.project;
      root.querySelectorAll('[data-sla]').forEach((inp) => inp.onchange = () => { const [i, k] = inp.dataset.sla.split('|'); p.sla = JSON.parse(JSON.stringify(KL.life.sla(p))); p.sla[+i][k] = +inp.value; KL.store.put(p); U.toast(KL.tt('تم الحفظ', 'Saved')); });
      root.querySelectorAll('[data-war]').forEach((inp) => inp.onchange = () => { p.warranty = p.warranty || {}; p.warranty[inp.dataset.war] = +inp.value; KL.store.put(p); app.refresh(); });
    }
  };
})(window.KL);
