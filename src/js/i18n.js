/* Bogʻbon: til almashtirish. Oʻzbekcha (lotin) asl matn; kirill avtomatik
   transliteratsiya, rus va ingliz tili lugʻat (js/i18n-dict.js) boʻyicha.
   Sahifadagi matn tugunlari va placeholder/title/aria-label kuzatib boriladi:
   ilova kodi oʻzbekcha yozishda davom etadi, tarjima shu qatlamda boʻladi. */
(function () {
  const KEY = 'bogbon.lang', LANGS = ['uz', 'uzc', 'ru', 'en'];
  let L = localStorage.getItem(KEY);
  if (!LANGS.includes(L)) L = 'uz';
  const D = window.I18N_D || {};
  const A = ['ʻ', '‘', "'", '`', 'ʼ', '’'];

  /* ---------- lotin → kirill ---------- */
  const LAT = { a: 'а', b: 'б', d: 'д', e: 'е', f: 'ф', g: 'г', h: 'ҳ', i: 'и', j: 'ж', k: 'к', l: 'л', m: 'м', n: 'н', o: 'о', p: 'п', q: 'қ', r: 'р', s: 'с', t: 'т', u: 'у', v: 'в', x: 'х', y: 'й', z: 'з', c: 'ц', w: 'в' };
  const KEEP = /^(https?:|www\.|Open-Meteo|Telegram|GitHub|Quaternius|APK|AI|Bacillus|thuringiensis|Bt|FAO|CC\d|Play|Protect|Android|JPG|PNG|HEIC|GB|MB|v\d)/;
  function cyrWord(w) {
    const br = /^(Telegram|GitHub)(ga|da|dan|ni|ning)$/.exec(w); if (br) return br[1] + cyrWord(br[2]);
    if (KEEP.test(w)) return w;
    let o = '', i = 0;
    const s = w.replace(/[ʻ‘’`']/g, 'ʻ').replace(/ʼ/g, 'ʼ');
    while (i < s.length) {
      const c = s[i], lc = c.toLowerCase(), up = c !== lc, n = (s[i + 1] || '').toLowerCase(), n2 = s[i + 1];
      const cap = (x) => up ? (s[i + 1] && s[i + 1] === s[i + 1].toUpperCase() && /[a-z]/i.test(s[i + 1]) ? x.toUpperCase() : x[0].toUpperCase() + x.slice(1)) : x;
      let t = null, step = 1;
      if (lc === 's' && n === 'h') { t = 'ш'; step = 2; }
      else if (lc === 'c' && n === 'h') { t = 'ч'; step = 2; }
      else if (lc === 'g' && n2 === 'ʻ') { t = 'ғ'; step = 2; }
      else if (lc === 'o' && n2 === 'ʻ') { t = 'ў'; step = 2; }
      else if (lc === 'y' && n && 'aoue'.includes(n) && !(n === 'o' && s[i + 2] === 'ʻ')) { t = { a: 'я', o: 'ё', u: 'ю', e: 'е' }[n]; step = 2; }
      else if (lc === 'e' && (i === 0 || !/[a-zʻ]/i.test(s[i - 1]))) t = 'э';
      else if (c === 'ʼ') t = 'ъ';
      else if (c === 'ʻ') t = 'ъ';
      else if (LAT[lc]) t = LAT[lc];
      if (t === null) { o += c; i++; continue; }
      o += cap(t); i += step;
    }
    return o;
  }
  const cyr = (s) => s.replace(/[A-Za-zʻʼ‘’'`]+(?:-[A-Za-z][A-Za-z0-9-]*)?|https?:\/\/\S+/g, (w) => /^https?:/.test(w) ? w : (KEEP.test(w) && !/^(Telegram|GitHub)[a-z]/.test(w) ? w : w.split('-').map(cyrWord).join('-')));

  const RUP = { Toshkent: 'Ташкент', Samarqand: 'Самарканд', 'Fargʻona': 'Фергана', Buxoro: 'Бухара', Xorazm: 'Хорезм', 'Qoraqalpogʻiston': 'Каракалпакстан', Andijon: 'Андижан', Navoiy: 'Навои', Jizzax: 'Джизак', Sirdaryo: 'Сырдарья', Qashqadaryo: 'Кашкадарья', Surxondaryo: 'Сурхандарья', Termiz: 'Термез', Qarshi: 'Карши', Guliston: 'Гулистан', Urganch: 'Ургенч', Nukus: 'Нукус', 'Qoʻqon': 'Коканд', 'Margʻilon': 'Маргилан', Chirchiq: 'Чирчик', Olmaliq: 'Алмалык', Angren: 'Ангрен', Zarafshon: 'Зарафшан', Shahrisabz: 'Шахрисабз', Denov: 'Денау', Xiva: 'Хива', Kattaqoʻrgʻon: 'Каттакурган' };
  const ENP = { Toshkent: 'Tashkent', Samarqand: 'Samarkand', 'Fargʻona': 'Fergana', Buxoro: 'Bukhara', Xorazm: 'Khorezm', 'Qoraqalpogʻiston': 'Karakalpakstan', Andijon: 'Andijan', Navoiy: 'Navoi', Jizzax: 'Jizzakh', Sirdaryo: 'Syrdarya', Qashqadaryo: 'Kashkadarya', Surxondaryo: 'Surkhandarya', Termiz: 'Termez', Qarshi: 'Karshi', Guliston: 'Gulistan', Urganch: 'Urgench', 'Qoʻqon': 'Kokand', 'Margʻilon': 'Margilan', Xiva: 'Khiva' };
  const enN = (x) => x.split(' ').map((w) => ENP[w] || w.replace(/ʻ/g, "'")).join(' ');
  const ruN = (x) => x.split(' ').map((w) => RUP[w] || w).join(' ').replace(/[A-Za-zʻʼ]+/g, (w) => cyr(w)).replace(/[қҚғҒҳҲўЎ]/g, (c) => ({ қ: 'к', Қ: 'К', ғ: 'г', Ғ: 'Г', ҳ: 'х', Ҳ: 'Х', ў: 'у', Ў: 'У' })[c]);
  /* ---------- rus / ingliz ---------- */
  const MON = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
  const MG = { ru: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'], en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] };
  const MN = { ru: ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'], en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] };
  const CR = ['pomidor', 'kartoshka', 'bodring', 'qalampir', 'piyoz', 'sarimsoq', 'sabzi', 'karam', 'lavlagi', 'makkajoʻxori', 'tarvuz', 'qovoq'];
  const CT = { ru: ['помидор', 'картофель', 'огурец', 'перец', 'лук', 'чеснок', 'морковь', 'капуста', 'свёкла', 'кукуруза', 'арбуз', 'тыква'], en: ['tomato', 'potato', 'cucumber', 'pepper', 'onion', 'garlic', 'carrot', 'cabbage', 'beet', 'corn', 'watermelon', 'pumpkin'] };
  const RD = new RegExp('(\\d+)(?:–(\\d+))?-(' + MON.join('|') + ')(?![a-zʻ])', 'gi');
  const RM = new RegExp('(?<![A-Za-zʻ])(' + MON.join('|') + ')(?![A-Za-zʻ])', 'gi');
  const RC = new RegExp('(?<![A-Za-zʻ])(' + CR.join('|') + ')(ni|ga|da|dan|ning|lar)?(?![A-Za-zʻ])', 'gi');
  const RR = /(\d+(?:, \d+)*)-qator(?:ingiz)?/g;
  const RN = /\d{1,3}(?: \d{3})+(?![\d.,])|\d+(?:[.,]\d+)?/g;
  const RP = /(?<![A-Za-zʻ])([A-Z][A-Za-zʻ]+)da(?= [+−-]?\d+°)/g;
  const RQ = /(?<![A-Za-zʻ])((?:(?!Hozir |Bugun )[A-Z][A-Za-zʻʼ]+ )+)(shahri|tumani)da(?= [+−-]?\d+°)/g; // "Jizzax shahrida −1°"
  const RUV = { Toshkent: 'Ташкентская', Samarqand: 'Самаркандская', 'Fargʻona': 'Ферганская', Buxoro: 'Бухарская', Xorazm: 'Хорезмская', Andijon: 'Андижанская', Namangan: 'Наманганская', Navoiy: 'Навоийская', Jizzax: 'Джизакская', Sirdaryo: 'Сырдарьинская', Qashqadaryo: 'Кашкадарьинская', Surxondaryo: 'Сурхандарьинская' };
  const capF = (s) => s ? s[0].toUpperCase() + s.slice(1) : s;
  const isCap = (s) => s[0] !== s[0].toLowerCase();

  function norm(s) {
    const v = [];
    const k = s.replace(/\u00a0/g, ' ').replace(RQ, (m, p, q) => { v.push({ t: 'p', p: p.trim(), q }); return '{p}'; }).replace(RP, (m, p) => { v.push({ t: 'p', p }); return '{p}'; }).replace(RD, (m, a, b, mo) => { v.push({ t: 'd', a, b, m: MON.indexOf(mo.toLowerCase()) }); return '{d}'; })
      .replace(RR, (m, list) => { v.push({ t: 'r', list }); return '{r}'; })
      .replace(RM, (m) => { v.push({ t: 'm', m: MON.indexOf(m.toLowerCase()), cap: isCap(m) }); return '{m}'; })
      .replace(RC, (m, c, suf) => { v.push({ t: 'c', c: CR.indexOf(c.toLowerCase()), cap: isCap(c) }); return '{c}' + (suf || ''); })
      .replace(RN, (m) => { v.push({ t: 'n', n: m }); return '#'; });
    return { k, v };
  }
  function fmt(x) {
    if (x.t === 'd') { const r = x.b ? x.a + '–' + x.b : x.a; return L === 'ru' ? r + ' ' + MG.ru[x.m] : MG.en[x.m] + ' ' + r; }
    if (x.t === 'p' && x.q) return L === 'ru' ? (x.q === 'shahri' ? 'в г. ' : 'в районе ') + ruN(x.p) : 'in ' + enN(x.p) + (x.q === 'shahri' ? ' City' : ' District');
    if (x.t === 'p') return L === 'ru' ? 'в ' + ruN(x.p).replace(/а$/, 'е').replace(/([бвгдзклмнпрстфхцчшщ])$/, '$1е') : 'in ' + enN(x.p);
    if (x.t === 'r') { const many = x.list.includes(','); return L === 'ru' ? (many ? 'ряды ' : 'ряд ') + x.list : (many ? 'rows ' : 'row ') + x.list; }
    if (x.t === 'm') { const m = MN[L][x.m]; return x.cap ? capF(m) : m; }
    if (x.t === 'c') { const c = CT[L][x.c]; return x.cap ? capF(c) : c; }
    return L === 'en' ? x.n.replace(',', '.') : x.n.replace('.', ',');
  }
  // tokenlarni qiymat bilan toʻldirish: tartibda ({d},{c},{r},{m},#) yoki raqam bilan (#2, {c1})
  function fill(tpl, v) {
    const by = { d: [], c: [], r: [], m: [], n: [], p: [] }; v.forEach((x) => by[x.t].push(x));
    const pos = { d: 0, c: 0, r: 0, m: 0, n: 0, p: 0 };
    return tpl.replace(/\{([dcrmp])(\d?)\}|#(\d?)/g, (m, t, i, j) => {
      const ty = t || 'n', idx = (i || j) ? +(i || j) - 1 : pos[ty]++; const x = by[ty][idx];
      return x ? fmt(x) : m;
    });
  }
  const look = (k) => { const e = D[k]; return e ? e[L === 'ru' ? 0 : 1] : null; };
  const NOLET = /^[^A-Za-zʻ]*$/;
  function tr1(s) {
    if (/^Versiya \S+$/.test(s)) return (L === 'ru' ? 'Версия ' : 'Version ') + s.slice(8);
    const { k, v } = norm(s);
    if (NOLET.test(k.replace(/\{[dcrmp]\}/g, ''))) return fill(k, v);
    let t = look(k);
    if (t == null && isCap(k)) { t = look(k[0].toLowerCase() + k.slice(1)); if (t != null) t = capF(t); }
    if (t == null && !isCap(k)) { t = look(capF(k)); if (t != null && !/^[{#]/.test(t)) t = t[0].toLowerCase() + t.slice(1); }
    if (t == null) {
      const ob = s.match(/^([^:]+?) uchun koʻp yillik oʻrtacha ob-havo$/);
      if (ob) return (L === 'ru' ? 'средняя многолетняя погода: ' : 'long-term average weather for ') + (tr1(ob[1]) || ob[1]);
      const tg = s.match(/^Tugma rejangizni \((.+), (\d+) ta ekilgan [^,)]+\) botga oʻtkazadi$/);
      if (tg) { const nm = tr1(tg[1]) || tg[1]; return L === 'ru' ? 'Кнопка передаст боту ваш план (' + nm + ', засеяно рядов: ' + tg[2] + ')' : 'The button sends your plan (' + nm + ', planted rows: ' + tg[2] + ') to the bot'; }
      const pl = k.match(/^([^,]+) (viloyati|tumani|shahri|Respublikasi)$/);
      if (pl && L === 'ru' && pl[2] === 'viloyati' && RUV[pl[1]]) t = RUV[pl[1]] + ' область';
      else if (pl) { const nm = L === 'ru' ? ruN(pl[1]) : enN(pl[1]); t = { viloyati: ['{} область', '{} Region'], tumani: ['{} район', '{} District'], shahri: ['г. {}', '{} City'], Respublikasi: ['Республика {}', 'Republic of {}'] }[pl[2]][L === 'ru' ? 0 : 1].replace('{}', nm); }
      else if (/^[A-Z][a-zʻ]+( [A-Z][a-zʻ]+)?$/.test(k)) t = L === 'ru' ? ruN(k) : enN(k);
    }
    return t == null ? null : fill(t, v);
  }
  const SEPS = [/^[.!?]\s+/, /^;\s+/, /^:\s+/, /^\s+—\s+/, /^,\s+/];
  const SJ = [' ', '; ', ': ', ' — ', ', '];
  function split(s, re) { // faqat qavsdan tashqaridagi ajratgich boʻyicha
    const out = []; let d = 0, st = 0;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (c === '(' || c === '«') d++; else if ((c === ')' || c === '»') && d > 0) d--;
      else if (d === 0) { const m = s.slice(i).match(re); if (m && i > 0) { const cut = re === SEPS[0] ? i + 1 : i; out.push(s.slice(st, cut)); st = i + m[0].length; i = st - 1; } }
    }
    out.push(s.slice(st)); return out;
  }
  function tr(s, depth) {
    const m = s.match(/^([\s,.:;—–…+-]*)([\s\S]*?)([\s,.:;—–…!?]*)$/);
    const pre = m[1], core = m[2], suf = m[3];
    if (!core) return s;
    const join = (t, sf) => (/[.!?]$/.test(t) && /^[.!?]/.test(sf) ? t + sf.slice(1) : t + sf);
    let t = tr1(core + suf.trim().replace(/\s+/g, ''));
    if (t != null) return pre + t + (suf.match(/\s+$/) || [''])[0];
    t = tr1(core);
    if (t != null) return pre + join(t, suf);
    for (let i = depth; i < SEPS.length; i++) {
      const parts = split(core, SEPS[i]);
      if (parts.length > 1) return pre + parts.map((x) => tr(x, i)).join(SJ[i]) + suf;
    }
    if (core.endsWith(')')) { // "X (Y)" yoki "(Y)": oxirgi qavs
      let d = 0, j = core.length - 1;
      for (; j >= 0; j--) { if (core[j] === ')') d++; else if (core[j] === '(' && --d === 0) break; }
      if (j === 0) return pre + '(' + tr(core.slice(1, -1), 0) + ')' + suf;
      if (j > 0) return pre + tr(core.slice(0, j).trimEnd(), 0) + ' (' + tr(core.slice(j + 1, -1), 0) + ')' + suf;
    }
    return s;
  }
  const cache = new Map();
  function T(s) {
    if (L === 'uz' || !s || !/[A-Za-z]/.test(s)) return s;
    let r = cache.get(s); if (r !== undefined) return r;
    r = L === 'uzc' ? cyr(s) : tr(s, 0);
    if (cache.size > 5000) cache.clear();
    cache.set(s, r); return r;
  }

  /* ---------- DOM ---------- */
  const orig = new WeakMap(), ATTR = ['placeholder', 'title', 'aria-label', 'alt'];
  const skip = (el) => !el || el.closest('script,style,textarea,[data-noi18n],#aitxt');
  function doText(n) {
    const o = orig.get(n), cur = n.nodeValue;
    let src = cur; if (o && cur === o.out) src = o.src;
    const out = T(src);
    orig.set(n, { src, out });
    if (out !== cur) n.nodeValue = out;
  }
  function doAttr(el) {
    let m = orig.get(el); if (!m) { m = {}; orig.set(el, m); }
    for (const a of ATTR) {
      const cur = el.getAttribute(a); if (cur == null) continue;
      const o = m[a]; const src = o && cur === o.out ? o.src : cur; const out = T(src);
      m[a] = { src, out }; if (out !== cur) el.setAttribute(a, out);
    }
  }
  function walk(root) {
    if (root.nodeType === 3) { if (!skip(root.parentElement)) doText(root); return; }
    if (root.nodeType !== 1 || skip(root)) return;
    doAttr(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, { acceptNode: (n) => n.nodeType === 1 && skip(n) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    let n; while ((n = w.nextNode())) n.nodeType === 3 ? (n.nodeValue.trim() && doText(n)) : doAttr(n);
  }
  let busy = false;
  const mo = new MutationObserver((ms) => {
    if (busy || L === 'uz') return; busy = true;
    try { for (const m of ms) { if (m.type === 'childList') m.addedNodes.forEach(walk); else if (m.type === 'characterData') { if (!skip(m.target.parentElement)) doText(m.target); } else doAttr(m.target); } }
    finally { mo.takeRecords(); busy = false; }
  });
  let tOrig = document.title;
  function title() { const t = document.title; if (L === 'uz') return; if (t !== T(tOrig)) { tOrig = t; document.title = T(t); } }
  function start() {
    document.documentElement.lang = { uz: 'uz', uzc: 'uz-Cyrl', ru: 'ru', en: 'en' }[L];
    const sel = document.getElementById('lang'); if (sel) { sel.value = L; sel.addEventListener('change', () => set(sel.value)); }
    if (L === 'uz') return;
    busy = true; walk(document.body); title(); busy = false;
    mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR });
    new MutationObserver(title).observe(document.querySelector('title'), { childList: true, characterData: true, subtree: true });
  }
  function set(l) { if (!LANGS.includes(l) || l === L) return; localStorage.setItem(KEY, l); location.reload(); }
  // alert/confirm/prompt ham tarjima qilinsin
  ['alert', 'confirm', 'prompt'].forEach((f) => { const o = window[f]; window[f] = function (msg, ...r) { return o.call(window, T(String(msg ?? '')), ...r); }; });
  window.I18N = { lang: () => L, t: T, set, cyr, aiLang: () => ({ uz: 'uz', uzc: 'uzc', ru: 'ru', en: 'en' }[L]) };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
