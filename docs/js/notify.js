/* Android ilovada har kuni ertalab eslatma (internetsiz, tekin).
   Ilova ochilganda keyingi 14 kun uchun matnlar telefonga yoziladi; eslatmani Android oʻzi soat 6 da chiqaradi. */
(function () {
  'use strict';
  const APP = window.APP, N = window.BogbonNative, $ = s => document.querySelector(s);
  const box = $('#remind'), btn = $('#rembtn'), txt = $('#remtxt');
  if (!APP || !N || !box) return;
  box.hidden = false;
  const key = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const strip = s => String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  const T = s => window.I18N ? window.I18N.t(s) : s;   // eslatma ham ilova tilida chiqadi

  function build() {
    const V = APP.V || [], out = {}, ev = APP.aheadEv || [];
    const S = APP.S(); if (!S.rows.some(Boolean) || !V.length || !APP.workCtx) return out;
    for (let j = 0; j < Math.min(14, V.length); j++) {
      let tasks = [];
      try { tasks = APP.workCtx(j).tasks || []; } catch (e) { tasks = []; }
      const oy = tasks.filter(t => t.kind === 'oy');
      tasks = tasks.filter(t => t.kind !== 'oy' && !t.done);
      // ish boʻlmagan kunlar: haftada bir (dushanba) oylik maslahat
      if (!tasks.length && oy.length && V[j].d.getDay() === 1) tasks = oy;
      const tomorrow = ev.filter(x => x.j === j + 1 && /sovuq|issiq|shamol|suv/.test(x.kind));
      if (tasks.length && tasks[0].kind === 'oy') { out[key(V[j].d)] = { t: T('Bogʻbon') + ': ' + T(strip(tasks[0].title)), b: T(strip(tasks[0].text)).slice(0, 400) }; continue; }
      const lines = tasks.slice(0, 4).map(t => (t.t ? t.t + ' ' : '') + T(strip(t.title)));
      for (const x of tomorrow) lines.push(T('Ertaga') + ': ' + T(strip(x.t)));
      if (!lines.length) continue;
      out[key(V[j].d)] = { t: tasks.length ? T('Bugun ' + tasks.length + ' ta ish') + ': ' + T(strip(tasks[0].title)) : T('Ertaga') + ': ' + T(strip(tomorrow[0].t)), b: lines.join('\n') };
    }
    // ilova 14 kundan ortiq ochilmasa, Android shu matnni chiqaradi
    if (Object.keys(out).length) out._old = { t: T('Bogʻbon') + ': ' + T('bugungi ishlarni koʻring'), b: T('Rejaga oid maʼlumot eskirdi. Ilovani oching: ob-havo va ish rejasi yangilanadi.') };
    return out;
  }
  let last = '';
  function sync() {
    if (APP.isLive && !APP.isLive()) { show(); return; } // prognoz yoʻq: telefondagi oldingi eslatmalar qoladi, taxminiy ob-havodan yangisi tuzilmaydi
    const j = JSON.stringify(build());
    if (j !== last) { last = j; try { N.setReminders(j); } catch (e) {} }
    show();
  }
  function show() {
    let st = 'off'; try { st = N.state(); } catch (e) {}
    btn.textContent = st === 'on' ? 'Oʻchirish' : 'Yoqish';
    txt.textContent = st === 'on' ? 'Yoqilgan: har kuni soat 6 da bugungi ishlar va ertangi xavf haqida xabar keladi. Ilovani haftada bir ochib turing, ob-havo yangilansin.'
      : st === 'denied' ? 'Telefon sozlamalarida Bogʻbon uchun bildirishnomaga ruxsat bering, keyin «Yoqish»ni bosing.'
      : 'Internetsiz ham keladi: bugungi ishlar, sovuq, jazirama va oʻgʻit kunlari.';
  }
  btn.onclick = () => { let st = 'off'; try { st = N.state(); } catch (e) {}
    try { if (st === 'on') N.disable(); else { sync(); N.enable(6); } } catch (e) {}
    setTimeout(show, 600); setTimeout(show, 3000); };
  window.bogbonNotifyState = show; // ruxsat oynasidan keyin Java chaqiradi
  const prev = APP.renderCalc;
  APP.renderCalc = function () { if (prev) prev(); clearTimeout(sync.t); sync.t = setTimeout(sync, 400); };
  setTimeout(sync, 1500);
})();
