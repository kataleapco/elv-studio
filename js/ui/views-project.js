/* Project views: dashboard, inputs & systems, calculations. */
(function (KL) {
  const U = KL.ui, esc = KL.esc, I = (n, s) => U.icon(n, s), V = KL.views = KL.views || {}, app = KL.app;

  U.formula = (steps) => `<div class="formula">${steps.map((s, i) => `<span class="lbl">${i + 1}) ${esc(KL.L(s))}</span><div class="eq">${esc(s.f)}</div><div>&nbsp;&nbsp;${esc(s.s)} = <span class="res">${esc(s.r)}</span></div>`).join('')}</div>`;
  const handoverPct = (p) => { const docs = KL.life.handoverDocs.length, done = Object.values(p.handover || {}).filter(Boolean).length; return Math.round(done / docs * 100); };
  U.handoverPct = handoverPct;

  V.dash = {
    title: (c) => esc(c.project.name),
    render(c) {
      const m = c.model, b = c.boq, p = c.project;
      const st = U.stack(m, p.systems, (id) => app.href('plans', id));
      const sysRows = b.groups.filter((g) => g.sys !== 'General').sort((a, z) => z.subtotal - a.subtotal);
      const maxSub = Math.max(1, ...sysRows.map((g) => g.subtotal));
      const pick = (id) => m.calcs.find((x) => x.id === id);
      const highlights = ['storage', 'battery', 'ups', 'poe', 'dc', 'cable'].map(pick).filter(Boolean).slice(0, 4);
      const ho = handoverPct(p);
      const qs = [KL.tt('كم مساحة تخزين الكاميرات للمشروع؟', 'How much CCTV storage does the project need?'), KL.tt('ماذا لو زدنا 3 أدوار؟', 'What if we add 3 floors?'), KL.tt('كم نقطة بيانات في الدور الأرضي؟', 'How many data outlets on the ground floor?'), KL.tt('كم بطارية لوحة الحريق؟', 'Fire panel battery size?'), KL.tt('ملخص المشروع', 'Project summary')];
      return `<section class="row between top">
        <div class="proj-hero"><div class="proj-thumb">${U.visual(p.tpl)}</div><div><div class="crumb">${esc(KL.L(m.tpl))}${p.info.location ? ' · ' + esc(p.info.location) : ''}</div><div class="row" style="gap:6px;margin-top:6px">${U.levelChips(m)}</div></div></div>
        <div class="row" style="gap:8px"><a class="btn" href="${app.href('params')}">${I('sliders')}${KL.tt('تعديل البيانات', 'Edit inputs')}</a><a class="btn" href="${app.href('sim')}">${I('chat')}${KL.tt('اسأل المحاكي', 'Ask the simulator')}</a><a class="btn primary" href="${app.href('report')}">${I('print')}${KL.tt('طباعة المشروع', 'Print project')}</a></div>
      </section>
      <section class="grid g4">
        <div class="kpi"><small>${KL.tt('إجمالي الأجهزة', 'Total devices')}</small><b>${KL.fmt(m.devicesTotal)}</b><span>${KL.tt('في', 'across')} ${m.levels.length} ${KL.tt('مستوى', 'levels')}</span></div>
        <div class="kpi"><small>${KL.tt('الروابط النحاسية المعتمدة', 'Certified copper links')}</small><b>${KL.fmt(m.kpi.outlets)}</b><span>Cat6A · ${KL.sum(m.levels, (l) => (l.trs || []).length)} ${KL.tt('غرفة اتصالات', 'telecom rooms')}</span></div>
        <div class="kpi"><small>${KL.tt('التكلفة التقديرية', 'Estimated cost')}</small><b>${KL.compact(b.total)}</b><span>${KL.tt('ريال · شامل الطوارئ والربح', 'SAR · incl. contingency & margin')}</span></div>
        <div class="kpi"><small>${KL.tt('جاهزية التسليم', 'Handover readiness')}</small><b style="color:${ho >= 80 ? 'var(--ok)' : 'var(--warn)'}">${ho}%</b><span>${(p.snags || []).filter((s) => !s.closed).length} ${KL.tt('ملاحظة مفتوحة', 'open snags')}</span></div>
      </section>
      <section class="split">
        <div class="card main"><div class="card-head"><h2>${KL.tt('مقطع المبنى — الأجهزة في كل دور', 'Building section — devices per level')}</h2><div class="row" style="gap:12px">${st.legend}</div></div><div class="col" style="gap:5px">${st.body}</div><div class="muted" style="font-size:12px;margin-top:8px">${KL.tt('اضغط أي دور لفتح مخططه.', 'Click any level to open its plan.')}</div></div>
        <div class="side col">
          <div class="card"><div class="card-head"><h2>${KL.tt('الأنظمة حسب التكلفة', 'Systems by cost')}</h2><a href="${app.href('boq')}" style="font-size:13px">BOQ</a></div>
            ${sysRows.slice(0, 9).map((g) => `<div class="list-row"><i class="dot" style="background:${g.color}"></i><div class="flex1"><div style="font-size:13px">${esc(KL.L(g))}</div><div class="bar" style="margin-top:5px"><i style="width:${(g.subtotal / maxSub * 100).toFixed(1)}%;background:${g.color}"></i></div></div><span class="mono" style="font-size:12px;color:var(--soft)">${KL.compact(g.subtotal)}</span></div>`).join('')}</div>
          <div class="card"><h2 style="margin-bottom:10px">${KL.tt('تنبيهات التصميم', 'Design alerts')}</h2><div class="col" style="gap:8px">${m.alerts.map((a) => `<div class="note ${a.sev === 'ok' ? 'ok' : a.sev}">${esc(KL.L(a))}</div>`).join('')}</div></div>
        </div>
      </section>
      <section class="grid g4">${highlights.map((h) => `<a class="card" href="${app.href('calcs')}#${h.id}" style="text-decoration:none;color:var(--text)"><div class="row between"><span class="muted" style="font-size:12px">${esc(KL.L(KL.sys(h.sys)))}</span>${U.sysDot(h.sys)}</div><div style="font-weight:600;margin:4px 0">${esc(KL.L(h))}</div><div class="mono" style="font-size:22px;color:var(--accent-text)">${esc(h.main)}</div></a>`).join('')}</section>
      <section class="card"><div class="card-head"><h2>${KL.tt('أسئلة سريعة عن هذا المشروع', 'Quick questions about this project')}</h2></div><div class="row" style="gap:8px">${qs.map((q) => `<button class="q-chip" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div></section>`;
    },
    mount(root) { root.querySelectorAll('[data-q]').forEach((b) => (b.onclick = () => { app.pendingQ = b.dataset.q; app.go(app.href('sim')); })); }
  };

  // ---------- inputs & systems ----------
  const RULE_KEYS = ['deskM2', 'officeOutlets', 'guestOutlets', 'areaAP', 'usersAP', 'corridorM', 'parkingCameraM2', 'fireSpacing', 'voiceAngle', 'tapW', 'controllerDoors', 'linkMax', 'reserve', 'spares', 'contingency', 'profit', 'amc'];
  V.params = {
    title: () => KL.tt('البيانات والأنظمة', 'Inputs & systems'),
    render(c) {
      const p = c.project, tpl = c.model.tpl, defs = KL.design.paramDefs(tpl), m = c.model;
      const field = (d) => { const v = p.params[d.key] ?? d.value; return `<div class="col" style="gap:4px"><div class="row between"><label for="pp_${d.key}" style="font-size:13px;color:var(--soft)">${esc(KL.tt(d.ar, d.en))}</label><span class="mono" style="font-size:12px" id="pv_${d.key}">${KL.fmt(v, 2)} ${esc(d.unit)}</span></div>
        <div class="row nowrap" style="gap:10px"><input type="range" id="pp_${d.key}" data-k="${d.key}" min="${d.min}" max="${Math.max(d.max > 2000 ? Math.min(d.max, Math.max(v * 3, 100)) : d.max, v)}" step="${d.step}" value="${v}"><input type="number" data-k="${d.key}" data-num="1" value="${v}" min="${d.min}" max="${d.max}" step="${d.step}" style="width:96px" aria-label="${esc(KL.tt(d.ar, d.en))}"></div></div>`; };
      const groups = { on: p.systems, off: KL.data.systems.map((s) => s.id).filter((s) => !p.systems.includes(s)) };
      const sysRow = (sid) => `<label class="list-row" style="cursor:pointer"><span class="switch"><input type="checkbox" data-sys="${esc(sid)}" ${p.systems.includes(sid) ? 'checked' : ''}><span></span></span>${U.sysDot(sid)}<span class="flex1" style="font-size:13px">${esc(KL.L(KL.sys(sid)))}</span><span class="mono muted" style="font-size:12px">${KL.fmt(KL.design.sysTotal(m, sid)) || ''}</span></label>`;
      const delta = app.lastDelta && app.lastDelta.pid === p.id ? app.lastDelta : null;
      return `<div class="split">
        <div class="main col">
          <div class="card"><div class="card-head"><h2>${KL.tt('بيانات المبنى', 'Building inputs')} — ${esc(KL.L(tpl))}</h2><div class="row" style="gap:6px"><button class="btn sm" id="undo" ${(p.history || []).length ? '' : 'disabled'}>${I('undo', 16)}${KL.tt('تراجع', 'Undo')}</button><button class="btn sm" id="reset">${KL.tt('استعادة الافتراضي', 'Reset defaults')}</button></div></div>
            <div class="grid g2" style="gap:16px 24px">${defs.map(field).join('')}</div>
            <div class="muted" style="font-size:12px;margin-top:12px">${KL.tt('كل تغيير يعيد توليد الأدوار والفراغات والأجهزة والمخططات والكميات والحسابات فورًا.', 'Every change regenerates levels, spaces, devices, plans, quantities and calculations immediately.')}</div></div>
          <div class="card"><div class="card-head"><h2>${KL.tt('بيانات المشروع', 'Project information')}</h2></div><div class="grid g3">
            ${[['name', 'اسم المشروع', 'Project name', p.name], ['location', 'الموقع', 'Location', p.info.location], ['owner', 'المالك', 'Owner', p.info.owner], ['consultant', 'الاستشاري', 'Consultant', p.info.consultant], ['number', 'رقم المستند', 'Document no.', p.info.number], ['designer', 'المصمم', 'Designer', p.info.designer], ['rev', 'المراجعة', 'Revision', p.rev]].map(([k, ar, en, v]) => `<label class="field">${KL.tt(ar, en)}<input type="text" data-info="${k}" value="${esc(v || '')}"></label>`).join('')}
            <label class="field">${KL.tt('ضريبة القيمة المضافة في BOQ', 'VAT in BOQ')}<select data-info="vat"><option value="0" ${p.vat ? '' : 'selected'}>${KL.tt('بدون', 'Excluded')}</option><option value="1" ${p.vat ? 'selected' : ''}>15%</option></select></label></div></div>
          <div class="card"><div class="card-head"><h2>${KL.tt('قواعد التصميم لهذا المشروع', 'Design rules for this project')}</h2><span class="muted" style="font-size:12px">${KL.tt('اترك الحقل فارغًا لاستخدام القيمة العامة', 'Leave blank to use the global value')}</span></div>
            <div class="grid g3">${RULE_KEYS.map((k) => { const r = KL.data.rules[k]; return `<label class="field">${esc(KL.tt(r.ar, k))} <span class="muted mono" style="font-size:11px">${esc(r.unit)}</span><input type="number" step="any" data-rule="${k}" placeholder="${KL.rule(k)}" value="${p.rules && p.rules[k] !== undefined ? p.rules[k] : ''}"></label>`; }).join('')}</div></div>
        </div>
        <div class="side col">
          ${delta ? `<div class="card" style="border-color:var(--accent)"><div class="card-head"><h2>${KL.tt('أثر آخر تعديل', 'Impact of last change')}</h2><span class="chip accent">${esc(delta.label)}</span></div>
            <div class="row" style="gap:16px;margin-bottom:8px"><div><small class="muted">${KL.tt('التكلفة', 'Cost')}</small><div class="mono ${delta.cost > 0 ? 'delta-up' : 'delta-down'}" style="font-size:18px">${delta.cost >= 0 ? '+' : ''}${KL.compact(delta.cost)}</div></div><div><small class="muted">${KL.tt('الأجهزة', 'Devices')}</small><div class="mono" style="font-size:18px">${delta.devices >= 0 ? '+' : ''}${KL.fmt(delta.devices)}</div></div></div>
            <div class="tbl-wrap"><table class="tbl"><tr><th>${KL.tt('البند', 'Item')}</th><th class="num">${KL.tt('من', 'From')}</th><th class="num">${KL.tt('إلى', 'To')}</th></tr>${delta.rows.slice(0, 8).map((d) => `<tr><td>${esc(KL.L(KL.data.catalog[d.code] || { ar: d.code }))}</td><td class="num">${KL.fmt(d.from)}</td><td class="num ${d.d > 0 ? 'delta-up' : 'delta-down'}">${KL.fmt(d.to)}</td></tr>`).join('')}</table></div></div>` : ''}
          <div class="card"><div class="card-head"><h2>${KL.tt('الأنظمة المفعّلة', 'Enabled systems')}</h2><span class="chip accent">${p.systems.length} / ${KL.data.systems.length}</span></div>${groups.on.map(sysRow).join('')}<div class="nav-sep" style="padding-inline:0">${KL.tt('أنظمة إضافية متاحة', 'Other available systems')}</div>${groups.off.map(sysRow).join('')}</div>
        </div></div>`;
    },
    mount(root, c) {
      const p = c.project;
      const commit = (label, fn) => {
        const before = KL.ui.model(p), bBefore = KL.ui.boq(p);
        p.history = (p.history || []).concat([{ params: Object.assign({}, p.params), systems: p.systems.slice(), rules: Object.assign({}, p.rules) }]).slice(-30);
        fn();
        app.saveProject(p);
        const after = KL.ui.model(p), bAfter = KL.ui.boq(p);
        app.lastDelta = { pid: p.id, label, cost: bAfter.total - bBefore.total, devices: after.devicesTotal - before.devicesTotal, rows: KL.boq.delta(before, after) };
        app.refresh();
      };
      const defs = Object.fromEntries(KL.design.paramDefs(c.model.tpl).map((d) => [d.key, d]));
      root.querySelectorAll('input[data-k]').forEach((inp) => {
        const k = inp.dataset.k;
        inp.addEventListener('input', () => { const lab = root.querySelector('#pv_' + k); if (lab) lab.textContent = KL.fmt(+inp.value, 2) + ' ' + defs[k].unit; });
        inp.addEventListener('change', () => { const v = KL.clamp(+inp.value, defs[k].min, defs[k].max); if (!Number.isFinite(v)) return; commit(`${KL.tt(defs[k].ar, defs[k].en)}: ${KL.fmt(p.params[k] ?? defs[k].value, 2)} → ${KL.fmt(v, 2)}`, () => { p.params[k] = v; }); });
      });
      root.querySelectorAll('input[data-sys]').forEach((inp) => inp.addEventListener('change', () => {
        const sid = inp.dataset.sys;
        commit(`${KL.L(KL.sys(sid))} ${inp.checked ? '+' : '−'}`, () => { p.systems = inp.checked ? p.systems.concat([sid]) : p.systems.filter((s) => s !== sid); });
      }));
      root.querySelectorAll('[data-info]').forEach((inp) => inp.addEventListener('change', () => {
        const k = inp.dataset.info;
        if (k === 'name') p.name = inp.value; else if (k === 'rev') p.rev = inp.value; else if (k === 'vat') p.vat = inp.value === '1'; else p.info[k] = inp.value;
        app.saveProject(p); U.toast(KL.tt('تم الحفظ', 'Saved')); if (k === 'name' || k === 'vat') app.refresh();
      }));
      root.querySelectorAll('[data-rule]').forEach((inp) => inp.addEventListener('change', () => {
        const k = inp.dataset.rule;
        commit(`${KL.data.rules[k].ar}`, () => { p.rules = p.rules || {}; if (inp.value === '') delete p.rules[k]; else p.rules[k] = +inp.value; });
      }));
      root.querySelector('#undo').onclick = () => { const h = (p.history || []).pop(); if (!h) return; p.params = h.params; p.systems = h.systems; p.rules = h.rules; app.lastDelta = null; app.saveProject(p); app.refresh(); };
      root.querySelector('#reset').onclick = () => commit(KL.tt('استعادة الافتراضي', 'Reset'), () => { p.params = KL.design.defaults(c.model.tpl); p.systems = c.model.tpl.systems.slice(); p.rules = {}; });
    }
  };

  // ---------- calculations ----------
  V.calcs = {
    title: () => KL.tt('الحسابات الهندسية', 'Engineering calculations'),
    render(c) {
      const m = c.model;
      return `<div class="row between"><span class="muted">${KL.tt('كل حساب مع المعادلة والتعويض والنتيجة. القيم من بيانات المشروع وقواعد التصميم.', 'Each calculation shows formula, substitution and result, using project data and design rules.')}</span><div class="row" style="gap:8px"><button class="btn" id="cpAll">${I('copy', 16)}${KL.tt('نسخ الكل', 'Copy all')}</button><a class="btn primary" href="${app.href('report')}">${I('print', 16)}${KL.tt('طباعة', 'Print')}</a></div></div>
      <div class="grid g2">${m.calcs.map((x) => `<div class="card" id="${x.id}"><div class="card-head"><div><div class="row" style="gap:6px">${U.sysDot(x.sys)}<span class="muted" style="font-size:12px">${esc(KL.L(KL.sys(x.sys)))}</span></div><h2 style="margin-top:2px">${esc(KL.L(x))}</h2></div><span class="mono" style="font-size:20px;color:var(--accent-text)">${esc(x.main)}</span></div>${U.formula(x.steps)}</div>`).join('')}</div>`;
    },
    mount(root, c) {
      root.querySelector('#cpAll').onclick = () => U.copy(c.model.calcs.map((x) => `${KL.L(x)} = ${x.main}\n` + x.steps.map((s, i) => `  ${i + 1}) ${KL.L(s)}: ${s.f} ${s.s} = ${s.r}`).join('\n')).join('\n\n'));
      if (location.hash.includes('#', 1)) { /* anchor handled by browser */ }
    }
  };
})(window.KL);
