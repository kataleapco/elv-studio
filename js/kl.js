/* KataLeap ELV Studio — core namespace, utilities, language and storage. Classic script: works from file:// */
(function (root) {
  const KL = (root.KL = root.KL || {});
  KL.version = '2.1.0';
  KL.data = KL.data || {};

  // ---------- numbers & text ----------
  KL.round = (n, d = 2) => { const p = Math.pow(10, d); return Math.round((+n + Number.EPSILON) * p) / p; };
  KL.fmt = (n, d = 0) => {
    if (n === null || n === undefined || n === '' || Number.isNaN(+n)) return '—';
    return Number(n).toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: 0 });
  };
  KL.fmtFixed = (n, d = 1) => Number(n).toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d });
  KL.money = (n) => KL.fmt(Math.round(n));
  KL.compact = (n) => n >= 1e6 ? KL.fmtFixed(n / 1e6, 2) + 'M' : n >= 1e4 ? KL.fmtFixed(n / 1e3, 1) + 'K' : KL.fmt(n);
  KL.esc = (s) => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  KL.uid = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  KL.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  KL.sum = (arr, f = (x) => x) => arr.reduce((a, x) => a + (+f(x) || 0), 0);
  KL.ceil = (n) => Math.ceil(n - 1e-9);
  KL.pad = (n, w = 2) => String(n).padStart(w, '0');
  KL.today = () => new Date().toISOString().slice(0, 10);

  // ---------- language ----------
  KL.lang = 'ar';
  KL.L = (o, k) => {
    if (!o) return '';
    if (typeof o === 'string') return o;
    if (k) return KL.lang === 'ar' ? (o[k + 'Ar'] || o[k + 'En'] || '') : (o[k + 'En'] || o[k + 'Ar'] || '');
    return KL.lang === 'ar' ? (o.ar || o.en || '') : (o.en || o.ar || '');
  };
  KL.T = {}; // UI strings registered by ui modules: KL.T[key] = [ar, en]
  KL.t = (key) => { const v = KL.T[key]; return v ? (KL.lang === 'ar' ? v[0] : v[1]) : key; };
  KL.tt = (ar, en) => (KL.lang === 'ar' ? ar : en);

  // ---------- events ----------
  const handlers = {};
  KL.on = (ev, fn) => { (handlers[ev] = handlers[ev] || []).push(fn); };
  KL.emit = (ev, data) => (handlers[ev] || []).forEach((fn) => fn(data));

  // ---------- storage ----------
  const mem = {};
  const ls = {
    get(k) { try { return root.localStorage ? root.localStorage.getItem(k) : mem[k]; } catch (e) { return mem[k]; } },
    set(k, v) { try { if (root.localStorage) root.localStorage.setItem(k, v); else mem[k] = v; } catch (e) { mem[k] = v; } }
  };
  KL.store = {
    projects() { try { return JSON.parse(ls.get('kl.projects') || '[]'); } catch (e) { return []; } },
    saveProjects(list) { ls.set('kl.projects', JSON.stringify(list)); },
    get(id) { return KL.store.projects().find((p) => p.id === id) || null; },
    put(p) {
      const list = KL.store.projects();
      const i = list.findIndex((x) => x.id === p.id);
      p.updatedAt = new Date().toISOString();
      if (i >= 0) list[i] = p; else list.unshift(p);
      KL.store.saveProjects(list);
      return p;
    },
    remove(id) { KL.store.saveProjects(KL.store.projects().filter((p) => p.id !== id)); },
    settings() { try { return JSON.parse(ls.get('kl.settings') || '{}'); } catch (e) { return {}; } },
    setSetting(k, v) { const s = KL.store.settings(); s[k] = v; ls.set('kl.settings', JSON.stringify(s)); },
    rules() { try { return JSON.parse(ls.get('kl.rules') || '{}'); } catch (e) { return {}; } },
    saveRules(r) { ls.set('kl.rules', JSON.stringify(r)); },
    prices() { try { return JSON.parse(ls.get('kl.prices') || '{}'); } catch (e) { return {}; } },
    savePrices(r) { ls.set('kl.prices', JSON.stringify(r)); }
  };

  // ---------- data access helpers ----------
  KL.sys = (id) => (KL.data.systems || []).find((s) => s.id === id) || { id, ar: id, en: id, color: '#94A3B8' };
  KL.tpl = (id) => (KL.data.templates || []).find((t) => t.id === id);
  KL.rule = (key, project) => {
    if (project && project.rules && project.rules[key] !== undefined) return +project.rules[key];
    const g = KL.store.rules();
    if (g[key] !== undefined) return +g[key];
    const r = (KL.data.rules || {})[key];
    return r ? r.v : undefined;
  };
  KL.price = (code) => {
    const o = KL.store.prices();
    if (o[code] !== undefined) return +o[code];
    const c = (KL.data.catalog || {})[code];
    return c ? c.price : 0;
  };
})(typeof window !== 'undefined' ? window : globalThis);
