/* Question simulator view. */
(function (KL) {
  const U = KL.ui, esc = KL.esc, I = (n, s) => U.icon(n, s), V = KL.views = KL.views || {}, app = KL.app;
  const S = (app.sim = app.sim || { A: null, cat: 'calc', filter: '' });
  const hist = () => { try { return JSON.parse(localStorage.getItem('kl.simHistory') || '[]'); } catch (e) { return []; } };
  const pushHist = (q) => { try { const h = [q].concat(hist().filter((x) => x !== q)).slice(0, 12); localStorage.setItem('kl.simHistory', JSON.stringify(h)); } catch (e) { /* ignore */ } };

  U.answerHTML = function (A, opts = {}) {
    if (!A) return '';
    const T = KL.tt, conf = Math.round((A.conf || 0) * 100);
    const srcLab = { q: T('من السؤال', 'from question'), p: T('من المشروع', 'from project'), d: T('افتراضي', 'default'), h: T('من السؤال السابق', 'from previous') };
    let h = `<div class="col" style="gap:14px">`;
    if (!opts.print) h += `<div class="row" style="gap:6px"><span class="chip accent mono">intent: ${esc(A.intent.id)}</span><span class="chip ${conf >= 70 ? 'ok' : conf >= 50 ? 'warn' : 'danger'}">${T('الثقة', 'Confidence')} ${conf}%</span>${A.sys && A.sys !== 'General' ? `<span class="chip">${U.sysDot(A.sys)}${esc(KL.L(KL.sys(A.sys)))}</span>` : ''}${(A.refs || []).filter(Boolean).map((r) => `<span class="chip">${esc(r)}</span>`).join('')}</div>`;
    if (A.followUp && !opts.print) h += `<div class="note info">${T('فهمته كمتابعة لسؤالك السابق:', 'Understood as a follow-up to:')} «${esc(A.prev || '')}»</div>`;
    h += `<h2 style="font-size:18px">${esc(A.title)}</h2>`;
    const assumed = (A.inputs || []).filter((i) => i.src === 'd');
    if (assumed.length && !opts.print && A.intent.kind === 'calc') h += `<div class="row" style="gap:6px"><span class="muted" style="font-size:12.5px">${T('افترضتُ:', 'I assumed:')}</span>${assumed.map((i) => `<button class="assume-chip" data-assume="${esc(i.label)}">${esc(i.label)} = <b class="mono">${esc(typeof i.value === 'number' ? KL.fmt(i.value, 3) : i.value)} ${esc(i.unit || '')}</b> ✎</button>`).join('')}</div>`;
    if (A.question && opts.print) h += `<div class="muted">${T('السؤال', 'Question')}: ${esc(A.question)}</div>`;
    if (!opts.print && conf < 55 && A.alts && A.alts.length) h += `<div class="note warn">${T('هل تقصد:', 'Did you mean:')} ${A.alts.map((x) => `<button class="q-chip" data-intent="${esc(x.id)}" style="margin:2px">${esc(KL.L(x))}</button>`).join('')}</div>`;
    if (A.needsProject) h += `<div class="note info">${T('افتح مشروعًا من «مشاريعي» ثم اسأل مرة أخرى؛ هذا السؤال يُجاب من بيانات المشروع.', 'Open a project from My projects and ask again; this answer comes from project data.')}</div>`;
    const hasSteps = A.steps && A.steps.length;
    if ((A.inputs && A.inputs.length) || hasSteps) {
      h += `<div class="row top" style="gap:14px">`;
      if (A.inputs && A.inputs.length) h += `<div style="flex:1 1 250px;min-width:0"><h3 class="muted" style="font-size:13px;margin-bottom:6px">${T('المدخلات', 'Inputs')}</h3>${A.inputs.map((i) => `<div class="row between nowrap" style="padding:7px 0;border-bottom:1px solid var(--line);font-size:13px;gap:8px"><span class="soft flex1">${esc(i.label)}</span><span class="mono">${esc(typeof i.value === 'number' ? KL.fmt(i.value, 3) : i.value)} ${esc(i.unit || '')}</span>${opts.print ? '' : `<span class="src ${i.src}">${srcLab[i.src] || ''}</span>`}</div>`).join('')}</div>`;
      if (hasSteps) h += `<div style="flex:1.4 1 320px;min-width:0"><h3 class="muted" style="font-size:13px;margin-bottom:6px">${T('المعادلة والتعويض', 'Formula and substitution')}</h3>${U.formula(A.steps)}</div>`;
      h += `</div>`;
    }
    if (A.main) h += `<div class="result"><div><small>${esc(A.mainLabel || T('النتيجة', 'Result'))}</small><b>${esc(A.main)}</b></div>${(A.kpis || []).map(([k, v]) => `<span class="sep"></span><div><small>${esc(k)}</small><div style="font-size:16px;font-weight:600;color:var(--accent-text)">${esc(v)}</div></div>`).join('')}${A.verdict !== undefined ? `<span class="sep"></span><span class="chip ${A.verdict ? 'ok' : 'danger'}" style="font-size:14px">${A.verdict ? T('مطابق ✓', 'Pass ✓') : T('غير مطابق ✗', 'Fail ✗')}</span>` : ''}</div>`;
    if (A.dori !== undefined) h += `<div><div class="dori" style="max-width:360px">${[1, 2, 3, 4].map((n) => `<i class="${A.dori >= n ? 'on' : ''}"></i>`).join('')}</div><div class="muted" style="font-size:12px;margin-top:4px">${T('كشف · مراقبة · تمييز · تعرّف', 'Detect · Observe · Recognize · Identify')}</div></div>`;
    if (A.acc) h += `<div class="note ok"><b>${T('معايير القبول والقيم المتوقعة:', 'Acceptance criteria and expected values:')}</b> ${esc(A.acc)}</div>`;
    if (A.list && A.list.length) h += `<ol style="margin:0;padding-inline-start:20px;line-height:1.9">${A.list.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>`;
    for (const t of [A.table, A.table2].filter(Boolean)) h += `<div class="tbl-wrap"><table class="tbl"><tr>${t.head.map((x, i) => `<th class="${i ? 'num' : ''}">${esc(x)}</th>`).join('')}</tr>${t.rows.map((r) => `<tr>${r.map((x, i) => `<td class="${i ? 'num' : ''}">${esc(x)}</td>`).join('')}</tr>`).join('')}</table></div>`;
    if (A.notes && A.notes.length) h += `<div class="soft" style="font-size:13px;line-height:1.8"><b>${T('الفرضيات والملاحظات:', 'Assumptions and notes:')}</b> ${A.notes.map(esc).join(' ')}</div>`;
    h += `</div>`;
    return h;
  };

  /** Autocomplete dropdown for an input. onPick(text) */
  U.autocomplete = function (inp, onPick) {
    const wrap = inp.closest('form') || inp.parentNode; wrap.style.position = 'relative';
    let box = null, items = [], sel = -1, t = null;
    const close = () => { if (box) box.remove(); box = null; sel = -1; };
    const draw = () => {
      const v = inp.value.trim();
      const hs = hist().filter((x) => v && KL.qa.norm(x).includes(KL.qa.norm(v)) && x !== v).slice(0, 2).map((x) => ({ text: x, hist: true }));
      items = hs.concat(KL.qa.suggest(v, 6).filter((x) => x.text !== v)).slice(0, 7);
      if (!items.length || document.activeElement !== inp) return close();
      if (!box) { box = document.createElement('div'); box.className = 'ac'; wrap.appendChild(box); }
      box.innerHTML = items.map((x, i) => `<button type="button" data-i="${i}" class="${i === sel ? 'on' : ''}">${I(x.hist ? 'undo' : 'spark', 14)}<span class="flex1">${esc(x.text)}</span>${x.it ? `<span class="chip" style="font-size:11px">${esc(KL.L(x.it).slice(0, 26))}</span>` : ''}</button>`).join('');
      box.onmousedown = (e) => { const b = e.target.closest('[data-i]'); if (!b) return; e.preventDefault(); const x = items[+b.dataset.i]; close(); onPick(x.text); };
    };
    inp.addEventListener('input', () => { clearTimeout(t); sel = -1; t = setTimeout(draw, 120); });
    inp.addEventListener('blur', () => setTimeout(close, 150));
    if (wrap.tagName === 'FORM') wrap.addEventListener('submit', () => { clearTimeout(t); close(); });
    inp.addEventListener('keydown', (e) => {
      if (!box) return;
      if (e.key === 'ArrowDown') { sel = Math.min(items.length - 1, sel + 1); draw(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { sel = Math.max(-1, sel - 1); draw(); e.preventDefault(); }
      else if (e.key === 'Enter' && sel >= 0) { e.preventDefault(); e.stopPropagation(); const x = items[sel]; close(); onPick(x.text); }
      else if (e.key === 'Escape') close();
    });
  };
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  U.voice = function (btn, onText) {
    if (!SR) { btn.style.display = 'none'; return; }
    let rec = null;
    btn.onclick = () => {
      if (rec) { rec.stop(); return; }
      rec = new SR(); rec.lang = KL.lang === 'ar' ? 'ar-SA' : 'en-US'; rec.interimResults = false; rec.maxAlternatives = 1;
      btn.classList.add('on');
      rec.onresult = (e) => onText(e.results[0][0].transcript);
      rec.onerror = () => U.toast(KL.tt('تعذر الإدخال الصوتي', 'Voice input unavailable'));
      rec.onend = () => { btn.classList.remove('on'); rec = null; };
      rec.start();
    };
  };

  V.sim = {
    title: () => KL.tt('محاكي الأسئلة', 'Question simulator'),
    render(c) {
      if (!KL.qa.intents) KL.qa.build();
      S.thread = S.thread || [];
      if (!S.A && S.thread.length) S.A = S.thread[S.thread.length - 1];
      const cats = KL.qa.categories(), T = KL.tt;
      const calcSys = Object.keys(cats).filter((k) => k.startsWith('calc:'));
      const sysSys = Object.keys(cats).filter((k) => k.startsWith('sys:'));
      const catBtn = (k, label, n) => `<button class="bank-cat ${S.cat === k ? 'on' : ''}" data-cat="${esc(k)}"><span>${label}</span><span class="mono" style="font-size:12px">${n}</span></button>`;
      let list = (S.cat === 'calc' ? calcSys.flatMap((k) => cats[k]) : cats[S.cat] || []);
      if (S.filter) { const q = KL.qa.norm(S.filter); list = KL.qa.intents.filter((i) => KL.qa.norm(KL.L(i) + ' ' + i.forms.join(' ')).includes(q)); }
      const A = S.A, older = S.thread.filter((x) => x !== A).slice(-10).reverse();
      const ex = [T('كم مساحة تخزين أحتاج لـ 100 كاميرا 4 ميجا لمدة 30 يوم؟', 'Storage for 100 cameras at 4 Mbps for 30 days?'), T('ولو 60 يوم؟', 'and with 60 days?'), T('كم كمرة لممر طوله ستين متر', 'cameras for a 60 m corridor'), T('هل الترى يكفي 200 كابل؟', 'is a tray enough for 200 cables?'), T('ماذا لو زدنا دورين؟', 'what if we add two floors?'), T('مقارنة تقنيات الكاميرات', 'compare CCTV options')];
      return `<div class="split">
        <aside class="side col" style="flex:1 1 250px;max-width:300px">
          <div class="card"><div class="card-head"><h2>${T('بنك الأسئلة', 'Question bank')}</h2><span class="chip accent mono">${KL.fmt(KL.qa.intents.length)}</span></div>
            <input type="search" id="bankQ" placeholder="${T('ابحث في الأسئلة…', 'Filter questions…')}" value="${esc(S.filter)}" style="margin-bottom:8px">
            ${catBtn('calc', T('الحسابات الهندسية', 'Engineering calculators'), calcSys.reduce((a, k) => a + cats[k].length, 0))}
            ${catBtn('project', T('أسئلة عن المشروع وماذا لو', 'Project & what-if'), (cats.project || []).length)}
            <div class="nav-sep" style="padding-inline:4px">${T('حسب النظام', 'By system')} · ${T('31 نوع سؤال لكل نظام', '31 question types each')}</div>
            <div class="bank-scroll">${sysSys.map((k) => catBtn(k, `${U.sysDot(k.slice(4))} ${esc(KL.L(KL.sys(k.slice(4))))}`, cats[k].length)).join('')}</div>
          </div>
          <div class="card"><div class="card-head"><h2>${T('آخر الأسئلة', 'Recent questions')}</h2><button class="btn sm" id="clrH">${T('مسح', 'Clear')}</button></div>${hist().slice(0, 8).map((q) => `<button class="bank-cat" data-q="${esc(q)}">${esc(q)}</button>`).join('') || `<div class="muted" style="font-size:13px">${T('لا يوجد بعد', 'None yet')}</div>`}</div>
        </aside>
        <section class="main col">
          <form class="ask" id="askForm"><span class="muted">${I('spark')}</span><input id="askQ" type="text" autocomplete="off" placeholder="${T('اسأل بالفصحى أو العامية أو الإنجليزية… وتقدر تكمل: «ولو 60 يوم؟»', 'Ask in Arabic or English… you can follow up: “and with 60 days?”')}"><button class="btn icon mic" type="button" id="mic" aria-label="${T('إدخال صوتي', 'Voice input')}" title="${T('إدخال صوتي', 'Voice input')}">${I('mic', 18)}</button><button class="btn primary" type="submit">${T('اسأل', 'Ask')}</button></form>
          <div class="row" style="gap:6px">${ex.map((q) => `<button class="q-chip" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>
          ${A ? `<div class="bubble-q">${esc(A.question)}</div>` : ''}
          <div class="card" id="answer">${A ? U.answerHTML(A) : `<div class="empty">${I('chat', 28)}<div style="margin-top:8px">${T('اسأل أي سؤال عن التصميم أو الحسابات أو الاختبار أو الصيانة. يعرض المساعد النية المفهومة والمدخلات ومصدرها والمعادلة خطوة بخطوة والنتيجة، ويفهم الأسئلة المتابِعة.', 'Ask about design, calculations, testing or maintenance. The assistant shows the understood intent, inputs and their source, the worked formula and the result, and understands follow-ups.')}</div></div>`}</div>
          ${A ? `<div class="row" style="gap:8px"><button class="btn" id="aCopy">${I('copy', 16)}${T('نسخ', 'Copy')}</button><button class="btn" id="aPrint">${I('print', 16)}${T('طباعة', 'Print')}</button><button class="btn" id="aTxt">${I('download', 16)}${T('تنزيل', 'Download')}</button>${c.project ? `<button class="btn soft" id="aSave">${I('plus', 16)}${T('إضافة لتقرير المشروع', 'Add to project report')}</button>` : ''}${A.whatif && c.project ? `<button class="btn primary" id="aApply">${T('تطبيق على المشروع', 'Apply to project')}</button>` : ''}</div>
          ${A.follow && A.follow.length ? `<div class="row" style="gap:6px"><span class="muted">${T('أسئلة متابعة:', 'Follow-ups:')}</span>${A.follow.map((f) => `<button class="q-chip" data-intent="${esc(f.id)}">${esc(KL.L(f))}</button>`).join('')}</div>` : ''}` : ''}
          ${older.length ? `<div class="card"><div class="card-head"><h2>${T('المحادثة', 'Conversation')}</h2><div class="row" style="gap:6px"><button class="btn sm" id="prThread">${I('print', 14)}${T('طباعة المحادثة', 'Print conversation')}</button><button class="btn sm" id="clrThread">${T('محادثة جديدة', 'New conversation')}</button></div></div>
            <div class="thread">${older.map((x, i) => `<details class="thread-old"><summary style="cursor:pointer;display:flex;gap:10px;align-items:center"><span class="flex1">${esc(x.question)}</span><span class="chip accent mono">${esc(x.main || '')}</span></summary><div style="margin-top:10px">${U.answerHTML(x)}</div><button class="btn sm" data-reuse="${i}" style="margin-top:8px">${T('اجعلها السؤال الحالي', 'Make current')}</button></details>`).join('')}</div></div>` : ''}
          <div class="card"><div class="card-head"><h2>${S.filter ? T('نتائج البحث', 'Search results') : T('أسئلة هذه الفئة', 'Questions in this category')}</h2><span class="muted mono">${list.length}</span></div><div class="row" style="gap:6px">${list.slice(0, 60).map((i) => `<button class="q-chip" data-intent="${esc(i.id)}" title="${esc(i.forms.slice(0, 4).join(' · '))}">${esc(KL.L(i))}</button>`).join('')}</div></div>
        </section>
        <aside class="side col" style="flex:1 1 250px;max-width:300px">
          <div class="card"><h2 style="margin-bottom:10px">${T('ماذا لو؟', 'What if?')}</h2>
            ${A && A.intent.slots.length && A.intent.kind === 'calc' ? `<form id="wf" class="col" style="gap:12px">${A.intent.slots.map((s) => `<label class="field">${esc(KL.L(s))} <span class="muted mono" style="font-size:11px">${esc(s.unit)}</span><input type="number" step="any" name="${esc(s.id)}" value="${A.values[s.id] ?? ''}"></label>`).join('')}<div class="muted" style="font-size:12px">${T('يُعاد الحساب فورًا أثناء الكتابة.', 'Recalculates as you type.')}</div><button class="btn" type="button" id="wfReset">${T('رجوع لقيم السؤال', 'Back to question values')}</button></form>` : `<div class="muted" style="font-size:13px">${T('بعد أي سؤال حسابي تظهر هنا مدخلاته لتعديلها، ويتحدث الجواب فورًا.', 'After a calculation question its inputs appear here; the answer updates live.')}</div>`}
          </div>
          <div class="card" style="font-size:12.5px;line-height:1.8"><h2 style="margin-bottom:6px">${T('كيف يفهم المساعد؟', 'How it understands')}</h2><div class="soft">${T('يطبّع النص العربي والعامية، يحوّل الأرقام المكتوبة بالحروف (مية، ألفين، ستين…) والوحدات (قدم، جيجا…)، يصحح الأخطاء الإملائية البسيطة، يقارن السؤال بآلاف صيغ التدريب، ويكمل الناقص من بيانات المشروع أو السؤال السابق أو القيم الافتراضية. لا يحتاج إنترنت.', 'Normalises Arabic and dialect, converts number words and units, fixes small typos, matches thousands of training phrases, and fills gaps from the project, the previous question or defaults. Works offline.')}</div></div>
        </aside></div>`;
    },
    mount(root, c) {
      const ctx = () => ({ model: c.model });
      const push = (A) => { S.thread = (S.thread || []).concat([A]).slice(-30); S.A = A; KL.qa.remember(A); };
      const ask = (q) => { if (!q || !q.trim()) return; push(KL.qa.ask(q, ctx())); pushHist(q); app.refresh(); };
      const inp = root.querySelector('#askQ');
      root.querySelector('#askForm').onsubmit = (e) => { e.preventDefault(); ask(inp.value); };
      U.autocomplete(inp, ask);
      U.voice(root.querySelector('#mic'), (t) => { inp.value = t; ask(t); });
      root.querySelectorAll('[data-q]').forEach((b) => b.onclick = () => ask(b.dataset.q));
      root.querySelectorAll('[data-intent]').forEach((b) => b.onclick = () => { const it = KL.qa.byId[b.dataset.intent]; const A = KL.qa.run(it.id, {}, Object.assign(ctx(), { text: it.forms[0] })); A.question = (KL.qa.suggest(it.forms[0], 1)[0] || { text: it.forms[0] }).text; push(A); app.refresh(); });
      root.querySelectorAll('[data-cat]').forEach((b) => b.onclick = () => { S.cat = b.dataset.cat; S.filter = ''; app.refresh(); });
      const bq = root.querySelector('#bankQ'); bq.onchange = () => { S.filter = bq.value; app.refresh(); };
      root.querySelector('#clrH').onclick = () => { try { localStorage.removeItem('kl.simHistory'); } catch (e) { /* ignore */ } app.refresh(); };
      const ct = root.querySelector('#clrThread'); if (ct) ct.onclick = () => { S.thread = S.A ? [S.A] : []; KL.qa.last = null; app.refresh(); };
      root.querySelectorAll('[data-reuse]').forEach((b) => b.onclick = () => { const older = S.thread.filter((x) => x !== S.A).slice(-10).reverse(); const x = older[+b.dataset.reuse]; S.A = x; KL.qa.remember(x); app.refresh(); });
      const printHTML = (arr) => { const pa = document.getElementById('printAnswer'); pa.innerHTML = `<div class="rpt" dir="${document.documentElement.dir}"><div class="rhead"><span>KataLeap ELV Studio</span><span>${esc(c.project ? c.project.name : '')} · ${KL.today()}</span></div>${arr.map((x) => `<div style="margin-bottom:18px;page-break-inside:avoid"><p><b>${KL.tt('السؤال', 'Question')}:</b> ${esc(x.question)}</p>${U.answerHTML(x, { print: true })}</div>`).join('')}<div class="rfoot" style="position:static;margin-top:20px"><span>Powered by KataLeap</span><span>© ${new Date().getFullYear()} KataLeap</span></div></div>`; document.body.classList.add('printing-answer'); window.print(); };
      const pt = root.querySelector('#prThread'); if (pt) pt.onclick = () => printHTML(S.thread.slice());
      const A = S.A;
      if (A) {
        root.querySelector('#aCopy').onclick = () => U.copy(KL.qa.toText(A));
        root.querySelector('#aTxt').onclick = () => U.download('kataleap-answer-' + A.intent.id + '.txt', '﻿' + KL.qa.toText(A));
        root.querySelector('#aPrint').onclick = () => printHTML([A]);
        const sv = root.querySelector('#aSave'); if (sv) sv.onclick = () => { const p = c.project; p.savedQA = (p.savedQA || []).concat([{ id: A.intent.id, q: A.question, values: A.values, at: new Date().toISOString() }]); KL.store.put(p); U.toast(KL.tt('أضيف إلى التقرير', 'Added to report')); };
        const ap = root.querySelector('#aApply'); if (ap) ap.onclick = () => { const p = c.project; p.history = (p.history || []).concat([{ params: Object.assign({}, p.params), systems: p.systems.slice(), rules: Object.assign({}, p.rules) }]); p.params = Object.assign({}, A.whatif); app.saveProject(p); U.toast(KL.tt('تم تطبيق السيناريو على المشروع', 'Scenario applied')); app.go(app.href('dash')); };
        root.querySelectorAll('[data-assume]').forEach((b) => b.onclick = () => { const f = Array.from(root.querySelectorAll('#wf label')).find((l) => l.textContent.includes(b.dataset.assume)); if (f) { const i = f.querySelector('input'); i.focus(); i.select(); f.scrollIntoView({ block: 'center' }); } });
        const wf = root.querySelector('#wf');
        if (wf) {
          let tmr = null;
          const recalc = () => { const vals = {}; new FormData(wf).forEach((v, k) => { if (v !== '' && Number.isFinite(+v)) vals[k] = +v; }); const N = KL.qa.run(A.intent.id, vals, ctx()); N.question = A.question; N.followUp = A.followUp; N.prev = A.prev; Object.keys(vals).forEach((k) => { if (vals[k] !== A.values[k]) N.src[k] = 'q'; }); N.inputs = N.inputs.map((i, n) => Object.assign(i, { src: A.intent.slots[n] && vals[A.intent.slots[n].id] !== A.values[A.intent.slots[n].id] ? 'q' : (A.inputs[n] || {}).src || i.src })); S.thread[S.thread.length - 1] = N; S.A = N; KL.qa.remember(N); root.querySelector('#answer').innerHTML = U.answerHTML(N); };
          wf.addEventListener('input', () => { clearTimeout(tmr); tmr = setTimeout(recalc, 200); });
          wf.onsubmit = (e) => { e.preventDefault(); recalc(); };
          root.querySelector('#wfReset').onclick = () => { const orig = S.thread.find((x) => x.question === A.question) || A; app.refresh(); };
        }
      }
      if (app.pendingQ) { const q = app.pendingQ; app.pendingQ = null; ask(q); }
      else if (app.sim && app.sim.thread && app.sim.thread.length && app.sim.thread !== S.thread) { /* thread shared through app.sim */ }
      if (window.innerWidth > 980 && !A) setTimeout(() => inp.focus(), 50);
    }
  };
})(window.KL);
