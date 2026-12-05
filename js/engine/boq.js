/* Bill of quantities: catalogue rates, per-level breakdown and commercial summary. */
(function (KL) {
  const B = (KL.boq = {});
  const GENERAL = { id: 'General', ar: 'أعمال عامة وخدمات', en: 'General works and services', color: '#94A3B8' };
  B.build = function (model) {
    const project = model.project;
    const groups = {};
    model.items.forEach((it, i) => {
      const s = it.sys === 'General' ? GENERAL : KL.sys(it.sys);
      const g = (groups[s.id] = groups[s.id] || { sys: s.id, ar: s.ar, en: s.en, color: s.color, rows: [], subtotal: 0 });
      const c = KL.data.catalog[it.code] || { ar: it.code, en: it.code, unit: 'ea' };
      const rate = KL.price(it.code);
      const qty = Math.round(it.qty);
      const row = { code: it.code, ar: c.ar, en: c.en, unit: c.unit, qty, rate, total: qty * rate, perLevel: it.perLevel };
      g.rows.push(row); g.subtotal += row.total;
    });
    const order = project.systems.concat(['General']);
    const list = Object.values(groups).sort((a, b) => order.indexOf(a.sys) - order.indexOf(b.sys));
    let n = 0;
    list.forEach((g, gi) => g.rows.forEach((r, ri) => { r.no = `${gi + 1}.${ri + 1}`; n++; }));
    const subtotal = KL.sum(list, (g) => g.subtotal);
    const pct = (k, d) => { const v = KL.rule(k, project); return (v === undefined ? d : v) / 100; };
    const equipment = KL.sum(list.filter((g) => g.sys !== 'General'), (g) => g.subtotal);
    const spares = equipment * pct('spares', 5);
    const contingency = (subtotal + spares) * pct('contingency', 8);
    const profit = (subtotal + spares + contingency) * pct('profit', 10);
    const net = subtotal + spares + contingency + profit;
    const vat = project.vat ? net * 0.15 : 0;
    const levelTotals = {};
    for (const g of list) for (const r of g.rows) for (const [l, q] of Object.entries(r.perLevel || {})) levelTotals[l] = (levelTotals[l] || 0) + q * r.rate;
    return { groups: list, lines: n, subtotal, spares, contingency, profit, net, vat, total: net + vat, levelTotals,
      pct: { spares: pct('spares', 5) * 100, contingency: pct('contingency', 8) * 100, profit: pct('profit', 10) * 100 }, amcYear: net * pct('amc', 4) };
  };
  B.delta = function (oldModel, newModel) {
    const a = {}, b = {};
    oldModel.items.forEach((i) => { a[i.code + '|' + i.sys] = i.qty; });
    newModel.items.forEach((i) => { b[i.code + '|' + i.sys] = i.qty; });
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    const out = [];
    for (const k of keys) { const d = Math.round((b[k] || 0) - (a[k] || 0)); if (d) { const [code, sys] = k.split('|'); out.push({ code, sys, from: Math.round(a[k] || 0), to: Math.round(b[k] || 0), d }); } }
    return out.sort((x, y) => Math.abs(y.d) - Math.abs(x.d));
  };
  B.csv = function (boq) {
    const L = KL.lang === 'ar';
    const rows = [[L ? 'البند' : 'No', L ? 'الرمز' : 'Code', L ? 'النظام' : 'System', L ? 'الوصف' : 'Description', L ? 'الوحدة' : 'Unit', L ? 'الكمية' : 'Qty', L ? 'سعر الوحدة' : 'Rate (SAR)', L ? 'الإجمالي' : 'Total (SAR)']];
    for (const g of boq.groups) for (const r of g.rows) rows.push([r.no, r.code, KL.L(g), KL.L(r), r.unit, r.qty, r.rate, Math.round(r.total)]);
    rows.push([]);
    const lab = (ar, en) => (L ? ar : en);
    rows.push(['', '', '', lab('المجموع', 'Subtotal'), '', '', '', Math.round(boq.subtotal)]);
    rows.push(['', '', '', lab('قطع الغيار', 'Spares') + ` ${boq.pct.spares}%`, '', '', '', Math.round(boq.spares)]);
    rows.push(['', '', '', lab('الطوارئ', 'Contingency') + ` ${boq.pct.contingency}%`, '', '', '', Math.round(boq.contingency)]);
    rows.push(['', '', '', lab('هامش الربح', 'Profit') + ` ${boq.pct.profit}%`, '', '', '', Math.round(boq.profit)]);
    if (boq.vat) rows.push(['', '', '', lab('ضريبة القيمة المضافة 15%', 'VAT 15%'), '', '', '', Math.round(boq.vat)]);
    rows.push(['', '', '', lab('الإجمالي', 'Total'), '', '', '', Math.round(boq.total)]);
    return '﻿' + rows.map((r) => r.map((c) => /[",\n]/.test(String(c)) ? '"' + String(c).replace(/"/g, '""') + '"' : c).join(',')).join('\r\n');
  };
  /** Excel-compatible workbook (SpreadsheetML 2003) with BOQ and per-level sheets. */
  B.xls = function (boq, model) {
    const x = (v) => KL.esc(v);
    const cell = (v, t) => `<Cell${t ? ` ss:StyleID="${t}"` : ''}><Data ss:Type="${typeof v === 'number' ? 'Number' : 'String'}">${x(v)}</Data></Cell>`;
    const head = (arr) => `<Row>${arr.map((h) => cell(h, 'h')).join('')}</Row>`;
    const L = KL.lang === 'ar';
    let s1 = head([L ? 'البند' : 'No', L ? 'الرمز' : 'Code', L ? 'النظام' : 'System', L ? 'الوصف' : 'Description', L ? 'الوحدة' : 'Unit', L ? 'الكمية' : 'Qty', L ? 'سعر الوحدة' : 'Rate', L ? 'الإجمالي' : 'Total']);
    for (const g of boq.groups) { s1 += `<Row>${cell(KL.L(g), 'g')}</Row>`; for (const r of g.rows) s1 += `<Row>${cell(r.no)}${cell(r.code)}${cell(KL.L(g))}${cell(KL.L(r))}${cell(r.unit)}${cell(r.qty)}${cell(r.rate)}${cell(Math.round(r.total))}</Row>`; }
    const sumRow = (l, v) => `<Row>${cell('')}${cell('')}${cell('')}${cell(l, 'h')}${cell('')}${cell('')}${cell('')}${cell(Math.round(v), 'h')}</Row>`;
    s1 += sumRow(L ? 'المجموع' : 'Subtotal', boq.subtotal) + sumRow(L ? 'قطع الغيار' : 'Spares', boq.spares) + sumRow(L ? 'الطوارئ' : 'Contingency', boq.contingency) + sumRow(L ? 'هامش الربح' : 'Profit', boq.profit);
    if (boq.vat) s1 += sumRow('VAT 15%', boq.vat);
    s1 += sumRow(L ? 'الإجمالي' : 'Total', boq.total);
    const lv = model.levels;
    let s2 = head([L ? 'الرمز' : 'Code', L ? 'الوصف' : 'Description'].concat(lv.map((l) => l.id)).concat([L ? 'المجموع' : 'Total']));
    for (const g of boq.groups) for (const r of g.rows) s2 += `<Row>${cell(r.code)}${cell(KL.L(r))}${lv.map((l) => cell(Math.round((r.perLevel || {})[l.id] || 0))).join('')}${cell(r.qty)}</Row>`;
    const ws = (name, rows) => `<Worksheet ss:Name="${x(name)}"><Table>${rows}</Table></Worksheet>`;
    return `<?xml version="1.0" encoding="UTF-8"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Styles><Style ss:ID="h"><Font ss:Bold="1"/><Interior ss:Color="#DDEBF7" ss:Pattern="Solid"/></Style><Style ss:ID="g"><Font ss:Bold="1" ss:Color="#0E7490"/></Style></Styles>${ws('BOQ', s1)}${ws(L ? 'حسب الدور' : 'By level', s2)}</Workbook>`;
  };
})(typeof window !== 'undefined' ? window.KL : globalThis.KL);
