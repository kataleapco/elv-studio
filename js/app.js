/* App shell, router, search and project management. */
(function (KL) {
  const U = KL.ui, esc = KL.esc, I = (n, s) => U.icon(n, s);
  KL.views = KL.views || {};
  const app = (KL.app = { current: null });

  const NAV_GROUPS = [
    ['مساحة العمل', 'Workspace', [['home', 'home', 'الرئيسية', 'Home', 'g'], ['projects', 'folder', 'مشاريعي', 'My projects', 'g'], ['docs', 'book', 'مركز المستندات', 'Documents centre', 'p']]],
    ['التصميم', 'Design', [['dash', 'grid', 'لوحة التحكم', 'Dashboard', 'p'], ['params', 'sliders', 'البيانات والأنظمة', 'Inputs & systems', 'p'], ['plans', 'map', 'مخططات الأدوار', 'Floor plans', 'p'], ['riser', 'riser', 'الرايزر', 'Riser', 'p'], ['calcs', 'calc', 'الحسابات', 'Calculations', 'p'], ['boq', 'table', 'جدول الكميات BOQ', 'Bill of quantities', 'p']]],
    ['دورة المشروع', 'Project lifecycle', [['tc', 'check', 'الاختبار والتسليم', 'Testing & handover', 'p'], ['om', 'wrench', 'الصيانة والضمان', 'Maintenance & warranty', 'p'], ['report', 'print', 'التقرير والطباعة', 'Report & print', 'p']]],
    ['الأدوات', 'Tools', [['sim', 'chat', 'محاكي الأسئلة', 'Question simulator', 'p'], ['library', 'book', 'الأجهزة والأسعار والقواعد', 'Devices, prices & rules', 'g'], ['settings', 'settings', 'الإعدادات والمظهر', 'Settings & themes', 'g']]]
  ];
  const NAV = NAV_GROUPS.flatMap((g) => g[2]).filter((n) => n[4] === 'p');
  app.nav = NAV;
  app.themes = [
    ['dark', 'ليلي', 'Midnight', '#0B1220', '#22D3EE'], ['light', 'فاتح', 'Light', '#F3F5F9', '#0E7490'], ['emerald', 'زمردي', 'Emerald', '#0A1814', '#34D399'],
    ['plum', 'بنفسجي', 'Plum', '#F6F2FA', '#7B3F9E'], ['sand', 'رملي', 'Sand', '#F6F1E8', '#A84B1C'], ['contrast', 'تباين عالٍ', 'High contrast', '#000000', '#FFD400']
  ];
  app.year = new Date().getFullYear();
  app.rights = () => KL.tt(`© ${app.year} KataLeap. جميع الحقوق محفوظة.`, `© ${app.year} KataLeap. All rights reserved.`);

  app.parse = function () {
    const raw = (location.hash || '#/').slice(1), cut = raw.indexOf('#');
    app.anchor = cut >= 0 ? raw.slice(cut + 1) : null;
    const h = (cut >= 0 ? raw.slice(0, cut) : raw).split('?')[0].split('/').filter(Boolean).map(decodeURIComponent);
    if (!h.length) return { page: 'home' };
    if (h[0] === 'p') return { page: 'project', id: h[1], view: h[2] || 'dash', arg: h[3] };
    return { page: h[0], arg: h[1] };
  };
  app.go = (hash) => { if (location.hash === hash) app.render(); else location.hash = hash; };
  app.href = (view, arg) => app.current ? `#/p/${encodeURIComponent(app.current.id)}/${view}${arg ? '/' + encodeURIComponent(arg) : ''}` : '#/';
  app.lastProject = () => { const id = KL.store.settings().last; return (id && KL.store.get(id)) || KL.store.projects()[0] || null; };

  app.applySettings = function () {
    const s = KL.store.settings();
    KL.lang = s.lang || 'ar';
    document.documentElement.lang = KL.lang;
    document.documentElement.dir = KL.lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.dataset.theme = s.theme || 'dark';
    const th = app.themes.find((t) => t[0] === (s.theme || 'dark'));
    const meta = document.querySelector('meta[name=theme-color]'); if (meta && th) meta.content = th[3];
  };

  app.render = function () {
    app.applySettings();
    const r = app.parse();
    const root = document.getElementById('app');
    let project = null;
    if (r.page === 'project') {
      project = KL.store.get(r.id);
      if (!project) { app.current = app.lastProject(); r.page = 'home'; }
      else { app.current = project; KL.store.setSetting('last', project.id); }
    } else {
      app.current = app.lastProject();
      if (r.page === 'sim' || r.page === 'docs') project = app.current;
    }
    const viewName = r.page === 'project' ? r.view : r.page;
    const view = KL.views[viewName] || KL.views.home;
    const ctx = { route: r, project, arg: r.arg, view: viewName };
    if (project) { ctx.model = U.model(project); ctx.boq = U.boq(project); }
    let body;
    try { body = view.render(ctx); } catch (e) { console.error(e); body = `<div class="note danger">${esc(e.message)}</div>`; }
    root.innerHTML = app.shell(ctx, view, body);
    app.mountShell(root, ctx);
    if (view.mount) try { view.mount(root, ctx); } catch (e) { console.error(e); }
    if (app.anchor) { const el = document.getElementById(app.anchor); if (el) setTimeout(() => el.scrollIntoView({ block: 'start' }), 30); }
    else if (!app._keepScroll) window.scrollTo(0, 0);
    app._keepScroll = false;
  };
  app.refresh = () => { app._keepScroll = true; app.render(); };

  app.navHTML = function (ctx) {
    const v = ctx.view, cur = app.current, list = KL.store.projects();
    const link = ([id, ic, ar, en, scope]) => {
      const href = scope === 'g' ? (id === 'home' ? '#/' : '#/' + id) : cur ? app.href(id) : '#/';
      const on = v === id;
      return `<a class="nav-item ${on ? 'on' : ''}" href="${href}" title="${esc(KL.tt(ar, en))}" ${on ? 'aria-current="page"' : ''}>${I(ic)}<span>${KL.tt(ar, en)}</span></a>`;
    };
    const sw = cur ? `<div class="proj-switch"><span class="th">${U.visual(cur.tpl)}</span><div class="flex1" style="min-width:0"><div class="muted" style="font-size:11px">${KL.tt('المشروع الحالي', 'Current project')}</div>
      <select id="projSwitch" aria-label="${KL.tt('اختر المشروع', 'Choose project')}">${list.map((p) => `<option value="${esc(p.id)}" ${p.id === cur.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}<option value="__new">＋ ${KL.tt('مشروع جديد…', 'New project…')}</option></select></div></div>` : '';
    return `<div class="side-top"><a class="brand" href="#/"><span class="logo">KL</span><span><b>KataLeap <span>ELV Studio</span></b><small>v${KL.version}</small></span></a><button class="collapse-btn" id="collapseBtn" aria-label="${KL.tt('تصغير القائمة', 'Collapse menu')}">${I(document.documentElement.dir === 'rtl' ? 'chevron' : 'back', 16)}</button></div>
      ${sw}
      ${NAV_GROUPS.map(([ar, en, items]) => `<div class="nav-sep">${KL.tt(ar, en)}</div>${items.map(link).join('')}`).join('')}
      <div class="side-foot"><b>Powered by KataLeap</b><br>${app.rights()}</div>`;
  };

  app.shell = function (ctx, view, body) {
    const p = app.current, v = ctx.view;
    const collapsed = KL.store.settings().collapsed;
    const title = view.title ? view.title(ctx) : '';
    const crumb = ctx.project ? `<a href="#/projects">${KL.tt('المشاريع', 'Projects')}</a> / <a href="${app.href('dash')}">${esc(ctx.project.name)}</a>` : 'KataLeap ELV Studio';
    const th = app.themes.find((t) => t[0] === (KL.store.settings().theme || 'dark')) || app.themes[0];
    const top = `<header class="topbar"><div class="row nowrap" style="gap:10px;min-width:0"><button class="btn icon menu-btn" id="menuBtn" aria-label="${KL.tt('القائمة', 'Menu')}">${I('menu')}</button><div style="min-width:0"><div class="crumb">${crumb}</div><h1>${title}</h1></div></div>
      <div class="top-actions">
        <button class="search-btn" id="openSearch">${I('search', 16)}<span>${KL.tt('ابحث أو اسأل…', 'Search or ask…')}</span><span class="kbd">Ctrl K</span></button>
        <button class="btn soft" id="quickAsk">${I('spark', 16)}<span class="hide-m">${KL.tt('اسأل', 'Ask')}</span></button>
        <button class="btn hide-m" id="newProj">${I('plus', 16)}${KL.tt('مشروع جديد', 'New project')}</button>
        ${p ? `<a class="btn hide-m" href="${app.href('docs')}">${I('print', 16)}${KL.tt('مستند', 'Document')}</a>` : ''}
        <div class="pop-wrap"><button class="btn icon" id="themeBtn" aria-label="${KL.tt('المظهر', 'Theme')}" title="${KL.tt('المظهر', 'Theme')}"><span class="swatch" style="width:22px;height:16px"><i style="background:${th[3]}"></i><i style="background:${th[4]}"></i></span></button></div>
        <button class="btn icon" id="langBtn" title="${KL.tt('English', 'العربية')}" aria-label="language">${KL.lang === 'ar' ? 'EN' : 'ع'}</button>
      </div></header>`;
    const bn = [['dash', 'grid', 'اللوحة', 'Board'], ['plans', 'map', 'المخططات', 'Plans'], ['sim', 'chat', 'اسأل', 'Ask'], ['boq', 'table', 'BOQ', 'BOQ'], ['menu', 'menu', 'القائمة', 'Menu']];
    const bottom = `<nav class="bottom-nav">${bn.map(([id, ic, ar, en]) => `<a href="${id === 'menu' ? '#' : p ? app.href(id) : '#/'}" class="${v === id ? 'on' : ''}" ${id === 'menu' ? 'data-menu="1"' : ''}>${I(ic, 20)}<span>${KL.tt(ar, en)}</span></a>`).join('')}</nav>`;
    const fab = v !== 'sim' && KL.store.settings().fab !== false ? `<button class="fab-ask" id="fabAsk">${I('spark', 18)}${KL.tt('اسأل المساعد', 'Ask the assistant')}</button>` : '';
    return `<div class="shell ${collapsed ? 'collapsed' : ''}"><nav class="side-nav" aria-label="${KL.tt('القائمة الرئيسية', 'Main menu')}">${app.navHTML(ctx)}</nav><div class="main">${top}<main class="content">${body}</main></div></div>${bottom}${fab}`;
  };

  app.mountShell = function (root, ctx) {
    root.querySelector('#langBtn').onclick = () => { KL.store.setSetting('lang', KL.lang === 'ar' ? 'en' : 'ar'); U.invalidate(); KL.qa.intents = null; app.refresh(); };
    root.querySelector('#themeBtn').onclick = (e) => { e.stopPropagation(); app.themeMenu(root.querySelector('#themeBtn').parentNode); };
    root.querySelector('#openSearch').onclick = () => app.search();
    root.querySelector('#quickAsk').onclick = () => app.quickAsk();
    const fab = root.querySelector('#fabAsk'); if (fab) fab.onclick = () => app.quickAsk();
    const np = root.querySelector('#newProj'); if (np) np.onclick = () => KL.views.home.newProject(app.homePick || 'hotel');
    root.querySelector('#collapseBtn').onclick = () => { KL.store.setSetting('collapsed', !KL.store.settings().collapsed); root.querySelector('.shell').classList.toggle('collapsed'); };
    const sw = root.querySelector('#projSwitch');
    if (sw) sw.onchange = () => { if (sw.value === '__new') { sw.value = app.current.id; KL.views.home.newProject(app.homePick || 'hotel'); return; } const view = ctx.route.page === 'project' ? ctx.view : 'dash'; KL.store.setSetting('last', sw.value); app.go(`#/p/${encodeURIComponent(sw.value)}/${view}`); };
    const openDrawer = () => {
      const bg = document.createElement('div'); bg.className = 'drawer-bg';
      const dr = document.createElement('nav'); dr.className = 'drawer'; dr.innerHTML = app.navHTML(ctx);
      const close = () => { bg.remove(); dr.remove(); };
      bg.onclick = close; dr.addEventListener('click', (e) => { if (e.target.closest('a')) close(); });
      document.body.append(bg, dr);
      const s2 = dr.querySelector('#projSwitch'); if (s2) s2.onchange = () => { close(); if (s2.value === '__new') { KL.views.home.newProject('hotel'); return; } app.go(`#/p/${encodeURIComponent(s2.value)}/dash`); };
      const cb = dr.querySelector('#collapseBtn'); if (cb) cb.onclick = close;
    };
    const mb = root.querySelector('#menuBtn'); if (mb) mb.onclick = openDrawer;
    const more = root.querySelector('[data-menu]'); if (more) more.onclick = (e) => { e.preventDefault(); openDrawer(); };
  };
  app.setTheme = (id) => { KL.store.setSetting('theme', id); app.refresh(); };
  app.themeMenu = function (anchor) {
    const old = document.querySelector('.pop'); if (old) { old.remove(); return; }
    const cur = KL.store.settings().theme || 'dark';
    const pop = document.createElement('div'); pop.className = 'pop';
    pop.innerHTML = `<div class="muted" style="font-size:12px;padding:4px 8px 6px">${KL.tt('المظهر', 'Theme')}</div>` + app.themes.map(([id, ar, en, bg, ac]) => `<button class="theme-opt ${id === cur ? 'on' : ''}" data-th="${id}"><span class="swatch"><i style="background:${bg}"></i><i style="background:${ac}"></i></span><span>${KL.tt(ar, en)}</span></button>`).join('');
    anchor.appendChild(pop);
    pop.onclick = (e) => { const b = e.target.closest('[data-th]'); if (b) app.setTheme(b.dataset.th); };
    setTimeout(() => document.addEventListener('click', function off(e) { if (!pop.contains(e.target)) { pop.remove(); document.removeEventListener('click', off); } }), 0);
  };

  /** Quick ask from any page: answer inline, open the full simulator if needed. */
  app.quickAsk = function (q) {
    const p = app.current;
    U.modal(`<div class="quick-ask col" style="gap:12px"><div class="row between"><h2>${I('spark')} ${KL.tt('اسأل المساعد', 'Ask the assistant')}</h2><span class="muted" style="font-size:12px">${p ? esc(p.name) : ''}</span></div>
      <form class="ask" id="qaF" style="position:relative"><input id="qaQ" type="text" autocomplete="off" placeholder="${KL.tt('مثال: كم كاميرا لمواقف 3000 م²؟ أو: ولو 60 يوم؟', 'e.g. cameras for a 3000 m² car park? or: and with 60 days?')}" value="${esc(q || '')}"><button class="btn primary" type="submit">${KL.tt('اسأل', 'Ask')}</button></form>
      <div id="qaOut"></div></div>`, (m, close) => {
      const inp = m.querySelector('#qaQ'), out = m.querySelector('#qaOut');
      const run = (text) => {
        if (!text.trim()) return;
        const A = KL.qa.ask(text, { model: p ? U.model(p) : null });
        KL.qa.remember(A);
        out.innerHTML = `<div class="card">${U.answerHTML(A)}</div><div class="row" style="gap:8px;margin-top:10px"><button class="btn" id="qaCopy">${I('copy', 16)}${KL.tt('نسخ', 'Copy')}</button><button class="btn primary" id="qaOpen">${KL.tt('فتح في المحاكي', 'Open in simulator')}</button></div>`;
        out.querySelector('#qaCopy').onclick = () => U.copy(KL.qa.toText(A));
        out.querySelector('#qaOpen').onclick = () => { close(); app.sim = app.sim || {}; app.sim.thread = (app.sim.thread || []).concat([A]); app.sim.A = A; app.go(p ? app.href('sim') : '#/sim'); };
        out.querySelectorAll('[data-intent]').forEach((b) => b.onclick = () => { const it = KL.qa.byId[b.dataset.intent]; inp.value = it.forms[0]; run(it.forms[0]); });
      };
      m.querySelector('#qaF').onsubmit = (e) => { e.preventDefault(); run(inp.value); };
      U.autocomplete && U.autocomplete(inp, (t) => { inp.value = t; run(t); });
      if (q) run(q);
      setTimeout(() => inp.focus(), 30);
    });
  };

  // ---------- search ----------
  app.search = function () {
    const p = app.current;
    const idx = [];
    NAV_GROUPS.flatMap((g) => g[2]).forEach(([id, ic, ar, en, sc]) => idx.push({ t: KL.tt(ar, en), k: KL.tt('صفحة', 'Page'), h: sc === 'g' ? (id === 'home' ? '#/' : '#/' + id) : p ? app.href(id) : '#/', ic }));
    app.themes.forEach(([id, ar, en]) => idx.push({ t: KL.tt('المظهر: ', 'Theme: ') + KL.tt(ar, en), k: KL.tt('مظهر', 'Theme'), ic: 'sun', th: id }));
    KL.data.templates.forEach((t) => idx.push({ t: KL.L(t), k: KL.tt('نموذج', 'Template'), h: '#/', ic: 'building', tpl: t.id }));
    KL.data.systems.forEach((s) => idx.push({ t: KL.L(s), k: KL.tt('نظام', 'System') + ' · ' + s.ref, h: p ? app.href('sim') + '?q=' : '#/sim', ic: 'bolt', q: KL.tt(`كم عدد ${s.ar}`, `how many ${s.en}`) }));
    if (p) { const m = U.model(p); m.levels.forEach((l) => idx.push({ t: KL.L(l.name), k: KL.tt('مخطط دور', 'Floor plan'), h: app.href('plans', l.id), ic: 'map' })); m.calcs.forEach((c) => idx.push({ t: KL.L(c), k: KL.tt('حساب', 'Calculation'), h: app.href('calcs') + '#' + c.id, ic: 'calc' })); }
    if (!KL.qa.intents) KL.qa.build();
    KL.qa.intents.filter((i) => i.kind !== 'system').forEach((i) => idx.push({ t: KL.L(i), k: KL.tt('سؤال', 'Question'), ic: 'chat', q: i.forms[0] }));
    U.modal(`<label class="ask">${I('search')}<input id="sq" type="search" placeholder="${KL.tt('اكتب للبحث… أو اكتب سؤالًا هندسيًا واضغط Enter', 'Type to search… or ask an engineering question and press Enter')}" autofocus></label><div class="search-res col" style="gap:2px;margin-top:10px" id="sr"></div>`, (m, close) => {
      const inp = m.querySelector('#sq'), sr = m.querySelector('#sr');
      let sel = 0, res = [];
      const draw = () => {
        const q = KL.qa.norm(inp.value);
        res = (q ? idx.filter((x) => KL.qa.norm(x.t + ' ' + x.k).includes(q)) : idx.slice(0, 12)).slice(0, 14);
        sr.innerHTML = res.map((x, i) => `<a href="${x.h || '#'}" data-i="${i}" class="${i === sel ? 'on' : ''}">${I(x.ic)}<span class="flex1">${esc(x.t)}</span><span class="chip">${esc(x.k)}</span></a>`).join('') + (inp.value.trim() ? `<a href="#" data-ask="1">${I('chat')}<span class="flex1">${KL.tt('اسأل المحاكي:', 'Ask the simulator:')} «${esc(inp.value)}»</span></a>` : '');
      };
      const goRes = (x) => { close(); if (x.th) { app.setTheme(x.th); return; } if (x.q) { app.pendingQ = x.q; app.go(app.current ? app.href('sim') : '#/sim'); } else if (x.tpl) { app.go('#/'); setTimeout(() => KL.views.home.newProject(x.tpl), 50); } };
      sr.addEventListener('click', (e) => { const a = e.target.closest('a'); if (!a) return; if (a.dataset.ask) { e.preventDefault(); close(); app.pendingQ = inp.value; app.go(app.current ? app.href('sim') : '#/sim'); return; } const x = res[+a.dataset.i]; if (x && (x.q || x.tpl || x.th)) { e.preventDefault(); goRes(x); } else close(); });
      inp.addEventListener('input', () => { sel = 0; draw(); });
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') { sel = Math.min(res.length - 1, sel + 1); draw(); e.preventDefault(); }
        if (e.key === 'ArrowUp') { sel = Math.max(0, sel - 1); draw(); e.preventDefault(); }
        if (e.key === 'Enter') { e.preventDefault(); const x = res[sel]; if (x && KL.qa.norm(inp.value) && KL.qa.norm(x.t).includes(KL.qa.norm(inp.value))) { if (x.q || x.tpl || x.th) goRes(x); else { close(); location.hash = x.h; } } else if (inp.value.trim()) { close(); app.pendingQ = inp.value; app.go(app.current ? app.href('sim') : '#/sim'); } }
      });
      draw(); setTimeout(() => inp.focus(), 30);
    });
  };

  // ---------- project actions ----------
  app.saveProject = function (p, opts = {}) {
    if (opts.history !== false && app._before) { p.history = (p.history || []).slice(-30); }
    KL.store.put(p); U.invalidate();
  };
  app.createProject = function (tplId, name) {
    const p = KL.design.newProject(tplId, name);
    KL.store.put(p); return p;
  };
  app.exportProject = (p) => U.download(U.safeName(p.name) + '.kataleap.json', JSON.stringify({ format: 'kataleap-elv', version: KL.version, project: p }, null, 2), 'application/json');
  app.importFile = function (cb) {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = () => {
      const f = inp.files[0]; if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        try {
          const d = JSON.parse(r.result);
          const list = d.projects || (d.project ? [d.project] : Array.isArray(d) ? d : [d]);
          let n = 0;
          for (const p of list) { if (!p || !p.tpl || !KL.tpl(p.tpl)) continue; p.id = KL.store.get(p.id) ? KL.uid() : (p.id || KL.uid()); KL.store.put(p); n++; }
          U.toast(KL.tt(`تم استيراد ${n} مشروع`, `Imported ${n} project(s)`)); cb && cb();
        } catch (e) { U.toast(KL.tt('ملف غير صالح', 'Invalid file')); }
      };
      r.readAsText(f);
    };
    inp.click();
  };

  window.addEventListener('hashchange', app.render);
  document.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (document.getElementById('app')) app.search(); } });
  window.addEventListener('afterprint', () => document.body.classList.remove('printing', 'printing-answer'));
  document.addEventListener('DOMContentLoaded', () => {
    if (!KL.store.projects().length) { const p = KL.design.newProject('hotel', KL.tt('فندق الواجهة', 'Al Waha Hotel')); p.info.location = KL.tt('الرياض', 'Riyadh'); KL.store.put(p); }
    app.render();
  });
})(window.KL);
