/* UI helpers: icons, scenes, photos, toast, modal, downloads, model cache. */
(function (KL) {
  const U = (KL.ui = {});
  const esc = KL.esc;
  U.$ = (sel, root = document) => root.querySelector(sel);
  U.$$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  // ---------- icons (stroke SVG) ----------
  const P = {
    home: 'M4 11l8-7 8 7v9H4z|M10 20v-5h4v5', grid: 'M3 3h7v9H3z|M14 3h7v5h-7z|M14 12h7v9h-7z|M3 16h7v5H3z', sliders: 'M4 6h10|M18 6h2|M4 12h4|M12 12h8|M4 18h12|M20 18h0|M14 4v4|M8 10v4|M16 16v4',
    map: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z|M9 3v15|M15 6v15', riser: 'M6 3v18|M18 3v18|M6 7h12|M6 12h12|M6 17h12', calc: 'M5 3h14v18H5z|M8 7h8|M8 11h2|M12 11h2|M16 11h0|M8 15h2|M12 15h2|M8 18h2|M12 18h4',
    chat: 'M4 5h16v11H9l-5 4z|M8 10h8', table: 'M3 4h18v16H3z|M3 10h18|M9 10v10', check: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18|M8 12l3 3 5-6', wrench: 'M14 6l4 4-9 9H5v-4z|M12 8l4 4',
    print: 'M7 9V3h10v6|M3 9h18v8H3z|M7 14h10v7H7z', book: 'M4 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4z|M20 4h-6|M20 4v14h-6', search: 'M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14|M20 20l-4-4',
    plus: 'M12 5v14|M5 12h14', x: 'M6 6l12 12|M18 6L6 18', copy: 'M8 8h12v12H8z|M4 16V4h12', download: 'M12 4v11|M7 10l5 5 5-5|M5 20h14', upload: 'M12 20V9|M7 14l5-5 5 5|M5 4h14',
    trash: 'M4 7h16|M10 11v6|M14 11v6|M6 7l1 13h10l1-13|M9 7V4h6v3', undo: 'M9 14L4 9l5-5|M4 9h11a5 5 0 0 1 0 10h-3', redo: 'M15 14l5-5-5-5|M20 9H9a5 5 0 0 0 0 10h3',
    sun: 'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8|M12 2v2|M12 20v2|M4 12H2|M22 12h-2|M5 5l1.5 1.5|M17.5 17.5L19 19|M5 19l1.5-1.5|M17.5 6.5L19 5', moon: 'M20 14A8 8 0 1 1 10 4a7 7 0 0 0 10 10z',
    globe: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18|M3 12h18|M12 3c3 3 3 15 0 18|M12 3c-3 3-3 15 0 18', more: 'M5 12h.01|M12 12h.01|M19 12h.01', folder: 'M3 6h6l2 2h10v11H3z',
    play: 'M7 4l12 8-12 8z', zoomin: 'M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14|M20 20l-4-4|M11 8v6|M8 11h6', zoomout: 'M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14|M20 20l-4-4|M8 11h6', fit: 'M4 9V4h5|M20 9V4h-5|M4 15v5h5|M20 15v5h-5',
    alert: 'M12 3l9 16H3z|M12 10v4|M12 17h.01', bolt: 'M13 2L4 14h7l-1 8 9-12h-7z', save: 'M5 3h12l4 4v14H5z|M8 3v5h8|M8 14h8v7H8z', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z|M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6',
    chevron: 'M9 6l6 6-6 6', menu: 'M4 6h16|M4 12h16|M4 18h16', spark: 'M12 3l1.8 4.7 4.7 1.8-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z|M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z',
    settings: 'M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6|M12 2v3|M12 19v3|M4.9 4.9l2.1 2.1|M17 17l2.1 2.1|M2 12h3|M19 12h3|M4.9 19.1L7 17|M17 7l2.1-2.1', mic: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z|M5 11a7 7 0 0 0 14 0|M12 18v3',
    file: 'M6 3h9l4 4v14H6z|M14 3v5h5|M9 13h6|M9 17h6', cert: 'M5 4h14v11H5z|M9 15l-1 6 4-2 4 2-1-6|M8 8h8|M8 11h5', clip: 'M9 4h6v3H9z|M7 6H5v15h14V6h-2|M9 12l2 2 4-4', back: 'M15 6l-6 6 6 6', building: 'M4 21V5l8-3v19|M12 8h8v13|M7 8h2|M7 12h2|M7 16h2|M15 12h2|M15 16h2'
  };
  U.icon = (name, size = 18, cls = '') => `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${(P[name] || '').split('|').map((d) => `<path d="${d}"/>`).join('')}</svg>`;

  // ---------- photos (Wikimedia Commons, CC licences) ----------
  U.photos = {
    hotel: ['Hotel_Exterior.jpg', 'Jowie Wong', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'],
    villa: ['Villa_Mairea1.jpg', 'Leon', 'CC BY 2.0', 'https://creativecommons.org/licenses/by/2.0/'],
    data: ['Equinix_DA11_Exterior.jpg', 'Andrew nyr', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'],
    apartment: ['Firenze-apartment-building-0899.jpg', 'Vladimir Menkov', 'CC BY-SA 2.5', 'https://creativecommons.org/licenses/by-sa/2.5/'],
    residential: ['Apartment_building-_modern_tower.jpg', 'Mia Gaitanidis', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'],
    factory: ['Exterior_Factory.jpg', 'AstridMitch', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'],
    office: ['Modern_Office.jpg', 'Hardik jadeja', 'Public domain', 'https://creativecommons.org/publicdomain/mark/1.0/']
  };
  U.visual = function (tplId, opts = {}) {
    const tpl = KL.tpl(tplId);
    const usePhoto = opts.photo !== false && tpl && tpl.photo && KL.store.settings().photos !== false;
    if (usePhoto) {
      const c = U.photos[tpl.photo];
      const credit = opts.credit && c ? `<span class="credit">© <a href="https://commons.wikimedia.org/wiki/File:${esc(c[0])}" target="_blank" rel="noopener">${esc(c[1])}</a> · <a href="${c[3]}" target="_blank" rel="noopener">${esc(c[2])}</a></span>` : '';
      return `<img src="assets/photos/${tpl.photo}.webp" alt="${esc(KL.L(tpl))}" loading="lazy">${credit}`;
    }
    return U.scene(tplId);
  };

  // ---------- illustrated scenes (flat SVG) ----------
  const win = (id, w, h, rw, rh, col) => `<pattern id="${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse"><rect x="${(w - rw) / 2}" y="${(h - rh) / 2}" width="${rw}" height="${rh}" fill="${col}"/></pattern>`;
  const palm = (x, y, h, c) => `<g fill="${c}"><rect x="${x}" y="${y}" width="3" height="${h}"/><path d="M${x + 1.5} ${y}c-14-2-20 4-24 10 8-6 16-6 24-8zM${x + 1.5} ${y}c14-2 20 4 24 10-8-6-16-6-24-8zM${x + 1.5} ${y + 1}c-4-10-12-12-18-12 8 3 12 7 18 12zM${x + 1.5} ${y + 1}c4-10 12-12 18-12-8 3-12 7-18 12z"/></g>`;
  const SC = {
    hotel: (u) => `<defs>${win(u + 'w', 8, 10, 5, 6, '#FFD38A')}</defs><rect width="320" height="200" fill="#1E2A5A"/><rect y="70" width="320" height="50" fill="#5C3F8F"/><rect y="110" width="320" height="40" fill="#C8627A"/><rect y="140" width="320" height="30" fill="#F4A261"/><circle cx="250" cy="146" r="26" fill="#FFD38A"/><g fill="#F2F4FF"><circle cx="40" cy="30" r="1.2"/><circle cx="90" cy="18" r="1"/><circle cx="200" cy="26" r="1.2"/><circle cx="280" cy="40" r="1"/></g><rect x="118" y="26" width="64" height="150" fill="#141B38"/><rect x="122" y="34" width="56" height="136" fill="url(#${u}w)"/><rect x="114" y="20" width="72" height="8" fill="#0D1330"/><rect x="84" y="148" width="132" height="32" fill="#1B2550"/><rect x="90" y="154" width="120" height="20" fill="url(#${u}w)" opacity=".8"/><rect x="136" y="164" width="28" height="16" fill="#FFE7B0"/>${palm(54, 140, 40, '#0D1330')}${palm(248, 144, 36, '#0D1330')}<rect y="178" width="320" height="22" fill="#0D1330"/>`,
    data: (u) => `<defs>${win(u + 'w', 6, 14, 2, 10, '#22D3EE')}</defs><rect width="320" height="200" fill="#061726"/><g stroke="#0F2E45"><path d="M0 40H320M0 80H320M60 0V200M140 0V200M220 0V200M300 0V200"/></g><circle cx="70" cy="40" r="14" fill="#DDE8F5" opacity=".85"/><rect x="30" y="96" width="260" height="84" fill="#0C2536"/><rect x="30" y="92" width="260" height="6" fill="#123A52"/><rect x="40" y="108" width="150" height="56" fill="url(#${u}w)" opacity=".9"/><rect x="200" y="108" width="80" height="56" fill="#0A1E2D"/><rect x="210" y="116" width="26" height="40" fill="#123A52"/><rect x="244" y="116" width="26" height="40" fill="#123A52"/><g fill="#0FB5A6"><circle cx="223" cy="126" r="3"/><circle cx="257" cy="126" r="3"/></g><g fill="#16405A"><rect x="50" y="78" width="30" height="14"/><rect x="90" y="78" width="30" height="14"/><rect x="130" y="78" width="30" height="14"/><rect x="230" y="70" width="40" height="22"/></g><g fill="none" stroke="#22D3EE" stroke-width="1.4"><circle cx="65" cy="85" r="5"/><circle cx="105" cy="85" r="5"/><circle cx="145" cy="85" r="5"/></g><rect y="180" width="320" height="20" fill="#04101B"/><rect x="30" y="182" width="260" height="2" fill="#22D3EE" opacity=".6"/>`,
    residential: (u) => `<defs><pattern id="${u}w" width="14" height="16" patternUnits="userSpaceOnUse"><rect x="2" y="3" width="10" height="8" fill="#5B7BA0"/><rect y="12" width="14" height="2" fill="#B9A27A"/></pattern></defs><rect width="320" height="200" fill="#8EC5E8"/><rect y="120" width="320" height="40" fill="#B5D9EF"/><circle cx="262" cy="42" r="18" fill="#FFE08A"/><g fill="#fff" opacity=".85"><ellipse cx="70" cy="40" rx="26" ry="8"/><ellipse cx="90" cy="34" rx="18" ry="8"/></g><rect x="96" y="40" width="128" height="140" fill="#E9D8B4"/><rect x="92" y="34" width="136" height="8" fill="#CDB892"/><rect x="104" y="50" width="112" height="112" fill="url(#${u}w)"/><rect x="146" y="160" width="28" height="20" fill="#5B4A33"/><rect x="60" y="120" width="36" height="60" fill="#D9C7A0"/><rect x="224" y="110" width="40" height="70" fill="#D9C7A0"/><rect y="178" width="320" height="22" fill="#CDB892"/><rect x="200" y="182" width="30" height="10" rx="3" fill="#C0392B"/>`,
    villa: () => `<rect width="320" height="200" fill="#F7C59F"/><rect y="90" width="320" height="40" fill="#F4B183"/><circle cx="70" cy="80" r="22" fill="#FFF1D6"/><path d="M0 140C60 120 120 128 180 138S280 126 320 132V200H0Z" fill="#E8A87C"/><rect x="40" y="150" width="240" height="30" fill="#EADBC0"/><rect x="96" y="96" width="132" height="58" fill="#F6EEDF"/><rect x="128" y="70" width="80" height="30" fill="#F6EEDF"/><rect x="124" y="66" width="88" height="6" fill="#D8C6A6"/><rect x="92" y="92" width="140" height="6" fill="#D8C6A6"/><g fill="#3F4A66"><rect x="106" y="108" width="28" height="22"/><rect x="146" y="108" width="40" height="34"/><rect x="196" y="108" width="22" height="22"/><rect x="138" y="78" width="22" height="14"/><rect x="172" y="78" width="26" height="14"/></g><rect x="150" y="112" width="32" height="26" fill="#FFD38A" opacity=".6"/>${palm(252, 96, 58, '#4F7A3A')}<rect y="180" width="320" height="20" fill="#D9A06E"/>`,
    compound: () => `<rect width="320" height="200" fill="#A7D3F2"/><rect y="70" width="320" height="130" fill="#9CCB7A"/><rect x="20" y="78" width="280" height="112" fill="none" stroke="#E9DCC0" stroke-width="5"/><path d="M30 132H290M160 84V186" stroke="#D7D1C3" stroke-width="7"/><g fill="#F6EEDF"><rect x="40" y="94" width="30" height="24"/><rect x="82" y="94" width="30" height="24"/><rect x="190" y="94" width="30" height="24"/><rect x="232" y="94" width="30" height="24"/><rect x="40" y="146" width="30" height="24"/><rect x="82" y="146" width="30" height="24"/><rect x="190" y="146" width="30" height="24"/><rect x="232" y="146" width="30" height="24"/></g><g fill="#C9785A"><rect x="38" y="90" width="34" height="6"/><rect x="80" y="90" width="34" height="6"/><rect x="188" y="90" width="34" height="6"/><rect x="230" y="90" width="34" height="6"/><rect x="38" y="142" width="34" height="6"/><rect x="80" y="142" width="34" height="6"/><rect x="188" y="142" width="34" height="6"/><rect x="230" y="142" width="34" height="6"/></g><rect x="128" y="96" width="24" height="26" fill="#4FA3C7"/><g fill="#4F8A3A"><circle cx="128" cy="160" r="8"/><circle cx="276" cy="124" r="7"/><circle cx="26" cy="124" r="6"/><circle cx="176" cy="164" r="7"/></g>`,
    factory: (u) => `<defs>${win(u + 'w', 12, 8, 8, 3, '#FFB86B')}</defs><rect width="320" height="200" fill="#3D405B"/><rect y="100" width="320" height="40" fill="#81587A"/><rect y="130" width="320" height="30" fill="#E07A5F"/><circle cx="70" cy="132" r="20" fill="#F2CC8F"/><rect x="228" y="44" width="12" height="90" fill="#22263A"/><rect x="250" y="64" width="10" height="70" fill="#22263A"/><g fill="#C9CCD8" opacity=".5"><circle cx="236" cy="36" r="8"/><circle cx="246" cy="26" r="10"/></g><path d="M30 180V130L60 112V130L90 112V130L120 112V130L150 112V130L180 112V180Z" fill="#2A2F45"/><rect x="36" y="140" width="138" height="30" fill="url(#${u}w)"/><rect x="186" y="120" width="104" height="60" fill="#232839"/><rect x="194" y="150" width="26" height="30" fill="#3A4160"/><rect x="226" y="150" width="26" height="30" fill="#3A4160"/><rect y="180" width="320" height="20" fill="#1A1D2B"/>`,
    office: (u) => `<defs>${win(u + 'w', 7, 7, 5, 4, '#9ED8F5')}</defs><rect width="320" height="200" fill="#20335E"/><rect y="120" width="320" height="60" fill="#3E5C8C"/><circle cx="60" cy="50" r="16" fill="#F8E7B6"/><rect x="130" y="12" width="70" height="168" fill="#172748"/><rect x="134" y="18" width="62" height="156" fill="url(#${u}w)"/><rect x="200" y="60" width="50" height="120" fill="#22355C"/><rect x="204" y="66" width="42" height="108" fill="url(#${u}w)" opacity=".7"/><rect x="88" y="80" width="42" height="100" fill="#1B2C50"/><rect x="92" y="86" width="34" height="88" fill="url(#${u}w)" opacity=".6"/><rect y="178" width="320" height="22" fill="#101B33"/>`,
    hospital: (u) => `<defs>${win(u + 'w', 10, 10, 6, 5, '#7FB6E0')}</defs><rect width="320" height="200" fill="#CFE8F5"/><rect y="130" width="320" height="50" fill="#BFE0C9"/><rect x="70" y="60" width="180" height="120" fill="#F7FAFC"/><rect x="76" y="70" width="168" height="80" fill="url(#${u}w)"/><rect x="140" y="34" width="40" height="30" fill="#F7FAFC"/><rect x="155" y="38" width="10" height="22" fill="#E53E3E"/><rect x="149" y="44" width="22" height="10" fill="#E53E3E"/><rect x="138" y="152" width="44" height="28" fill="#5BA4D8"/><rect y="178" width="320" height="22" fill="#9FB7C7"/>`,
    school: (u) => `<defs>${win(u + 'w', 14, 12, 9, 7, '#6C8EBF')}</defs><rect width="320" height="200" fill="#BFE3F7"/><circle cx="270" cy="40" r="16" fill="#FFE08A"/><rect y="150" width="320" height="50" fill="#8CC46B"/><rect x="50" y="80" width="220" height="80" fill="#F3D9A4"/><path d="M40 82L160 44 280 82Z" fill="#C0583F"/><rect x="58" y="92" width="204" height="44" fill="url(#${u}w)"/><rect x="146" y="128" width="28" height="32" fill="#7A4E2D"/><rect x="156" y="20" width="2" height="30" fill="#555"/><rect x="158" y="20" width="18" height="11" fill="#2F855A"/><rect y="178" width="320" height="22" fill="#C9B28A"/>`,
    mall: (u) => `<defs>${win(u + 'w', 20, 14, 16, 10, '#FFE3A3')}</defs><rect width="320" height="200" fill="#2C2350"/><rect y="110" width="320" height="50" fill="#5A3E86"/><rect x="30" y="76" width="260" height="104" fill="#3B2F66"/><rect x="38" y="104" width="244" height="44" fill="url(#${u}w)"/><rect x="120" y="60" width="80" height="20" rx="4" fill="#F5B544"/><rect x="136" y="150" width="48" height="30" fill="#FFE3A3" opacity=".9"/><rect y="178" width="320" height="22" fill="#1B1534"/>`,
    mosque: () => `<rect width="320" height="200" fill="#F6C28B"/><rect y="110" width="320" height="50" fill="#E9A66C"/><circle cx="250" cy="50" r="12" fill="#FFF5DC"/><rect x="80" y="110" width="160" height="70" fill="#F7EBD3"/><path d="M110 112a50 46 0 0 1 100 0Z" fill="#E7D3AE"/><rect x="62" y="56" width="14" height="124" fill="#F7EBD3"/><path d="M62 56l7-18 7 18z" fill="#E7D3AE"/><rect x="244" y="56" width="14" height="124" fill="#F7EBD3"/><path d="M244 56l7-18 7 18z" fill="#E7D3AE"/><g fill="#5B4A33"><path d="M140 180v-26a20 20 0 0 1 40 0v26z"/><path d="M98 160v-14a8 8 0 0 1 16 0v14z"/><path d="M206 160v-14a8 8 0 0 1 16 0v14z"/></g><rect y="178" width="320" height="22" fill="#C98E5A"/>`,
    logistics: () => `<rect width="320" height="200" fill="#9DB8D6"/><rect y="120" width="320" height="60" fill="#B9CCE0"/><rect x="30" y="86" width="260" height="94" fill="#D5DCE6"/><path d="M30 86L160 64 290 86Z" fill="#A9B4C4"/><g fill="#5E6B80"><rect x="50" y="130" width="40" height="50"/><rect x="104" y="130" width="40" height="50"/><rect x="158" y="130" width="40" height="50"/><rect x="212" y="130" width="40" height="50"/></g><rect x="240" y="150" width="58" height="22" fill="#F0B54A"/><rect x="290" y="156" width="20" height="16" fill="#D99A2B"/><g fill="#2D3748"><circle cx="252" cy="174" r="5"/><circle cx="296" cy="174" r="5"/></g><rect y="178" width="320" height="22" fill="#7A8699"/>`
  };
  let sceneN = 0;
  U.scene = (tplId) => { const u = 'sc' + (++sceneN); const f = SC[tplId] || SC.office; return `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(KL.L(KL.tpl(tplId) || {}))}">${f(u)}</svg>`; };

  // ---------- feedback ----------
  U.toast = function (msg, ms = 2600) {
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t);
    setTimeout(() => t.remove(), ms);
  };
  U.modal = function (html, onMount) {
    const bg = document.createElement('div'); bg.className = 'modal-bg';
    bg.innerHTML = `<div class="modal" role="dialog" aria-modal="true">${html}</div>`;
    const close = () => { bg.remove(); document.removeEventListener('keydown', key); };
    const key = (e) => { if (e.key === 'Escape') close(); };
    bg.addEventListener('mousedown', (e) => { if (e.target === bg) close(); });
    document.addEventListener('keydown', key);
    document.body.appendChild(bg);
    if (onMount) onMount(bg.firstChild, close);
    return close;
  };
  U.download = function (name, content, type = 'text/plain;charset=utf-8') {
    const blob = content instanceof Blob ? content : new Blob([content], { type });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
  U.copy = async function (text) {
    try { await navigator.clipboard.writeText(text); U.toast(KL.tt('تم النسخ', 'Copied')); }
    catch (e) { const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); U.toast(KL.tt('تم النسخ', 'Copied')); } catch (x) { U.toast(KL.tt('تعذر النسخ', 'Copy failed')); } ta.remove(); }
  };
  U.safeName = (s) => String(s).replace(/[^\p{L}\p{N} ._-]+/gu, '').trim().replace(/\s+/g, ' ') || 'project';

  // ---------- model cache ----------
  const cache = { key: null, model: null, boq: null };
  U.model = function (project) {
    const key = project.id + '|' + (project.updatedAt || '') + '|' + KL.lang + '|' + JSON.stringify(KL.store.rules()) + JSON.stringify(KL.store.prices());
    if (cache.key !== key) { cache.key = key; cache.model = KL.design.generate(project); cache.boq = KL.boq.build(cache.model); }
    return cache.model;
  };
  U.boq = function (project) { U.model(project); return cache.boq; };
  U.invalidate = () => { cache.key = null; };

  // ---------- small render helpers ----------
  U.chips = (arr) => arr.map((c) => `<span class="chip ${c[1] || ''}">${c[0]}</span>`).join('');
  U.sysDot = (sid) => `<i class="dot" style="background:${KL.sys(sid).color}"></i>`;
  U.levelChips = (model) => U.chips([[KL.design.levelLabel(model)], [`${KL.fmt(model.totalArea)} m²`], [`${model.project.systems.length} ${KL.tt('نظامًا', 'systems')}`], [`Rev ${esc(model.project.rev)}`, 'warn']]);
})(typeof window !== 'undefined' ? window.KL : globalThis.KL);
