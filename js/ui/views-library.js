/* Library: systems, device prices, global design rules, data management. */
(function (KL) {
  const U = KL.ui, esc = KL.esc, I = (n, s) => U.icon(n, s), V = KL.views = KL.views || {}, app = KL.app;
  V.library = {
    title: () => KL.tt('المكتبة: الأجهزة والأسعار والقواعد', 'Library: devices, prices & rules'),
    render() {
      const T = KL.tt, pr = KL.store.prices(), rl = KL.store.rules(), tab = app.libTab || 'prices';
      const tabs = [['prices', T('الأجهزة والأسعار', 'Devices & prices')], ['rules', T('قواعد التصميم العامة', 'Global design rules')], ['systems', T('الأنظمة والمعايير', 'Systems & standards')], ['data', T('البيانات والنسخ الاحتياطي', 'Data & backup')]];
      let body = '';
      if (tab === 'prices') body = `<div class="card flush"><div class="tbl-wrap"><table class="tbl"><tr><th>${T('الرمز', 'Code')}</th><th>${T('الوصف', 'Description')}</th><th>${T('الوحدة', 'Unit')}</th><th class="num">${T('السعر الافتراضي', 'Default')}</th><th class="num">${T('السعر المعتمد (ر.س)', 'Your rate (SAR)')}</th></tr>
        ${Object.entries(KL.data.catalog).map(([k, c]) => `<tr><td class="mono">${esc(k)}</td><td>${esc(KL.L(c))}</td><td>${esc(c.unit)}</td><td class="num">${KL.fmt(c.price, 2)}</td><td class="num"><input type="number" step="any" data-p="${esc(k)}" value="${pr[k] ?? ''}" placeholder="${c.price}" style="width:110px;text-align:end"></td></tr>`).join('')}</table></div></div>`;
      if (tab === 'rules') body = `<div class="card"><div class="muted" style="font-size:13px;margin-bottom:10px">${T('تطبّق على كل المشاريع ما لم يحدد المشروع قيمة خاصة.', 'Applies to every project unless the project overrides it.')}</div><div class="grid g3">${Object.entries(KL.data.rules).map(([k, r]) => `<label class="field">${esc(T(r.ar, k))} <span class="muted mono" style="font-size:11px">${esc(r.unit)}</span><input type="number" step="any" data-r="${esc(k)}" value="${rl[k] ?? ''}" placeholder="${r.v}"></label>`).join('')}</div></div>`;
      if (tab === 'systems') body = `<div class="card flush"><div class="tbl-wrap"><table class="tbl"><tr><th>${T('النظام', 'System')}</th><th>${T('البند الرئيسي', 'Main item')}</th><th>${T('المرجع', 'Reference')}</th><th>${T('معايير القبول', 'Acceptance')}</th><th>${T('الصيانة', 'PPM')}</th></tr>
        ${KL.data.systems.map((s) => { const inf = KL.life.info(s.id); return `<tr><td><span class="row nowrap" style="gap:6px">${U.sysDot(s.id)}${esc(KL.L(s))}</span></td><td class="mono">${esc(s.item)}</td><td style="font-size:12px">${esc(s.ref)}</td><td style="font-size:12px">${esc(inf.acc)}</td><td style="font-size:12px">${esc(inf.ppm.map((x) => KL.L(KL.life.freq[x[0]])).join(' / '))}</td></tr>`; }).join('')}</table></div></div>`;
      if (tab === 'data') body = `<div class="grid g2"><div class="card col"><h2>${T('النسخ الاحتياطي', 'Backup')}</h2><p class="muted" style="margin:0">${T('كل المشاريع والأسعار والقواعد محفوظة في هذا المتصفح فقط. صدّر نسخة احتياطية بانتظام.', 'Projects, prices and rules live in this browser only. Export backups regularly.')}</p>
          <div class="row"><button class="btn primary" id="bkAll">${I('download', 16)}${T('تصدير كل البيانات', 'Export everything')}</button><button class="btn" id="imAll">${I('upload', 16)}${T('استيراد', 'Import')}</button></div></div>
        <div class="card col"><h2>${T('إعادة الضبط', 'Reset')}</h2><div class="row"><button class="btn" id="rsP">${T('إعادة الأسعار الافتراضية', 'Reset prices')}</button><button class="btn" id="rsR">${T('إعادة القواعد الافتراضية', 'Reset rules')}</button><button class="btn danger" id="rsA">${T('حذف كل البيانات', 'Erase all data')}</button></div>
          <label class="list-row"><span class="switch"><input type="checkbox" id="phot" ${KL.store.settings().photos === false ? '' : 'checked'}><span></span></span><span>${T('استخدام الصور الحقيقية للمباني عند توفرها', 'Use real building photos when available')}</span></label></div></div>`;
      return `<div class="seg">${tabs.map(([k, l]) => `<button data-tab="${k}" class="${tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>${body}`;
    },
    mount(root) {
      root.querySelectorAll('[data-tab]').forEach((b) => b.onclick = () => { app.libTab = b.dataset.tab; app.refresh(); });
      root.querySelectorAll('[data-p]').forEach((i) => i.onchange = () => { const p = KL.store.prices(); if (i.value === '') delete p[i.dataset.p]; else p[i.dataset.p] = +i.value; KL.store.savePrices(p); U.invalidate(); U.toast(KL.tt('تم الحفظ', 'Saved')); });
      root.querySelectorAll('[data-r]').forEach((i) => i.onchange = () => { const r = KL.store.rules(); if (i.value === '') delete r[i.dataset.r]; else r[i.dataset.r] = +i.value; KL.store.saveRules(r); U.invalidate(); U.toast(KL.tt('تم الحفظ', 'Saved')); });
      const q = (id) => root.querySelector(id);
      if (q('#bkAll')) {
        q('#bkAll').onclick = () => U.download('KataLeap-ELV-all-' + KL.today() + '.json', JSON.stringify({ format: 'kataleap-elv', version: KL.version, projects: KL.store.projects(), prices: KL.store.prices(), rules: KL.store.rules() }, null, 2), 'application/json');
        q('#imAll').onclick = () => app.importFile(() => app.refresh());
        q('#rsP').onclick = () => { KL.store.savePrices({}); U.invalidate(); U.toast(KL.tt('تمت الإعادة', 'Reset')); };
        q('#rsR').onclick = () => { KL.store.saveRules({}); U.invalidate(); U.toast(KL.tt('تمت الإعادة', 'Reset')); };
        q('#rsA').onclick = () => { if (confirm(KL.tt('حذف كل المشاريع والإعدادات من هذا المتصفح؟', 'Erase all projects and settings from this browser?'))) { ['kl.projects', 'kl.prices', 'kl.rules', 'kl.simHistory'].forEach((k) => localStorage.removeItem(k)); location.hash = '#/'; location.reload(); } };
        q('#phot').onchange = (e) => { KL.store.setSetting('photos', e.target.checked); U.toast(KL.tt('تم الحفظ', 'Saved')); };
      }
    }
  };
  V.settings = {
    title: () => KL.tt('الإعدادات والمظهر', 'Settings & themes'),
    render() {
      const T = KL.tt, st = KL.store.settings(), cur = st.theme || 'dark';
      return `<div class="card"><h2 style="margin-bottom:12px">${T('المظهر', 'Theme')}</h2><div class="grid g3">${app.themes.map(([id, ar, en, bg, ac]) => `<button class="theme-opt ${id === cur ? 'on' : ''}" data-th="${id}" style="border:1px solid var(--line);padding:12px"><span class="swatch" style="width:76px;height:48px"><i style="background:${bg}"></i><i style="background:${ac}"></i></span><span><b style="display:block">${T(ar, en)}</b><small class="muted">${id === cur ? T('مفعّل', 'Active') : T('اضغط للتطبيق', 'Click to apply')}</small></span></button>`).join('')}</div></div>
        <div class="grid g2"><div class="card col"><h2>${T('العرض', 'Display')}</h2>
          <label class="list-row"><span class="switch"><input type="checkbox" id="sLang" ${KL.lang === 'en' ? 'checked' : ''}><span></span></span><span>${T('الواجهة بالإنجليزية', 'English interface')}</span></label>
          <label class="list-row"><span class="switch"><input type="checkbox" id="sColl" ${st.collapsed ? 'checked' : ''}><span></span></span><span>${T('قائمة جانبية مصغرة', 'Compact sidebar')}</span></label>
          <label class="list-row"><span class="switch"><input type="checkbox" id="sPhoto" ${st.photos === false ? '' : 'checked'}><span></span></span><span>${T('صور المباني الحقيقية', 'Real building photos')}</span></label>
          <label class="list-row"><span class="switch"><input type="checkbox" id="sFab" ${st.fab === false ? '' : 'checked'}><span></span></span><span>${T('زر «اسأل المساعد» العائم', 'Floating “Ask” button')}</span></label></div>
        <div class="card col"><h2>${T('حول', 'About')}</h2><div><b>KataLeap ELV Studio</b> v${KL.version}</div><div class="muted">Powered by KataLeap · ${app.rights()}</div><div class="muted" style="font-size:12.5px">${T('اختصارات: Ctrl+K للبحث والسؤال · Esc للإغلاق.', 'Shortcuts: Ctrl+K search & ask · Esc close.')}</div></div></div>`;
    },
    mount(root) {
      root.querySelectorAll('[data-th]').forEach((b) => b.onclick = () => app.setTheme(b.dataset.th));
      root.querySelector('#sLang').onchange = (e) => { KL.store.setSetting('lang', e.target.checked ? 'en' : 'ar'); KL.qa.intents = null; app.refresh(); };
      root.querySelector('#sColl').onchange = (e) => { KL.store.setSetting('collapsed', e.target.checked); app.refresh(); };
      root.querySelector('#sPhoto').onchange = (e) => { KL.store.setSetting('photos', e.target.checked); app.refresh(); };
      root.querySelector('#sFab').onchange = (e) => { KL.store.setSetting('fab', e.target.checked); app.refresh(); };
    }
  };
})(window.KL);
