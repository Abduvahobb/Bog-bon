/* Bogʻbon: «Qayerga nima ekish» maslahatchisi va «Keyingi 2 hafta» oldindan ogohlantirishlari.
   Hammasi internetsiz ishlaydi: ekish muddati, almashlab ekish (oila), ob-havo prognozi va ekin holatiga qarab. */
(function () {
  'use strict';
  const APP = window.APP, AGRO = window.AGRO, $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const MON = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
  const fdD = d => d.getDate() + '-' + MON[d.getMonth()];
  const sot = m2 => m2 >= 10000 ? (Math.round(m2 / 100) / 100 + ' ga').replace('.', ',') : (Math.round(m2 / 10) / 10 + ' sotix').replace('.', ',');

  /* ochiq yerga ekish oynalari: bugundan necha kun keyin boshlanadi (ichida boʻlsa 0) */
  function windows(k, today) {
    const c = APP.CROPS[k], y = today.getFullYear(), out = [];
    for (const w of c.win) {
      if (/urugʻ/i.test(w[2])) continue;
      for (const yy of [y, y + 1]) {
        const m0 = Math.floor(w[0]), m1 = Math.floor(w[1]);
        const a = new Date(yy, m0, 1 + Math.round((w[0] - m0) * 30)), b = new Date(yy, m1, 1 + Math.round((w[1] - m1) * 30));
        if (b < today) continue;
        out.push({ a, b, label: w[2], wait: Math.max(0, Math.round((a - today) / 864e5)) });
      }
    }
    return out.sort((p, q) => p.wait - q.wait);
  }
  /* ekin balli: qancha tez ekish mumkin, oldingi ekin oilasi, qoʻshni boʻlak, maydon */
  APP.windows = windows;
  function suggest() {
    const S = APP.S(), today = new Date(); today.setHours(0, 0, 0, 0);
    const keys = Object.keys(APP.CROPS), cand = keys.map(k => ({ k, w: windows(k, today)[0] })).filter(x => x.w && x.w.wait <= 150);
    if (!cand.length) return null;
    const minWait = Math.min(...cand.map(x => x.w.wait)), pool = cand.filter(x => x.w.wait <= minWait + 45);
    const plan = [], used = {};
    for (let i = 0; i < S.n; i++) {
      const prev = S.rows[i], pf = prev && AGRO.SEED[prev].fam, nb = plan[i - 1] && AGRO.SEED[plan[i - 1].k].fam, area = APP.AR(i);
      let best = null;
      for (const x of pool) {
        const f = AGRO.SEED[x.k].fam; let sc = 100 - x.w.wait * .6, why = [];
        if (pf && f === pf) { sc -= 60; } else if (pf) why.push('oldin ' + APP.CROPS[prev].n.toLowerCase() + ' boʻlgan: boshqa oiladan ekish kasallik va zararkunandani kamaytiradi');
        if (nb && f === nb) sc -= 25;
        if ((x.k === 'pomidor' && plan.some(p => p.k === 'kartoshka')) || (x.k === 'kartoshka' && plan.some(p => p.k === 'pomidor'))) sc -= 30;
        sc -= (used[x.k] || 0) * 18;
        if ((x.k === 'tarvuz' || x.k === 'qovoq') && area < 30) sc -= 40;
        if (x.k === 'makka' && i !== 0 && i !== S.n - 1) sc -= 15;
        if (!best || sc > best.sc) best = { k: x.k, w: x.w, sc, why };
      }
      used[best.k] = (used[best.k] || 0) + 1;
      plan.push(best);
    }
    return { plan, today };
  }
  function renderAuto() {
    const box = $('#autop'), S = APP.S(), U = APP.UN(), R = suggest();
    if (!R) { box.innerHTML = '<p>Yaqin 5 oyda ochiq yerga ekiladigan ekin topilmadi.</p>'; box.hidden = false; return; }
    const items = R.plan.map((p, i) => {
      const c = APP.CROPS[p.k], A = APP.AR(i), sn = AGRO.seedNeed(p.k, S.len, S.ew, S.cnt[i]), w = p.w;
      const when = w.wait ? fdD(w.a) + ' dan ' + fdD(w.b) + ' gacha' : 'hozir mumkin (' + fdD(w.b) + ' gacha)';
      return '<li><b>' + (i + 1) + '-' + U + ' (' + sot(A) + '): ' + esc(c.n) + '</b>. Ekish: ' + when + '. Kerak: ' + sn.items.map(([n, q, u]) => n + ' ' + (u === 'g' ? AGRO.g(q) : u === 'kg' ? AGRO.kg(q) + ' kg' : Math.round(q) + ' ' + u)).join(', ') + '.' + (p.why.length ? ' <small>' + esc(p.why[0]) + '.</small>' : '') + '</li>';
    }).join('');
    box.innerHTML = '<h4>Maslahat: qayerga nima ekish</h4><ol>' + items + '</ol>' +
      '<p>Qoidalar: bir oiladagi ekinni bir joyga ketma-ket ekmang; pomidor va kartoshkani yonma-yon qoʻymang (fitoftoroz bir-biriga oʻtadi); makkajoʻxori baland oʻsadi, uni dalaning shimoliy chetiga eking, boshqa ekinlarga soya tushirmasin.</p>' +
      '<div class="lagq"><button type="button" class="tb pri2" id="autoyes">Shu rejani qoʻllash</button><button type="button" class="tb" id="autono">Yopish</button></div>';
    box.hidden = false;
    $('#autoyes').onclick = () => {
      const pd = R.plan.map(p => Math.round(Date.UTC(p.w.wait ? p.w.a.getFullYear() : R.today.getFullYear(), p.w.wait ? p.w.a.getMonth() : R.today.getMonth(), p.w.wait ? p.w.a.getDate() : R.today.getDate()) / 864e5));
      APP.applyPlan(R.plan.map(p => p.k), pd); box.hidden = true;
      APP.toast('<b>Reja qoʻyildi.</b> Ekish sanalari ekin muddatiga qarab qoʻyildi; xohlasangiz Hosil sahifasida oʻzgartiring. <button type="button" class="tb" data-undo>Ortga qaytarish</button>');
    };
    $('#autono').onclick = () => { box.hidden = true; };
    box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  const ab = $('#auto'); if (ab) ab.onclick = renderAuto;

  /* ---------- keyingi 16 kun: oldindan ogohlantirish ---------- */
  function ahead() {
    const el = $('#ahead'); if (!el || !APP.V || !APP.V.length) return;
    const S = APP.S(), V = APP.V, U = APP.UN(), ev = [], T0 = APP.TODAY;
    const infos = S.rows.map((k, i) => k ? { i, k, I: APP.rowInfoAt(i) } : null).filter(o => o && o.I);
    const live = o => o.I.T.status === 'osish' || o.I.T.status === 'hosil';
    const rowsTxt = l => [...new Set(l.map(o => o.i + 1))].join(', ') + '-' + U;
    V.forEach((f, j) => {
      if (j === 0) return;
      const dn = T0 + j, cold = infos.filter(o => (live(o) || (o.I.T.status === 'reja' && o.I.T.pd <= dn)) && f.tn < APP.CROPS[o.k].frost);
      if (cold.length) ev.push({ j, f, kind: 'sovuq', t: 'Sovuq: ' + Math.round(f.tn) + '° gacha', d: rowsTxt(cold) + ' (' + [...new Set(cold.map(o => APP.CROPS[o.k].n.toLowerCase()))].join(', ') + ') uchun xavfli. Oldingi kuni kechqurun agrotola yoki plyonka bilan yoping, sugʻorib qoʻying: nam tuproq sovuqni kamroq oʻtkazadi.' });
      if (f.tx >= 35 && infos.some(live)) ev.push({ j, f, kind: 'issiq', t: 'Jazirama: +' + Math.round(f.tx) + '°', d: 'Ertalab erta sugʻoring, pomidor va qalampirga soyabon toʻr torting, qatorlarni mulchalang. Bu kuni dori sepmang.' });
      if (f.wind >= 10) ev.push({ j, f, kind: 'shamol', t: 'Kuchli shamol: ' + Math.round(f.wind) + ' m/s', d: 'Tayoq, toʻr, plyonkalarni oldindan mahkamlang; bu kuni dorilamang.' });
      if ((f.type === 'rain' && f.pr >= 8) || f.type === 'snow') ev.push({ j, f, kind: 'suv', t: (f.type === 'snow' ? 'Qor' : 'Kuchli yomgʻir') + (f.pr ? ': ' + f.pr + ' mm' : ''), d: 'Bu kuni va oldingi kuni dori va oʻgʻit sepmang: yuvilib ketadi. Egatlarda suv turib qolmasin.' });
    });
    for (const o of infos) {
      for (const e of o.I.F) if (!e.pre && e.dn > T0 && e.dn <= T0 + 16) ev.push({ j: e.dn - T0, kind: 'ogit', t: 'Oʻgʻit: ' + (o.i + 1) + '-' + U + ', ' + APP.CROPS[o.k].n.toLowerCase(), d: e.name + ': ' + AGRO.fertText(e) + ' (' + e.note + ').' });
      const T = o.I.T;
      if (T.first && T.first > T0 && T.first <= T0 + 16) ev.push({ j: T.first - T0, kind: 'hosil', t: 'Hosil boshlanadi: ' + APP.CROPS[o.k].n.toLowerCase(), d: (o.i + 1) + '-' + U + '. Savat, yashik va saqlash joyini tayyorlang; xaridor bilan oldindan kelishing.' });
      if (T.status === 'reja' && T.pd > T0 && T.pd <= T0 + 16) ev.push({ j: T.pd - T0, kind: 'ekish', t: 'Ekish: ' + APP.CROPS[o.k].n.toLowerCase(), d: (o.i + 1) + '-' + U + '. Urugʻ yoki koʻchatni, asosiy oʻgʻitni oldindan oling (Hisob sahifasida roʻyxat bor).' });
    }
    ev.sort((a, b) => a.j - b.j);
    APP.aheadEv = ev;
    const dOf = j => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + j); return d; };
    // bir xil ogohlantirish (masalan, bir necha kun qor) bitta qatorga yigʻiladi
    const shown = [];
    for (const x of ev) {
      const g = shown.find(y => y.kind === x.kind && y.d === x.d && y.kind !== 'ogit');
      if (g) { g.more.push(x.j); continue; }
      shown.push(Object.assign({}, x, { more: [] }));
    }
    for (const g of shown) if (g.more.length) { g.t = g.t.split(':')[0] + ' kutilmoqda'; g.d = 'Kunlari: ' + [g.j].concat(g.more).map(j => fdD(dOf(j))).join(', ') + '. ' + g.d; }
    el.innerHTML = shown.length ? shown.slice(0, 8).map(x => '<li class="k-' + x.kind + '"><time>' + (x.j === 1 ? 'Ertaga' : x.j + ' kundan keyin') + '<small>' + fdD(dOf(x.j)) + '</small></time><div><b>' + esc(x.t) + '</b><p>' + esc(x.d) + '</p></div></li>').join('') :
      '<li><time>16 kun</time><div><b>Yaqin 2 haftada xavfli holat koʻrinmayapti</b><p>Prognoz har kuni yangilanadi; oʻzgarsa shu yerda va Telegram botda aytamiz.</p></div></li>';
  }
  const prev = APP.renderCalc;
  APP.renderCalc = function () { if (prev) prev(); ahead(); };
  if (APP.V && APP.V.length) APP.renderCalc();
})();
