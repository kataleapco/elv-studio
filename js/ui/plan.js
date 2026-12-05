/* Drawing renderers: floor plans with engineering symbols, riser diagram, building section stack. */
(function (KL) {
  const U = KL.ui, esc = KL.esc;
  const VAR = { 'Fire:heat': { ar: 'كاشف حرارة', en: 'Heat detector' }, 'Fire:smoke': { ar: 'كاشف دخان', en: 'Smoke detector' }, 'Fire': { ar: 'كاشف دخان', en: 'Smoke detector' }, 'Fire:mcp': { ar: 'كاسر زجاج', en: 'Manual call point' },
    'Fire:snd': { ar: 'جهاز تنبيه صوتي/ضوئي', en: 'Sounder / beacon' }, 'PA/VA': { ar: 'سماعة سقفية', en: 'Ceiling speaker' }, 'PA/VA:horn': { ar: 'بوق', en: 'Horn speaker' }, 'Network': { ar: 'مخرج بيانات', en: 'Data outlet' },
    'Wi-Fi': { ar: 'نقطة Wi-Fi', en: 'Wi-Fi AP' }, 'CCTV': { ar: 'كاميرا IP', en: 'IP camera' }, 'ACS': { ar: 'باب تحكم دخول', en: 'Access-controlled door' }, 'Intrusion': { ar: 'حساس حركة', en: 'PIR detector' },
    'IPTV': { ar: 'مخرج IPTV', en: 'IPTV outlet' }, 'MATV/SMATV': { ar: 'مخرج تلفزيون', en: 'TV outlet' }, 'IP-PBX': { ar: 'هاتف IP', en: 'IP phone' }, 'Intercom': { ar: 'انتركم', en: 'Intercom' },
    'Nurse Call': { ar: 'نداء تمريض', en: 'Nurse call' }, 'GRMS': { ar: 'متحكم غرفة', en: 'Room controller' }, 'Smart Home': { ar: 'وحدة منزل ذكي', en: 'Smart home unit' }, 'Master Clock': { ar: 'ساعة', en: 'Clock' },
    'AV': { ar: 'نظام صوت وصورة', en: 'AV system' }, 'DAS/IBS': { ar: 'هوائي تغطية', en: 'DAS antenna' }, 'Gas Detection': { ar: 'كاشف غاز', en: 'Gas detector' }, 'VESDA': { ar: 'كشف بالشفط', en: 'Aspirating detection' },
    'Leak Detection': { ar: 'كشف تسرب', en: 'Leak detection' }, 'Environmental': { ar: 'حساس حرارة ورطوبة', en: 'Temp/RH sensor' }, 'Industrial Ethernet': { ar: 'سويتش صناعي', en: 'Industrial switch' } };
  U.devName = (key) => KL.L(VAR[key] || VAR[key.split(':')[0]] || KL.sys(key.split(':')[0]));
  const RED = '#FF6B6B';
  U.symbol = function (key, x, y, s, color) {
    const c = color || KL.sys(key.split(':')[0]).color, h = s / 2, sw = s * 0.14;
    const T = (d) => `transform="translate(${x.toFixed(2)} ${y.toFixed(2)})"`;
    switch (key) {
      case 'Network': return `<path ${T()} d="M${-h} ${h * .8}L0 ${-h}L${h} ${h * .8}Z" fill="${c}"/>`;
      case 'Wi-Fi': case 'DAS/IBS': return key === 'Wi-Fi' ? `<g ${T()}><circle r="${h}" fill="none" stroke="${c}" stroke-width="${sw}"/><circle r="${h * .35}" fill="${c}"/></g>` : `<path ${T()} d="M0 ${h}V${-h * .1}M0 ${-h * .1}L${-h} ${-h}M0 ${-h * .1}L${h} ${-h}" stroke="${c}" stroke-width="${sw * 1.2}" fill="none"/>`;
      case 'CCTV': return `<path ${T()} d="M${-h} ${-h * .65}h${s * .62}l${s * .38} ${h * .65}l${-s * .38} ${h * .65}h${-s * .62}z" fill="${c}"/>`;
      case 'Fire': case 'Fire:smoke': return `<g ${T()}><circle r="${h}" fill="var(--plan-bg)" stroke="${RED}" stroke-width="${sw}"/><circle r="${h * .32}" fill="${RED}"/></g>`;
      case 'Fire:heat': return `<g ${T()}><rect x="${-h}" y="${-h}" width="${s}" height="${s}" fill="var(--plan-bg)" stroke="${RED}" stroke-width="${sw}"/><circle r="${h * .32}" fill="${RED}"/></g>`;
      case 'Fire:mcp': return `<g ${T()}><rect x="${-h}" y="${-h}" width="${s}" height="${s}" fill="${RED}"/><path d="M${-h * .5} ${-h * .5}L${h * .5} ${h * .5}M${h * .5} ${-h * .5}L${-h * .5} ${h * .5}" stroke="#fff" stroke-width="${sw}"/></g>`;
      case 'Fire:snd': return `<path ${T()} d="M${-h} ${-h * .7}H${h}L0 ${h}Z" fill="var(--plan-bg)" stroke="${RED}" stroke-width="${sw}"/>`;
      case 'PA/VA': return `<g ${T()}><rect x="${-h}" y="${-h}" width="${s}" height="${s}" rx="${s * .15}" fill="none" stroke="${c}" stroke-width="${sw}"/><circle r="${h * .35}" fill="${c}"/></g>`;
      case 'PA/VA:horn': return `<path ${T()} d="M${-h} ${-h * .35}h${s * .35}l${s * .65} ${-h * .65}v${s}l${-s * .65} ${-h * .65}h${-s * .35}z" fill="${c}"/>`;
      case 'ACS': return `<rect ${T()} x="${-h}" y="${-h * .6}" width="${s}" height="${s * .6}" fill="${c}"/>`;
      case 'Intrusion': return `<path ${T()} d="M${-h} ${h * .4}A${h} ${h} 0 0 1 ${h} ${h * .4}Z" fill="${c}"/>`;
      case 'IPTV': case 'MATV/SMATV': return `<rect ${T()} x="${-h}" y="${-h * .7}" width="${s}" height="${s * .7}" fill="none" stroke="${c}" stroke-width="${sw}"/>`;
      case 'IP-PBX': return `<circle ${T()} r="${h * .7}" fill="${c}"/>`;
      case 'Intercom': return `<g ${T()}><rect x="${-h * .7}" y="${-h}" width="${s * .7}" height="${s}" rx="${s * .12}" fill="${c}"/><circle cy="${-h * .3}" r="${h * .22}" fill="var(--plan-bg)"/></g>`;
      case 'Nurse Call': return `<path ${T()} d="M${-h * .3} ${-h}h${s * .3}v${h * .7}h${h * .7}v${s * .3}h${-h * .7}v${h * .7}h${-s * .3}v${-h * .7}h${-h * .7}v${-s * .3}h${h * .7}z" fill="${c}"/>`;
      case 'GRMS': case 'Gas Detection': return `<path ${T()} d="M0 ${-h}L${h} 0L0 ${h}L${-h} 0Z" fill="${c}"/>`;
      case 'Smart Home': return `<path ${T()} d="M${-h} 0L${-h * .5} ${-h * .87}H${h * .5}L${h} 0L${h * .5} ${h * .87}H${-h * .5}Z" fill="none" stroke="${c}" stroke-width="${sw}"/>`;
      case 'Master Clock': return `<g ${T()}><circle r="${h}" fill="none" stroke="${c}" stroke-width="${sw}"/><path d="M0 0V${-h * .6}M0 0H${h * .45}" stroke="${c}" stroke-width="${sw}"/></g>`;
      case 'AV': return `<g ${T()}><rect x="${-h}" y="${-h * .7}" width="${s}" height="${s * .7 * 2}" fill="none" stroke="${c}" stroke-width="${sw}"/><path d="M${-h * .3} ${-h * .3}L${h * .45} ${h * .1}L${-h * .3} ${h * .5}Z" fill="${c}"/></g>`;
      case 'Environmental': return `<circle ${T()} r="${h * .6}" fill="none" stroke="${c}" stroke-width="${sw * 1.2}"/>`;
      case 'VESDA': case 'Leak Detection': return `<path ${T()} d="M${-h} 0q${h * .5} ${-h} ${h} 0t${h} 0" fill="none" stroke="${c}" stroke-width="${sw * 1.3}"/>`;
      default: return `<rect ${T()} x="${-h * .7}" y="${-h * .7}" width="${s * .7}" height="${s * .7}" fill="${c}"/>`;
    }
  };
  U.legendItems = function (keys) {
    return keys.map((k) => `<span><svg width="18" height="18" viewBox="-1.2 -1.2 2.4 2.4">${U.symbol(k, 0, 0, 1.6)}</svg>${esc(U.devName(k))}</span>`).join('');
  };

  /** Floor plan SVG. opts: {layers:Set(sys), selected:index, labels:true, print:false} */
  U.planSVG = function (model, lv, opts = {}) {
    const g = lv.geom, L = g.L, W = g.W, m = Math.max(4, L * 0.04);
    const s = KL.clamp(Math.max(L, W) / 48, 0.6, 7);
    const layers = opts.layers;
    const vis = (d) => !layers || layers.has(d.sys);
    const fs = (r) => KL.clamp(Math.min(r.w / 7, r.h / 3.2), 0.35, s * 1.2);
    let out = `<defs><pattern id="pg${lv.id}" width="${s * 4}" height="${s * 4}" patternUnits="userSpaceOnUse"><path d="M${s * 4} 0H0V${s * 4}" fill="none" stroke="var(--plan-grid)" stroke-width="${s * 0.05}"/></pattern></defs>`;
    out += `<rect x="${-m}" y="${-m}" width="${L + 2 * m}" height="${W + 2 * m}" fill="url(#pg${lv.id})"/>`;
    if (lv.corridor) out += `<rect class="corr" x="${lv.corridor.x}" y="${lv.corridor.y}" width="${lv.corridor.w}" height="${lv.corridor.h}"/>`;
    const counter = {};
    for (const r of g.rooms) {
      const core = ['stairs', 'telecom', 'plant', 'service'].includes(r.sp.use);
      out += `<rect class="room${core ? ' core' : ''}" x="${r.x.toFixed(2)}" y="${r.y.toFixed(2)}" width="${r.w.toFixed(2)}" height="${r.h.toFixed(2)}" style="stroke-width:${(s * 0.09).toFixed(3)}"/>`;
      if (opts.labels !== false && r.w > s * 1.4 && r.h > s * 1.2) {
        counter[r.sp.code] = (counter[r.sp.code] || 0) + 1;
        const name = KL.L(r.sp) + (r.agg > 1 ? ` ×${r.agg}` : r.sp.count > 1 ? ` ${counter[r.sp.code]}` : '');
        const f = fs(r);
        out += `<text class="rlabel" x="${(r.x + r.w / 2).toFixed(2)}" y="${(r.y + r.h - Math.min(r.h * 0.12, f * 1.4)).toFixed(2)}" font-size="${f.toFixed(2)}" text-anchor="middle">${esc(name.length > r.w / f * 1.9 ? name.slice(0, Math.max(3, Math.floor(r.w / f * 1.9))) + '…' : name)}</text>`;
      }
    }
    // telecom rooms + cable route
    if (!layers || layers.has('Network')) {
      const c = lv.corridor;
      for (const t of lv.trs || []) {
        if (c) out += `<path d="M${t.x.toFixed(2)} ${t.y.toFixed(2)}V${(c.y + c.h / 2).toFixed(2)}" stroke="var(--accent)" stroke-width="${(s * 0.12).toFixed(3)}" stroke-dasharray="${s * 0.5} ${s * 0.35}" fill="none" opacity=".75"/>`;
      }
      if (c) out += `<path d="M${(c.x + s).toFixed(2)} ${(c.y + c.h / 2).toFixed(2)}H${(c.x + c.w - s).toFixed(2)}" stroke="var(--accent)" stroke-width="${(s * 0.12).toFixed(3)}" stroke-dasharray="${s * 0.5} ${s * 0.35}" fill="none" opacity=".75"/>`;
      for (const t of lv.trs || []) out += `<g><rect x="${(t.x - s * 1.4).toFixed(2)}" y="${(t.y - s * 0.8).toFixed(2)}" width="${(s * 2.8).toFixed(2)}" height="${(s * 1.6).toFixed(2)}" rx="${s * 0.2}" fill="var(--accent-bg)" stroke="var(--accent)" stroke-width="${s * 0.1}"/><text x="${t.x.toFixed(2)}" y="${(t.y + s * 0.35).toFixed(2)}" font-size="${(s * 0.85).toFixed(2)}" text-anchor="middle" fill="var(--accent-text)" font-family="var(--mono)">TR-${esc(lv.id)}</text></g>`;
    }
    // devices
    lv.devices.forEach((d, i) => { if (vis(d)) out += `<g class="dev" data-i="${i}">${U.symbol(d.key, d.x, d.y, s)}</g>`; });
    if (opts.selected !== undefined && lv.devices[opts.selected]) { const d = lv.devices[opts.selected]; out += `<circle class="sel" cx="${d.x}" cy="${d.y}" r="${s * 1.25}" stroke-width="${s * 0.14}"/>`; }
    // north arrow & scale bar
    const na = `<g transform="translate(${(L + m * 0.5).toFixed(2)} ${(-m * 0.45).toFixed(2)})"><path d="M0 ${-s}L${s * 0.5} ${s * 0.6}L0 ${s * 0.25}L${-s * 0.5} ${s * 0.6}Z" fill="var(--plan-text)"/><text y="${-s * 1.25}" font-size="${s * 0.8}" text-anchor="middle" fill="var(--plan-text)">N</text></g>`;
    const sb = Math.pow(10, Math.floor(Math.log10(L / 4))); const sbl = sb * (L / 4 / sb >= 5 ? 5 : L / 4 / sb >= 2 ? 2 : 1);
    const scale = `<g transform="translate(0 ${(W + m * 0.55).toFixed(2)})"><rect width="${sbl}" height="${s * 0.3}" fill="var(--plan-text)"/><text x="${sbl + s * 0.5}" y="${s * 0.35}" font-size="${s * 0.8}" fill="var(--plan-text)" font-family="var(--mono)">${KL.fmt(sbl)} m</text></g>`;
    out += na + scale;
    const vb = `${(-m).toFixed(2)} ${(-m).toFixed(2)} ${(L + 2 * m).toFixed(2)} ${(W + 2 * m).toFixed(2)}`;
    const ar = `${(L + 2 * m).toFixed(1)} / ${(W + 2 * m).toFixed(1)}`;
    return `<svg ${opts.id ? `id="${opts.id}"` : ''} class="${opts.cls || ''}" viewBox="${vb}" data-vb="${vb}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(KL.L(lv.name))}" preserveAspectRatio="xMidYMid meet" style="direction:ltr;${opts.id ? `aspect-ratio:${ar};height:auto;max-height:72vh;min-height:260px` : ''}">${out}</svg>`;
  };

  /** Riser diagram for chosen systems. */
  U.riserSVG = function (model, systems) {
    const lv = model.levels, rowH = 46, top = 50, w = 980, h = top + lv.length * rowH + 40;
    const colX = 300, colW = (w - colX - 20) / Math.max(1, systems.length);
    let o = `<rect x="0" y="0" width="${w}" height="${h}" fill="var(--plan-bg)"/>`;
    o += `<text x="20" y="30" font-size="13" fill="var(--plan-text)" font-weight="600">${esc(KL.tt('الدور', 'Level'))}</text><text x="150" y="30" font-size="13" fill="var(--plan-text)" font-weight="600">${esc(KL.tt('غرفة الاتصالات', 'Telecom room'))}</text>`;
    systems.forEach((sid, i) => { o += `<text x="${colX + colW * i + colW / 2}" y="30" font-size="12" text-anchor="middle" fill="${KL.sys(sid).color}" font-weight="600">${esc(KL.L(KL.sys(sid)).slice(0, 18))}</text>`; });
    const mdf = lv.findIndex((l) => l.spaces.some((s) => s.code === 'mdf')) >= 0 ? lv.findIndex((l) => l.spaces.some((s) => s.code === 'mdf')) : lv.length - 1;
    // backbone
    o += `<path d="M190 ${top + 20}V${top + (lv.length - 1) * rowH + 20}" stroke="var(--accent)" stroke-width="3"/>`;
    lv.forEach((l, i) => {
      const y = top + i * rowH;
      o += `<rect x="10" y="${y}" width="${w - 20}" height="${rowH - 6}" rx="6" fill="${i % 2 ? 'transparent' : 'var(--plan-room)'}" stroke="var(--plan-grid)"/>`;
      o += `<text x="22" y="${y + 25}" font-size="13" font-family="var(--mono)" fill="var(--plan-text)">${esc(l.id)}</text><text x="62" y="${y + 25}" font-size="11.5" fill="var(--plan-text)">${esc(KL.L(l.name))}</text>`;
      const isM = i === mdf;
      o += `<rect x="160" y="${y + 8}" width="60" height="24" rx="4" fill="${isM ? 'var(--accent)' : 'var(--accent-bg)'}" stroke="var(--accent)"/><text x="190" y="${y + 25}" font-size="11" text-anchor="middle" font-family="var(--mono)" fill="${isM ? 'var(--accent-ink)' : 'var(--accent-text)'}">${isM ? 'MDF' : 'IDF'}${(l.trs || []).length > 1 ? '×' + l.trs.length : ''}</text>`;
      if (!isM) o += `<text x="228" y="${y + 25}" font-size="10" fill="var(--plan-text)" font-family="var(--mono)">OS2 12F</text>`;
      systems.forEach((sid, j) => {
        const n = KL.sum(Object.entries(l.count).filter(([k]) => k.split(':')[0] === sid), ([, v]) => v);
        if (!n) return;
        const cx = colX + colW * j + colW / 2, c = KL.sys(sid).color;
        o += `<path d="M${cx} ${y + 2}V${y + rowH - 8}" stroke="${c}" stroke-width="1.5" opacity=".5"/><rect x="${cx - 26}" y="${y + 8}" width="52" height="24" rx="12" fill="var(--plan-bg)" stroke="${c}"/><text x="${cx}" y="${y + 25}" font-size="12" text-anchor="middle" font-family="var(--mono)" fill="${c}">${KL.fmt(n)}</text>`;
      });
    });
    o += `<text x="20" y="${h - 14}" font-size="11" fill="var(--plan-text)">${esc(KL.tt('العمود الفقري: ألياف OS2 من MDF إلى كل IDF · الأرقام = عدد الأجهزة في الدور', 'Backbone: OS2 fibre from MDF to every IDF · numbers = devices on level'))}</text>`;
    return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;direction:ltr" role="img" aria-label="Riser">${o}</svg>`;
  };

  /** Building section stack: devices per level by system. */
  U.stack = function (model, systems, href) {
    const keys = systems.filter((s) => KL.design.drawnSystems.includes(s)).slice(0, 8);
    const rows = model.levels.map((l) => {
      const v = keys.map((k) => KL.sum(Object.entries(l.count).filter(([kk]) => kk.split(':')[0] === k), ([, n]) => n));
      return { l, v, t: KL.sum(v) };
    });
    const max = Math.max(1, ...rows.map((r) => r.t));
    const legend = keys.map((k) => `<span class="row" style="gap:6px;font-size:12px;color:var(--soft)">${U.sysDot(k)}${esc(KL.L(KL.sys(k)))}</span>`).join('');
    const body = rows.map((r) => `<a class="stack-row" href="${href(r.l.id)}" style="text-decoration:none"><span class="lv">${esc(r.l.id)}</span><span class="bars">${r.v.map((n, i) => n ? `<i style="width:${(n / max * 100).toFixed(2)}%;background:${KL.sys(keys[i]).color}" title="${esc(KL.L(KL.sys(keys[i])))}: ${n}"></i>` : '').join('')}</span><span class="tot">${KL.fmt(r.t)}</span></a>`).join('');
    return { legend, body };
  };
})(typeof window !== 'undefined' ? window.KL : globalThis.KL);
