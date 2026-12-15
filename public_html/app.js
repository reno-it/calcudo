/* Calcudo - simple cashier for Pi merchants (v7) */
(function () {
  'use strict';
  var PI = String.fromCharCode(960);
  var FREE_LIMIT = 10, DAY = 864e5;
  var PLANS = {
    free: { n: 'Free', lvl: 0, price: 0, f: ['Up to ' + 10 + ' products', 'Cashier, payment & receipts', 'Today and 7-day report'] },
    basic: { n: 'Basic', lvl: 1, price: 43, f: ['Unlimited products', 'Customer credit (tabs)', 'Cloud backup & restore'] },
    business: { n: 'Business', lvl: 2, price: 66, f: ['Everything in Basic', 'Cost price & gross profit', 'Expenses & net profit', 'Monthly report', 'Best sellers', 'CSV export'] },
    pro: { n: 'Pro', lvl: 3, price: 99, f: ['Everything in Business', 'Stock tracking & low-stock alerts', 'Discounts at checkout', 'Cashier accounts with owner PIN'] }
  };
  var FEAT = { unlimited: 'basic', credit: 'basic', backup: 'basic', cost: 'business', staff: 'pro', expenses: 'business', monthly: 'business', best: 'business', csv: 'business', stock: 'pro', discount: 'pro' };
  var CATN = { staple: 'Staples', drink: 'Drinks', snack: 'Snacks', spice: 'Spices', home: 'Household', food: 'Food', extra: 'Add-ons', care: 'Personal care', stationery: 'Stationery', service: 'Services', product: 'Products', coffee: 'Coffee', clothing: 'Clothing', kids: 'Kids', accessory: 'Accessories', credit: 'Credit & data', cake: 'Cakes', bread: 'Bread', other: 'Other' };
  var TYPES = {
    grocery: { n: 'Grocery shop', d: 'Rice, oil, eggs and daily needs', cats: ['staple', 'drink', 'snack', 'spice', 'home', 'other'],
      s: [['Rice 1 kg', 8, 'staple', 40], ['Cooking oil 1 L', 10, 'staple', 24], ['Sugar 1 kg', 10, 'staple', 18], ['Eggs 10 pcs', 15, 'staple', 4], ['Instant noodles', 2, 'staple', 60],
        ['Mineral water', 2, 'drink', 48], ['Bottled tea', 3, 'drink', 30], ['Chips', 5.5, 'snack', 12], ['Soy sauce', 4, 'spice', 10], ['Soap', 3, 'home', 3]] },
    food: { n: 'Food & drinks stall', d: 'Meals, drinks, snacks and add-ons', cats: ['food', 'drink', 'snack', 'extra', 'other'],
      s: [['Fried rice', 8, 'food'], ['Chicken noodles', 8, 'food'], ['Fried chicken', 7, 'food'], ['Satay (10)', 12, 'food'], ['Iced tea', 3, 'drink'],
        ['Coffee', 3, 'drink'], ['Orange juice', 4, 'drink'], ['Fried tofu', 1, 'snack'], ['Extra egg', 2, 'extra'], ['Extra rice', 2, 'extra']] },
    store: { n: 'General store', d: 'Groceries, personal care and household goods', cats: ['staple', 'drink', 'snack', 'care', 'home', 'stationery', 'other'],
      s: [['Rice 5 kg', 38, 'staple', 10], ['Coffee sachet', 1, 'drink', 80], ['Bottled tea', 3, 'drink', 24], ['Biscuits', 4, 'snack', 20], ['Shampoo sachet', 1, 'care', 50],
        ['Toothpaste', 7, 'care', 6], ['Detergent 800 g', 12, 'home', 8], ['Notebook', 3, 'stationery', 15], ['Pen', 1.5, 'stationery', 2], ['Candle', 1, 'home', 30]] },
    service: { n: 'Services', d: 'Laundry, barber, repair and more', cats: ['service', 'product', 'other'],
      s: [['Wash & iron per kg', 4, 'service'], ['Express laundry per kg', 7, 'service'], ['Haircut', 14, 'service'], ['Shave', 6, 'service'], ['Screen protector install', 11, 'service'],
        ['Phone repair (check)', 15, 'service'], ['Hair tonic', 9, 'product', 6], ['Charging cable', 14, 'product', 5]] },
    coffee: { n: 'Coffee shop', d: 'Coffee, non-coffee drinks and light bites', cats: ['coffee', 'drink', 'snack', 'other'],
      s: [['Iced coffee with milk', 10, 'coffee'], ['Americano', 8, 'coffee'], ['Cappuccino', 12, 'coffee'], ['Iced chocolate', 10, 'drink'], ['Matcha latte', 12, 'drink'],
        ['Croissant', 8, 'snack', 12], ['French fries', 8, 'snack'], ['Toast', 7, 'snack']] },
    fashion: { n: 'Clothing store', d: 'Clothes, hijab, kids wear and accessories', cats: ['clothing', 'kids', 'accessory', 'other'],
      s: [['T-shirt', 28, 'clothing', 20], ['Shirt', 67, 'clothing', 10], ['Jeans', 83, 'clothing', 8], ['Hijab', 19, 'accessory', 25], ['Kids T-shirt', 19, 'kids', 15],
        ['Kids dress', 42, 'kids', 4], ['Socks', 6, 'accessory', 30], ['Cap', 17, 'accessory', 3]] },
    phone: { n: 'Phone & top-up shop', d: 'Phone credit, data, accessories and repairs', cats: ['credit', 'accessory', 'service', 'other'],
      s: [['Phone credit 10k', 7, 'credit'], ['Phone credit 25k', 15, 'credit'], ['Data package 10 GB', 28, 'credit'], ['Screen protector', 14, 'accessory', 20], ['Phone case', 19, 'accessory', 12],
        ['Charger', 28, 'accessory', 6], ['Earphones', 25, 'accessory', 4], ['Installation service', 6, 'service']] },
    bakery: { n: 'Cake & bakery', d: 'Cakes, bread and traditional snacks', cats: ['cake', 'bread', 'snack', 'drink', 'other'],
      s: [['Birthday cake', 83, 'cake', 3], ['Brownies', 25, 'cake', 8], ['Sponge cake', 22, 'cake', 6], ['White bread', 8, 'bread', 15], ['Doughnut', 3, 'bread', 30],
        ['Bread roll', 4, 'bread', 25], ['Layer cake slice', 2, 'snack', 40], ['Iced tea', 3, 'drink']] }
  };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var V = $('#view');
  var st = { user: null, token: null, plan: 'free', until: 0, demo: false, tab: 'cashier', cart: [], pad: '', cat: 'all', q: '' };
  var sdkOk = false, pendingIncomplete = null;

  /* ---------- language & theme ---------- */
  var LANGS = ['en', 'id', 'vi', 'fil', 'th', 'ko', 'zh', 'zht', 'hi', 'ur', 'tr', 'fr', 'es', 'pt', 'ru', 'ar'], I18NV = 22;
  var LANG = (function () {
    try { var v = localStorage.getItem('mdn:lang'); if (v && LANGS.indexOf(v) >= 0) return v; } catch (e) {}
    var n = (navigator.language || 'en').toLowerCase(), p = n.slice(0, 2);
    if (n.indexOf('fil') === 0 || p === 'tl') return 'fil';
    if (p === 'zh' && /(hant|tw|hk|mo)/.test(n)) return 'zht';
    return LANGS.indexOf(p) >= 0 ? p : 'en';
  })();
  window.CAL_L = window.CAL_L || {};
  var ID = {}, PAT = [];
  function useDict() {
    var L = window.CAL_L[LANG]; ID = L ? L.d : {}; PAT = L ? L.p : [];
    document.documentElement.lang = LANG === 'zht' ? 'zh-TW' : LANG; document.documentElement.dir = (LANG === 'ar' || LANG === 'ur') ? 'rtl' : 'ltr';
  }
  useDict();
  function fill(tpl, m) { return tpl.replace(/([$%])(\d)/g, function (_, t, i) { var v = m[+i] || ''; return t === '%' ? (ID[v] != null ? ID[v] : v) : v; }); }
  function T(s) {
    if (LANG === 'en' || !s) return s;
    var k = s.replace(/\s+/g, ' ').trim(); if (!k || !/[A-Za-z]/.test(k)) return s;
    if (ID[k] != null) return s.replace(s.trim(), ID[k]);
    for (var i = 0; i < PAT.length; i++) { var m = k.match(PAT[i][0]); if (m) return s.replace(s.trim(), fill(PAT[i][1], m)); }
    if (window.__mdnMiss) window.__mdnMiss[k] = 1;
    return s;
  }
  function tr(root) {
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, list = [];
    while ((n = w.nextNode())) list.push(n);
    list.forEach(function (t) {
      var p = t.parentNode; if (!p || p.closest('[translate=no],script,style')) return;
      var cur = t.nodeValue, src = (t.__tv != null && cur === t.__tv) ? t.__en : cur, v = T(src);
      if (v !== src) { t.__en = src; t.__tv = v; } else { t.__en = t.__tv = null; }
      if (cur !== v) t.nodeValue = v;
    });
    Array.prototype.forEach.call(root.querySelectorAll ? root.querySelectorAll('[placeholder],[aria-label],[title]') : [], function (el) {
      if (el.closest('[translate=no]')) return;
      var m = el.__tm || (el.__tm = {});
      ['placeholder', 'aria-label', 'title'].forEach(function (a) {
        var cur = el.getAttribute(a); if (!cur) return;
        var o = m[a], src = (o && cur === o[1]) ? o[0] : cur, x = T(src);
        m[a] = x !== src ? [src, x] : null;
        if (cur !== x) el.setAttribute(a, x);
      });
    });
  }
  var mo = new MutationObserver(function () { mo.disconnect(); tr(document.body); watch(); });
  function watch() { mo.observe(document.body, { childList: true, subtree: true, characterData: true }); }
  var SUN = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  var MOON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>';
  function theme() { return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'; }
  function paintHeaderBtns() {
    var tb = $('#themeB'), lb = $('#langB');
    tb.innerHTML = theme() === 'dark' ? SUN : MOON;
    tb.setAttribute('aria-label', theme() === 'dark' ? 'Light mode' : 'Dark mode');
    lb.textContent = { fil: 'FIL', zht: '\u7e41' }[LANG] || LANG.toUpperCase();
    lb.setAttribute('aria-label', 'Language');
    document.documentElement.lang = LANG === 'zht' ? 'zh-TW' : LANG;
  }
  function refresh() { if (!st.onHome && (st.user || st.demo)) { header(); if (st.inType) vType(st.inType === 'first'); else render(); } else landing(); }

  function U(s) { return '<span translate="no">' + esc(s) + '</span>'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function r7(n) { return Math.round(Number(n || 0) * 1e7) / 1e7; }
  function num(n) { return r7(n).toLocaleString('en-US', { maximumFractionDigits: 7 }); }
  function fmt(n) { return num(n) + ' ' + PI; }
  function parseNum(v) { return r7(String(v == null ? '' : v).replace(',', '.')); }
  function toast(m) { var t = $('#toast'); t.textContent = m; t.className = 'on'; clearTimeout(toast.h); toast.h = setTimeout(function () { t.className = ''; }, 2400); }
  function uid() { return st.demo ? 'demo' : (st.user ? st.user.uid : 'x'); }
  function key(k) { return 'mdn:' + uid() + ':' + k; }
  function load(k, d) { try { var v = localStorage.getItem(key(k)); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(key(k), JSON.stringify(v)); } catch (e) { toast('Storage is full'); } }
  function newId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  var LANG_NAMES = { en: 'English', id: 'Bahasa Indonesia', vi: 'Ti\u1ebfng Vi\u1ec7t', fil: 'Filipino', ko: '\ud55c\uad6d\uc5b4', zh: '\u7b80\u4f53\u4e2d\u6587', zht: '\u7e41\u9ad4\u4e2d\u6587', th: '\u0e44\u0e17\u0e22', pt: 'Portugu\u00eas', tr: 'T\u00fcrk\u00e7e', ur: '\u0627\u0631\u062f\u0648', hi: '\u0939\u093f\u0928\u094d\u0926\u0940', fr: 'Fran\u00e7ais', es: 'Espa\u00f1ol', ru: '\u0420\u0443\u0441\u0441\u043a\u0438\u0439', ar: '\u0627\u0644\u0639\u0631\u0628\u064a\u0629' };
  var LOCALES = { en: 'en-GB', id: 'id-ID', vi: 'vi-VN', fil: 'fil-PH', ko: 'ko-KR', zh: 'zh-CN', hi: 'hi-IN', fr: 'fr-FR', es: 'es-ES', ru: 'ru-RU', ar: 'ar', zht: 'zh-TW', th: 'th-TH', pt: 'pt-BR', tr: 'tr-TR', ur: 'ur-PK' };
  function locale() { return LOCALES[LANG] || 'en-GB'; }
  function dateStr(t, o) { return new Date(t).toLocaleString(locale(), o || { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); }
  function api(a, body) {
    return fetch('api.php?a=' + a, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.assign({ accessToken: st.token }, body || {}))
    }).then(function (r) { return r.json(); }).catch(function () { return { ok: false, err: 'network' }; });
  }
  function products() { return load('products', []); }
  function sales() { return load('sales', []); }
  function shop() { return load('shop', { name: '' }); }
  function cfg() { var c = load('cfg', {}); return { low: c.low || 5, note: c.note || '', pad: c.pad !== false, wallet: c.wallet || '', pin: c.pin || '', staff: Array.isArray(c.staff) ? c.staff : [] }; }
  function setCfg(k, v) { var c = load('cfg', {}); c[k] = v; save('cfg', c); }
  function lowLim() { return cfg().low; }
  function btype() { return load('btype', null); }
  function cats() { var t = TYPES[btype()] || TYPES.grocery; return t.cats; }
  function catName(id) { return CATN[id] || 'Other'; }

  /* ---------- plans ---------- */
  function planNow() { return st.demo ? 'pro' : (st.until > Date.now() ? st.plan : 'free'); }
  function can(f) { return PLANS[planNow()].lvl >= PLANS[FEAT[f]].lvl; }
  function limitReached() { return !can('unlimited') && products().length >= FREE_LIMIT; }
  function lockTag(f) { return can(f) ? '' : ' <span class="lock">' + PLANS[FEAT[f]].n + '</span>'; }
  function needPlan(f) { toast('Available on ' + PLANS[FEAT[f]].n); plansSheet(); }
  function setPlan(r) { if (r && r.plan) { st.plan = r.plan; st.until = +r.until || 0; } }

  /* ---------- sheet ---------- */
  function openSheet(html, onMount) {
    closeSheet();
    var bg = document.createElement('div'); bg.id = 'sheetBg'; bg.onclick = closeSheet;
    var sh = document.createElement('div'); sh.id = 'sheet'; sh.innerHTML = '<div class="grab"></div>' + html;
    document.body.appendChild(bg); document.body.appendChild(sh);
    if (onMount) onMount(sh);
  }
  function closeSheet() { clearInterval(st.piTimer); var a = $('#sheet'), b = $('#sheetBg'); if (a) a.remove(); if (b) b.remove(); }
  function twice(btn, label, fn) {
    btn.onclick = function () { if (btn.dataset.sure !== '1') { btn.dataset.sure = '1'; btn.textContent = label; return; } fn(); };
  }

  /* ---------- sign in / demo ---------- */
  function initSdk() {
    if (!window.Pi) return false;
    try { st.piInit = Pi.init({ version: '2.0', sandbox: /[?&]sandbox=1/.test(location.search) }); sdkOk = true; } catch (e) { sdkOk = false; }
    return sdkOk;
  }
  function landing(msg) {
    st.onHome = true; saveSess();
    $('#tabs').hidden = true; $('#who').textContent = ''; closeSheet(); document.body.classList.remove('hasbar');
    var F = [
      ['M4 7h16v10H4z M8 11h3 M8 14h5 M15 11h1', 'Fast cashier', 'Tap products or type an amount. Search and categories.'],
      ['M7 3h10v18l-2.5-2-2.5 2-2.5-2L7 21z M10 8h4 M10 12h4', 'Receipts & change', 'Pi received, change and a clean receipt with your shop name.'],
      ['M3 10l2-6h14l2 6 M5 10v10h14V10 M10 20v-5h4v5', 'Your business type', '8 types: grocery, food stall, coffee shop, clothing, phone shop and more.'],
      ['M4 7l8-4 8 4v10l-8 4-8-4z M4 7l8 4 8-4 M12 11v10', 'Stock alerts', 'Stock goes down with each sale. Warns when it runs low.'],
      ['M8 7a3 3 0 1 0 0 .1 M3 20c0-3 2.5-5 5-5s5 2 5 5 M16 8h5 M16 12h5 M16 16h3', 'Customer credit', 'Record customer credit, tabs and repayments per buyer.'],
      ['M4 19V5 M4 19h16 M8 15l3-4 3 2 4-6', 'Reports & profit', 'Daily, 7-day and monthly sales, expenses and profit.'],
      ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M9 9.5h6 M12 9.5v6 M10 15.5h4', 'Receive Pi by QR', 'Customers scan and pay into your Pi wallet. Calcudo confirms it on the Pi blockchain.'],
      ['M12 3l7 3v6c0 4-3 7.5-7 9-4-1.5-7-5-7-9V6z M9 12l2 2 4-4', 'Private by design', 'No email or phone number. Records stay on your device.'],
      ['M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 9a4.5 4.5 0 0 1-1 9z M12 16v-5 M9.5 13.5L12 11l2.5 2.5', 'Cloud backup', 'Back up to the Calcudo server and restore on a new phone.'],
      ['M6 3h12v18l-3-2-3 2-3-2-3 2z M9 8h6 M9 12h6 M18 6l3 3-3 3', 'Share receipts', 'Send the receipt as an image to the customer by chat.'],
      ['M12 3v18 M16 7.5c0-1.9-1.8-3-4-3s-4 1.1-4 3 1.8 2.6 4 3 4 1.3 4 3.2-1.8 3-4 3-4-1.1-4-3', 'Cost & profit', 'Add the cost price and see the real gross profit of every sale.'],
      ['M9 8a3 3 0 1 0 0 .1 M4 20c0-3 2.2-5 5-5s5 2 5 5 M15 13h6v7h-6z M16.5 13v-2a1.5 1.5 0 0 1 3 0v2', 'Cashier accounts', 'Let staff sell while reports and settings stay locked with your PIN.']
    ];
    V.innerHTML = '<section class="hero"><div class="mglow"></div><svg class="cudo" viewBox="0 0 200 244" role="img" aria-label="Cudo, the Calcudo mascot"><ellipse class="cshadow" cx="100" cy="228" rx="46" ry="7"/><g class="cbody"><g class="spark s1"><path d="M28 70l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/></g><g class="spark s2"><path d="M172 48l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5z"/></g><g class="spark s3"><path d="M176 150l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></g><line x1="100" y1="44" x2="100" y2="26" stroke="#F2B705" stroke-width="5" stroke-linecap="round"/><g class="cant"><circle cx="100" cy="18" r="13" fill="#F2B705" stroke="#c99600" stroke-width="2"/><text x="100" y="24" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="17" fill="#14213D">π</text></g><g class="carm cl"><rect x="22" y="112" width="30" height="16" rx="8" fill="#F2B705" stroke="#c99600" stroke-width="2"/></g><g class="carm cr"><rect x="148" y="104" width="30" height="16" rx="8" fill="#F2B705" stroke="#c99600" stroke-width="2"/><circle cx="178" cy="112" r="9" fill="#F2B705" stroke="#c99600" stroke-width="2"/></g><ellipse cx="78" cy="210" rx="15" ry="9" fill="#14213D"/><ellipse cx="122" cy="210" rx="15" ry="9" fill="#14213D"/><rect x="44" y="44" width="112" height="164" rx="44" fill="#F2B705" stroke="#c99600" stroke-width="3"/><path d="M58 70c8-14 22-20 42-20" stroke="#fff3c4" stroke-width="6" stroke-linecap="round" fill="none" opacity=".7"/><rect x="58" y="70" width="84" height="62" rx="20" fill="#14213D"/><g class="ceye"><ellipse cx="82" cy="98" rx="10" ry="12" fill="#fff"/><ellipse cx="118" cy="98" rx="10" ry="12" fill="#fff"/><circle cx="84" cy="100" r="5.5" fill="#14213D"/><circle cx="120" cy="100" r="5.5" fill="#14213D"/><circle cx="86" cy="96" r="2" fill="#fff"/><circle cx="122" cy="96" r="2" fill="#fff"/></g><path d="M88 116q12 10 24 0" stroke="#F2B705" stroke-width="4" stroke-linecap="round" fill="none"/><circle cx="68" cy="116" r="5" fill="#ff8a8a" opacity=".55"/><circle cx="132" cy="116" r="5" fill="#ff8a8a" opacity=".55"/><text translate="no" x="100" y="151" text-anchor="middle" font-family="system-ui,-apple-system,Segoe UI,Roboto,sans-serif" font-weight="800" font-size="14" letter-spacing="1.5" fill="#14213D">CALCUDO</text><g fill="#14213D"><rect x="64" y="160" width="18" height="12" rx="4"/><rect x="91" y="160" width="18" height="12" rx="4"/><rect x="118" y="160" width="18" height="12" rx="4" fill="#0a8f4a"/><rect x="64" y="178" width="18" height="12" rx="4"/><rect x="91" y="178" width="18" height="12" rx="4"/><rect x="118" y="178" width="18" height="12" rx="4"/></g></g></svg><span class="mbadge"><i></i>Made for Pi merchants</span><h1>Calcudo</h1>' +
      '<p class="tag">A simple cashier and sales book for small shops that accept Pi.</p>' +
      (msg ? '<p class="warn">' + esc(msg) + '</p>' : '') +
      (st.user || st.demo ? '<button id="cont" class="btn big">' + (st.demo ? 'Continue the demo' : 'Open cashier') + '</button>' +
        (st.demo ? '<button id="signin" class="btn big ghost">Sign in with Pi</button>' : '<p class="small">Signed in as <span translate="no">@' + esc(st.user.username) + '</span></p>') :
        '<button id="signin" class="btn big">Sign in with Pi</button><button id="demo" class="btn big ghost">Try the demo</button>' +
        '<p class="small">The demo shows every feature with sample data and stays on this device.</p>') +
      (st.user ? '' : '<button class="safe" id="safeL"><span class="sh1"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v6c0 4-3 7.5-7 9-4-1.5-7-5-7-9V6z M9 12l2 2 4-4"/></svg><b>Safe sign-in</b></span><span class="sd">Calcudo never sees or asks for your passphrase. Tap to see how it works.</span></button>') + '</section>' +
      '<h2 class="lh">Features</h2><div class="fgrid">' + F.map(function (f) {
        return '<div class="fc"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + f[0] + '"/></svg><b>' + f[1] + '</b><span>' + f[2] + '</span></div>';
      }).join('') + '</div>' +
      '<div class="lmore"><span>Light &amp; dark mode</span><span>16 languages</span><span>Works offline</span><span>Add to home screen</span></div>' +
      '<h2 class="lh big">Shops that accept Pi</h2><p class="lsub">Discover local shops accepting Pi, or add yours to the founding merchant directory.</p><p class="lsub dcwrap" hidden><b class="dcount">0</b> <span>shops listed.</span></p><div class="dirwrap">' + dirBlock() + '</div>' +
      '<h2 class="lh">Plans</h2><div class="pgrid">' + ['free', 'basic', 'business', 'pro'].map(function (k) {
        var p = PLANS[k];
        return '<div class="pc' + (k === 'business' ? ' hi' : '') + '">' + (k === 'business' ? '<i class="pop">Popular</i>' : '') + '<b>' + p.n + '</b><em>' + fmt(p.price) + '</em><small>' + (p.price ? '/ 30 days' : 'forever') + '</small></div>';
      }).join('') + '</div>' +
      '<p style="text-align:center"><button class="link" id="seePlans">See features &amp; plans</button></p>' + landingExtra() + trustCard() + siteFoot();
    var si = $('#signin'); if (si) si.onclick = signinSafe;
    var sl = $('#safeL'); if (sl) sl.onclick = function () { safetySheet(false); };
    var dm = $('#demo'); if (dm) dm.onclick = startDemo;
    var ct = $('#cont'); if (ct) ct.onclick = resume;
    $('#seePlans').onclick = plansSheet;
    bindLanding();
    bindDir($('.dirwrap'));
    window.scrollTo(0, 0);
  }
  /* ---------- landing extras: calculator, comparison, FAQ, tips ---------- */
  var TIPS = [
    ['Money', 'How to count real profit, not just sales', 'Big sales do not always mean big profit. Know the difference between sales, gross profit and net profit.',
      ['Sales is all the Pi that came in from customers today.', 'Gross profit is sales minus what you paid for the goods you sold.', 'Net profit is gross profit minus daily costs such as electricity, gas, plastic bags and transport.', 'In Calcudo, add the cost price to each product and record every cost in Expenses. The Report tab then shows gross and net profit, per day and per month.']],
    ['Customers', 'Customer credit without losing track', 'Store credit helps loyal customers, but only if every debt and payment is written down.',
      ['Use Pay later (credit) at checkout and type the customer name. The sale is saved as their debt.', 'When they pay, open Customer credit, pick their name and record the payment. The balance updates right away.', 'Check the Total unpaid number every week and remind customers politely before the amount grows.', 'Set your own limit, for example no new credit while an older debt is still open.']],
    ['Stock', 'Never run out of your best sellers', 'Empty shelves mean lost sales. A simple stock count prevents that.',
      ['Enter the stock for each product. Every sale lowers it automatically.', 'When a product has 5 or fewer left, a red banner appears on the cashier screen.', 'Open Report and look at Best sellers. Restock those first.', 'After restocking, tap the product and update its stock number.']]
  ];
  function trustCard() {
    var T = [
      ['M12 3l7 3v6c0 4-3 7.5-7 9-4-1.5-7-5-7-9V6z M9 12l2 2 4-4', 'Pay only what you confirm', 'Every Pi payment is approved by you in Pi Wallet.'],
      ['M5 8h14 M9 8v10 M15 8v8c0 1.5 1 2 2 2', 'Built for Pi', 'Prices in π, payments straight to your own wallet.'],
      ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M3 12h18 M12 3c3 3 3 15 0 18 M12 3c-3 3-3 15 0 18', '16 languages', 'Made for Pioneers all over the world.']
    ];
    return '<div class="trust rv">' + T.map(function (t) { return '<div><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + t[0] + '"/></svg><span><b>' + t[1] + '</b><span>' + t[2] + '</span></span></div>'; }).join('') + '</div>';
  }
  function siteFoot() {
    return '<footer class="sfoot"><p><span translate="no">&copy; ' + new Date().getFullYear() + ' Calcudo</span> &middot; <span>Sell</span> &bull; <span>Receive</span> &bull; <span>Grow with Pi</span></p>' +
      '<p><a class="fmail" href="mailto:info@calcudo.shop" translate="no"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18v12H3z M3 7l9 6 9-6"/></svg>info@calcudo.shop</a></p>' +
      '<p><a href="about.html">About</a> &middot; <a href="privacy.html">Privacy Policy</a> &middot; <a href="terms.html">Terms of Use</a></p></footer>';
  }
  function reveal() {
    var els = $$('.lh, .lsub, .fc, .pc, .faq, .tips, .cta, .ctab, .cmp, .dirwrap, .trust, .calc, .sfoot');
    els.forEach(function (e) { e.classList.add('rv'); });
    $$('.fgrid .fc').forEach(function (e, i) { e.style.transitionDelay = (i % 2) * 80 + 'ms'; });
    var reduce = false; try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    if (reduce || !('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }); }, { rootMargin: '0px 0px -40px 0px', threshold: 0.08 });
    els.forEach(function (e) { io.observe(e); });
  }
  function landingExtra() {
    var rows = [
      ['How you sell', 'Tap products or type an amount like a calculator.', 'Usually pick from a product list set up first.'],
      ['Payment currency', 'Pi only. Prices, sales and plans are all in Pi.', 'Usually local currency only.'],
      ['Sign up', 'Sign in with your Pi account. No email or phone number.', 'Usually email or phone number and password.'],
      ['Cost', 'Free plan, paid plans from 43 π per 30 days.', 'Often a monthly fee per outlet.'],
      ['Device', 'The phone you already have.', 'Often offered with a tablet or printer bundle.'],
      ['Your data', 'Stays on your device.', 'Usually stored on the company server.'],
      ['Contract', 'None. Pay per 30 days when you need it.', 'Sometimes yearly contracts.']
    ];
    var faq = [
      ['Do I need an email or phone number?', 'No. Calcudo only uses Sign in with Pi. We never ask for your email or phone number.'],
      ['Can I try it before signing in?', 'Yes. Tap Try the demo to use every feature with sample data. Nothing is sent to our server.'],
      ['How do paid plans work?', 'Basic, Business and Pro are paid in Pi through Pi Payments and last 30 days. Pay again any time to add 30 more days. When a plan ends you go back to Free and keep all your records.'],
      ['Where are my records stored?', 'On your own device, in Pi Browser. Turn on Cloud backup (Basic plan and up) so you can restore them on a new phone or after clearing the browser.'],
      ['Does it work without internet?', 'After the first visit the app opens offline. Sign in and plan payments need an internet connection.'],
      ['Can customers pay me through Calcudo?', 'Yes. Add your Pi wallet in Settings, then tap Receive with Pi wallet (QR) at checkout. Customers pay straight into your wallet and Calcudo confirms it. Calcudo never holds your Pi.']
    ];
    return '<h2 class="lh big">How much does your shop lose without records?</h2>' +
      '<p class="lsub">Wrong change, forgotten credit, goods leaving without a note. Slide to match your daily sales.</p>' +
      '<div class="calc"><div class="ctab"><button data-ct="leak" class="on">Money leaking</button><button data-ct="cost">Calcudo cost</button></div>' +
      '<div class="crow"><span>Daily sales:</span> <b id="cOm">350 π</b></div><input type="range" id="cR" min="10" max="2000" step="10" value="350" aria-label="Daily sales">' +
      '<div id="cLeak"><p class="clab">Estimated loss:</p><div class="cpct">' + [1, 2, 3, 5].map(function (p) { return '<button data-pc="' + p + '" class="' + (p === 2 ? 'on' : '') + '">' + p + '%</button>'; }).join('') + '</div>' +
      '<p class="small" style="text-align:center">Share of sales lost because it was never recorded. Many small shops do not notice it.</p>' +
      '<div class="c3"><div><span>Leak per month</span><b class="bad" id="cM">0 π</b><small><span>per year</span> <i id="cY">0 π</i></small></div>' +
      '<div><span>Calcudo Business</span><b>' + fmt(PLANS.business.price) + '</b><small>/ 30 days</small></div>' +
      '<div class="cg"><span>If only half is saved</span><b id="cS">0 π</b></div></div>' +
      '<p class="cnote"><b id="cS2">0 π</b> <span>extra profit per month if half the leak is saved, after the Calcudo fee.</span></p></div>' +
      '<div id="cCost" hidden><div class="c3">' + ['basic', 'business', 'pro'].map(function (k) {
        return '<div><span>' + PLANS[k].n + '</span><b data-pd="' + k + '">0 π</b><small>per day</small></div>';
      }).join('') + '</div><p class="cnote"><span>Business costs about</span> <b id="cShare">0%</b> <span>of your daily sales.</span></p></div></div>' +
      '<h2 class="lh big">Calcudo vs other cashier apps</h2><p class="lsub">Made for small shops that accept Pi: simple, phone only, no contract.</p>' +
      '<div class="cmp"><div class="cr ch"><span>Topic</span><span>Calcudo</span><span>Typical cashier apps</span></div>' +
      rows.map(function (r) { return '<div class="cr"><span>' + r[0] + '</span><span>' + r[1] + '</span><span>' + r[2] + '</span></div>'; }).join('') + '</div>' +
      '<h2 class="lh big">Questions</h2>' +
      '<div class="safe"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/><circle cx="12" cy="16" r="1.3"/></svg>' +
      '<div><b>Your shop data stays with you</b><span>Records are stored on your phone. Our server keeps only your Pi user ID, plan payments and your cloud backup if you use it. No email, no phone number, no tracking.</span></div></div>' +
      '<div class="faq">' + faq.map(function (q) { return '<details><summary>' + q[0] + '</summary><p>' + q[1] + '</p></details>'; }).join('') + '</div>' +
      '<h2 class="lh big">Calcudo tips</h2><p class="lsub">Practical tips on cashier, stock, credit and money for small shops.</p>' +
      '<div class="tips">' + TIPS.map(function (t, i) {
        return '<button class="tip" data-tip="' + i + '"><em>' + t[0] + '</em><b>' + t[1] + '</b><span>' + t[2] + '</span><i>Read tip &rarr;</i></button>';
      }).join('') + '</div>' +
      '<div class="cta"><h2>Leave paper notes behind, starting today</h2><p>Free to start. Paid plans from 43 π per 30 days, paid with Pi.</p>' +
      (st.user || st.demo ? '<button class="btn big" id="cta1">' + (st.demo ? 'Continue the demo' : 'Open cashier') + '</button>' :
        '<button class="btn big" id="cta1">Try the demo</button><button class="btn big ghost" id="cta2">Sign in with Pi</button>') + '</div>';
  }
  function bindLanding() {
    var om = 350, pc = 2, BIZ = PLANS.business.price;
    function calc() {
      var m = r7(om * 30 * pc / 100), save = Math.max(0, r7(m / 2 - BIZ));
      $('#cOm').textContent = fmt(om); $('#cM').textContent = fmt(Math.round(m)); $('#cY').textContent = fmt(Math.round(m * 12));
      $('#cS').textContent = fmt(Math.round(m / 2)); $('#cS2').textContent = fmt(Math.round(save));
      $$('[data-pd]').forEach(function (b) { b.textContent = fmt(Math.round(PLANS[b.dataset.pd].price / 30 * 10) / 10); });
      $('#cShare').textContent = (Math.round(BIZ / 30 / om * 1000) / 10) + '%';
      $('#cR').style.setProperty('--p', ((om - 10) / 1990 * 100) + '%');
    }
    $('#cR').oninput = function () { om = +this.value; calc(); };
    $$('[data-pc]').forEach(function (b) { b.onclick = function () { pc = +b.dataset.pc; $$('[data-pc]').forEach(function (x) { x.className = x === b ? 'on' : ''; }); calc(); }; });
    $$('[data-ct]').forEach(function (b) {
      b.onclick = function () {
        $$('[data-ct]').forEach(function (x) { x.className = x === b ? 'on' : ''; });
        $('#cLeak').hidden = b.dataset.ct !== 'leak'; $('#cCost').hidden = b.dataset.ct !== 'cost';
      };
    });
    $$('[data-tip]').forEach(function (b) {
      b.onclick = function () {
        var t = TIPS[+b.dataset.tip];
        openSheet('<p class="tipk">' + t[0] + '</p><h2>' + t[1] + '</h2><p>' + t[2] + '</p><ol class="tipl">' + t[3].map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol><button class="btn big gray" id="tipC">Close</button>', function (sh) { $('#tipC', sh).onclick = closeSheet; });
      };
    });
    var c1 = $('#cta1'); if (c1) c1.onclick = function () { if (st.user || st.demo) resume(); else startDemo(); };
    var c2 = $('#cta2'); if (c2) c2.onclick = signinSafe;
    calc(); reveal();
  }

  function header() {
    $('#who').innerHTML = st.demo ? '<button class="pill pbtn" id="typeB" aria-label="Change business type">DEMO <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>' :
      '@' + U(st.user.username) + (planNow() !== 'free' ? ' <span class="pill">' + PLANS[planNow()].n.toUpperCase() + '</span>' : '');
    if (st.cashier) $('#who').innerHTML = '<span class="pill" translate="no">' + esc(st.cashier) + '</span>';
    var tb = $('#typeB'); if (tb) tb.onclick = function () { closeSheet(); $('#tabs').hidden = false; vType(false); window.scrollTo(0, 0); };
  }
  function resume() {
    st.cashier = can('staff') ? load('as', null) : null;
    $('#tabs').hidden = false; header(); fixDemoType();
    if (st.demo && btype() && !products().length) seedProducts(btype());
    if (!btype()) vType(true); else render();
    window.scrollTo(0, 0);
  }
  function seedProducts(t) {
    var lim = can('unlimited') ? 99 : FREE_LIMIT - products().length;
    save('products', products().concat(TYPES[t].s.slice(0, Math.max(0, lim)).map(function (s) {
      var p = { id: newId(), name: (LANG !== 'en' && ID['p:' + s[0]]) || s[0], price: s[1], cat: s[2] }; if (s[3] != null && can('stock')) p.stock = s[3]; if (st.demo) p.cost = Math.round(s[1] * 0.72 * 10) / 10; return p;
    })));
  }
  function enter() {
    st.cashier = can('staff') ? load('as', null) : null;
    $('#tabs').hidden = false; header(); autoBackup();
    st.cart = []; st.pad = ''; st.tab = st.restoreTab || 'cashier'; st.restoreTab = null; st.cat = 'all';
    if (st.demo && btype() && !products().length) seedProducts(btype());
    if (!btype()) vType(true); else render();
  }
  function startDemo() {
    st.demo = true; st.user = null; st.token = null;
    if (!load('seeded3', false)) { ['products', 'sales', 'shop', 'btype', 'expenses', 'debtpay'].forEach(function (k) { try { localStorage.removeItem(key(k)); } catch (e) {} }); }
    enter();
  }
  function fixDemoType() {
    if (!st.demo || btype()) return;
    save('btype', 'grocery');
    ['products', 'sales', 'expenses', 'debtpay', 'shop'].forEach(function (k) { try { localStorage.removeItem(key(k)); } catch (e) {} });
    seedProducts('grocery'); seedDemo('grocery');
  }
  function seedDemo(t) {
    var ps = products(), now = Date.now(), list = [];
    for (var d = 0; d < 30; d++) {
      var n = 2 + (d * 7) % 4;
      for (var k = 0; k < n; k++) {
        var a = ps[(d * 3 + k) % ps.length], b = ps[(d + k * 5 + 1) % ps.length];
        var items = [{ pid: a.id, n: a.name, p: a.price, q: 1 + k % 3, c: a.cat, k: a.cost }];
        if (b !== a) items.push({ pid: b.id, n: b.name, p: b.price, q: 1, c: b.cat, k: b.cost });
        var tot = r7(items.reduce(function (s, i) { return s + i.p * i.q; }, 0));
        var x = { id: newId(), t: now - d * DAY - k * 3600e3 - 600e3, items: items, sub: tot, disc: 0, total: tot, paid: tot, change: 0 };
        if (d < 6 && k === 1 && d % 2 === 0) { x.credit = true; x.cust = ['Bu Sri', 'Pak Andi', 'Mas Joko'][d / 2]; x.paid = 0; }
        list.push(x);
      }
    }
    save('sales', list.sort(function (p, q) { return p.t - q.t; }));
    var ex = [], notes = ['Restock supplies', 'Electricity', 'Plastic bags', 'Gas refill', 'Transport'];
    for (var e = 1; e < 30; e += 3) ex.push({ id: newId(), t: now - e * DAY - 5 * 3600e3, amt: [40, 25, 6, 12, 8][e % 5], note: (LANG !== 'en' && ID['p:' + notes[e % 5]]) || notes[e % 5] });
    save('expenses', ex);
    save('debtpay', [{ id: newId(), t: now - DAY, name: 'Bu Sri', amt: 5 }]);
    save('shop', { name: ({ grocery: 'Warung Demo', food: 'Kedai Demo', store: 'Toko Demo', service: 'Jasa Demo', coffee: 'Kopi Demo', fashion: 'Butik Demo', phone: 'Konter Demo', bakery: 'Toko Kue Demo' }[t] || 'Toko Demo') });
    save('seeded3', true);
  }
  function onIncomplete(p) { pendingIncomplete = p; }
  var SAFE = [
    ['Calcudo receives only your Pi username and a user ID, after you tap Allow in Pi Browser.', 'user'],
    ['Your passphrase never leaves Pi Wallet. Calcudo never sees it and will never ask for it.', 'key'],
    ['Calcudo cannot move your Pi. Every payment opens Pi Wallet and needs your own approval.', 'lock'],
    ['Customers pay straight into your own wallet. Calcudo never holds your Pi.', 'wallet'],
    ['Only sign in at calcudo.shop inside Pi Browser. Check the address before you continue.', 'eye']
  ];
  var SICON = { user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21c0-4 3.6-6 8-6s8 2 8 6', key: 'M15 7a4 4 0 1 1-3.9 4.9L4 19v2h3v-2h2v-2h2l1.1-1.1A4 4 0 0 1 15 7z M16 9h.01', lock: 'M6 11h12v10H6z M8 11V8a4 4 0 0 1 8 0v3', wallet: 'M3 7h16v12H3z M3 7l12-3v3 M15 13h4', eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z' };
  function safetySheet(proceed) {
    openSheet('<div class="safeh"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v6c0 4-3 7.5-7 9-4-1.5-7-5-7-9V6z M9 12l2 2 4-4"/></svg><h2>Is Sign in with Pi safe?</h2></div>' +
      '<p class="small">Sign in with Pi works like a key card: Pi Browser confirms who you are, and Calcudo only learns your username.</p>' +
      '<ul class="safel">' + SAFE.map(function (x) { return '<li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + SICON[x[1]] + '"/></svg><span>' + x[0] + '</span></li>'; }).join('') + '</ul>' +
      '<p class="warn">Anyone who asks for your passphrase is a scammer, even if they use the Calcudo name.</p>' +
      (proceed ? '<button class="btn big" id="sfGo">Continue with Pi</button><button class="btn big gray" id="sfX">Cancel</button>' :
        '<button class="btn big gray" id="sfX">Close</button>'), function (sh) {
      $('#sfX', sh).onclick = closeSheet;
      var g = $('#sfGo', sh); if (g) g.onclick = function () { try { localStorage.setItem('mdn:siok', '1'); } catch (e) {} closeSheet(); st.demo = false; signin(); };
    });
  }
  function signinSafe() {
    var ok = null; try { ok = localStorage.getItem('mdn:siok'); } catch (e) {}
    if (ok || !sdkOk) { st.demo = false; signin(); return; }
    safetySheet(true);
  }
  function signin() {
    if (!sdkOk && !initSdk()) { landing('Sign in works only inside Pi Browser. You can try the demo here.'); return; }
    var b = $('#signin'); if (b) { b.disabled = true; b.textContent = 'Signing in...'; }
    var done = false;
    setTimeout(function () { if (!done) landing('Sign in did not respond. Open this app in Pi Browser, or try the demo.'); }, 20000);
    Pi.authenticate(['username', 'payments'], onIncomplete).then(function (auth) {
      st.token = auth.accessToken; return api('me');
    }).then(function (r) {
      done = true;
      if (!r || !r.ok) throw new Error('Sign-in could not be verified. Please try again.');
      st.demo = false; st.user = { uid: r.uid, username: r.username }; setPlan(r);
      enter();
      if (pendingIncomplete) {
        var p = pendingIncomplete; pendingIncomplete = null;
        api('incomplete', { paymentId: p.identifier }).then(function (x) { if (x && x.ok) { setPlan(x); header(); render(); } });
      }
    }).catch(function (e) { done = true; landing(e && e.message ? e.message : 'Sign-in failed'); });
  }

  /* ---------- business type ---------- */
  var TICON = {
    grocery: '<path d="M4 9h16l-1.5 10h-13z"/><path d="M8 9l4-5 4 5"/>',
    food: '<path d="M4 11h16a8 8 0 0 1-16 0z"/><path d="M8 4c0 2 2 2 2 4M13 4c0 2 2 2 2 4"/>',
    store: '<path d="M3 10l2-6h14l2 6"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/>',
    service: '<path d="M14 6a4 4 0 0 0-5 5l-6 6 3 3 6-6a4 4 0 0 0 5-5l-3 3-3-3z"/>',
    coffee: '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 11h2a2 2 0 0 1 0 4h-2"/><path d="M8 3v3M12 3v3"/>',
    fashion: '<path d="M8 3l4 3 4-3 5 4-3 3v11H6V10L3 7z"/>',
    phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
    bakery: '<path d="M4 21v-8h16v8z"/><path d="M4 16c2 1.5 4 1.5 6 0s4-1.5 6 0 2 1.5 4 0"/><path d="M12 13V9"/><circle cx="12" cy="6.5" r="1.2"/>'
  };
  function vType(first) {
    st.inType = first ? 'first' : 'edit'; st.onHome = false;
    document.body.classList.remove('hasbar'); closeSheet();
    if (first) $('#tabs').hidden = true;
    $$('#tabs button').forEach(function (b) { b.className = ''; });
    var cur = btype();
    V.innerHTML = '<div class="card"><h2>' + (first ? 'What kind of business do you run?' : 'Business type') + '</h2>' +
      '<p class="small">' + (st.demo && !first ? 'Pick a business type to load its sample products, sales and reports.' : 'Categories' + (first ? ' and starter products' : '') + ' follow your choice. You can change it later in More.') + '</p>' +
      '<div class="typ">' + Object.keys(TYPES).map(function (k) {
        return '<button data-ty="' + k + '" class="' + (k === cur ? 'on' : '') + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + TICON[k] + '</svg><b>' + TYPES[k].n + '</b><span>' + TYPES[k].d + '</span></button>';
      }).join('') + '</div>' +
      (first && !st.demo ? '<label class="chk"><input type="checkbox" id="starter" checked> Add starter products (you can edit them)</label>' : '') +
      (first ? '' : '<button class="btn gray big" id="tyBack">Back</button>') + '</div>';
    $$('[data-ty]').forEach(function (b) {
      b.onclick = function () {
        var t = b.dataset.ty; save('btype', t);
        var addStarter = st.demo ? !load('seeded3', false) : (first && $('#starter') && $('#starter').checked);
        if (st.demo && !first) {
          ['products', 'sales', 'expenses', 'debtpay', 'shop'].forEach(function (k) { try { localStorage.removeItem(key(k)); } catch (e) {} });
          seedProducts(t); seedDemo(t);
        } else if (addStarter || (st.demo && !products().length)) {
          seedProducts(t);
          if (st.demo && addStarter) seedDemo(t);
        }
        $('#tabs').hidden = false;
        st.cart = []; st.cat = 'all'; st.tab = first || st.demo ? 'cashier' : 'more'; render();
        if (!first) toast('Business type: ' + TYPES[t].n);
      };
    });
    var bk = $('#tyBack'); if (bk) bk.onclick = function () { go(st.tab || 'cashier'); };
  }

  /* ---------- cashier ---------- */
  function cartSub() { return r7(st.cart.reduce(function (s, i) { return s + i.p * i.q; }, 0)); }
  function addToCart(pid, n, p, c, k) {
    for (var i = 0; i < st.cart.length; i++) { var it = st.cart[i]; if (it.n === n && it.p === p) { it.q++; return; } }
    var o = { pid: pid, n: n, p: p, q: 1, c: c || 'other' }; if (k > 0) o.k = k; st.cart.push(o);
  }
  function lowStock() { return can('stock') ? products().filter(function (p) { return p.stock != null && p.stock <= lowLim(); }) : []; }
  var PCOL = { staple: 1, drink: 5, snack: 6, spice: 4, home: 7, food: 4, extra: 2, care: 2, stationery: 0, service: 2, product: 1, coffee: 4, clothing: 6, kids: 0, accessory: 1, credit: 0, cake: 0, bread: 4, other: 3 };
  function catCol(c) {
    var h = PCOL[c];
    if (h == null) { h = 0; for (var i = 0; i < c.length; i++) h = (h * 31 + c.charCodeAt(i)) >>> 0; }
    return h % 8;
  }
  function padTerms(v) {
    // "15+8x2" -> [{p:15,q:1},{p:8,q:2}]
    return (v || '').split('+').map(function (t) {
      var f = t.split('x'), p = r7(parseFloat(f[0])), q = f.length > 1 ? parseInt(f[1], 10) : 1;
      return { p: p, q: q > 0 ? q : 1 };
    }).filter(function (o) { return o.p > 0; });
  }
  function padShow(v) { return v ? v.replace(/x/g, ' × ').replace(/\+/g, ' + ') + ' ' + PI : '0 ' + PI; }
  function padCommit(name, cat) {
    var t = padTerms(st.pad);
    if (!t.length) return false;
    t.forEach(function (o) { for (var k = 0; k < o.q; k++) addToCart(null, name, o.p, cat); });
    st.pad = ''; return true;
  }
  function cartSheet() {
    function body() {
      var count = st.cart.reduce(function (s, i) { return s + i.q; }, 0);
      return '<h2>Current sale' + (count ? ' (' + count + ')' : '') + '</h2>' +
        (st.cart.length ? st.cart.map(function (it, i) {
          return '<div class="row"><span class="n">' + (it.pid ? U(it.n) : '<span>' + esc(it.n) + '</span>') + '<br><span class="small">' + fmt(it.p) + '</span></span>' +
            '<span class="q"><button data-m="' + i + '" aria-label="Less">-</button><b>' + it.q + '</b><button data-a="' + i + '" aria-label="More">+</button></span>' +
            '<b class="lt">' + fmt(it.p * it.q) + '</b></div>';
        }).join('') : '<div class="empty">Sale is empty.</div>') +
        '<div class="tot"><span>Total</span><span>' + fmt(cartSub()) + '</span></div>' +
        '<div class="two2"><button class="btn gray" id="clr"' + (st.cart.length ? '' : ' disabled') + '>Clear</button><button class="btn" id="pay"' + (cartSub() > 0 ? '' : ' disabled') + '>Pay</button></div>';
    }
    openSheet('<div id="cartB">' + body() + '</div>', function (sh) {
      function bind() {
        $$('[data-a]', sh).forEach(function (b) { b.onclick = function () { st.cart[+b.dataset.a].q++; again(); }; });
        $$('[data-m]', sh).forEach(function (b) { b.onclick = function () { var i = +b.dataset.m; if (--st.cart[i].q <= 0) st.cart.splice(i, 1); again(); }; });
        $('#clr', sh).onclick = function () { st.cart = []; closeSheet(); render(); };
        $('#pay', sh).onclick = function () { closeSheet(); paySheet(); };
      }
      function again() { $('#cartB', sh).innerHTML = body(); bind(); render(); }
      bind();
    });
  }
  var CICON = {
    staple: 'M7 7c0-2 2-3 5-3s5 1 5 3M6 8h12l1 12H5zM9 12h6', drink: 'M9 3h6M10 3v3l-2 3v11a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V9l-2-3V3M8 13h8',
    snack: 'M6 8h12l-1 12H7zM9 8V6a3 3 0 0 1 6 0v2', spice: 'M8 8h8v11a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2zM9 4h6v4H9zM8 13h8',
    home: 'M5 11h14v8a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2zM8 11V8h8v3M12 5v3', food: 'M4 11h16a8 8 0 0 1-16 0zM8 4c0 2 2 2 2 4M13 4c0 2 2 2 2 4',
    extra: 'M12 5v14M5 12h14', care: 'M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11z', stationery: 'M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3',
    service: 'M14 6a4 4 0 0 0-5 5l-6 6 3 3 6-6a4 4 0 0 0 5-5l-3 3-3-3z', product: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8',
    coffee: 'M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 11h2a2 2 0 0 1 0 4h-2M8 3v3M12 3v3', clothing: 'M8 3l4 3 4-3 5 4-3 3v11H6V10L3 7z',
    kids: 'M12 4l2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z', accessory: 'M12 8a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM9 8l1-4h4l1 4',
    credit: 'M7 2h10v20H7zM11 18h2', cake: 'M4 21v-8h16v8zM4 16c2 1.5 4 1.5 6 0s4-1.5 6 0 2 1.5 4 0M12 13V9', bread: 'M5 11a4 4 0 0 1 2-7h10a4 4 0 0 1 2 7v9H5z',
    other: 'M3.5 12.5V4.5a1 1 0 0 1 1-1h8l8 8-9 9zM8.5 7v3'
  };
  function cmode() { return load('cmode', 'keypad'); }
  function modeSw() {
    var m = cmode();
    return '<div class="msw" role="group" aria-label="Cashier mode"><button data-md="keypad" class="' + (m === 'keypad' ? 'on' : '') + '"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 7h8M8 12h1M12 12h1M16 12h0M8 16h1M12 16h1"/></svg><span>Keypad</span></button>' +
      '<button data-md="pos" class="' + (m === 'pos' ? 'on' : '') + '"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/></svg><span>POS</span></button></div>';
  }
  function vCashier() {
    var ps = products(), cs = cats(), mode = cmode();
    var used = {}; ps.forEach(function (p) { used[p.cat] = 1; });
    var ccs = cs.concat(Object.keys(used).filter(function (c) { return cs.indexOf(c) < 0; }));
    var total = cartSub(), count = st.cart.reduce(function (s, i) { return s + i.q; }, 0), low = lowStock();
    var top = (st.demo ? '<div class="demo dmini"><button class="dtype" id="dType"><svg viewBox="0 0 24 24" aria-hidden="true">' + (TICON[btype()] || '') + '</svg><span><small>Demo business type</small><b>' + (TYPES[btype()] || TYPES.grocery).n + '</b></span><em>Switch</em></button>' +
      '<p>Demo mode with every feature on. <button class="link" id="goSign">Sign in with Pi</button> to keep your own records.</p></div>' : '') +
      (low.length ? '<button class="alert" id="lowS">' + low.length + ' product' + (low.length > 1 ? 's' : '') + ' low on stock &rsaquo;</button>' : '') + modeSw();
    if (mode === 'pos') {
      var q = (st.q || '').toLowerCase(), cat = st.cat || 'all';
      var list = ps.filter(function (p) { return (cat === 'all' || p.cat === cat) && (!q || p.name.toLowerCase().indexOf(q) >= 0); })
        .sort(function (a, b) { return (b.fav ? 1 : 0) - (a.fav ? 1 : 0); });
      var inCart = {}; st.cart.forEach(function (it) { if (it.pid) inCart[it.pid] = (inCart[it.pid] || 0) + it.q; });
      V.innerHTML = top + '<div class="psrch"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input id="srch" type="search" placeholder="Search products" aria-label="Search products" value="' + esc(st.q || '') + '"></div>' +
        '<div class="chips pchips"><button data-cat="all" class="' + (cat === 'all' ? 'on' : '') + '">All</button>' +
        ccs.filter(function (c) { return used[c]; }).map(function (c) { return '<button data-cat="' + c + '" class="pc' + catCol(c) + (cat === c ? ' on' : '') + '">' + catName(c) + '</button>'; }).join('') + '</div>' +
        (list.length ? '<div class="pgrid">' + list.map(function (p) {
          var stk = p.stock != null && can('stock') ? '<em class="' + (p.stock <= lowLim() ? 'lowt' : '') + '">' + p.stock + ' left</em>' : '';
          return '<button data-p="' + p.id + '" class="pc' + catCol(p.cat) + '"><span class="pim"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (CICON[p.cat] || CICON.other) + '"/></svg></span>' +
            '<span class="pnm">' + U(p.name) + '</span><span class="ppr"><b>' + fmt(p.price) + '</b>' + stk + '</span>' +
            (inCart[p.id] ? '<i class="pq" translate="no">' + inCart[p.id] + '</i>' : '') + '</button>';
        }).join('') + '</div>' : '<div class="empty">' + (ps.length ? 'No matching products' : 'No products yet.<br><br><button class="btn" id="goP">Add products</button>') + '</div>') +
        (total > 0 ? '<div id="cbar"><button class="cb-l" id="toCart"><span>' + count + ' item' + (count === 1 ? '' : 's') + ' &middot;</span> <b>' + fmt(total) + '</b></button><button class="btn" id="pay2">View cart &amp; Pay</button></div>' : '');
      document.body.classList.toggle('hasbar', total > 0);
      var s = $('#srch'); s.oninput = function () { st.q = s.value; var pos = s.selectionStart; render(); var n = $('#srch'); n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} };
      $$('[data-cat]').forEach(function (b) { b.onclick = function () { st.cat = b.dataset.cat; render(); }; });
      var p2 = $('#pay2'); if (p2) p2.onclick = cartSheet;
      var tc = $('#toCart'); if (tc) tc.onclick = cartSheet;
    } else {
      var rows = st.cart.length ? st.cart.slice().reverse().map(function (it) {
        return '<div class="nl"><i class="dot pc' + catCol(it.c || 'other') + '"></i><span class="n">' + (it.pid ? U(it.n) : '<span>' + esc(it.n) + '</span>') + '</span>' + (it.q > 1 ? '<i class="nq" translate="no">&times;' + it.q + '</i>' : '') + '<b>' + fmt(it.p * it.q) + '</b></div>';
      }).join('') : '<p class="nhint"><b>Sale is empty.</b> <span>Type a price, then tap a category or Add.</span></p>';
      V.innerHTML = top + '<div class="ktot"><small>Current sale total</small><b>' + fmt(total) + '</b><div class="ktyp"><span>Typing</span><b id="disp" translate="no">' + padShow(st.pad) + '</b></div></div>' +
        '<div class="kcat">' + ccs.map(function (c) { return '<button data-cc="' + c + '" class="pc' + catCol(c) + '">+ <span>' + catName(c) + '</span></button>'; }).join('') + '</div>' +
        '<div class="pad4">' + ['7', '8', '9', 'del', '4', '5', '6', 'x', '1', '2', '3', '+', 'C', '0', '.', '='].map(function (k) {
          var lab = { del: '&#9003;', x: '&times;', '=': 'Add' }[k] || k;
          return '<button data-k="' + k + '" class="' + (k === '=' ? 'eq' : (/[0-9.]/.test(k) ? '' : 'op')) + '"' + (k === 'del' ? ' aria-label="Delete"' : '') + (k === '=' ? '' : ' translate="no"') + '>' + lab + '</button>';
        }).join('') + '</div>' +
        '<div class="card ktray" id="nota"><div class="kth"><span>Running order</span><span>' + count + ' item' + (count === 1 ? '' : 's') + '</span></div>' + rows + '</div>' +
        '<div id="cbar" class="kbar"><button class="btn big kchg" id="pay2"' + (total > 0 ? '' : ' disabled') + '><span>Pay</span> <b>' + fmt(total) + '</b></button></div>';
      document.body.classList.add('hasbar');
      $$('[data-cc]').forEach(function (b) {
        b.onclick = function () { if (!padCommit(catName(b.dataset.cc), b.dataset.cc)) { toast('Type a price first'); return; } render(); };
      });
      $$('[data-k]').forEach(function (b) {
        b.onclick = function () {
          var k = b.dataset.k, v = st.pad || '', last = v.split(/[+x]/).pop();
          if (k === 'del') v = v.slice(0, -1);
          else if (k === 'C') v = '';
          else if (k === '=') { if (!padCommit('Item', 'other')) { toast('Type a price first'); return; } render(); return; }
          else if (k === '+' || k === 'x') { if (!last || /[+x.]$/.test(v)) return; if (k === 'x' && v.split('+').pop().indexOf('x') >= 0) return; v += k; }
          else if (k === '.') { if (last.indexOf('.') >= 0 || /x[0-9]*$/.test(v)) return; v += last ? '.' : '0.'; }
          else { if (v.length >= 24) return; if (last.indexOf('.') >= 0 && last.split('.')[1].length >= 7) return; v = (last === '0' ? v.slice(0, -1) : v) + k; }
          st.pad = v; $('#disp').textContent = padShow(v);
        };
      });
      $('#nota').onclick = function () { if (st.cart.length) cartSheet(); };
      $('#pay2').onclick = paySheet;
    }
    $$('[data-md]').forEach(function (b) { b.onclick = function () { save('cmode', b.dataset.md); render(); }; });
    $$('[data-p]').forEach(function (b) {
      b.onclick = function () { var p = ps.filter(function (x) { return x.id === b.dataset.p; })[0]; if (p) { addToCart(p.id, p.name, p.price, p.cat, p.cost); render(); } };
    });
    var g = $('#goP'); if (g) g.onclick = function () { go('products'); };
    var gs = $('#goSign'); if (gs) gs.onclick = signinSafe;
    var dt = $('#dType'); if (dt) dt.onclick = function () { vType(false); window.scrollTo(0, 0); };
    var ls = $('#lowS'); if (ls) ls.onclick = function () { st.lowOnly = true; go('products'); };
  }

  function customers() {
    var m = {};
    sales().forEach(function (x) { if (x.credit && x.cust) m[x.cust] = 1; });
    load('debtpay', []).forEach(function (d) { m[d.name] = 1; });
    return Object.keys(m).sort();
  }
  function recordSale(extra) {
    var sub = cartSub(), disc = extra.disc || 0, total = r7(sub - disc);
    var sale = { id: newId(), t: Date.now(), items: st.cart.map(function (i) { var o = { pid: i.pid, n: i.n, p: i.p, q: i.q, c: i.c }; if (i.k) o.k = i.k; return o; }), sub: sub, disc: disc, total: total,
      paid: extra.credit ? 0 : extra.paid, change: extra.credit ? 0 : r7(extra.paid - total) };
    if (extra.credit) { sale.credit = true; sale.cust = extra.cust; }
    if (extra.pi) sale.pi = extra.pi;
    if (st.cashier) sale.by = st.cashier;
    var s = sales(); s.push(sale); if (s.length > 5000) s = s.slice(-5000); save('sales', s);
    if (can('stock')) {
      var ps = products(), ch = false;
      sale.items.forEach(function (it) { ps.forEach(function (p) { if (p.id === it.pid && p.stock != null) { p.stock = Math.max(0, p.stock - it.q); ch = true; } }); });
      if (ch) save('products', ps);
    }
    st.cart = []; closeSheet(); render(); receipt(sale);
  }
  function paySheet() {
    var sub = cartSub();
    openSheet('<h2>Payment</h2><div class="tot sub"><span>Subtotal</span><span>' + fmt(sub) + '</span></div>' +
      (can('discount') ? '<label class="small" for="disc">Discount (' + PI + ')</label><input id="disc" inputmode="decimal" placeholder="0">' :
        '<button class="link small" id="discL">Add discount' + lockTag('discount') + '</button>') +
      '<div class="tot"><span>Total</span><span id="ptot">' + fmt(sub) + '</span></div>' +
      '<label class="small" for="got">Pi received from customer</label><input id="got" inputmode="decimal">' +
      '<div class="chips" id="qk"></div>' +
      '<div class="tot sub"><span>Change</span><span id="chg">0 ' + PI + '</span></div>' +
      '<button class="btn big" id="done">Record sale</button>' +
      '<button class="btn big piq" id="piBtn"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM18 18h3v3h-3zM14 20h2M20 14v2"/></svg>Receive with Pi wallet (QR)</button>' +
      '<button class="btn big ghost" id="later">Pay later (credit)' + lockTag('credit') + '</button>' +
      '<div id="credBox" hidden><label class="small" for="cust">Customer name</label><input id="cust" list="custL" maxlength="30" placeholder="e.g. Bu Sri">' +
      '<datalist id="custL">' + customers().map(function (c) { return '<option value="' + esc(c) + '">'; }).join('') + '</datalist>' +
      '<button class="btn big" id="saveCred">Save as credit</button></div>', function (sh) {
      var total = sub;
      function quick() {
        var q = [total, Math.ceil(total), Math.ceil(total / 5) * 5, Math.ceil(total / 10) * 10, Math.ceil(total / 50) * 50]
          .map(r7).filter(function (v, i, a) { return v >= total && a.indexOf(v) === i; }).slice(0, 4);
        $('#qk', sh).innerHTML = q.map(function (v) { return '<button data-q="' + v + '">' + (v === total ? 'Exact' : fmt(v)) + '</button>'; }).join('');
        $$('[data-q]', sh).forEach(function (b) { b.onclick = function () { $('#got', sh).value = b.dataset.q; upd(); }; });
      }
      function upd() {
        var d = $('#disc', sh) ? parseNum($('#disc', sh).value) : 0;
        if (d < 0 || d > sub) d = 0;
        total = r7(sub - d); $('#ptot', sh).textContent = fmt(total);
        var gv = $('#got', sh).value, g = gv === '' ? total : parseNum(gv), c = r7(g - total);
        $('#got', sh).placeholder = num(total);
        $('#chg', sh).textContent = c >= 0 ? fmt(c) : 'Not enough'; $('#chg', sh).className = c >= 0 ? '' : 'bad';
      }
      $('#got', sh).oninput = upd;
      var di = $('#disc', sh); if (di) di.oninput = function () { upd(); quick(); };
      var dl = $('#discL', sh); if (dl) dl.onclick = function () { needPlan('discount'); };
      quick(); upd();
      $('#done', sh).onclick = function () {
        var gv = $('#got', sh).value, paid = gv === '' ? total : parseNum(gv);
        if (!(paid >= total)) { toast('Received is less than total'); return; }
        recordSale({ disc: r7(sub - total), paid: paid });
      };
      $('#piBtn', sh).onclick = function () {
        var disc = r7(sub - total), amt = total;
        piPay(amt, function (pi) { recordSale({ disc: disc, paid: amt, pi: pi }); });
      };
      $('#later', sh).onclick = function () {
        if (!can('credit')) { needPlan('credit'); return; }
        $('#credBox', sh).hidden = false; $('#later', sh).hidden = true; $('#cust', sh).focus();
      };
      $('#saveCred', sh).onclick = function () {
        var c = $('#cust', sh).value.trim(); if (!c) { toast('Enter the customer name'); return; }
        recordSale({ disc: r7(sub - total), credit: true, cust: c });
      };
    });
  }

  function receipt(x) {
    var sh = shop(), sub = x.sub != null ? x.sub : x.total;
    openSheet('<div class="rcpt"><b>' + U(sh.name || 'Calcudo') + '</b><div class="small">' +
      dateStr(x.t, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' &middot; #' + U(x.id.slice(-6).toUpperCase()) + '</div><hr>' +
      x.items.map(function (i) { return '<div class="rl"><span><span translate="no">' + i.q + ' x </span>' + (i.pid ? U(i.n) : '<span>' + esc(i.n) + '</span>') + '</span><span>' + fmt(i.p * i.q) + '</span></div>'; }).join('') + '<hr>' +
      (x.disc ? '<div class="rl"><span>Subtotal</span><span>' + fmt(sub) + '</span></div><div class="rl"><span>Discount</span><span>-' + fmt(x.disc) + '</span></div>' : '') +
      '<div class="rl b"><span>Total</span><span>' + fmt(x.total) + '</span></div>' +
      (x.pi ? '<div class="rl"><span>Paid with</span><span>Pi wallet &#10003;</span></div><div class="rl"><span>Tx</span><span translate="no">' + esc(shortAddr(x.pi.tx)) + '</span></div>' :
      x.credit ? '<div class="rl"><span>Credit</span><span>' + U(x.cust) + '</span></div>' :
        '<div class="rl"><span>Received</span><span>' + fmt(x.paid == null ? x.total : x.paid) + '</span></div><div class="rl"><span>Change</span><span>' + fmt(x.change || 0) + '</span></div>') +
      (x.by ? '<div class="rl"><span>Cashier</span><span>' + U(x.by) + '</span></div>' : '') +
      '<hr><div class="small">' + (cfg().note ? U(cfg().note) : 'Thank you!') + '</div></div>' +
      '<button class="btn big gray shr" id="rShare"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>Share receipt</button>' +
      '<div class="two2"><button class="btn gray" id="rDel">Delete sale</button><button class="btn" id="rOk">Done</button></div>', function (s) {
      $('#rOk', s).onclick = closeSheet;
      $('#rShare', s).onclick = function () { shareReceipt($('.rcpt', s), x); };
      twice($('#rDel', s), 'Tap again to delete', function () {
        ownerOk(function () { save('sales', sales().filter(function (y) { return y.id !== x.id; })); closeSheet(); toast('Sale deleted'); render(); });
      });
    });
  }

  /* ---------- products ---------- */
  function catOptions(sel) {
    var cs = cats(); if (sel && cs.indexOf(sel) < 0) cs = cs.concat([sel]);
    return cs.map(function (c) { return '<option value="' + c + '"' + (c === sel ? ' selected' : '') + '>' + catName(c) + '</option>'; }).join('');
  }
  function productSheet(p) {
    var isNew = !p; p = p || { name: '', price: '', cat: st.cat !== 'all' ? st.cat : cats()[0] };
    if (isNew && limitReached()) { needPlan('unlimited'); return; }
    openSheet('<h2>' + (isNew ? 'New product' : 'Edit product') + '</h2>' +
      '<label class="small" for="pn">Name</label><input id="pn" maxlength="40" value="' + esc(p.name) + '">' +
      '<label class="small" for="pp">Price (' + PI + ')</label><input id="pp" inputmode="decimal" value="' + (p.price === '' ? '' : num(p.price)) + '">' +
      '<label class="small" for="pc">Category</label><select id="pc">' + catOptions(p.cat) + '</select>' +
      (can('cost') ? '<label class="small" for="pk">Cost price (optional)</label><input id="pk" inputmode="decimal" value="' + (p.cost ? num(p.cost) : '') + '">' : '') +
      (can('stock') ? '<label class="small" for="ps">Stock (leave empty to not track)</label><input id="ps" inputmode="numeric" value="' + (p.stock == null ? '' : p.stock) + '">' :
        '<p class="small">Stock tracking' + lockTag('stock') + '</p>') +
      '<label class="chk"><input type="checkbox" id="pf"' + (p.fav ? ' checked' : '') + '> Pin to the top in POS mode</label>' +
      '<div class="two2">' + (isNew ? '<button class="btn gray" id="pX">Cancel</button>' : '<button class="btn gray" id="pD">Delete</button>') + '<button class="btn" id="pS">Save</button></div>', function (sh) {
      if (isNew) $('#pn', sh).focus();
      var x = $('#pX', sh); if (x) x.onclick = closeSheet;
      var del = $('#pD', sh);
      if (del) twice(del, 'Tap again', function () { save('products', products().filter(function (y) { return y.id !== p.id; })); closeSheet(); toast('Product deleted'); render(); });
      $('#pS', sh).onclick = function () {
        var n = $('#pn', sh).value.trim(), pr = parseNum($('#pp', sh).value), c = $('#pc', sh).value, sk = $('#ps', sh) ? $('#ps', sh).value.trim() : null;
        var kc = $('#pk', sh) ? parseNum($('#pk', sh).value) : (p.cost || 0);
        if (!n) { toast('Enter a product name'); return; }
        if (!(pr > 0)) { toast('Enter a price greater than 0'); return; }
        var stock = sk === null ? p.stock : (sk === '' ? null : Math.max(0, parseInt(sk, 10) || 0));
        var ps = products();
        var fv = $('#pf', sh).checked;
        if (isNew) { var np = { id: newId(), name: n, price: pr, cat: c }; if (fv) np.fav = 1; if (stock != null) np.stock = stock; if (kc > 0) np.cost = kc; ps.push(np); }
        else ps.forEach(function (y) { if (y.id === p.id) { y.name = n; y.price = pr; y.cat = c; if (fv) y.fav = 1; else delete y.fav; if (stock == null) delete y.stock; else y.stock = stock; if (kc > 0) y.cost = kc; else delete y.cost; } });
        save('products', ps); closeSheet(); toast(isNew ? 'Product added' : 'Product saved'); render();
      };
    });
  }
  function vProducts() {
    var all = products(), low = st.lowOnly;
    var ps = all.filter(function (p) { return !low || (p.stock != null && p.stock <= lowLim()); })
      .sort(function (a, b) { return a.cat === b.cat ? a.name.localeCompare(b.name) : a.cat.localeCompare(b.cat); });
    var html = '', groups = [], gm = {};
    ps.forEach(function (p) { if (!gm[p.cat]) { gm[p.cat] = []; groups.push(p.cat); } gm[p.cat].push(p); });
    groups.forEach(function (c) {
      var h = catCol(c);
      var nm = catName(c);
      html += '<section class="pgrp pc' + (h % 8) + '"><h3 class="pgh"><i class="pgi" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3.5 12.5V4.5a1 1 0 0 1 1-1h8l8 8-9 9z"/><circle cx="8.5" cy="8.5" r="1.6"/></svg></i><span>' + nm + '</span><em translate="no">' + gm[c].length + '</em></h3>' +
        gm[c].map(function (p) {
          var stk = p.stock != null && can('stock') ? '<span class="stk' + (p.stock <= lowLim() ? ' lowt' : '') + '">' + p.stock + '</span>' : '';
          return '<button class="row rowbtn" data-e="' + p.id + '"><span class="n">' + U(p.name) + '</span>' + stk + '<b>' + fmt(p.price) + '</b><span class="chev">&rsaquo;</span></button>';
        }).join('') + '</section>';
    });
    V.innerHTML = '<div class="card"><div class="hrow"><h2>' + (low ? 'Low stock' : 'Products') + ' (' + ps.length + (can('unlimited') || low ? '' : '/' + FREE_LIMIT) + ')</h2>' +
      (low ? '<button class="btn sm gray" id="allP">Show all</button>' : '<button class="btn sm" id="addP">+ Add</button>') + '</div>' +
      (limitReached() && !low ? '<p class="warn">Free plan allows ' + FREE_LIMIT + ' products. <button class="link" id="upP">See plans</button></p>' : '') +
      (can('stock') && !low ? '<p class="small">Numbers show stock left. Tap a product to restock or edit.</p>' : '') +
      (ps.length ? html : '<div class="empty">' + (low ? 'Nothing is low on stock' : 'No products yet. Tap + Add.') + '</div>') + '</div>';
    var a = $('#addP'); if (a) a.onclick = function () { productSheet(null); };
    var al = $('#allP'); if (al) al.onclick = function () { st.lowOnly = false; render(); };
    var up = $('#upP'); if (up) up.onclick = plansSheet;
    $$('[data-e]').forEach(function (b) { b.onclick = function () { productSheet(products().filter(function (x) { return x.id === b.dataset.e; })[0]); }; });
  }

  /* ---------- credit (kasbon) ---------- */
  function balances() {
    var m = {};
    sales().forEach(function (x) { if (x.credit && x.cust) { var o = m[x.cust] || (m[x.cust] = { n: x.cust, owe: 0, paid: 0, last: 0 }); o.owe += x.total; o.last = Math.max(o.last, x.t); } });
    load('debtpay', []).forEach(function (d) { var o = m[d.name] || (m[d.name] = { n: d.name, owe: 0, paid: 0, last: 0 }); o.paid += d.amt; o.last = Math.max(o.last, d.t); });
    return Object.keys(m).map(function (k) { var o = m[k]; o.bal = r7(o.owe - o.paid); return o; }).sort(function (a, b) { return b.bal - a.bal; });
  }
  function creditSheet() {
    if (!can('credit')) { needPlan('credit'); return; }
    var bs = balances(), tot = bs.reduce(function (s, o) { return s + Math.max(0, o.bal); }, 0);
    openSheet('<h2>Customer credit</h2><div class="tot sub"><span>Total unpaid</span><span>' + fmt(tot) + '</span></div>' +
      (bs.length ? bs.map(function (o) {
        return '<button class="row rowbtn" data-cu="' + esc(o.n) + '"><span class="n">' + U(o.n) + '<br><span class="small">Last ' + dateStr(o.last, { day: 'numeric', month: 'short' }) + '</span></span><b class="' + (o.bal > 0 ? 'bad' : 'ok') + '">' + (o.bal > 0 ? fmt(o.bal) : 'Paid') + '</b><span class="chev">&rsaquo;</span></button>';
      }).join('') : '<div class="empty">No credit yet. Use "Pay later" at checkout.</div>') +
      '<button class="btn big gray" id="cClose">Close</button>', function (sh) {
      $('#cClose', sh).onclick = closeSheet;
      $$('[data-cu]', sh).forEach(function (b) { b.onclick = function () { custSheet(b.dataset.cu); }; });
    });
  }
  function custSheet(name) {
    var o = balances().filter(function (x) { return x.n === name; })[0] || { bal: 0 };
    var hist = sales().filter(function (x) { return x.credit && x.cust === name; }).map(function (x) { return { t: x.t, a: x.total, k: 'Purchase' }; })
      .concat(load('debtpay', []).filter(function (d) { return d.name === name; }).map(function (d) { return { t: d.t, a: -d.amt, k: 'Payment' }; }))
      .sort(function (a, b) { return b.t - a.t; }).slice(0, 30);
    openSheet('<h2>' + U(name) + '</h2><div class="tot"><span>Unpaid</span><span class="' + (o.bal > 0 ? 'bad' : 'ok') + '">' + fmt(Math.max(0, o.bal)) + '</span></div>' +
      '<label class="small" for="dp">Payment received (' + PI + ')</label><input id="dp" inputmode="decimal" placeholder="' + num(Math.max(0, o.bal)) + '">' +
      '<button class="btn big" id="dpS">Record payment</button><div class="sec">History</div>' +
      hist.map(function (h) { return '<div class="row"><span class="n">' + h.k + '<br><span class="small">' + dateStr(h.t) + '</span></span><b class="' + (h.a < 0 ? 'ok' : '') + '">' + (h.a < 0 ? '-' : '+') + fmt(Math.abs(h.a)) + '</b></div>'; }).join('') +
      '<button class="btn big gray" id="dpB">Back</button>', function (sh) {
      $('#dpB', sh).onclick = creditSheet;
      $('#dpS', sh).onclick = function () {
        var v = $('#dp', sh).value === '' ? Math.max(0, o.bal) : parseNum($('#dp', sh).value);
        if (!(v > 0)) { toast('Enter the amount paid'); return; }
        var d = load('debtpay', []); d.push({ id: newId(), t: Date.now(), name: name, amt: v }); save('debtpay', d);
        toast('Payment recorded'); render(); custSheet(name);
      };
    });
  }

  /* ---------- expenses ---------- */
  function monthKey(t) { var d = new Date(t); return d.getFullYear() * 12 + d.getMonth(); }
  function expensesSheet() {
    if (!can('expenses')) { needPlan('expenses'); return; }
    var ex = load('expenses', []), mk = monthKey(Date.now());
    var mine = ex.filter(function (e) { return monthKey(e.t) === mk; }).sort(function (a, b) { return b.t - a.t; });
    var tot = mine.reduce(function (s, e) { return s + e.amt; }, 0);
    openSheet('<h2>Expenses</h2><div class="two"><input id="en" maxlength="40" placeholder="What for? e.g. Electricity"><input id="ea" inputmode="decimal" placeholder="' + PI + '"></div>' +
      '<button class="btn big" id="eS">Add expense</button>' +
      '<div class="tot sub"><span>This month</span><span>' + fmt(tot) + '</span></div>' +
      (mine.length ? mine.map(function (e) {
        return '<div class="row"><span class="n">' + (e.note ? U(e.note) : 'Expense') + '<br><span class="small">' + dateStr(e.t) + '</span></span><b>' + fmt(e.amt) + '</b><button class="x" data-ex="' + e.id + '" aria-label="Delete">&times;</button></div>';
      }).join('') : '<div class="empty">No expenses this month</div>') +
      '<button class="btn big gray" id="eC">Close</button>', function (sh) {
      $('#eC', sh).onclick = closeSheet;
      $('#eS', sh).onclick = function () {
        var a = parseNum($('#ea', sh).value), n = $('#en', sh).value.trim();
        if (!(a > 0)) { toast('Enter an amount'); return; }
        var e = load('expenses', []); e.push({ id: newId(), t: Date.now(), amt: a, note: n }); save('expenses', e);
        toast('Expense added'); render(); expensesSheet();
      };
      $$('[data-ex]', sh).forEach(function (b) {
        twice(b, '?', function () { save('expenses', load('expenses', []).filter(function (e) { return e.id !== b.dataset.ex; })); render(); expensesSheet(); });
      });
    });
  }

  /* ---------- report ---------- */
  function dayKey(t) { var d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function grossOf(x) { return x.items.reduce(function (a, i) { return a + (i.p - (i.k || 0)) * i.q; }, 0) - (x.disc || 0); }
  function vReport() {
    var s = sales(), ex = load('expenses', []), now = Date.now(), today = dayKey(now), days = [], i, tt = 0, tc = 0, ti = 0, top = {}, te = 0, tg = 0;
    for (i = 0; i < 7; i++) { var t = now - i * DAY; days.push({ k: dayKey(t), label: i === 0 ? 'Today' : dateStr(t, { weekday: 'short', day: 'numeric', month: 'short' }), sum: 0 }); }
    s.forEach(function (x) {
      var k = dayKey(x.t);
      if (k === today) { tt += x.total; tg += grossOf(x); tc++; x.items.forEach(function (it) { ti += it.q; }); }
      days.forEach(function (d) { if (d.k === k) d.sum += x.total; });
      if (x.t >= now - 7 * DAY) x.items.forEach(function (it) { var o = top[it.n] || (top[it.n] = { n: it.n, q: 0, v: 0 }); o.q += it.q; o.v += it.p * it.q; });
    });
    ex.forEach(function (e) { if (dayKey(e.t) === today) te += e.amt; });
    var week = days.reduce(function (a, d) { return a + d.sum; }, 0), max = days.reduce(function (a, d) { return Math.max(a, d.sum); }, 0) || 1;
    var tops = Object.keys(top).map(function (k) { return top[k]; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 5);
    var recent = s.slice(-20).reverse();
    var mk = monthKey(now), months = [mk, mk - 1].map(function (m) {
      var mm = s.filter(function (x) { return monthKey(x.t) === m; }), ss = mm.reduce(function (a, x) { return a + x.total; }, 0), gg = mm.reduce(function (a, x) { return a + grossOf(x); }, 0);
      var ee = ex.filter(function (e) { return monthKey(e.t) === m; }).reduce(function (a, e) { return a + e.amt; }, 0);
      return { label: new Date(Math.floor(m / 12), m % 12, 1).toLocaleDateString(locale(), { month: 'long', year: 'numeric' }), s: ss, g: r7(gg), e: ee, p: r7(gg - ee) };
    });
    var unpaid = can('credit') ? balances().reduce(function (a, o) { return a + Math.max(0, o.bal); }, 0) : 0;
    V.innerHTML = '<div class="card"><h2>Today</h2><div class="stat3"><div>Sales<b>' + tc + '</b></div><div>Items<b>' + ti + '</b></div><div>Total<b>' + fmt(tt) + '</b></div></div>' +
      (can('expenses') ? '<div class="pl"><span>Gross profit ' + fmt(r7(tg)) + ' &minus; Expenses ' + fmt(te) + '</span><b class="' + (tg - te >= 0 ? 'ok' : 'bad') + '">Net profit ' + fmt(r7(tg - te)) + '</b></div>' : '') + '</div>' +
      '<div class="card"><h2>Last 7 days &middot; ' + fmt(week) + '</h2>' + days.map(function (d) {
        return '<div class="bar"><span class="bl">' + esc(d.label) + '</span><span class="bt"><i style="width:' + Math.round(d.sum / max * 100) + '%"></i></span><b>' + fmt(d.sum) + '</b></div>';
      }).join('') + '</div>' +
      (can('monthly') ? '<div class="card"><h2>Monthly</h2>' + months.map(function (m) {
        return '<div class="mo"><b>' + m.label + '</b><div class="stat4"><div>Sales<b>' + fmt(Math.round(m.s)) + '</b></div><div>Gross profit<b>' + fmt(Math.round(m.g)) + '</b></div><div>Expenses<b>' + fmt(Math.round(m.e)) + '</b></div><div>Net profit<b class="' + (m.p >= 0 ? 'ok' : 'bad') + '">' + fmt(Math.round(m.p)) + '</b></div></div></div>';
      }).join('') + '<p class="small">Profit uses the cost price of each product. Products without a cost price count fully as profit.</p></div>' : '<button class="card lockcard" data-need="monthly"><b>Monthly report, expenses &amp; profit</b>' + lockTag('monthly') + '</button>') +
      (can('credit') ? '<button class="card lockcard" id="toCred"><b>Customer credit unpaid: ' + fmt(unpaid) + '</b><span class="chev">&rsaquo;</span></button>' : '') +
      (can('best') ? '<div class="card"><h2>Best sellers (7 days)</h2>' + (tops.length ? tops.map(function (o, i) {
        return '<div class="row"><span class="rk">' + (i + 1) + '</span><span class="n">' + U(o.n) + '<br><span class="small">' + o.q + ' sold</span></span><b>' + fmt(o.v) + '</b></div>';
      }).join('') : '<div class="empty">No sales yet</div>') + '</div>' : '<button class="card lockcard" data-need="best"><b>Best sellers</b>' + lockTag('best') + '</button>') +
      '<div class="card"><h2>Recent sales</h2>' + (recent.length ? recent.map(function (x) {
        var items = x.items.map(function (it) { return it.q + 'x ' + it.n; }).join(', ');
        return '<button class="row rowbtn" data-r="' + x.id + '"><span class="n">' + U(items) + '<br><span class="small">' + dateStr(x.t) + (x.credit ? ' &middot; credit: ' + U(x.cust) : '') + (x.by ? ' &middot; ' + U(x.by) : '') + '</span></span><b>' + fmt(x.total) + '</b><span class="chev">&rsaquo;</span></button>';
      }).join('') : '<div class="empty">No sales yet</div>') + '</div>';
    $$('[data-r]').forEach(function (b) { b.onclick = function () { receipt(s.filter(function (x) { return x.id === b.dataset.r; })[0]); }; });
    $$('[data-need]').forEach(function (b) { b.onclick = function () { needPlan(b.dataset.need); }; });
    var tcd = $('#toCred'); if (tcd) tcd.onclick = creditSheet;
  }

  /* ---------- plans ---------- */
  function plansSheet() {
    var cur = st.user || st.demo ? planNow() : null;
    openSheet('<h2>Features &amp; plans</h2><p class="small">Paid plans last 30 days and are paid in Pi. Pay again any time to add 30 more days.</p>' +
      Object.keys(PLANS).map(function (k) {
        var p = PLANS[k], btn = '';
        if (k !== 'free') {
          if (st.demo) btn = '<button class="btn big gray" data-sign="1">Sign in with Pi to subscribe</button>';
          else if (!st.user) btn = '<button class="btn big gray" data-sign="1">Sign in with Pi first</button>';
          else if (cur === k) btn = '<button class="btn big" data-buy="' + k + '">Add 30 days for ' + fmt(p.price) + '</button>';
          else if (PLANS[cur].lvl > p.lvl) btn = '';
          else btn = '<button class="btn big" data-buy="' + k + '">Get ' + p.n + ' for ' + fmt(p.price) + '</button>';
        }
        return '<div class="plan' + (cur === k ? ' cur' : '') + '"><div class="ph"><b>' + p.n + '</b><span>' + (p.price ? fmt(p.price) + ' / 30 days' : 'Free') + '</span></div>' +
          (cur === k ? '<div class="small ok">' + (st.demo ? 'Unlocked in the demo' : 'Your plan' + (k !== 'free' ? ' until ' + dateStr(st.until, { day: 'numeric', month: 'short', year: 'numeric' }) : '')) + '</div>' : '') +
          '<ul>' + p.f.map(function (f) { return '<li>' + f + '</li>'; }).join('') + '</ul>' + btn + '</div>';
      }).join('') + '<button class="btn big gray" id="plC">Close</button>', function (sh) {
      $('#plC', sh).onclick = closeSheet;
      $$('[data-sign]', sh).forEach(function (b) { b.onclick = function () { closeSheet(); signinSafe(); }; });
      $$('[data-buy]', sh).forEach(function (b) { b.onclick = function () { buyPlan(b.dataset.buy, b); }; });
    });
  }
  function buyPlan(plan, btn) {
    if (!sdkOk) { toast('Open in Pi Browser'); return; }
    var p = PLANS[plan], label = btn.textContent;
    btn.disabled = true; btn.textContent = 'Opening payment...';
    var reset = function () { btn.disabled = false; btn.textContent = label; };
    Pi.createPayment({ amount: p.price, memo: 'Calcudo ' + p.n + ' - 30 days', metadata: { kind: 'plan', plan: plan } }, {
      onReadyForServerApproval: function (id) { api('approve', { paymentId: id }).then(function (r) { if (!r.ok) { toast('Approval failed'); reset(); } }); },
      onReadyForServerCompletion: function (id, txid) {
        api('complete', { paymentId: id, txid: txid }).then(function (r) {
          if (r.ok && r.plan) { setPlan(r); header(); closeSheet(); toast(p.n + ' active until ' + dateStr(st.until, { day: 'numeric', month: 'short' })); render(); } else { toast('Completion failed'); reset(); }
        });
      },
      onCancel: function () { toast('Payment cancelled'); reset(); },
      onError: function () { toast('Payment error'); reset(); }
    });
  }

  /* ---------- more ---------- */
  function csv() {
    var lines = ['date,time,receipt,item,qty,price_pi,line_total_pi,category,discount_pi,credit_customer'];
    sales().forEach(function (x) {
      var d = new Date(x.t), ds = d.toISOString().slice(0, 10), ts = d.toTimeString().slice(0, 5);
      x.items.forEach(function (i, n) {
        lines.push([ds, ts, x.id, '"' + String(i.n).replace(/"/g, '""') + '"', i.q, num(i.p), num(i.p * i.q), catName(i.c), n === 0 ? num(x.disc || 0) : '', x.credit ? '"' + String(x.cust).replace(/"/g, '""') + '"' : ''].join(','));
      });
    });
    var blob = new Blob([lines.join('\n')], { type: 'text/csv' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'calcudo-sales.csv'; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  /* ---------- receive Pi with wallet QR + blockchain check ---------- */
  var HORIZON = /[?&]sandbox=1/.test(location.search) ? 'https://api.testnet.minepi.com' : 'https://api.mainnet.minepi.com';
  var DEMO_WALLET = 'GDEMOCALCUDOWALLETFORDEMOONLYAAAAAAAAAAAAAAAAAAAAAAAAAAA';
  function shortAddr(a) { return a ? a.slice(0, 6) + '...' + a.slice(-6) : ''; }
  function copyTxt(t) {
    var ok = function () { toast('Copied'); };
    try { navigator.clipboard.writeText(t).then(ok, function () { fallback(); }); } catch (e) { fallback(); }
    function fallback() { var x = document.createElement('textarea'); x.value = t; document.body.appendChild(x); x.select(); try { document.execCommand('copy'); ok(); } catch (e) {} x.remove(); }
  }
  function piPay(total, onPaid) {
    var addr = st.demo ? DEMO_WALLET : cfg().wallet;
    if (!addr) { toast('Set your Pi wallet first'); walletSheet(function () { piPay(total, onPaid); }); return; }
    var memo = 'CAL-' + Math.random().toString(36).slice(2, 6).toUpperCase(), start = Date.now(), busy = false;
    openSheet('<h2>Scan to pay with Pi</h2><div class="qrbox" translate="no">' + (window.MDN_QR ? MDN_QR(addr) : '') + '</div>' +
      '<div class="tot"><span>Amount</span><span>' + fmt(total) + '</span></div>' +
      '<div class="pirow"><span>Wallet</span><code translate="no">' + esc(shortAddr(addr)) + '</code><button class="link" data-cp="a">Copy</button></div>' +
      '<div class="pirow"><span>Memo</span><code translate="no">' + memo + '</code><button class="link" data-cp="m">Copy</button></div>' +
      '<p class="small">Ask the customer to scan with Pi Wallet, send exactly this amount and type the memo. Calcudo checks the Pi blockchain and confirms the payment automatically.</p>' +
      '<div class="pistat" id="piSt"><i class="spin"></i><span id="piMsg">Waiting for payment...</span></div>' +
      (st.demo ? '<button class="btn big" id="piSim">Simulate payment (demo)</button>' : '') +
      '<div class="two2"><button class="btn gray" id="piX">Cancel</button><button class="btn" id="piChk">Check now</button></div>', function (sh) {
      var msg = function (m, cls) { var e = $('#piMsg', sh); if (e) e.textContent = m; $('#piSt', sh).className = 'pistat ' + (cls || ''); };
      $$('[data-cp]', sh).forEach(function (b) { b.onclick = function () { copyTxt(b.dataset.cp === 'a' ? addr : memo); }; });
      $('#piX', sh).onclick = closeSheet;
      function done(tx, from, memoOk) {
        clearInterval(st.piTimer); msg('Payment received', 'ok');
        var used = load('pitx', []); used.push(tx); save('pitx', used.slice(-300));
        setTimeout(function () { onPaid({ tx: tx, from: from, memo: memoOk }); }, 700);
      }
      function check() {
        if (busy || !$('#piSt')) return;
        if (Date.now() - start > 15 * 60e3) { clearInterval(st.piTimer); msg('Stopped checking after 15 minutes. Tap Check now to try again.', 'bad'); return; }
        busy = true; msg('Checking the Pi blockchain...');
        fetch(HORIZON + '/accounts/' + addr + '/payments?order=desc&limit=30', { cache: 'no-store' }).then(function (r) {
          if (r.status === 404) throw new Error('nf'); if (!r.ok) throw new Error('net'); return r.json();
        }).then(function (j) {
          var used = load('pitx', []);
          var hit = ((j._embedded || {}).records || []).filter(function (p) {
            return p.type === 'payment' && p.to === addr && p.asset_type === 'native' && Math.abs(parseFloat(p.amount) - total) < 1e-7 &&
              Date.parse(p.created_at) >= start - 120e3 && used.indexOf(p.transaction_hash) < 0;
          })[0];
          if (!hit) { busy = false; msg('Waiting for payment...'); return; }
          return fetch(HORIZON + '/transactions/' + hit.transaction_hash).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; })
            .then(function (t) { busy = false; done(hit.transaction_hash, hit.from, t.memo === memo); });
        }).catch(function (e) {
          busy = false;
          msg(e && e.message === 'nf' ? 'This wallet was not found on Pi Mainnet. Check the address in Settings.' : 'Cannot reach the Pi blockchain. Check your internet.', 'bad');
        });
      }
      $('#piChk', sh).onclick = check;
      var sim = $('#piSim', sh); if (sim) sim.onclick = function () { done('demo' + Date.now().toString(16) + Math.random().toString(16).slice(2, 10), DEMO_WALLET, true); };
      if (!st.demo) { clearInterval(st.piTimer); st.piTimer = setInterval(check, 6000); setTimeout(check, 1500); }
    });
  }
  function walletSheet(after) {
    openSheet('<h2>Pi wallet to receive payments</h2><label class="small" for="wa">Your Pi wallet address (starts with G, 56 characters)</label>' +
      '<input id="wa" maxlength="60" autocapitalize="characters" spellcheck="false" value="' + esc(cfg().wallet) + '" placeholder="G...">' +
      '<p class="small">Find it in Pi Wallet: open Receive and copy your wallet address. Customers pay straight into this wallet. Calcudo never holds your Pi and never asks for your passphrase.</p>' +
      '<div class="two2"><button class="btn gray" id="waX">Cancel</button><button class="btn" id="waS">Save</button></div>', function (sh) {
      $('#waX', sh).onclick = closeSheet;
      $('#waS', sh).onclick = function () {
        var v = $('#wa', sh).value.replace(/\s+/g, '').toUpperCase();
        if (v && !/^G[A-Z2-7]{55}$/.test(v)) { toast('Wallet address looks wrong'); return; }
        setCfg('wallet', v); closeSheet(); toast('Saved'); if (after && v) after(); else if (st.tab === 'more') render();
      };
    });
  }

  /* ---------- Pi shop directory: map by country and city ---------- */
  var CCS = 'AD AE AF AG AI AL AM AO AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GT GU GW GY HK HN HR HT HU ID IE IL IM IN IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW'.split(' ');
  function ccName(cc, lang) {
    if (!cc) return '';
    try { return new Intl.DisplayNames([lang || locale()], { type: 'region' }).of(cc) || cc; } catch (e) { return cc; }
  }
  function flag(cc) { return /^[A-Z]{2}$/.test(cc || '') ? String.fromCodePoint(127397 + cc.charCodeAt(0), 127397 + cc.charCodeAt(1)) : '🌐'; }
  function myCC() {
    var m = (navigator.language || '').match(/-([A-Za-z]{2})$/); if (m && CCS.indexOf(m[1].toUpperCase()) >= 0) return m[1].toUpperCase();
    return LANG === 'id' ? 'ID' : '';
  }
  function ccOptions(cur) {
    var list = CCS.map(function (c) { return [c, ccName(c)]; });
    try { var col = new Intl.Collator(locale()); list.sort(function (a, b) { return col.compare(a[1], b[1]); }); } catch (e) {}
    return '<option value="">-</option>' + list.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === cur ? ' selected' : '') + '>' + esc(flag(x[0]) + ' ' + x[1]) + '</option>'; }).join('');
  }
  function placeName(s) { return s.cc ? ccName(s.cc) : s.country; }
  function dirItems(list) {
    if (!list.length) return '<div class="empty dfirst">Be among the first Pi merchants featured in your city.</div>';
    return list.map(function (s) {
      return '<div class="dshop"><svg viewBox="0 0 24 24" aria-hidden="true">' + (TICON[s.type] || TICON.store) + '</svg><div><b translate="no">' + esc(s.name) + '</b>' +
        '<span><span>' + (TYPES[s.type] ? TYPES[s.type].n : '') + '</span> &middot; <span translate="no">' + esc(s.city) + ', ' + esc(flag(s.cc) + ' ' + placeName(s)) + '</span></span>' +
        (s.note ? '<p translate="no">' + esc(s.note) + '</p>' : '') + '</div></div>';
    }).join('');
  }
  function dirState(root) { return root.__dir || (root.__dir = { map: null, c: null, city: '' }); }
  function dirLoadList(root, params) {
    var box = $('.dlist', root);
    box.innerHTML = '<div class="empty">Loading...</div>';
    var qs = Object.keys(params).filter(function (k) { return params[k]; }).map(function (k) { return k + '=' + encodeURIComponent(params[k]); }).join('&');
    fetch('api.php?a=shops&' + qs, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      box.innerHTML = dirItems(j.shops || []);
    }).catch(function () { box.innerHTML = '<div class="empty">Cannot load the directory right now.</div>'; });
  }
  function dirPaint(root) {
    var S = dirState(root), m = $('.dmap', root), box = $('.dlist', root);
    if (!S.map) { m.innerHTML = '<div class="empty">Loading...</div>'; return; }
    var C = S.map.countries || [];
    if (!S.c) {
      m.innerHTML = C.length ? '<p class="small dhint">Tap a country to see its cities and shops.</p><div class="cgrid">' + C.map(function (c, i) {
        return '<button class="cc" data-ci="' + i + '"><span class="fl">' + flag(c.cc) + '</span><span class="cn" translate="no">' + esc(c.cc ? ccName(c.cc) : c.name) + '</span><b>' + c.n + '</b></button>';
      }).join('') + '</div>' : '';
      $$('[data-ci]', m).forEach(function (b) { b.onclick = function () { S.c = C[+b.dataset.ci]; S.city = ''; dirPaint(root); }; });
      if (C.length) box.innerHTML = ''; else box.innerHTML = dirItems([]);
      return;
    }
    var c = S.c;
    m.innerHTML = '<div class="crumb"><button class="link" data-up="all">All countries</button> &rsaquo; ' +
      (S.city ? '<button class="link" data-up="c" translate="no">' + esc(flag(c.cc) + ' ' + (c.cc ? ccName(c.cc) : c.name)) + '</button> &rsaquo; <b translate="no">' + esc(S.city) + '</b>' :
        '<b translate="no">' + esc(flag(c.cc) + ' ' + (c.cc ? ccName(c.cc) : c.name)) + '</b>') + '</div>' +
      '<div class="chips cities"><button class="' + (S.city ? '' : 'on') + '" data-city="">All cities <b>' + c.n + '</b></button>' + c.cities.map(function (x) {
        return '<button class="' + (S.city === x.city ? 'on' : '') + '" data-city="' + esc(x.city) + '"><span translate="no">' + esc(x.city) + '</span> <b>' + x.n + '</b></button>';
      }).join('') + '</div>';
    $$('[data-up]', m).forEach(function (b) { b.onclick = function () { if (b.dataset.up === 'all') S.c = null; S.city = ''; dirPaint(root); }; });
    $$('[data-city]', m).forEach(function (b) { b.onclick = function () { S.city = b.dataset.city; dirPaint(root); }; });
    dirLoadList(root, { cc: c.cc, country: c.cc ? '' : c.name, city: S.city });
  }
  function dirLoad(root) {
    var S = dirState(root); S.map = null; S.c = null; S.city = ''; dirPaint(root);
    fetch('api.php?a=shops_map', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      S.map = j; $$('.dcount').forEach(function (e) { e.textContent = (j.total || 0) + ''; }); $$('.dcwrap').forEach(function (e) { e.hidden = !j.total; }); dirPaint(root);
    }).catch(function () { $('.dmap', root).innerHTML = '<div class="empty">Cannot load the directory right now.</div>'; });
  }
  function bindDir(root) {
    if (!root || !$('.dlist', root)) return;
    var inp = $('.dsearch', root), t;
    dirLoad(root);
    if (inp) inp.oninput = function () {
      clearTimeout(t);
      t = setTimeout(function () {
        var q = inp.value.trim();
        if (!q) { dirPaint(root); return; }
        $('.dmap', root).innerHTML = '<div class="crumb"><button class="link" data-up="all">All countries</button> &rsaquo; <b>Search results</b></div>';
        $('[data-up]', root).onclick = function () { inp.value = ''; var S = dirState(root); S.c = null; S.city = ''; dirPaint(root); };
        dirLoadList(root, { q: q });
      }, 350);
    };
    var me = $('.dme', root); if (me) me.onclick = dirForm;
  }
  function dirBlock() {
    return '<input class="dsearch" type="search" placeholder="Search by shop, city or country" aria-label="Search shops">' +
      '<div class="dmap"></div><div class="dlist"></div><button class="btn big dme">List my shop</button>';
  }
  function dirSheet() {
    openSheet('<h2>Shops that accept Pi</h2><p class="small">A free, opt-in directory of Calcudo shops. Pi users can find where to spend Pi.</p>' + dirBlock() +
      '<button class="btn big gray" id="dC">Close</button>', function (sh) { $('#dC', sh).onclick = closeSheet; bindDir(sh); });
  }
  function dirForm() {
    if (!st.user) {
      openSheet('<h2>List my shop</h2><p>Sign in with Pi to add your shop to the directory. It is free on every plan.</p>' +
        '<div class="two2"><button class="btn gray" id="dfX">Close</button><button class="btn" id="dfS">Sign in with Pi</button></div>', function (sh) {
        $('#dfX', sh).onclick = closeSheet; $('#dfS', sh).onclick = function () { closeSheet(); signinSafe(); };
      });
      return;
    }
    api('shop_me').then(function (r) {
      var s = (r && r.shop) || { name: shop().name || '', type: btype() || 'grocery', city: '', country: '', cc: myCC(), note: '' };
      openSheet('<h2>List my shop</h2><p class="small">This information is public. Do not enter phone numbers, addresses or links.</p>' +
        '<label class="small" for="dn">Shop name</label><input id="dn" maxlength="40" value="' + esc(s.name) + '">' +
        '<label class="small" for="dt">Business type</label><select id="dt">' + Object.keys(TYPES).map(function (k) { return '<option value="' + k + '"' + (k === s.type ? ' selected' : '') + '>' + TYPES[k].n + '</option>'; }).join('') + '</select>' +
        '<div class="two" style="grid-template-columns:1fr 1fr"><div><label class="small" for="dcy">City</label><input id="dcy" maxlength="40" value="' + esc(s.city) + '"></div>' +
        '<div><label class="small" for="dco">Country</label><select id="dco" translate="no">' + ccOptions(s.cc || '') + '</select></div></div>' +
        '<label class="small" for="dno">Short note (optional)</label><input id="dno" maxlength="120" value="' + esc(s.note) + '" placeholder="e.g. Open daily 7am-9pm, near the market">' +
        '<div class="two2">' + (r && r.shop ? '<button class="btn gray" id="dfD">Remove listing</button>' : '<button class="btn gray" id="dfX">Cancel</button>') + '<button class="btn" id="dfS">Save</button></div>', function (sh) {
        var x = $('#dfX', sh); if (x) x.onclick = closeSheet;
        var d = $('#dfD', sh); if (d) twice(d, 'Tap again', function () { api('shop_del').then(function () { closeSheet(); toast('Listing removed'); }); });
        $('#dfS', sh).onclick = function () {
          var cc = $('#dco', sh).value;
          var body = { name: $('#dn', sh).value, type: $('#dt', sh).value, city: $('#dcy', sh).value, cc: cc, country: cc ? ccName(cc, 'en') : '', note: $('#dno', sh).value };
          if (!body.name.trim() || !body.city.trim() || !body.country.trim()) { toast('Fill in name, city and country'); return; }
          api('shop_save', body).then(function (x) { if (x && x.ok) { closeSheet(); toast('Your shop is listed'); $$('.dirwrap').forEach(function (w) { bindDir(w); }); } else toast('Could not save'); });
        };
      });
    });
  }
  /* ---------- share receipt as image ---------- */
  function shareReceipt(el, x) {
    if (!el) return;
    var W = 576, pad = 32, lh = 30, lines = [];
    Array.prototype.forEach.call(el.children, function (c) {
      if (c.tagName === 'HR') lines.push({ hr: true });
      else if (c.classList.contains('rl')) lines.push({ l: c.children[0].textContent, r: c.children[1].textContent, b: c.classList.contains('b') });
      else lines.push({ c: c.textContent, b: c.tagName === 'B' });
    });
    var cv = document.createElement('canvas'), H = pad * 2 + lines.reduce(function (a, l) { return a + (l.hr ? 18 : lh); }, 0);
    cv.width = W; cv.height = H; var g = cv.getContext('2d');
    g.fillStyle = '#fffdf7'; g.fillRect(0, 0, W, H); g.fillStyle = '#14213D'; g.fillRect(0, 0, W, 6);
    var y = pad + 6, font = function (b, sz) { return (b ? '700 ' : '400 ') + (sz || 20) + 'px ui-monospace, Menlo, Consolas, monospace'; };
    lines.forEach(function (l) {
      if (l.hr) { g.strokeStyle = '#c9cdd3'; g.setLineDash([6, 5]); g.beginPath(); g.moveTo(pad, y + 6); g.lineTo(W - pad, y + 6); g.stroke(); y += 18; return; }
      g.fillStyle = '#1d2330'; y += lh - 8;
      if (l.c != null) { g.font = font(l.b, l.b ? 24 : 18); g.textAlign = 'center'; g.fillText(l.c, W / 2, y); }
      else { g.font = font(l.b); g.textAlign = 'left'; g.fillText(l.l, pad, y); g.textAlign = 'right'; g.fillText(l.r, W - pad, y); }
      y += 8;
    });
    g.textAlign = 'center'; g.font = font(false, 14); g.fillStyle = '#8a93a3'; g.fillText('calcudo.shop', W / 2, H - 12);
    cv.toBlob(function (blob) {
      if (!blob) { toast('Could not create the image'); return; }
      var name = 'receipt-' + x.id.slice(-6).toUpperCase() + '.png', file = null;
      try { file = new File([blob], name, { type: 'image/png' }); } catch (e) {}
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: (shop().name || 'Calcudo') }).catch(function () {});
      } else {
        var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); toast('Receipt image saved');
      }
    }, 'image/png');
  }

  /* ---------- owner PIN & cashiers ---------- */
  function hashPin(p, cb) {
    var data = 'calcudo:' + uid() + ':' + p;
    try {
      crypto.subtle.digest('SHA-256', new TextEncoder().encode(data)).then(function (b) {
        cb(Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''));
      }, function () { cb(fallbackHash(data)); });
    } catch (e) { cb(fallbackHash(data)); }
  }
  function fallbackHash(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return 'f' + (h >>> 0).toString(16); }
  function pinPrompt(title, ok) {
    openSheet('<h2>' + title + '</h2><label class="small" for="pin1">Owner PIN</label><input id="pin1" type="password" inputmode="numeric" maxlength="6" autocomplete="off">' +
      '<div class="two2"><button class="btn gray" id="pinX">Cancel</button><button class="btn" id="pinS">OK</button></div>', function (sh) {
      var inp = $('#pin1', sh); inp.focus();
      $('#pinX', sh).onclick = closeSheet;
      var go = function () {
        hashPin(inp.value, function (h) {
          if (h === cfg().pin) { closeSheet(); ok(); } else { inp.value = ''; toast('Wrong PIN'); }
        });
      };
      $('#pinS', sh).onclick = go; inp.onkeydown = function (e) { if (e.key === 'Enter') go(); };
    });
  }
  function ownerOk(fn) { if (!st.cashier) { fn(); return; } pinPrompt('Owner PIN needed', fn); }
  function setPinSheet() {
    if (!can('staff')) { needPlan('staff'); return; }
    var c = cfg();
    var form = function () {
      openSheet('<h2>Owner PIN</h2><p class="small">4 to 6 digits. Needed to leave cashier mode, delete sales and change products.</p>' +
        '<label class="small" for="np1">New PIN</label><input id="np1" type="password" inputmode="numeric" maxlength="6" autocomplete="off">' +
        '<label class="small" for="np2">Repeat new PIN</label><input id="np2" type="password" inputmode="numeric" maxlength="6" autocomplete="off">' +
        '<div class="two2"><button class="btn gray" id="npX">Cancel</button><button class="btn" id="npS">Save</button></div>', function (sh) {
        $('#npX', sh).onclick = closeSheet;
        $('#npS', sh).onclick = function () {
          var a = $('#np1', sh).value, b = $('#np2', sh).value;
          if (!/^\d{4,6}$/.test(a)) { toast('PIN must be 4 to 6 digits'); return; }
          if (a !== b) { toast('PINs do not match'); return; }
          hashPin(a, function (h) { setCfg('pin', h); closeSheet(); toast('Saved'); render(); });
        };
      });
    };
    if (c.pin) pinPrompt('Enter current PIN', form); else form();
  }
  function staffSheet() {
    if (!can('staff')) { needPlan('staff'); return; }
    var list = cfg().staff;
    openSheet('<h2>Cashiers</h2><p class="small">Cashiers can sell and see receipts. Reports, products and settings stay locked with the owner PIN.</p>' +
      (list.length ? list.map(function (n, i) {
        return '<div class="row"><span class="n">' + U(n) + '</span><button class="btn sm" data-as="' + i + '">Start as cashier</button><button class="x" data-rm="' + i + '" aria-label="Delete">&times;</button></div>';
      }).join('') : '<div class="empty">No cashiers yet</div>') +
      '<div class="two"><input id="stn" maxlength="20" placeholder="Cashier name"><button class="btn" id="stA">Add</button></div>' +
      '<button class="btn big gray" id="stC">Close</button>', function (sh) {
      $('#stC', sh).onclick = closeSheet;
      $('#stA', sh).onclick = function () {
        var n = $('#stn', sh).value.trim(); if (!n) { toast('Enter a name'); return; }
        var l = cfg().staff; if (l.indexOf(n) < 0) l.push(n); setCfg('staff', l.slice(0, 20)); staffSheet();
      };
      $$('[data-rm]', sh).forEach(function (b) { twice(b, '?', function () { var l = cfg().staff; l.splice(+b.dataset.rm, 1); setCfg('staff', l); staffSheet(); }); });
      $$('[data-as]', sh).forEach(function (b) {
        b.onclick = function () {
          if (!cfg().pin) { toast('Set an owner PIN first'); setPinSheet(); return; }
          st.cashier = cfg().staff[+b.dataset.as]; save('as', st.cashier); closeSheet(); header(); st.tab = 'cashier'; render(); toast('Cashier mode: ' + st.cashier);
        };
      });
    });
  }
  function backToOwner() { pinPrompt('Back to owner', function () { st.cashier = null; save('as', null); header(); render(); toast('Owner mode'); }); }

  /* ---------- cloud backup ---------- */
  var BK_KEYS = ['products', 'sales', 'shop', 'btype', 'expenses', 'debtpay', 'cfg', 'pitx'];
  function backupNow(silent) {
    if (!st.user || st.demo || !can('backup')) return Promise.resolve(false);
    var data = {}; BK_KEYS.forEach(function (k) { data[k] = load(k, null); });
    return api('backup_put', { data: data }).then(function (r) {
      if (r && r.ok) { save('lastbk', Date.now()); if (!silent) toast('Backup saved'); return true; }
      if (!silent) toast(r && r.err === 'too big' ? 'Backup is too large' : 'Backup failed'); return false;
    });
  }
  function autoBackup() { var l = load('lastbk', 0); if (Date.now() - l > 12 * 3600e3) backupNow(true); }
  function backupSheet() {
    if (st.demo || !st.user) { openSheet('<h2>Cloud backup</h2><p>Sign in with Pi to back up your records to the Calcudo server and restore them on another phone.</p><button class="btn big gray" id="bkC">Close</button>', function (sh) { $('#bkC', sh).onclick = closeSheet; }); return; }
    if (!can('backup')) { needPlan('backup'); return; }
    openSheet('<h2>Cloud backup</h2><p class="small">Your products, sales, credit, expenses and settings are copied to the Calcudo server, linked to your Pi account only. Calcudo backs up automatically every 12 hours while you use the app.</p>' +
      '<div class="row"><span class="n">Last backup on server</span><b id="bkT">...</b></div>' +
      '<button class="btn big" id="bkN">Back up now</button><button class="btn big ghost" id="bkR">Restore from backup</button><button class="btn big gray" id="bkC">Close</button>', function (sh) {
      $('#bkC', sh).onclick = closeSheet;
      api('backup_info').then(function (r) { var e = $('#bkT', sh); if (e) e.textContent = r && r.t ? dateStr(r.t * 1000, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'None yet'; });
      $('#bkN', sh).onclick = function () { backupNow(false).then(function (ok) { if (ok) backupSheet(); }); };
      twice($('#bkR', sh), 'Tap again to replace the data on this phone', function () {
        api('backup_get').then(function (r) {
          if (!r || !r.ok || !r.data) { toast('No backup found'); return; }
          BK_KEYS.forEach(function (k) { if (r.data[k] != null) save(k, r.data[k]); else { try { localStorage.removeItem(key(k)); } catch (e) {} } });
          closeSheet(); toast('Data restored'); header(); st.tab = 'cashier'; render();
        });
      });
    });
  }
  function setRow(k, label, val, raw) {
    return '<button class="row rowbtn" data-set="' + k + '"><span class="n">' + label + '<br><span class="small">' + (raw ? U(val) : val) + '</span></span><span class="chev">&rsaquo;</span></button>';
  }
  function themePref() { try { return localStorage.getItem('mdn:theme') || 'auto'; } catch (e) { return 'auto'; } }
  function applyTheme(p) {
    try { if (p === 'auto') localStorage.removeItem('mdn:theme'); else localStorage.setItem('mdn:theme', p); } catch (e) {}
    document.documentElement.dataset.theme = p === 'auto' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : p;
    paintHeaderBtns();
  }
  function setLang(l) {
    var go = function () { LANG = l; try { localStorage.setItem('mdn:lang', l); } catch (e) {} useDict(); paintHeaderBtns(); closeSheet(); refresh(); tr(document.body); };
    if (l === 'en' || window.CAL_L[l]) { go(); return; }
    var sc = document.createElement('script'); sc.src = 'i18n-' + l + '.js?v=' + I18NV; sc.onload = go; sc.onerror = function () { toast('Could not load language'); };
    document.head.appendChild(sc);
  }
  function langSheet() {
    openSheet('<h2>Language</h2>' + LANGS.map(function (l) {
      return '<button class="row rowbtn opt" data-lg="' + l + '"><span class="n" translate="no">' + LANG_NAMES[l] + '</span>' + (l === LANG ? '<b class="ok">&#10003;</b>' : '') + '</button>';
    }).join('') + '<button class="btn big gray" id="lgC">Close</button>', function (sh) {
      $('#lgC', sh).onclick = closeSheet;
      $$('[data-lg]', sh).forEach(function (b) { b.onclick = function () { setLang(b.dataset.lg); }; });
    });
  }
  function choiceSheet(title, opts, cur, onPick) {
    openSheet('<h2>' + title + '</h2>' + opts.map(function (o) {
      return '<button class="row rowbtn opt" data-o="' + o[0] + '"><span class="n">' + o[1] + '</span>' + (String(o[0]) === String(cur) ? '<b class="ok">&#10003;</b>' : '') + '</button>';
    }).join('') + '<button class="btn big gray" id="chC">Close</button>', function (sh) {
      $('#chC', sh).onclick = closeSheet;
      $$('[data-o]', sh).forEach(function (b) { b.onclick = function () { onPick(b.dataset.o); }; });
    });
  }
  function settingSheet(k) {
    var c = cfg();
    if (k === 'backup') { backupSheet(); return; }
    if (k === 'pin') { setPinSheet(); return; }
    if (k === 'staff') { staffSheet(); return; }
    if (k === 'wallet') { if (st.demo) { toast('In the demo a sample wallet is used'); return; } walletSheet(); return; }
    if (k === 'dir') { dirForm(); return; }
    if (k === 'acc') {
      var pn = planNow();
      openSheet('<h2>Account</h2>' +
        '<div class="row"><span class="n">Pi username</span><b>' + (st.demo ? 'Demo' : U('@' + st.user.username)) + '</b></div>' +
        '<div class="row"><span class="n">Plan</span><b>' + PLANS[pn].n + '</b></div>' +
        (!st.demo && pn !== 'free' ? '<div class="row"><span class="n">Active until</span><b>' + dateStr(st.until, { day: 'numeric', month: 'short', year: 'numeric' }) + '</b></div>' : '') +
        '<div class="row"><span class="n">Sign-in method</span><b>Pi Network</b></div>' +
        '<p class="small">Calcudo does not store your email, phone number or password.</p>' +
        '<div class="two2"><button class="btn gray" id="aP">Plans</button>' + (st.demo ? '<button class="btn" id="aS">Sign in with Pi</button>' : '<button class="btn" id="aO">Sign out</button>') + '</div>', function (sh) {
        $('#aP', sh).onclick = plansSheet;
        var as = $('#aS', sh); if (as) as.onclick = function () { closeSheet(); signinSafe(); };
        var ao = $('#aO', sh); if (ao) ao.onclick = function () { closeSheet(); st.user = null; st.token = null; st.plan = 'free'; st.until = 0; landing(); };
      });
    } else if (k === 'lang') {
      langSheet();
    } else if (k === 'theme') {
      choiceSheet('Display', [['auto', 'Follow phone'], ['light', 'Light'], ['dark', 'Dark']], themePref(), function (v) { applyTheme(v); closeSheet(); render(); });
    } else if (k === 'low') {
      if (!can('stock')) { needPlan('stock'); return; }
      choiceSheet('Low-stock alert', [3, 5, 10, 20].map(function (n) { return [n, '5 left or less'.replace('5', n)]; }), c.low, function (v) { setCfg('low', +v); closeSheet(); render(); toast('Saved'); });
    } else if (k === 'note') {
      openSheet('<h2>Receipt message</h2><label class="small" for="rn">Shown at the bottom of every receipt</label><input id="rn" maxlength="60" value="' + esc(c.note) + '" placeholder="Thank you!">' +
        '<div class="two2"><button class="btn gray" id="rnX">Cancel</button><button class="btn" id="rnS">Save</button></div>', function (sh) {
        $('#rnX', sh).onclick = closeSheet;
        $('#rnS', sh).onclick = function () { setCfg('note', $('#rn', sh).value.trim()); closeSheet(); render(); toast('Saved'); };
      });
    } else if (k === 'pad') {
      choiceSheet('Quick amount keypad', [['1', 'Shown'], ['0', 'Hidden']], c.pad ? '1' : '0', function (v) { setCfg('pad', v === '1'); closeSheet(); render(); toast('Saved'); });
    }
  }
  /* ---------- More: collapsible cards ---------- */
  function accState() { try { return JSON.parse(localStorage.getItem('mdn:acc') || '{}') || {}; } catch (e) { return {}; } }
  var ACCI = {
    shop: '<path d="M4 9l1.5-5h13L20 9"/><path d="M4 9h16v2a2.7 2.7 0 0 1-5.3 0 2.7 2.7 0 0 1-5.4 0A2.7 2.7 0 0 1 4 11z"/><path d="M5.5 13.5V20h13v-6.5M10 20v-4h4v4"/>',
    plan: '<path d="M12 3l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.4 6.8 19.2l1-5.9L3.5 9.2l5.9-.8z"/>',
    tools: '<path d="M14.5 6.5a4 4 0 0 0-5.3 5.3L4 17l3 3 5.2-5.2a4 4 0 0 0 5.3-5.3l-2.4 2.4-2.6-.6-.6-2.6z"/>',
    set: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
    faq: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.3a2.6 2.6 0 0 1 5 .9c0 1.7-2.5 2.2-2.5 3.8"/><path d="M12 17h0"/>',
    help: '<path d="M4 6h16v10H9l-5 4z"/><path d="M8 10h8M8 13h5"/>',
    data: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>'
  };
  function accCard(id, title, sub, body) {
    return '<details class="card acc ac-' + id + '" data-acc="' + id + '"' + (accState()[id] ? ' open' : '') + '><summary>' + (ACCI[id] ? '<i class="aci"><svg viewBox="0 0 24 24" aria-hidden="true">' + ACCI[id] + '</svg></i>' : '') + '<span class="at"><b>' + title + '</b><span class="small">' + sub + '</span></span><span class="achev" aria-hidden="true"></span></summary><div class="accb">' + body + '</div></details>';
  }
  function bindAcc() {
    $$('details.acc').forEach(function (d) {
      d.addEventListener('toggle', function () {
        var s = accState(); if (d.open) s[d.dataset.acc] = 1; else delete s[d.dataset.acc];
        try { localStorage.setItem('mdn:acc', JSON.stringify(s)); } catch (e) {}
        if (d.open && d.dataset.acc === 'help') loadTickets(true);
      });
    });
  }

  /* ---------- Help & support tickets ---------- */
  var FAQ = [
    ['Safety & sign-in', [
      ['How do I sign in?', 'In Pi Browser, open calcudo.shop and tap Sign in with Pi. Pi Browser asks if you want to share your username with Calcudo. Tap Allow. That is all: no email, no password and no passphrase.'],
      ['Is Sign in with Pi safe?', 'Yes. Pi Browser confirms who you are and gives Calcudo only your Pi username and a user ID. Your passphrase and wallet keys stay in Pi Wallet and are never sent to Calcudo.'],
      ['Will Calcudo ever ask for my passphrase?', 'Never. Not in the app, not in a ticket, not in a chat. Anyone who asks for your passphrase is a scammer, even if they use the Calcudo name.'],
      ['Can Calcudo take Pi from my wallet?', 'No. Calcudo cannot move your Pi. A plan payment always opens Pi Wallet, shows the amount and waits for your approval. Customer payments go straight into your own wallet.'],
      ['Is it safe to share my wallet address for QR payments?', 'Yes. The address that starts with G is public, like a bank account number. It can only receive Pi. Never share the 24-word passphrase.']]],
    ['Getting started', [
      ['How do I install the app on my phone?', 'In your browser menu choose Add to home screen. Calcudo then opens like an app and also works offline.'],
      ['How do I add a cashier account?', 'On the Pro plan, open More > Settings, set an Owner PIN, then add names under Cashiers and tap Start as cashier.']]],
    ['Using the cashier', [
      ['What is the fastest way to ring up a sale?', 'Tap products, or type an amount on the keypad and tap Add as item. Then tap Pay.'],
      ['I made a mistake. How do I undo it?', 'Before paying, tap Less or Delete on the item. After paying, open the sale in Report and tap Delete sale twice.'],
      ['Does it work without internet?', 'After the first visit the app opens offline. Sign in and plan payments need an internet connection.'],
      ['How do I give the customer a receipt?', 'After a sale tap Share receipt to send it as an image by chat, or show the screen to the customer.']]],
    ['Pi, plans & data', [
      ['How do I receive Pi by QR?', 'Add your Pi wallet address in More > Settings. At checkout tap Receive with Pi wallet (QR). Calcudo confirms the payment on the Pi blockchain.'],
      ['How do paid plans work?', 'Basic, Business and Pro are paid in Pi through Pi Payments and last 30 days. Pay again any time to add 30 more days. When a plan ends you go back to Free and keep all your records.'],
      ['How do I move my data to a new phone?', 'Use Cloud backup (Basic plan and up): tap Back up now on the old phone, then sign in on the new phone and tap Restore from backup.']]]
  ];
  var TK_CATS = [['account', 'Account & sign-in'], ['plans', 'Plans & payments'], ['qr', 'Receive Pi by QR'], ['cashier', 'Cashier & reports'], ['bug', 'Something is broken'], ['other', 'Other']];
  function tkCat(c) { for (var i = 0; i < TK_CATS.length; i++) if (TK_CATS[i][0] === c) return TK_CATS[i][1]; return 'Other'; }
  function tkSeen() { return load('tkseen', {}); }
  function tkNew(t) { return t.status === 'answered' && (tkSeen()[t.id] || 0) < t.updated; }
  function faqBody() {
    var FQI = ['<path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6z"/><path d="M9 12l2 2 4-4"/>',
      '<path d="M6 21V4"/><path d="M6 4h11l-2.5 4 2.5 4H6"/>',
      '<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 7h8M8 12h2M12 12h2M16 12h0M8 16h2M12 16h2"/>',
      '<path d="M5 8.5c1-1.3 2.2-1.8 4-1.8h10"/><path d="M9.5 6.8v11.5"/><path d="M15 6.8v8.7c0 1.6.8 2.6 2.4 2.6"/>'];
    return FAQ.map(function (sec, i) {
      return '<section class="fsec fs' + i + '"><h3 class="fsh"><i class="fsi"><svg viewBox="0 0 24 24" aria-hidden="true">' + FQI[i % 4] + '</svg></i><span>' + sec[0] + '</span><em translate="no">' + sec[1].length + '</em></h3>' +
        sec[1].map(function (q) { return '<details class="fq"><summary>' + q[0] + '</summary><p>' + q[1] + '</p></details>'; }).join('') + '</section>';
    }).join('');
  }
  function helpBody() {
    return '<p class="small">Still need help? Send a ticket and we will reply here in the app. Never share your Pi passphrase. Calcudo support will never ask for it.</p>' +
      (st.user && !st.demo ? '<div id="tkList"><div class="empty">Loading...</div></div><button class="btn big" id="tkNewB">New ticket</button>' :
        '<p class="warn">Sign in with Pi to send a support ticket.</p>') +
      '<div class="mailbox"><p class="small">Prefer email? Write to us and mention your shop name and Pi username.</p><a class="mail" href="mailto:info@calcudo.shop" translate="no"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18v12H3z M3 7l9 6 9-6"/></svg>info@calcudo.shop</a></div>';
  }
  function paintTickets() {
    var el = $('#tkList'); if (!el) return;
    var l = st.tk || [];
    el.innerHTML = l.length ? l.map(function (t) {
      var stt = { open: 'Open', answered: 'Answered', closed: 'Closed' }[t.status] || t.status;
      return '<button class="row rowbtn" data-tk="' + esc(t.id) + '"><span class="n">' + U(t.subject) + '<br><span class="small">#' + U(t.id) + ' &middot; <span>' + tkCat(t.cat) + '</span> &middot; ' + dateStr(t.updated * 1000) + '</span></span>' +
        (tkNew(t) ? '<span class="pill">New reply</span>' : '<span class="tks ' + t.status + '">' + stt + '</span>') + '</button>';
    }).join('') : '<div class="empty">No tickets yet</div>';
    $$('[data-tk]', el).forEach(function (b) { b.onclick = function () { ticketSheet(b.dataset.tk); }; });
    var badge = $('#helpBadge'); if (badge) badge.hidden = !l.some(tkNew);
  }
  function loadTickets(force) {
    if (!st.user || st.demo) return;
    if (!force && st.tkAt && Date.now() - st.tkAt < 60000) { paintTickets(); return; }
    api('ticket_list').then(function (r) { if (r && r.tickets) { st.tk = r.tickets; st.tkAt = Date.now(); } paintTickets(); });
  }
  function newTicketSheet() {
    openSheet('<h2>New ticket</h2><label class="small" for="tkC">Topic</label><select id="tkC">' + TK_CATS.map(function (c) { return '<option value="' + c[0] + '">' + c[1] + '</option>'; }).join('') + '</select>' +
      '<label class="small" for="tkS">Subject</label><input id="tkS" maxlength="80">' +
      '<label class="small" for="tkT">Message</label><textarea id="tkT" rows="5" maxlength="1500" placeholder="Describe the problem. Do not share your passphrase."></textarea>' +
      '<div class="two2"><button class="btn gray" id="tkX">Cancel</button><button class="btn" id="tkGo">Send</button></div>', function (sh) {
      $('#tkX', sh).onclick = closeSheet;
      $('#tkGo', sh).onclick = function () {
        var sub = $('#tkS', sh).value.trim(), txt = $('#tkT', sh).value.trim();
        if (!sub || !txt) { toast('Fill in the subject and message'); return; }
        var b = this; b.disabled = true;
        api('ticket_new', { cat: $('#tkC', sh).value, subject: sub, text: txt }).then(function (r) {
          b.disabled = false;
          if (r && r.tickets) { st.tk = r.tickets; st.tkAt = Date.now(); }
          if (r && r.ok) { closeSheet(); toast('Ticket sent'); paintTickets(); }
          else toast(r && r.err === 'limit' ? 'Too many open tickets. Please wait for a reply.' : 'Could not send');
        });
      };
    });
  }
  function ticketSheet(id) {
    var t = (st.tk || []).filter(function (x) { return x.id === id; })[0]; if (!t) return;
    var seen = tkSeen(); seen[t.id] = t.updated; save('tkseen', seen); paintTickets();
    openSheet('<h2 translate="no">' + esc(t.subject) + '</h2><p class="small">#' + U(t.id) + ' &middot; <span>' + tkCat(t.cat) + '</span></p><div class="thread">' + t.msgs.map(function (m) {
      return '<div class="msg ' + (m.from === 'admin' ? 'adm' : 'me') + '"><span class="small">' + '<span>' + (m.from === 'admin' ? 'Calcudo support' : 'You') + '</span> &middot; ' + dateStr(m.t * 1000) + '</span><div translate="no">' + esc(m.text).replace(/\n/g, '<br>') + '</div></div>';
    }).join('') + '</div>' +
      '<textarea id="tkR" rows="3" maxlength="1500" placeholder="Write a reply"></textarea>' +
      '<button class="btn big" id="tkRS">Reply</button>' +
      '<div class="two2">' + (t.status !== 'closed' ? '<button class="btn gray" id="tkCl">Close ticket</button>' : '<span></span>') + '<button class="btn gray" id="tkB">Close</button></div>', function (sh) {
      $('#tkB', sh).onclick = closeSheet;
      $('#tkRS', sh).onclick = function () {
        var txt = $('#tkR', sh).value.trim(); if (!txt) return;
        api('ticket_reply', { id: t.id, text: txt }).then(function (r) {
          if (r && r.tickets) { st.tk = r.tickets; st.tkAt = Date.now(); }
          if (r && r.ok) { toast('Saved'); ticketSheet(t.id); } else toast('Could not send');
        });
      };
      var cl = $('#tkCl', sh);
      if (cl) twice(cl, 'Tap again', function () {
        api('ticket_close', { id: t.id }).then(function (r) { if (r && r.tickets) { st.tk = r.tickets; st.tkAt = Date.now(); } closeSheet(); toast('Ticket closed'); paintTickets(); });
      });
    });
  }
  function vMoreCashier() {
    V.innerHTML = '<div class="card"><h2>Cashier mode</h2><div class="row"><span class="n">Cashier</span><b>' + U(st.cashier) + '</b></div><p class="small">Reports, products and settings are locked.</p>' +
      '<button class="btn big" id="toOwner">Back to owner (PIN)</button></div>' +
      '<div class="card"><h2>Settings</h2>' + setRow('lang', 'Language', LANG_NAMES[LANG] || 'English', true) + setRow('theme', 'Display', { light: 'Light', dark: 'Dark', auto: 'Follow phone' }[themePref()]) + '</div>';
    $('#toOwner').onclick = backToOwner;
    $$('[data-set]').forEach(function (b) { b.onclick = function () { settingSheet(b.dataset.set); }; });
  }
  function vMore() {
    if (st.cashier) { vMoreCashier(); return; }
    var sh = shop(), pn = planNow(), t = TYPES[btype()] || TYPES.grocery;
    V.innerHTML =
      accCard('shop', 'Shop', sh.name ? U(sh.name) + ' &middot; <span>' + t.n + '</span>' : t.n,
        '<label class="small" for="sn">Shop name (shown on receipts)</label>' +
        '<div class="two"><input id="sn" maxlength="40" value="' + esc(sh.name) + '" placeholder="e.g. Sunrise Mini Mart"><button class="btn" id="snS">Save</button></div>' +
        '<button class="row rowbtn" id="chType"><span class="n">Business type<br><span class="small">' + t.n + '</span></span><span class="chev">&rsaquo;</span></button>') +
      accCard('plan', 'Plan', PLANS[pn].n + (st.demo ? ' <span>(demo, all features)</span>' : ''),
        '<div class="hrow"><span><b>' + PLANS[pn].n + '</b>' +
        (st.demo ? ' <span class="small">(demo, all features)</span>' : pn !== 'free' ? ' <span class="small">until ' + dateStr(st.until, { day: 'numeric', month: 'short', year: 'numeric' }) + '</span>' : '') +
        '</span><button class="btn sm" id="seeP">' + (pn === 'free' && !st.demo ? 'Upgrade' : 'Plans') + '</button></div>') +
      accCard('tools', 'Tools', 'Credit, expenses, stock, export',
        '<button class="row rowbtn" id="tCred"><span class="n">Customer credit (tabs)' + lockTag('credit') + '</span><span class="chev">&rsaquo;</span></button>' +
        '<button class="row rowbtn" id="tExp"><span class="n">Expenses' + lockTag('expenses') + '</span><span class="chev">&rsaquo;</span></button>' +
        '<button class="row rowbtn" id="tLow"><span class="n">Low stock' + lockTag('stock') + '</span><span class="chev">&rsaquo;</span></button>' +
        '<button class="row rowbtn" id="tDir"><span class="n">Shops that accept Pi</span><span class="chev">&rsaquo;</span></button>' +
        '<button class="row rowbtn" id="tCsv"><span class="n">Export sales (CSV)' + lockTag('csv') + '</span><span class="chev">&rsaquo;</span></button>') +
      accCard('set', 'Settings', 'Account, language, backup, cashiers',
        setRow('acc', 'Account', st.demo ? 'Demo' : '@' + st.user.username, true) +
        setRow('lang', 'Language', LANG_NAMES[LANG], true) +
        setRow('theme', 'Display', { light: 'Light', dark: 'Dark', auto: 'Follow phone' }[themePref()]) +
        setRow('backup', 'Cloud backup' + lockTag('backup'), load('lastbk', 0) ? dateStr(load('lastbk', 0)) : 'Not backed up yet') +
        setRow('pin', 'Owner PIN' + lockTag('staff'), cfg().pin ? 'Set' : 'Not set') +
        setRow('staff', 'Cashiers' + lockTag('staff'), cfg().staff.length + ' cashier(s)') +
        setRow('wallet', 'Pi wallet to receive payments', cfg().wallet ? shortAddr(cfg().wallet) : 'Not set', !!cfg().wallet) +
        setRow('dir', 'Pi shop directory', 'List my shop') +
        setRow('low', 'Low-stock alert' + lockTag('stock'), '5 left or less'.replace('5', cfg().low)) +
        setRow('note', 'Receipt message', cfg().note || 'Thank you!', !!cfg().note) +
        setRow('pad', 'Quick amount keypad', cfg().pad ? 'Shown' : 'Hidden')) +
      accCard('faq', 'FAQ', 'Quick answers to common questions', faqBody()) +
      accCard('help', 'Help <span class="pill" id="helpBadge" hidden>New reply</span>', 'Support tickets and email', helpBody()) +
      accCard('data', 'Data', 'Where your records are kept',
        '<p class="small">Products, sales, credit and expenses are stored on this device. Use Cloud backup in Settings to keep a copy on the Calcudo server.</p>' +
        (st.demo ? '<button class="btn gray big" id="rst">Reset demo</button>' : '<button class="btn gray big" id="out">Sign out</button>')) +
      '<button class="btn big ghost" id="goHome">Home</button>' +
      '<p class="small" style="text-align:center"><a href="about.html">About</a> &middot; <a href="privacy.html">Privacy Policy</a> &middot; <a href="terms.html">Terms of Use</a></p>';
    bindAcc();
    var nb = $('#tkNewB'); if (nb) nb.onclick = newTicketSheet;
    loadTickets(false);
    $$('[data-set]').forEach(function (b) { b.onclick = function () { settingSheet(b.dataset.set); }; });
    $('#snS').onclick = function () { save('shop', { name: $('#sn').value.trim() }); toast('Saved'); };
    $('#chType').onclick = function () { vType(false); };
    $('#goHome').onclick = function () { landing(); };
    $('#seeP').onclick = plansSheet;
    $('#tCred').onclick = creditSheet;
    $('#tDir').onclick = dirSheet;
    $('#tExp').onclick = expensesSheet;
    $('#tLow').onclick = function () { if (!can('stock')) { needPlan('stock'); return; } st.lowOnly = true; go('products'); };
    $('#tCsv').onclick = function () { if (!can('csv')) { needPlan('csv'); return; } if (!sales().length) { toast('No sales to export'); return; } csv(); };
    var r = $('#rst');
    if (r) twice(r, 'Tap again to reset', function () { save('seeded3', false); startDemo(); toast('Demo reset'); });
    var o = $('#out'); if (o) o.onclick = function () { st.cashier = null; st.user = null; st.token = null; st.plan = 'free'; st.until = 0; st.demo = false; landing(); };
  }

  function go(t) { if (t !== 'products') st.lowOnly = false; st.tab = t; closeSheet(); render(); window.scrollTo(0, 0); }
  function saveSess() {
    try { localStorage.setItem('mdn:sess', JSON.stringify({ mode: st.demo ? 'demo' : (st.user ? 'pi' : ''), view: st.onHome ? 'home' : 'app', tab: st.tab })); } catch (e) {}
    try {
      var h = st.onHome || !(st.demo || st.user) ? '' : '#' + st.tab;
      if ((location.hash || '') !== h) history.replaceState(null, '', location.pathname + location.search + h);
    } catch (e) {}
  }
  function render() {
    if ((st.demo || st.user) && !btype()) { fixDemoType(); if (!btype()) { vType(true); return; } }
    st.inType = null; st.onHome = false; saveSess();
    if (st.demo && btype() && TYPES[btype()] && !products().length) {
      seedProducts(btype());
      if (!sales().length) { var keepShop = shop(); seedDemo(btype()); if (keepShop.name) save('shop', keepShop); }
    }
    document.body.classList.remove('hasbar');
    if (st.cashier && (st.tab === 'products' || st.tab === 'report')) st.tab = 'cashier';
    $$('#tabs button').forEach(function (b) { b.className = b.dataset.t === st.tab ? 'on' : ''; b.hidden = !!st.cashier && (b.dataset.t === 'products' || b.dataset.t === 'report'); });
    document.body.classList.toggle('cmode', !!st.cashier);
    ({ cashier: vCashier, products: vProducts, report: vReport, more: vMore })[st.tab]();
  }
  $$('#tabs button').forEach(function (b) { b.onclick = function () { st.lowOnly = false; go(b.dataset.t); }; });

  $('#homeB').onclick = function () { landing(); };
  $('#themeB').onclick = function () {
    applyTheme(theme() === 'dark' ? 'light' : 'dark'); if (st.tab === 'more' && !st.onHome && !st.inType) render();
  };
  $('#langB').onclick = function () {
    langSheet();
  };
  paintHeaderBtns();
  initSdk();
  function restore() {
    var ss = null; try { ss = JSON.parse(localStorage.getItem('mdn:sess') || 'null'); } catch (e) {}
    var tabs = ['cashier', 'products', 'report', 'more'], hs = (location.hash || '').slice(1);
    var inHash = tabs.indexOf(hs) >= 0;
    var tab = inHash ? hs : (ss && tabs.indexOf(ss.tab) >= 0 ? ss.tab : 'cashier');
    var inApp = inHash || (ss && ss.view === 'app');
    if (ss && ss.mode === 'demo') {
      st.demo = true;
      if (inApp) { st.tab = tab; resume(); } else landing();
    } else if (ss && ss.mode === 'pi' && inApp && sdkOk) {
      landing(); st.restoreTab = tab; signin();
    } else landing();
  }
  /* Pi Browser swaps localStorage for a synced copy during Pi.init: wait for it (max 4 s) before reading the session */
  if (st.piInit && typeof st.piInit.then === 'function') {
    var started = false, go1 = function () { if (started) return; started = true; restore(); tr(document.body); };
    V.innerHTML = '<div class="empty">Loading...</div>';
    st.piInit.then(go1, go1); setTimeout(go1, 4000);
  } else restore();
  tr(document.body); watch();
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
})();
