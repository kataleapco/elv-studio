/* Floor plan studio and riser diagram. */
(function (KL) {
  const U = KL.ui, esc = KL.esc, I = (n, s) => U.icon(n, s), V = KL.views = KL.views || {}, app = KL.app;
  const COPPER = ['Network', 'Wi-Fi', 'CCTV', 'IP-PBX', 'Master Clock', 'IPTV', 'Intercom', 'AV'];
  const st = (app.planState = app.planState || { off: {}, sel: null });

  const inspector = (m, lv, i) => {
    const d = lv.devices[i];
    if (!d) return '';
    const T = KL.tt, max = KL.rule('linkMax', m.project);
    const rows = [[T('الجهاز', 'Device'), U.devName(d.key)], [T('النظام', 'System'), KL.L(KL.sys(d.sys))], [T('الفراغ', 'Space'), d.room ? KL.L(d.room.sp) : T('ممر / عام', 'Corridor / common')], [T('الدور', 'Level'), KL.L(lv.name)]];
    if (d.qty > 1) rows.push([T('يمثل', 'Represents'), `${d.qty} ${T('جهاز', 'devices')}`]);
    let extra = '';
    if (COPPER.includes(d.sys)) {
      const ok = d.len <= max;
      const idx = lv.devices.filter((x) => COPPER.includes(x.sys)).indexOf(d);
      rows.push([T('طول الكابل التقديري', 'Estimated cable run'), `<span style="color:${ok ? 'var(--ok)' : 'var(--danger)'}">${KL.fmt(d.len, 1)} m ${ok ? '✓' : '✗'}</span>`]);
      rows.push([T('المنفذ', 'Port'), `SW-${lv.id}-${KL.pad(Math.floor(idx / 24) + 1)} / P${KL.pad((idx % 24) + 1)}`]);
      const cls = { 'Wi-Fi': 4, 'CCTV': 3, 'IP-PBX': 2, 'Master Clock': 2, 'Intercom': 3 }[d.sys];
      if (cls) rows.push(['PoE', `Class ${cls} · ${KL.calc.lists.pse[cls]} W`]);
    }
    if (d.sys === 'CCTV' && d.room) {
      const dist = KL.clamp(Math.max(d.room.w, d.room.h) * 0.9, 4, 30), r = KL.calc.fov(dist, 90, 2560);
      rows.push([T('مسافة الهدف', 'Target distance'), `${KL.fmt(dist, 1)} m`], [T('كثافة البكسل (4MP · 90°)', 'Pixel density (4MP · 90°)'), `${KL.fmt(r.ppm, 0)} px/m`]);
      extra = `<div style="margin-top:10px"><div class="muted" style="font-size:12px">DORI · IEC 62676-4</div><div class="dori" style="margin:6px 0">${[1, 2, 3, 4].map((n) => `<i class="${r.cls.lvl >= n ? 'on' : ''}"></i>`).join('')}</div><div style="font-size:12px">${T('كشف · مراقبة · تمييز · تعرّف', 'Detect · Observe · Recognize · Identify')} → <b>${esc(KL.L(r.cls))}</b></div></div>`;
    }
    return `<div class="card" style="border-color:var(--accent)"><div class="row" style="gap:10px;margin-bottom:10px"><svg width="34" height="34" viewBox="-1.4 -1.4 2.8 2.8" style="background:var(--sunken);border-radius:8px">${U.symbol(d.key, 0, 0, 1.6)}</svg><div><div class="mono" style="font-weight:600">${esc(d.tag)}</div><div class="muted" style="font-size:12px">${esc(U.devName(d.key))}</div></div></div>
      ${rows.map(([k, v]) => `<div class="row between" style="padding:6px 0;border-bottom:1px solid var(--line);font-size:13px"><span class="muted">${k}</span><span class="mono" style="text-align:end">${v}</span></div>`).join('')}${extra}
      <div class="row" style="gap:6px;margin-top:12px">${d.sys === 'CCTV' ? `<button class="btn sm soft" data-ask="${esc(KL.tt('كاميرا 2560 بزاوية 90 على ' + Math.round(Math.max(d.room ? d.room.w : 10, 4)) + ' متر', 'camera 2560 px 90 degrees at ' + Math.round(Math.max(d.room ? d.room.w : 10, 4)) + ' m'))}">${KL.tt('احسب DORI', 'Compute DORI')}</button>` : ''}${COPPER.includes(d.sys) ? `<button class="btn sm soft" data-ask="${esc(KL.tt('هل كابل ' + Math.round(d.len) + ' م مقبول', 'is ' + Math.round(d.len) + ' m cable acceptable'))}">${KL.tt('افحص الطول', 'Check length')}</button>` : ''}<button class="btn sm" id="clearSel">${KL.tt('إلغاء التحديد', 'Clear')}</button></div></div>`;
  };
  const levelSummary = (m, lv) => {
    const sp = {}; lv.spaces.forEach((s) => { const k = KL.L(s); sp[k] = (sp[k] || 0) + s.count; });
    return `<div class="card"><h2 style="margin-bottom:8px">${esc(KL.L(lv.name))}</h2>
      <div class="grid" style="grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px"><div class="kpi" style="padding:10px"><small>${KL.tt('المساحة', 'Area')}</small><b style="font-size:18px;white-space:nowrap">${KL.fmt(lv.area)} m²</b></div><div class="kpi" style="padding:10px"><small>${KL.tt('أطول مسار', 'Longest run')}</small><b style="font-size:18px;white-space:nowrap;color:${lv.longest > KL.rule('linkMax', m.project) ? 'var(--danger)' : 'var(--ok)'}">${KL.fmt(lv.longest, 0)} m</b></div></div>
      ${Object.entries(sp).map(([k, n]) => `<div class="row between" style="font-size:13px;padding:4px 0;border-bottom:1px solid var(--line)"><span>${esc(k)}</span><span class="mono muted">×${n}</span></div>`).join('')}
      <div class="muted" style="font-size:12px;margin-top:8px">${KL.tt('اضغط أي رمز في المخطط لعرض خصائصه.', 'Click any symbol to inspect it.')}</div></div>`;
  };

  V.plans = {
    title: () => KL.tt('مخططات الأدوار', 'Floor plans'),
    render(c) {
      const m = c.model, p = c.project;
      const lv = m.levels.find((l) => l.id === c.arg) || m.levels.find((l) => l.kind === 'typical') || m.levels[0];
      st.level = lv.id;
      const off = st.off[p.id] = st.off[p.id] || {};
      const present = Array.from(new Set(lv.devices.map((d) => d.sys)));
      const layers = new Set(present.filter((s) => !off[s]));
      const keys = Array.from(new Set(lv.devices.filter((d) => layers.has(d.sys)).map((d) => d.key)));
      const sel = st.selFor === p.id + lv.id ? st.sel : null;
      const sheet = 'E-ELV-' + (100 + m.levels.indexOf(lv) + 1);
      return `<div class="row between">
        <nav class="level-tabs" aria-label="${KL.tt('الأدوار', 'Levels')}">${m.levels.map((l) => `<a href="${app.href('plans', l.id)}" class="${l.id === lv.id ? 'on' : ''}">${esc(l.id)}</a>`).join('')}</nav>
        <div class="row" style="gap:8px"><a class="btn" href="${app.href('riser')}">${I('riser', 16)}${KL.tt('الرايزر', 'Riser')}</a><button class="btn" id="expSvg">${I('download', 16)}SVG</button><button class="btn primary" id="prSheet">${I('print', 16)}${KL.tt('طباعة اللوحة', 'Print sheet')}</button></div></div>
      <div class="split">
        <aside class="side col" style="flex:1 1 230px;max-width:280px">
          <div class="card"><h2 style="margin-bottom:8px">${KL.tt('الطبقات', 'Layers')}</h2>${present.map((s) => `<label class="list-row" style="cursor:pointer"><input type="checkbox" data-layer="${esc(s)}" ${off[s] ? '' : 'checked'}>${U.sysDot(s)}<span class="flex1" style="font-size:13px">${esc(KL.L(KL.sys(s)))}</span><span class="mono muted" style="font-size:12px">${KL.fmt(KL.sum(Object.entries(lv.count).filter(([k]) => k.split(':')[0] === s), ([, n]) => n))}</span></label>`).join('')}
            <div class="row" style="gap:6px;margin-top:8px"><button class="btn sm" id="allOn">${KL.tt('الكل', 'All')}</button><button class="btn sm" id="allOff">${KL.tt('لا شيء', 'None')}</button></div></div>
          <div class="card"><h2 style="margin-bottom:8px">${KL.tt('فحص الدور', 'Level checks')}</h2><div class="col" style="gap:6px;font-size:13px">
            <div class="${lv.longest <= KL.rule('linkMax', p) ? 'note ok' : 'note danger'}">${lv.longest <= KL.rule('linkMax', p) ? '✓' : '!'} ${KL.tt('أطول مسار نحاسي', 'Longest copper run')} <bdi>${KL.fmt(lv.longest, 0)} / ${KL.rule('linkMax', p)} ${KL.tt('م', 'm')}</bdi></div>
            ${lv.switches ? `<div class="note ${lv.poeW / lv.switches > 370 ? 'warn' : 'ok'}">PoE <bdi>${KL.fmt(lv.poeW, 0)} W</bdi> · ${lv.switches} ${KL.tt('سويتش', 'switches')} · <bdi>${KL.fmt(lv.poeW / lv.switches, 0)} W</bdi> ${KL.tt('لكل سويتش', 'per switch')}</div>` : ''}
            <div class="note info">${(lv.trs || []).length} ${KL.tt('غرفة اتصالات في الدور', 'telecom room(s) on level')}</div></div></div>
        </aside>
        <section class="main col" style="gap:0">
          <div class="plan-wrap"><div class="plan-tools"><div class="row" style="gap:6px"><button class="btn sm icon" id="zIn" aria-label="zoom in">${I('zoomin', 16)}</button><button class="btn sm icon" id="zOut" aria-label="zoom out">${I('zoomout', 16)}</button><button class="btn sm icon" id="zFit" aria-label="fit">${I('fit', 16)}</button></div><span class="mono muted" style="font-size:12px">${esc(KL.L(lv.name))} · ${KL.fmt(lv.geom.L, 0)} × ${KL.fmt(lv.geom.W, 0)} m · ${KL.tt('مخطط تخطيطي', 'schematic')}</span></div>
            ${U.planSVG(m, lv, { layers, selected: sel ?? undefined, id: 'planSvg', cls: 'plan-svg' })}
            <div class="title-block"><div><span class="muted">${KL.tt('رقم اللوحة', 'Sheet')}</span><b>${sheet}</b></div><div><span class="muted">${KL.tt('المشروع', 'Project')}</span><b style="font-family:var(--font)">${esc(p.name)}</b></div><div><span class="muted">${KL.tt('المقياس', 'Scale')}</span><b>1:${lv.geom.L > 120 ? 500 : lv.geom.L > 60 ? 200 : 100} @ A1</b></div><div><span class="muted">${KL.tt('المراجعة', 'Rev')}</span><b>${esc(p.rev)}</b></div><div><span class="muted">${KL.tt('التاريخ', 'Date')}</span><b>${KL.today()}</b></div><div><span class="muted">${KL.tt('الاعتماد', 'Approved')}</span><b style="font-family:var(--font)">${esc(p.info.consultant || KL.tt('[الاستشاري]', '[Consultant]'))}</b></div></div></div>
        </section>
        <aside class="side col" style="flex:1 1 260px;max-width:310px">
          ${sel !== null && sel !== undefined ? inspector(m, lv, sel) : levelSummary(m, lv)}
          <div class="card"><h2 style="margin-bottom:8px">${KL.tt('وسيلة الإيضاح', 'Legend')}</h2><div class="legend">${U.legendItems(keys)}<span><svg width="18" height="18" viewBox="0 0 18 18"><path d="M1 9h16" stroke="var(--accent)" stroke-width="2" stroke-dasharray="4 3"/></svg>${KL.tt('مسار كابلات', 'Cable route')}</span></div></div>
        </aside>
      </div>`;
    },
    mount(root, c) {
      const p = c.project, svg = root.querySelector('#planSvg');
      const off = st.off[p.id];
      root.querySelectorAll('[data-layer]').forEach((cb) => cb.onchange = () => { off[cb.dataset.layer] = !cb.checked; app.refresh(); });
      root.querySelector('#allOn').onclick = () => { st.off[p.id] = {}; app.refresh(); };
      root.querySelector('#allOff').onclick = () => { root.querySelectorAll('[data-layer]').forEach((cb) => { off[cb.dataset.layer] = true; }); app.refresh(); };
      root.querySelectorAll('[data-ask]').forEach((b) => b.onclick = () => { app.pendingQ = b.dataset.ask; app.go(app.href('sim')); });
      const cs = root.querySelector('#clearSel'); if (cs) cs.onclick = () => { st.sel = null; app.refresh(); };
      // zoom & pan via viewBox
      let vb = (st.vb && st.vbFor === p.id + st.level ? st.vb : svg.dataset.vb.split(' ').map(Number));
      const apply = () => { svg.setAttribute('viewBox', vb.map((n) => n.toFixed(2)).join(' ')); st.vb = vb.slice(); st.vbFor = p.id + st.level; };
      apply();
      const zoom = (f, cx, cy) => { const [x, y, w, h] = vb; const nw = w * f, nh = h * f; cx = cx ?? x + w / 2; cy = cy ?? y + h / 2; vb = [cx - (cx - x) * f, cy - (cy - y) * f, nw, nh]; apply(); };
      const toSvg = (e) => { const r = svg.getBoundingClientRect(); const [x, y, w, h] = vb; const s = Math.max(w / r.width, h / r.height); const ox = (r.width * s - w) / 2, oy = (r.height * s - h) / 2; return [x - ox + (e.clientX - r.left) * s, y - oy + (e.clientY - r.top) * s, s]; };
      root.querySelector('#zIn').onclick = () => zoom(0.75); root.querySelector('#zOut').onclick = () => zoom(1.33); root.querySelector('#zFit').onclick = () => { vb = svg.dataset.vb.split(' ').map(Number); apply(); };
      svg.addEventListener('wheel', (e) => { e.preventDefault(); const [px, py] = toSvg(e); zoom(e.deltaY > 0 ? 1.15 : 0.87, px, py); }, { passive: false });
      const pts = new Map(); let last = null, moved = 0, pinch = null;
      svg.addEventListener('pointerdown', (e) => { svg.setPointerCapture(e.pointerId); pts.set(e.pointerId, e); last = e; moved = 0; if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); } svg.classList.add('dragging'); });
      svg.addEventListener('pointermove', (e) => {
        if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, e);
        if (pts.size === 2 && pinch) { const [a, b] = [...pts.values()]; const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); zoom(pinch / d); pinch = d; moved = 99; return; }
        const [, , s] = toSvg(e); const dx = (e.clientX - last.clientX) * s, dy = (e.clientY - last.clientY) * s; moved += Math.abs(e.clientX - last.clientX) + Math.abs(e.clientY - last.clientY);
        vb[0] -= dx; vb[1] -= dy; last = e; apply();
      });
      const up = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; svg.classList.remove('dragging');
        if (moved < 5 && e.type === 'pointerup') { const g = e.target.closest && e.target.closest('.dev'); if (g) { st.sel = +g.dataset.i; st.selFor = p.id + st.level; app.refresh(); } } };
      svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
      root.querySelector('#expSvg').onclick = () => { const lv = c.model.levels.find((l) => l.id === st.level); const css = getComputedStyle(document.documentElement); let s = U.planSVG(c.model, lv, {}); for (const v of ['--plan-bg', '--plan-grid', '--plan-wall', '--plan-text', '--plan-room', '--accent', '--accent-bg', '--accent-text', '--muted', '--font', '--mono']) s = s.split(`var(${v})`).join(css.getPropertyValue(v).trim()); s = s.replace('<svg ', '<svg style="background:' + css.getPropertyValue('--plan-bg').trim() + '" ').replace(/class="room core"/g, `fill="${css.getPropertyValue('--plan-room').trim()}" stroke="${css.getPropertyValue('--plan-wall').trim()}"`).replace(/class="room"/g, `fill="${css.getPropertyValue('--plan-room').trim()}" stroke="${css.getPropertyValue('--plan-wall').trim()}"`).replace(/class="rlabel"/g, `fill="${css.getPropertyValue('--plan-text').trim()}"`); U.download(U.safeName(p.name) + '-' + st.level + '.svg', s, 'image/svg+xml'); };
      root.querySelector('#prSheet').onclick = () => KL.views.report.print(c, { sections: { plans: true }, levels: [st.level], cover: false });
    }
  };

  V.riser = {
    title: () => KL.tt('الرايزر والمخطط الصندوقي', 'Riser & schematic'),
    render(c) {
      const p = c.project, m = c.model;
      const avail = p.systems.filter((s) => KL.design.drawnSystems.includes(s));
      const chosen = (app.riserSys && app.riserSys[p.id]) || avail.slice(0, 6);
      return `<div class="card"><div class="card-head"><h2>${KL.tt('اختر الأنظمة', 'Choose systems')}</h2><span class="muted" style="font-size:12px">${KL.tt('حتى 8 أنظمة', 'up to 8')}</span></div><div class="row" style="gap:6px">${avail.map((s) => `<button class="btn sm ${chosen.includes(s) ? 'soft' : ''}" data-rs="${esc(s)}">${U.sysDot(s)}${esc(KL.L(KL.sys(s)))}</button>`).join('')}</div></div>
      <div class="card flush" style="padding:10px;background:var(--plan-bg)">${U.riserSVG(m, chosen)}</div>
      <div class="card"><h2 style="margin-bottom:10px">${KL.tt('جدول الأجهزة لكل دور', 'Devices per level')}</h2><div class="tbl-wrap"><table class="tbl"><tr><th>${KL.tt('الدور', 'Level')}</th>${chosen.map((s) => `<th class="num">${esc(KL.L(KL.sys(s)))}</th>`).join('')}<th class="num">${KL.tt('الطول الأقصى', 'Max run')}</th></tr>
        ${m.levels.map((l) => `<tr><td>${esc(KL.L(l.name))}</td>${chosen.map((s) => `<td class="num">${KL.fmt(KL.sum(Object.entries(l.count).filter(([k]) => k.split(':')[0] === s), ([, n]) => n))}</td>`).join('')}<td class="num">${KL.fmt(l.longest, 0)} m</td></tr>`).join('')}
        <tr class="total"><td>${KL.tt('الإجمالي', 'Total')}</td>${chosen.map((s) => `<td class="num">${KL.fmt(KL.design.sysTotal(m, s))}</td>`).join('')}<td></td></tr></table></div></div>`;
    },
    mount(root, c) {
      const p = c.project; app.riserSys = app.riserSys || {};
      root.querySelectorAll('[data-rs]').forEach((b) => b.onclick = () => {
        const avail = p.systems.filter((s) => KL.design.drawnSystems.includes(s));
        let cur = app.riserSys[p.id] || avail.slice(0, 6); const s = b.dataset.rs;
        cur = cur.includes(s) ? cur.filter((x) => x !== s) : cur.concat([s]).slice(-8);
        app.riserSys[p.id] = cur; app.refresh();
      });
    }
  };
})(window.KL);
