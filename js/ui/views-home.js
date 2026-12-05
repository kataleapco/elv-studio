/* Entry page (template gallery) and project list. */
(function (KL) {
  const U = KL.ui, esc = KL.esc, I = (n, s) => U.icon(n, s), V = KL.views = KL.views || {}, app = KL.app;
  const tileParams = (tpl) => {
    const d = KL.design.defaults(tpl), T = KL.tt;
    const lv = [d.basements ? 'B' + d.basements : '', 'G', d.typicalFloors ? '+' + d.typicalFloors : ''].filter(Boolean).join('');
    const map = { hotel: [[T('الأدوار', 'Levels'), lv], [T('الغرف', 'Keys'), d.keys], [T('الدور المتكرر', 'Typical floor'), d.typicalArea + ' m²'], [T('الأنظمة', 'Systems'), tpl.systems.length]],
      data: [[T('الرفوف', 'Racks'), d.racks + ' × ' + d.rackKW + ' kW'], ['PUE', d.pue], [T('السور', 'Perimeter'), d.perimeterM + ' m'], [T('الأنظمة', 'Systems'), tpl.systems.length]],
      villa: [[T('الأدوار', 'Levels'), 'G+1+R'], [T('غرف النوم', 'Bedrooms'), d.bedrooms], [T('الأرض', 'Plot'), tpl.siteM2 + ' m²'], [T('الأنظمة', 'Systems'), tpl.systems.length]],
      compound: [[T('الفلل', 'Villas'), d.villas], [T('السور', 'Perimeter'), d.perimeterM + ' m'], [T('الأرض', 'Site'), KL.fmt(tpl.siteM2) + ' m²'], [T('الأنظمة', 'Systems'), tpl.systems.length]],
      hospital: [[T('الأسرّة', 'Beds'), d.beds], [T('الأدوار', 'Levels'), lv], [T('الدور المتكرر', 'Typical floor'), d.typicalArea + ' m²'], [T('الأنظمة', 'Systems'), tpl.systems.length]] };
    return map[tpl.id] || [[T('الأدوار', 'Levels'), lv], [T('الدور المتكرر', 'Typical floor'), (d.typicalArea || d.groundArea) + ' m²'], [T('الأرضي', 'Ground'), d.groundArea + ' m²'], [T('الأنظمة', 'Systems'), tpl.systems.length]];
  };
  const shortLine = (tpl) => tileParams(tpl).slice(0, 2).map((x) => x[1]).join(' · ');

  V.home = {
    title: () => `KataLeap <span style="color:var(--gold)">ELV Studio</span>`,
    render() {
      const pick = app.homePick || 'hotel', tpl = KL.tpl(pick);
      if (!KL.qa.intents) KL.qa.build();
      const recent = KL.store.projects().slice(0, 6);
      return `<section class="home-hero">
          <div style="flex:1 1 380px;display:flex;flex-direction:column;justify-content:center;gap:16px">
            <div class="hero-pill">${KL.tt('مساعد ذكي للاستشاري · نماذج جاهزة · حسابات بمعادلاتها · مستندات بضغطة', 'Smart assistant for consultants · ready templates · worked calculations · one-click documents')}</div>
            <h1>KataLeap<br><span>ELV Studio</span></h1>
            <p class="lead">${KL.tt('اختر نوع المبنى فيُحمَّل مشروع كامل بقيم افتراضية: الأدوار والفراغات والأنظمة والمخططات وجدول الكميات والاختبار والصيانة. عدّل ما تريد ويُعاد التصميم تلقائيًا، واسأل المساعد عن أي حساب.', 'Pick a building type to load a complete project with defaults: levels, spaces, systems, plans, BOQ, testing and maintenance. Change anything and the design regenerates; ask the assistant about any calculation.')}</p>
            <div class="row" style="gap:10px"><button class="btn gold" style="min-height:50px;padding:0 22px;font-size:15.5px" data-new="${pick}">${KL.tt('ابدأ بنموذج', 'Start with')} ${esc(KL.L(tpl))}</button>${app.current ? `<a class="btn" style="min-height:50px" href="${app.href('dash')}">${I('folder', 16)}${KL.tt('متابعة', 'Continue')}: ${esc(app.current.name)}</a>` : ''}<button class="btn soft" style="min-height:50px" id="hAsk">${I('spark', 16)}${KL.tt('اسأل المساعد', 'Ask the assistant')}</button></div>
            <div class="grid" style="grid-template-columns:repeat(4,minmax(0,1fr));max-width:560px;margin-top:4px">
              <div class="stat"><b style="color:var(--gold)">${KL.data.templates.length}</b><span>${KL.tt('نموذج مبنى', 'templates')}</span></div>
              <div class="stat"><b style="color:var(--accent-text)">${KL.data.systems.length}</b><span>${KL.tt('نظام ELV', 'ELV systems')}</span></div>
              <div class="stat"><b style="color:#F28B6B">${KL.fmt(KL.qa.intents.length)}</b><span>${KL.tt('سؤال ونوع حساب', 'question types')}</span></div>
              <div class="stat"><b style="color:#B79CFF">${KL.fmt(KL.sum(KL.qa.intents, (i) => i.forms.length))}</b><span>${KL.tt('صيغة تدريب', 'training phrases')}</span></div>
            </div>
          </div>
          <div class="hero-card">
            <div class="hero-img">${U.visual(pick, { credit: true })}<span class="tag">${KL.tt('النموذج المختار', 'Selected template')}</span></div>
            <div style="padding:16px 20px;display:flex;flex-direction:column;gap:12px">
              <div class="row between"><h2 style="font-size:22px">${esc(KL.L(tpl))}</h2><span class="muted">${esc(KL.L(tpl, 'blurb'))}</span></div>
              <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px">${tileParams(tpl).map(([k, v]) => `<div class="param-tile"><small>${esc(k)}</small><b>${esc(v)}</b></div>`).join('')}</div>
              <div class="muted" style="font-size:13px">${KL.tt('كل القيم افتراضية وقابلة للتعديل بعد الإنشاء.', 'All values are editable defaults.')}</div>
            </div>
          </div>
        </section>
        <section style="padding-top:18px"><div class="row between" style="margin-bottom:14px"><h2 class="home-section-title">${KL.tt('اختر نوع المشروع', 'Choose a project type')}</h2><span class="muted">${KL.tt('اضغط للمعاينة · مرتين للبدء', 'Click to preview · double-click to start')}</span></div>
          <div class="tpl-grid">${KL.data.templates.map((t) => `<button class="tpl-card ${t.id === pick ? 'on' : ''}" data-pick="${t.id}" aria-pressed="${t.id === pick}"><div class="img">${U.visual(t.id)}</div><div class="t"><b>${esc(KL.L(t))}</b><small>${esc(shortLine(t))}</small></div></button>`).join('')}</div></section>
        ${recent.length ? `<section style="padding-top:18px"><div class="row between" style="margin-bottom:12px"><h2 class="home-section-title">${KL.tt('مشاريعك الأخيرة', 'Your recent projects')}</h2><a href="#/projects">${KL.tt('كل المشاريع', 'All projects')}</a></div>
          <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:14px">${recent.map((p) => `<a class="recent" href="#/p/${encodeURIComponent(p.id)}/dash"><span class="th">${U.visual(p.tpl)}</span><span class="flex1"><b style="display:block">${esc(p.name)}</b><small class="muted">${esc(KL.L(KL.tpl(p.tpl)))} · Rev ${esc(p.rev)} · ${esc((p.updatedAt || '').slice(0, 10))}</small></span></a>`).join('')}</div></section>` : ''}
        <footer class="muted" style="font-size:12px;border-top:1px solid var(--line);margin-top:14px;padding-top:14px;line-height:1.8"><b class="soft">Powered by KataLeap</b> · ${app.rights()}<br>${KL.tt('يعمل دون إنترنت والبيانات محفوظة في متصفحك. صور المباني من ويكيميديا كومنز برخص المشاع الإبداعي (المؤلف والرخصة على كل صورة)، وبقية المشاهد رسوم توضيحية.', 'Works offline; data stays in your browser. Building photos from Wikimedia Commons under Creative Commons licences (author and licence on each photo); other scenes are illustrations.')}</footer>`;
    },
    mount(root) {
      root.querySelectorAll('[data-pick]').forEach((b) => {
        b.onclick = () => { app.homePick = b.dataset.pick; app.refresh(); };
        b.ondblclick = () => V.home.newProject(b.dataset.pick);
      });
      root.querySelectorAll('[data-new]').forEach((b) => (b.onclick = () => V.home.newProject(b.dataset.new)));
      const ha = root.querySelector('#hAsk'); if (ha) ha.onclick = () => app.quickAsk();
    },
    newProject(tplId) {
      const tpl = KL.tpl(tplId);
      U.modal(`<h2 style="margin-bottom:4px">${KL.tt('مشروع جديد', 'New project')} — ${esc(KL.L(tpl))}</h2><p class="muted" style="margin:0 0 14px">${KL.tt('يُنشأ المشروع ببيانات النموذج الكاملة، ويمكنك تعديل كل شيء لاحقًا.', 'The project is created with the full template data; you can edit everything later.')}</p>
        <div class="grid g2"><label class="field">${KL.tt('اسم المشروع', 'Project name')}<input type="text" id="npName" value="${esc(KL.L(tpl))}"></label><label class="field">${KL.tt('الموقع', 'Location')}<input type="text" id="npLoc" placeholder="${KL.tt('الرياض', 'Riyadh')}"></label>
        <label class="field">${KL.tt('المالك', 'Owner')}<input type="text" id="npOwner"></label><label class="field">${KL.tt('الاستشاري', 'Consultant')}<input type="text" id="npCons"></label></div>
        <div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn" data-close>${KL.tt('إلغاء', 'Cancel')}</button><button class="btn primary" id="npGo">${KL.tt('إنشاء وفتح', 'Create and open')}</button></div>`, (m, close) => {
        m.querySelector('[data-close]').onclick = close;
        const go = () => { const p = app.createProject(tplId, m.querySelector('#npName').value.trim() || KL.L(tpl)); p.info.location = m.querySelector('#npLoc').value; p.info.owner = m.querySelector('#npOwner').value; p.info.consultant = m.querySelector('#npCons').value; KL.store.put(p); close(); app.go(`#/p/${encodeURIComponent(p.id)}/dash`); };
        m.querySelector('#npGo').onclick = go;
        m.querySelector('#npName').addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
        setTimeout(() => m.querySelector('#npName').select(), 30);
      });
    }
  };

  V.projects = {
    title: () => KL.tt('مشاريعي', 'My projects'),
    render() {
      const list = KL.store.projects();
      return `<div class="row between"><div class="row"><a class="btn primary" href="#/">${I('plus')}${KL.tt('مشروع جديد من نموذج', 'New project from template')}</a><button class="btn" id="imp">${I('upload')}${KL.tt('استيراد JSON', 'Import JSON')}</button><button class="btn" id="bak">${I('download')}${KL.tt('نسخة احتياطية لكل المشاريع', 'Back up all projects')}</button></div><span class="muted">${list.length} ${KL.tt('مشروع', 'projects')}</span></div>
      <div class="grid g3">${list.map((p) => { const t = KL.tpl(p.tpl); return `<div class="card flush"><a href="#/p/${encodeURIComponent(p.id)}/dash" style="display:block;height:150px;overflow:hidden;background:var(--panel2)">${U.visual(p.tpl)}</a>
        <div style="padding:14px 16px" class="col"><div><a href="#/p/${encodeURIComponent(p.id)}/dash" style="font-size:16px;font-weight:600;color:var(--text)">${esc(p.name)}</a><div class="muted" style="font-size:12.5px">${esc(KL.L(t))} · Rev ${esc(p.rev)} · ${esc((p.updatedAt || p.createdAt || '').slice(0, 10))}</div></div>
        <div class="row" style="gap:6px"><a class="btn sm primary" href="#/p/${encodeURIComponent(p.id)}/dash">${KL.tt('فتح', 'Open')}</a><button class="btn sm" data-dup="${esc(p.id)}">${KL.tt('نسخ', 'Duplicate')}</button><button class="btn sm" data-exp="${esc(p.id)}">${KL.tt('تصدير', 'Export')}</button><button class="btn sm danger" data-del="${esc(p.id)}">${KL.tt('حذف', 'Delete')}</button></div></div></div>`; }).join('') || `<div class="empty">${KL.tt('لا توجد مشاريع بعد.', 'No projects yet.')}</div>`}</div>`;
    },
    mount(root) {
      root.querySelector('#imp').onclick = () => app.importFile(() => app.refresh());
      root.querySelector('#bak').onclick = () => U.download('KataLeap-ELV-backup-' + KL.today() + '.json', JSON.stringify({ format: 'kataleap-elv', version: KL.version, projects: KL.store.projects() }, null, 2), 'application/json');
      root.querySelectorAll('[data-dup]').forEach((b) => (b.onclick = () => { const p = JSON.parse(JSON.stringify(KL.store.get(b.dataset.dup))); p.id = KL.uid(); p.name += KL.tt(' (نسخة)', ' (copy)'); KL.store.put(p); app.refresh(); }));
      root.querySelectorAll('[data-exp]').forEach((b) => (b.onclick = () => app.exportProject(KL.store.get(b.dataset.exp))));
      root.querySelectorAll('[data-del]').forEach((b) => (b.onclick = () => { if (confirm(KL.tt('حذف المشروع نهائيًا؟', 'Delete this project permanently?'))) { KL.store.remove(b.dataset.del); app.refresh(); } }));
    }
  };
})(window.KL);
