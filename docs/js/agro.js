// Bogʻbon agronomiyasi: oʻsish bosqichi, hosil vaqti va miqdori, oʻgʻit jadvali,
// kasallik va zararkunanda xavfi, dorilash uchun qulay vaqt, kunlik ish rejasi.
// Sayt (window.AGRO) va Telegram bot (require) bir xil faylni ishlatadi.
// Hisoblar taxminiy: oʻrtacha nav va odatdagi parvarish uchun. Dori me'yori doim preparat yorligʻi boʻyicha.
(function (root) {
'use strict';
const MON = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
/* Toshkent iqlim meʼyorlari (oylik oʻrtacha maks/min); boshqa joylar uchun harorat farqi dt qoʻshiladi */
const TX = [6.9, 9.7, 15.9, 22.6, 27.9, 33.4, 35.8, 34.3, 29, 21.6, 14.4, 8.6];
const TN = [-1.3, .3, 5.1, 10.5, 14.7, 19, 21.2, 19.4, 14.1, 8.4, 3.9, .6];
const ROW_W = .7;                       // qator kengligi, m (sugʻorish hisobidagi bilan bir xil)

/* ---------- sana: kun raqami (1970-01-01 dan beri, UTC) ---------- */
const dnOf = (y, m, d) => Math.floor(Date.UTC(y, m, d) / 864e5);
const dDate = dn => new Date(dn * 864e5);
const fd = dn => { const d = dDate(dn); return d.getUTCDate() + '-' + MON[d.getUTCMonth()]; };
const fdr = (a, b) => { const A = dDate(a), B = dDate(b); return A.getUTCMonth() === B.getUTCMonth() ? A.getUTCDate() + '–' + fd(b) : fd(a) + ' – ' + fd(b); };
const clim = (arr, dn) => { const d = dDate(dn), m = d.getUTCMonth(), f = (d.getUTCDate() - 15) / 30, m2 = (m + (f < 0 ? 11 : 1)) % 12; return arr[m] + (arr[m2] - arr[m]) * Math.abs(f); };
const climDay = (dn, dt) => ({ tx: clim(TX, dn) + (dt || 0), tn: clim(TN, dn) + (dt || 0), clim: true });
const r0 = v => Math.round(v), r1 = v => Math.round(v * 10) / 10;
const kg = v => v < 10 ? r1(v).toString().replace('.', ',') : String(r0(v));
const kgr = (a, b) => kg(a) === kg(b) ? kg(a) : kg(a) + '–' + kg(b);
const g = v => v >= 1000 ? r1(v / 1000).toString().replace('.', ',') + ' kg' : r0(v / 5) * 5 + ' g';

/* ---------- ekinlar ----------
 base: oʻsish uchun quyi harorat (°C), G: birinchi hosilgacha yigʻiladigan issiqlik (gradus-kun, ekilgan/koʻchat oʻtqazilgan kundan),
 dur: hosil yigʻish davri (kun), multi: koʻp marta teriladi, y: hosil kg/m² (past–yuqori), kill: shu haroratda (min) nobud boʻladi,
 st: bosqichlar [ulush, nomi], fert: oʻgʻit [ulush, nomi, izoh, [[oʻgʻit, g/m²]]] (ulush<0: ekishdan oldin), dis/pest: xavflar. */
const A = {
  pomidor: { base: 10, G: 900, dur: 65, multi: 1, y: [4, 7], kill: 0, seedl: 1,
    st: [[0, 'Ildiz olmoqda'], [.12, 'Oʻsish'], [.4, 'Gullash'], [.6, 'Meva tugish'], [1, 'Hosil']],
    fert: [[-1, 'Asosiy oʻgʻit', 'ekishdan oldin yerga aralashtiring', [['chirigan goʻng', 4000], ['superfosfat', 30]]],
      [.13, '1-oziqlantirish', 'koʻchat ildiz olgach; yoki mol goʻngi eritmasi 1:10, tupiga 1 litr', [['ammiakli selitra', 10], ['superfosfat', 15], ['kaliy sulfat', 10]]],
      [.42, '2-oziqlantirish', 'gullashda; azotni koʻpaytirmang, barg oʻsib ketadi', [['superfosfat', 20], ['kaliy sulfat', 15]]],
      [.72, '3-oziqlantirish', 'meva toʻlishida; kul ham boʻladi (100 g/m²)', [['kaliy sulfat', 20], ['superfosfat', 15]]]],
    dis: ['fito', 'alter', 'fuz'], pest: ['kolorado', 'kosak', 'shira', 'oqqanot', 'kana', 'tunlam'] },
  kartoshka: { base: 7, G: 1150, dur: 14, multi: 0, y: [2, 3.5], kill: -1,
    st: [[0, 'Unib chiqish'], [.15, 'Shoxlash'], [.38, 'Gullash, tuganak bogʻlash'], [.6, 'Tuganak toʻlishi'], [1, 'Kovlashga tayyor']],
    fert: [[-1, 'Asosiy oʻgʻit', 'ekishda egatga', [['chirigan goʻng', 4000], ['superfosfat', 25], ['kaliy sulfat', 15]]],
      [.16, '1-oziqlantirish', '1-chopiq bilan birga', [['ammiakli selitra', 10]]],
      [.34, '2-oziqlantirish', 'shonalashda; 100 g/m² kul ham boʻladi', [['kaliy sulfat', 15], ['superfosfat', 10]]],
      [.55, '3-oziqlantirish', 'gullagandan keyin, tuganak toʻlishi uchun', [['superfosfat', 20]]]],
    dis: ['fito', 'alter'], pest: ['kolorado', 'shira', 'simqurt'] },
  bodring: { base: 12, G: 480, dur: 50, multi: 1, y: [4, 7], kill: 1,
    st: [[0, 'Unib chiqish'], [.2, 'Palak yozish'], [.55, 'Gullash'], [1, 'Hosil']],
    fert: [[-1, 'Asosiy oʻgʻit', 'ekishdan oldin', [['chirigan goʻng', 5000], ['superfosfat', 25]]],
      [.2, '1-oziqlantirish', '3–4 chin barg chiqqanda', [['ammiakli selitra', 10], ['superfosfat', 15]]],
      [.55, '2-oziqlantirish', 'gullash boshida', [['kaliy sulfat', 15], ['superfosfat', 15]]],
      [1.1, '3-oziqlantirish', 'hosil davrida, 2 haftada bir', [['karbamid (mochevina)', 8], ['kaliy sulfat', 10]]],
      [1.5, '4-oziqlantirish', 'hosil davrida', [['karbamid (mochevina)', 8], ['kaliy sulfat', 10]]]],
    dis: ['unsh', 'pero', 'antr', 'fuz'], pest: ['shira', 'kana', 'oqqanot', 'trips'] },
  qalampir: { base: 10, G: 1000, dur: 70, multi: 1, y: [2.5, 4], kill: 0, seedl: 1,
    st: [[0, 'Ildiz olmoqda'], [.12, 'Oʻsish'], [.4, 'Gullash'], [.6, 'Meva tugish'], [1, 'Hosil']],
    fert: [[-1, 'Asosiy oʻgʻit', 'ekishdan oldin', [['chirigan goʻng', 4000], ['superfosfat', 30]]],
      [.14, '1-oziqlantirish', 'koʻchat ildiz olgach', [['ammiakli selitra', 10], ['superfosfat', 15], ['kaliy sulfat', 10]]],
      [.42, '2-oziqlantirish', 'gullashda', [['superfosfat', 20], ['kaliy sulfat', 15]]],
      [.75, '3-oziqlantirish', 'meva toʻlishida', [['kaliy sulfat', 20]]]],
    dis: ['alter', 'fuz'], pest: ['shira', 'kosak', 'kana', 'kolorado', 'tunlam'] },
  piyoz: { base: 5, G: 1350, dur: 14, multi: 0, y: [2.5, 4], kill: -12,
    st: [[0, 'Unib chiqish'], [.2, 'Barg oʻsishi'], [.55, 'Bosh bogʻlash'], [.85, 'Bosh toʻlishi'], [1, 'Yigʻishga tayyor']],
    fert: [[-1, 'Asosiy oʻgʻit', 'ekishdan oldin; yangi goʻng solmang', [['chirigan goʻng', 3000], ['superfosfat', 25]]],
      [.2, '1-oziqlantirish', 'barg 10–12 sm boʻlganda', [['ammiakli selitra', 10]]],
      [.5, '2-oziqlantirish', 'bosh bogʻlashda; bundan keyin azot bermang', [['superfosfat', 20], ['kaliy sulfat', 15]]]],
    dis: ['pero', 'zang'], pest: ['piyozp', 'trips'] },
  sarimsoq: { base: 0, G: 2600, dur: 10, multi: 0, y: [.8, 1.5], kill: -20,
    st: [[0, 'Ildiz otish'], [.3, 'Qishki tinim'], [.55, 'Bahorgi oʻsish'], [.85, 'Bosh toʻlishi'], [1, 'Yigʻishga tayyor']],
    fert: [[-1, 'Asosiy oʻgʻit', 'ekishdan oldin', [['chirigan goʻng', 3000], ['superfosfat', 25], ['kaliy sulfat', 15]]],
      [.45, '1-oziqlantirish', 'bahorda oʻsish boshlanganda', [['ammiakli selitra', 10]]],
      [.7, '2-oziqlantirish', 'bosh bogʻlashda', [['superfosfat', 20], ['kaliy sulfat', 15]]]],
    dis: ['zang'], pest: ['piyozp'] },
  sabzi: { base: 4, G: 1250, dur: 30, multi: 0, y: [3, 5], kill: -6,
    st: [[0, 'Unib chiqish'], [.2, 'Barg oʻsishi'], [.5, 'Ildizmeva oʻsishi'], [1, 'Yigʻishga tayyor']],
    fert: [[-1, 'Asosiy oʻgʻit', 'faqat chirigan goʻng: yangisi sabzini shoxlatadi', [['chirigan goʻng', 3000], ['superfosfat', 20]]],
      [.2, '1-oziqlantirish', 'yagana qilingandan keyin', [['ammiakli selitra', 8], ['superfosfat', 15]]],
      [.5, '2-oziqlantirish', 'ildizmeva oʻsishida; 100 g/m² kul ham boʻladi', [['kaliy sulfat', 15]]]],
    dis: ['alter', 'unsh'], pest: ['sabzip', 'shira', 'simqurt'] },
  karam: { base: 5, G: 1100, dur: 21, multi: 0, y: [4, 7], kill: -6, seedl: 1,
    st: [[0, 'Ildiz olmoqda'], [.15, 'Barg rozetkasi'], [.55, 'Bosh oʻrash'], [1, 'Yigʻishga tayyor']],
    fert: [[-1, 'Asosiy oʻgʻit', 'ekishdan oldin', [['chirigan goʻng', 4000], ['superfosfat', 30]]],
      [.12, '1-oziqlantirish', 'koʻchat ildiz olgach', [['ammiakli selitra', 15]]],
      [.35, '2-oziqlantirish', 'barg yozilganda', [['ammiakli selitra', 15], ['superfosfat', 15], ['kaliy sulfat', 10]]],
      [.6, '3-oziqlantirish', 'bosh oʻrash boshida', [['kaliy sulfat', 20], ['superfosfat', 20]]]],
    dis: ['karamb', 'qoraoyoq'], pest: ['karamk', 'shira', 'tunlam'] },
  lavlagi: { base: 5, G: 950, dur: 30, multi: 0, y: [3, 5], kill: -3,
    st: [[0, 'Unib chiqish'], [.2, 'Barg oʻsishi'], [.5, 'Ildizmeva oʻsishi'], [1, 'Yigʻishga tayyor']],
    fert: [[-1, 'Asosiy oʻgʻit', 'ekishdan oldin', [['chirigan goʻng', 3000], ['superfosfat', 20]]],
      [.2, '1-oziqlantirish', 'yagana qilingandan keyin', [['ammiakli selitra', 10]]],
      [.5, '2-oziqlantirish', 'ildizmeva oʻsishida; bargiga bor kislotasi 2 g/10 L', [['kaliy sulfat', 15], ['superfosfat', 15]]]],
    dis: ['tserk'], pest: ['shira', 'simqurt'] },
  makka: { base: 10, G: 950, dur: 14, multi: 0, y: [.8, 1.4], kill: 0,
    st: [[0, 'Unib chiqish'], [.15, 'Barg oʻsishi'], [.5, 'Roʻvak chiqarish'], [.65, 'Soʻta toʻlishi'], [1, 'Sut pishiqligi']],
    fert: [[-1, 'Asosiy oʻgʻit', 'ekishdan oldin', [['chirigan goʻng', 3000], ['superfosfat', 25]]],
      [.15, '1-oziqlantirish', '4–5 barg chiqqanda', [['ammiakli selitra', 15]]],
      [.45, '2-oziqlantirish', 'roʻvak chiqarishdan oldin', [['ammiakli selitra', 10], ['kaliy sulfat', 10]]]],
    dis: [], pest: ['kosak', 'shira', 'kana', 'tunlam'] },
  tarvuz: { base: 12, G: 1100, dur: 30, multi: 1, y: [3, 6], kill: 1,
    st: [[0, 'Unib chiqish'], [.2, 'Palak yozish'], [.45, 'Gullash'], [.6, 'Meva oʻsishi'], [1, 'Pishish']],
    fert: [[-1, 'Asosiy oʻgʻit', 'uyalarga', [['chirigan goʻng', 3000], ['superfosfat', 25]]],
      [.2, '1-oziqlantirish', '3–4 chin barg chiqqanda', [['ammiakli selitra', 10], ['superfosfat', 15]]],
      [.45, '2-oziqlantirish', 'gullashda; bundan keyin azot bermang, meva suvli boʻladi', [['superfosfat', 15], ['kaliy sulfat', 15]]]],
    dis: ['unsh', 'antr', 'fuz'], pest: ['shira', 'kana'] },
  qovoq: { base: 10, G: 1300, dur: 25, multi: 1, y: [3, 6], kill: 0,
    st: [[0, 'Unib chiqish'], [.2, 'Palak yozish'], [.45, 'Gullash'], [.6, 'Meva oʻsishi'], [1, 'Pishish']],
    fert: [[-1, 'Asosiy oʻgʻit', 'uyalarga', [['chirigan goʻng', 4000], ['superfosfat', 25]]],
      [.2, '1-oziqlantirish', 'palak yozishda', [['ammiakli selitra', 10], ['superfosfat', 15]]],
      [.45, '2-oziqlantirish', 'gullashda', [['superfosfat', 15], ['kaliy sulfat', 15]]]],
    dis: ['unsh', 'antr'], pest: ['shira', 'kana'] }
};

/* ---------- kasalliklar ----------
 w: xavfli kun sharti (kunlik ob-havo: tm oʻrtacha harorat, rh namlik %, wet yogʻinli yoki juda nam kun),
 hi/mid: yaqin 8 kunda (4 kun oldin, 4 kun keyin) shunday kunlar soni. */
const DIS = {
  fito: { n: 'Fitoftoroz', w: f => f.wet && f.tm >= 10 && f.tm <= 25, hi: 3, mid: 2,
    sign: 'bargda qoʻngʻir-kulrang dogʻ, ostida oq gʻubor; mevada qattiq qoʻngʻir dogʻ',
    treat: 'kasal barglarni yulib, yoqib yuboring; 1% Bordo suyuqligi (10 L suvga 100 g mis kuporosi + 100 g ohak) yoki mis xloroksid (10 L ga 40 g) seping, 7–10 kunda takrorlang',
    prev: 'ildiz ostidan sugʻoring, bargni hoʻllamang; pastki barglarni olib tashlang; kartoshka yonida ekmang' },
  alter: { n: 'Alternarioz (quruq dogʻlanish)', w: f => f.tm >= 22 && f.tm <= 30 && (f.wet || f.rh >= 70), hi: 4, mid: 3,
    sign: 'pastki barglarda halqa-halqa qoʻngʻir dogʻ',
    treat: 'kasal barglarni olib tashlang; mis saqlovchi preparat yoki mankotseb asosidagi fungitsid yorliq boʻyicha',
    prev: 'almashlab ekish; oʻsimlik qoldiqlarini yigʻishtiring' },
  unsh: { n: 'Un-shudring', w: f => f.tm >= 18 && f.tm <= 30 && f.rh >= 45 && f.rh <= 80 && !f.wet, hi: 6, mid: 4,
    sign: 'barg ustida oq unsimon gʻubor, barg sargʻayib quriydi',
    treat: 'kolloid oltingugurt (10 L ga 30–40 g; havo +30° dan issiq boʻlsa sepmang) yoki 4 L suvga 1 osh qoshiq soda + 1 choy qoshiq suyuq sovun',
    prev: 'qalin ekmang; kechqurun bargni hoʻllamang' },
  pero: { n: 'Soxta un-shudring (peronosporoz)', w: f => f.wet && f.tm >= 12 && f.tm <= 22, hi: 2, mid: 1,
    sign: 'barg ustida sargʻish burchakli dogʻ, ostida kulrang-binafsha gʻubor',
    treat: 'mis xloroksid (10 L ga 40 g) yoki 1% Bordo suyuqligi; sugʻorishni kamaytiring',
    prev: 'ertalab sugʻoring; qator orasini shamollatib turing' },
  antr: { n: 'Antraknoz', w: f => f.wet && f.tm >= 20 && f.tm <= 28, hi: 2, mid: 1,
    sign: 'barg va mevada botiq qoʻngʻir dogʻ, nam havoda pushti yostiqchalar',
    treat: '1% Bordo suyuqligi yoki mis xloroksid; kasal mevani terib yo‘q qiling',
    prev: 'urugʻni ekishdan oldin dorilang; almashlab ekish' },
  fuz: { n: 'Fuzarioz soʻlish', w: f => f.tm >= 26, hi: 99, mid: 5,
    sign: 'issiqda tup birdan soʻliydi, poya kesigida qoʻngʻir tomirlar',
    treat: 'davosi yoʻq: kasal tupni ildizi bilan sugʻurib, yoqib yuboring; teshikka kul seping',
    prev: 'bir joyga 3–4 yil ekmang; sugʻorishni bir tekis qiling' },
  zang: { n: 'Zang', w: f => (f.wet || f.rh >= 80) && f.tm >= 10 && f.tm <= 22, hi: 3, mid: 2,
    sign: 'bargda sariq-toʻq sariq qavariq dogʻlar',
    treat: 'kasal barglarni olib tashlang; mis xloroksid yorliq boʻyicha',
    prev: 'almashlab ekish; ortiqcha azot bermang' },
  tserk: { n: 'Tserkosporoz', w: f => f.wet && f.tm >= 22 && f.tm <= 32, hi: 2, mid: 1,
    sign: 'bargda qizgʻish hoshiyali mayda kulrang dogʻlar',
    treat: 'mis saqlovchi preparat yorliq boʻyicha',
    prev: 'almashlab ekish; barg qoldiqlarini yoʻqotish' },
  karamb: { n: 'Bakterioz (shilliq chirish)', w: f => f.wet && f.tm >= 22, hi: 3, mid: 2,
    sign: 'bosh ichida shilimshiq, yoqimsiz hidli chirish',
    treat: 'kasal boshlarni olib tashlang; sugʻorishni kamaytiring',
    prev: 'karamni bir joyga 4 yil ekmang' },
  qoraoyoq: { n: 'Qora oyoq', w: f => (f.wet || f.rh >= 85) && f.tm <= 16, hi: 3, mid: 2, young: .15,
    sign: 'yosh koʻchat poyasi ildiz boʻgʻzidan qorayib ingichkalashadi va yiqiladi',
    treat: 'sugʻorishni kamaytiring, tuproqni yumshatib kul seping; kaliy permanganatning och pushti eritmasi bilan sugʻoring',
    prev: 'koʻchatni qalin ekmang, ortiqcha sugʻormang' }
};
/* ---------- zararkunandalar ---------- */
const PEST = {
  kolorado: { n: 'Kolorado qoʻngʻizi', w: f => f.tm >= 15, hiT: 22, mon: [3, 7],
    sign: 'yoʻl-yoʻl qoʻngʻiz, qizgʻish lichinkalar, barg ostida sariq tuxum toʻdalari',
    treat: '2–3 kunda bir qoʻngʻiz, lichinka va tuxumni terib yoʻq qiling; koʻp boʻlsa Bacillus thuringiensis asosidagi biopreparat yoki ruxsat etilgan insektitsid yorliq boʻyicha' },
  kosak: { n: 'Koʻsak qurti (tunlam)', w: f => f.tm >= 22, hiT: 27, mon: [5, 8],
    sign: 'meva va soʻtada teshik, ichida yashil-qoʻngʻir qurt',
    treat: 'feromon tuzoq qoʻying; teshilgan mevani terib yoʻq qiling; trixogramma (biolaboratoriyadan) yoki Bt biopreparati; koʻp boʻlsa insektitsid yorliq boʻyicha' },
  shira: { n: 'Shira (bit)', w: f => f.tm >= 16 && f.tm <= 28 && !f.wet, hiT: 23, mon: [3, 9],
    sign: 'barg ostida mayda yashil-qora hasharotlar, barg buraladi, yopishqoq',
    treat: 'kuchli suv bilan yuving; 10 L suvga 200 g xoʻjalik sovuni eritib seping, 3 kunda takrorlang; koʻp boʻlsa insektitsid yorliq boʻyicha' },
  oqqanot: { n: 'Oqqanot', w: f => f.tm >= 22, hiT: 29, mon: [5, 9],
    sign: 'tupni silkitganda mayda oq kapalaklar uchadi',
    treat: 'sariq yelimli tuzoq iling; barg ostiga sovunli suv seping' },
  kana: { n: 'Oʻrgimchakkana', w: f => f.tx >= 30 && !f.wet && f.rh < 55, hiT: 35, mon: [5, 8], need: 3,
    sign: 'barg ostida ingichka toʻr, bargda mayda oqish nuqtalar',
    treat: 'kechqurun barg ostiga suv purkang (kana namlikni yoqtirmaydi); kolloid oltingugurt (havo +30° dan past paytda) yoki akaritsid yorliq boʻyicha' },
  trips: { n: 'Trips', w: f => f.tx >= 28 && !f.wet, hiT: 34, mon: [5, 8], need: 3,
    sign: 'bargda kumushsimon chiziqlar, uchlari quriydi',
    treat: 'koʻk yelimli tuzoq; sovunli suv; koʻp boʻlsa insektitsid yorliq boʻyicha' },
  piyozp: { n: 'Piyoz pashshasi', w: f => f.tm >= 12 && f.tm <= 22, hiT: 16, mon: [3, 6],
    sign: 'barg sargʻayib soʻliydi, piyoz boshida oq qurtlar',
    treat: 'qatorlar orasiga kul va tamaki changi (1:1) seping, 7 kunda takrorlang',
    prev: 'piyozni sabzi bilan qatorma-qator eking: hidi pashshani qochiradi' },
  sabzip: { n: 'Sabzi pashshasi', w: f => f.tm >= 14 && f.tm <= 22, hiT: 18, mon: [4, 8],
    sign: 'barg qizgʻish tus oladi, ildizmevada yoʻllar',
    treat: 'qatorlarga kul va tamaki changi seping; yaganani kechqurun qiling',
    prev: 'sabzini piyoz bilan qatorma-qator eking' },
  karamk: { n: 'Karam kapalagi va kuyasi', w: f => f.tm >= 15 && f.tm <= 28, hiT: 20, mon: [3, 9],
    sign: 'bargda teshiklar, barg ostida yashil qurtlar va sariq tuxumlar',
    treat: 'tuxum va qurtlarni terib yoʻq qiling; Bacillus thuringiensis asosidagi biopreparat seping' },
  simqurt: { n: 'Simqurt', w: f => f.tm >= 10, hiT: 99, mon: [3, 5], young: .25,
    sign: 'tuganak va ildizmevada ingichka yoʻllar, ichida sariq qattiq qurt',
    treat: 'tuzoq: kartoshka boʻlaklarini 10 sm chuqurga koʻmib, 2–3 kunda qurtlari bilan yigʻib oling',
    prev: 'kuzda yerni chuqur haydang; begona oʻtlarni yoʻqoting' },
  tunlam: { n: 'Kuzgi tunlam qurti', w: f => f.tm >= 12, hiT: 18, mon: [3, 5], young: .2,
    sign: 'kechasi yosh koʻchat poyasini tuproq yuzasidan kesib ketadi',
    treat: 'kechqurun fonar bilan qurtlarni terib oling; koʻchat atrofidagi tuproqni yumshating' }
};

/* ---------- oylik umumiy ishlar (mavsumdan tashqari kunlar uchun) ---------- */
const MONTH = [
  'Urugʻ va oʻgʻit xarid qiling, asboblarni taʼmirlang. Issiq kunlarda daraxtlarga qishki sugʻorish berish mumkin.',
  'Oy oxirida pomidor va qalampir urugʻini koʻchatga seping. Issiqxona plyonkasini tekshiring.',
  'Yerni chopib, chirigan goʻng soling. Erta kartoshka, sabzi, piyoz ekiladi; koʻchatlarni chiniqtiring.',
  'Koʻchatlarni ochiq yerga oʻtqazing (sovuq qaytmasligini kuzating). Kolorado qoʻngʻizi uygʻonadi.',
  'Chopiq, yagana, birinchi oziqlantirishlar. Zararkunandalarni har 2–3 kunda tekshiring.',
  'Jaziramada ertalab yoki kechqurun sugʻoring; qatorlarni mulchalang. Takroriy ekin uchun yer tayyorlang.',
  'Hosil yigʻish qizgʻin davri. Oʻrgimchakkana va koʻsak qurtiga qarshi koʻzdan kechiring.',
  'Takroriy ekinlarni parvarishlang. Kuzgi ekin uchun urugʻ tayyorlang.',
  'Kuzgi piyoz va sarimsoq ekishga yer tayyorlang. Kech hosilni yigʻing.',
  'Sarimsoq va kuzgi piyoz ekiladi. Oʻsimlik qoldiqlarini yigʻishtiring: kasallik ular bilan qishlaydi.',
  'Yerni chuqur haydang, chirigan goʻng soling. Ekilgan sarimsoqni mulchalang.',
  'Qishki tinim. Ekilgan sarimsoq ustini somon bilan yoping, issiqxona ustidagi qorni tushiring. Kelgusi yil rejasini tuzing.'
];

/* ---------- oʻsish yoʻli: ekilgan kundan hosil tugaguncha ---------- */
// wx(dn) -> {tx, tn} (haqiqiy yoki iqlim), c: CROPS[k] (sayt maʼlumoti: tmin, frost, win)
function timeline(k, pd, today, wx) {
  const a = A[k]; if (!a) return null;
  let gdd = 0, gNow = 0, first = 0, end = 0, kill = 0, cold = 0;
  const cross = {};                        // ulush -> sana
  const marks = [...new Set(a.fert.map(f => Math.max(0, f[0])).concat(a.st.map(s => s[0])))];
  for (let dn = pd; dn <= pd + 420; dn++) {
    const w = wx(dn), tm = (w.tx + w.tn) / 2;
    if (dn > pd && w.tn <= a.kill && (!first || dn <= end)) { kill = dn; break; }
    gdd += Math.max(0, Math.min(tm, 30) - a.base);
    for (const m of marks) if (cross[m] === undefined && gdd >= m * a.G) cross[m] = dn;
    if (!first && gdd >= a.G) { first = dn; end = dn + a.dur; }
    if (dn === today) { gNow = gdd; cold = tm < a.base + 1 ? 1 : 0; }
    if (first && dn >= end && dn >= today) break;
  }
  if (today < pd) gNow = 0;
  const p = gNow / a.G;
  let status, stage = a.st[0][1];
  for (const s of a.st) if (p >= s[0]) stage = s[1];
  if (today < pd) status = 'reja';
  else if (kill && kill <= today && (!first || kill < first)) status = 'sovuq';
  else if (first && today >= first && today <= end && (!kill || today < kill)) status = 'hosil';
  else if (first && (today > end || (kill && today >= kill))) status = 'tugadi';
  else if (!first && !kill && today > pd + 400) status = 'pishmaydi';
  else status = 'osish';
  if (status === 'hosil' && kill) end = Math.min(end, kill);
  return { k, pd, p, gdd: gNow, first, end: first ? (kill && kill < end && kill > first ? kill : end) : 0, kill, cross, stage, status, cold };
}

/* hosil: jami (kg) va sanalar oraligʻidagi ulush (uchburchak taqsimot, choʻqqisi 35%) */
function share(T, a, b) {
  if (!T.first) return 0;
  const s = T.first, e = A[T.k].multi ? T.first + A[T.k].dur : T.first + A[T.k].dur, m = s + (e - s) * .35;
  const F = x => x <= s ? 0 : x >= e ? 1 : x <= m ? (x - s) * (x - s) / ((e - s) * (m - s)) : 1 - (e - x) * (e - x) / ((e - s) * (e - m));
  const cap = T.end || e;
  return Math.max(0, F(Math.min(b, cap)) - F(Math.min(a, cap)));
}
function yieldOf(T, len) {
  const a = A[T.k], area = len * ROW_W, part = T.first ? share(T, T.first, T.end + 1) : 0;
  return { lo: a.y[0] * area * part, hi: a.y[1] * area * part, full: [a.y[0] * area, a.y[1] * area], area };
}
/* sugʻorish uchun Kc koeffitsiyenti bosqichga qarab (0: dalada oʻsimlik yoʻq) */
function kcf(T) {
  if (!T || T.status === 'reja' || T.status === 'sovuq' || T.status === 'tugadi' || T.status === 'pishmaydi') return 0;
  const p = T.p;
  if (T.status === 'hosil') return A[T.k].multi ? 1 : .75;
  return p < .15 ? .6 : p < .45 ? .6 + .4 * (p - .15) / .3 : 1;
}

/* ---------- bugungi boshlangʻich suv tanqisligi (mm) ----------
 Oxirgi sugʻorishdan (wd) kechagacha har kun: bugʻlanish qoʻshiladi, yogʻin ayiriladi. Sayt va bot uchun bitta.
 wxd(dn) -> kunlik ob-havo yoki null, wx(dn) -> {tx,tn} (iqlim ham boʻladi), kcAt(dn) -> bosqich koeffitsiyenti, et(f, dn) -> ET0 */
function deficit0(c, pd, wd, today, wx, wxd, kcAt, et) {
  let def = 0;
  for (let dn = Math.max(wd, pd, today - 30); dn < today; dn++) {
    const kc = kcAt(dn); if (!kc) continue;
    const f = wxd(dn) || wx(dn), e = et(f, dn) * c.kc * kc * ((f.tx + f.tn) / 2 < c.tmin ? .35 : 1);
    def = Math.max(0, Math.min(c.thr * 1.9, def + e - (f.pr || 0) * (f.type === 'snow' ? .6 : .85)));
  }
  return def;
}

/* ---------- standart ekish sanasi: oxirgi ekish muddatining 1/3 qismi ---------- */
function defaultPd(k, c, today) {
  const y = dDate(today).getUTCFullYear(); let best = null;
  for (const yy of [y - 1, y]) for (const w of c.win) {
    if (/urugʻ/.test(w[2]) && /Koʻchatga/.test(w[2])) continue;
    const mm = w[0] + (w[1] - w[0]) / 3, m = Math.floor(mm), dn = dnOf(yy, m, 1 + Math.round((mm - m) * 29));
    if (dn <= today && (best === null || dn > best)) best = dn;
  }
  return best === null ? today : best;
}

/* ---------- reja kodida sana: 2 belgili base36 (1296 kunlik aylana) ---------- */
const EPOCH = dnOf(2025, 0, 1);
const encD = dn => (((dn - EPOCH) % 1296 + 1296) % 1296).toString(36).padStart(2, '0');
function decD(s, today) { const v = parseInt(s, 36); if (!isFinite(v)) return null; let dn = EPOCH + v; while (dn + 1296 <= today + 400) dn += 1296; while (dn > today + 400) dn -= 1296; return dn; }

/* ---------- kunlik ob-havo xususiyatlari (xavf hisoblash uchun) ---------- */
function dayFeat(f) {
  const tm = (f.tx + f.tn) / 2;
  const rh = isFinite(f.rh) ? f.rh : f.type === 'rain' || f.type === 'snow' ? 90 : f.type === 'cloud' ? 68 : 45;
  return { tx: f.tx, tn: f.tn, tm, rh, wet: (f.pr || 0) >= 1 || rh >= 88, pr: f.pr || 0 };
}
/* xavflar: wxd(dn) -> kunlik maʼlumot yoki null (nomaʼlum) */
function risks(T, today, wxd) {
  const out = [], a = T && A[T.k];
  if (!T || !(T.status === 'osish' || T.status === 'hosil')) return out;
  const days = [];
  for (let dn = today - 4; dn <= today + 4; dn++) { if (dn < T.pd) continue; const f = wxd(dn); if (f) days.push(dayFeat(f)); }
  if (!days.length) return out;
  const mon = dDate(today).getUTCMonth();
  for (const id of a.dis) {
    const d = DIS[id]; if (d.young && T.p > d.young) continue;
    if (id !== 'qoraoyoq' && T.p < .1) continue;
    const n = days.filter(d.w).length, lv = n >= d.hi ? 2 : n >= d.mid ? 1 : 0;
    if (lv) out.push({ id, type: 'kasallik', n: d.n, lv, sign: d.sign, treat: d.treat, prev: d.prev, spray: id !== 'fuz' && id !== 'karamb' });
  }
  for (const id of a.pest) {
    const d = PEST[id]; if (d.young && T.p > d.young) continue;
    if (mon < d.mon[0] || mon > d.mon[1]) continue;
    const ok = days.filter(d.w), need = d.need || 3;
    if (ok.length < need) continue;
    const tmAvg = ok.reduce((s, f) => s + f.tm, 0) / ok.length, txMax = Math.max(...ok.map(f => f.tx));
    const lv = (d.hiT >= 30 ? txMax >= d.hiT : tmAvg >= d.hiT) ? 2 : 1;
    out.push({ id, type: 'zararkunanda', n: d.n, lv, sign: d.sign, treat: d.treat, prev: d.prev, spray: !/terib|tuzoq: kartoshka|fonar/.test(d.treat.slice(0, 40)) });
  }
  return out.sort((x, y) => y.lv - x.lv);
}

/* ---------- dorilash uchun qulay vaqt ----------
 hours: [{dn, hr, t, rh, pp, pr, w}], yomgʻirsiz (keyingi 4 soat ham), shamol < 4 m/s, +8…+28°, ertalab 5–10 yoki kechqurun 17–21 */
function sprayOk(H, i) {
  const h = H[i]; if (!h) return false;
  if (!((h.hr >= 5 && h.hr <= 10) || (h.hr >= 17 && h.hr <= 21))) return false;
  if (h.w >= 4 || h.t < 8 || h.t > 28) return false;
  for (let j = i; j < Math.min(H.length, i + 5); j++) if ((H[j].pr || 0) > 0 || (H[j].pp || 0) >= 30) return false;
  return true;
}
function sprayWindow(hours, today, nowHr) {
  if (!hours || !hours.length) return null;
  const H = hours.filter(h => h.dn > today || (h.dn === today && h.hr >= nowHr)).slice(0, 48);
  const good = i => sprayOk(H, i);
  for (let i = 0; i < H.length; i++) if (good(i)) {
    let j = i; while (good(j + 1) && H[j + 1].dn === H[i].dn) j++;
    return { dn: H[i].dn, h1: H[i].hr, h2: H[j].hr + 1, t: H[i].t, w: H[i].w };
  }
  return { none: true };
}
const hh = h => String(h).padStart(2, '0') + ':00';

/* ---------- oʻgʻit voqealari ---------- */
function fertEvents(T, len) {
  const a = A[T.k], area = len * ROW_W, out = [];
  for (const f of a.fert) {
    const dn = f[0] < 0 ? T.pd - 5 : T.cross[f[0]];
    if (dn === undefined) continue;
    if (T.end && dn > T.end) continue;
    if (T.kill && dn >= T.kill) continue;
    out.push({ dn, name: f[1], note: f[2], items: f[3].map(([n, gm]) => [n, gm * area]), pre: f[0] < 0 });
  }
  return out;
}
const fertText = e => e.items.map(([n, gr]) => n + ' ' + g(gr)).join(', ');

/* ---------- bitta qator holati (sayt kartasi va bot uchun) ---------- */
function rowInfo(k, pd, len, today, wx, wxd) {
  const T = timeline(k, pd, today, wx); if (!T) return null;
  const Y = yieldOf(T, len), F = fertEvents(T, len), R = risks(T, today, wxd);
  const nextF = F.find(e => e.dn >= today - 2 && !e.pre) || null;
  return { T, Y, F, R, nextF };
}
function statusText(I, c) {
  const T = I.T, Y = I.Y;
  switch (T.status) {
    case 'reja': return 'Ekiladi: ' + fd(T.pd);
    case 'sovuq': return 'Sovuq urgan boʻlishi mumkin (' + fd(T.kill) + ', ' + c.n.toLowerCase() + ' ' + (A[T.k].kill >= 0 ? '0°' : A[T.k].kill + '°') + ' da nobud boʻladi)';
    case 'tugadi': return 'Mavsum tugagan' + (T.first ? ': hosil ' + fdr(T.first, T.end) + (T.kill && T.kill <= T.end ? ' (sovuq tushguncha)' : '') : '');
    case 'pishmaydi': return 'Bu sharoitda pishmaydi';
    case 'hosil': return 'Hosil yigʻilmoqda: ' + fdr(T.first, T.end);
    default: return T.stage + (T.cold ? ', sovuqda oʻsish toʻxtagan' : '') + (T.first ? '. Hosil ~' + fd(T.first) : '');
  }
}
/* hosil prognozi matni */
function harvestText(I, today) {
  const T = I.T, Y = I.Y, a = A[T.k];
  if (!T.first) return T.status === 'sovuq' ? 'Hosil kutilmaydi.' : 'Hosil vaqti aniqlanmadi.';
  const tot = kgr(Y.lo, Y.hi) + ' kg';
  if (T.status === 'tugadi') return 'Mavsumda taxminan ' + tot + ' hosil (' + fdr(T.first, T.end) + ').';
  const parts = [];
  if (a.multi) {
    const dur = T.end - T.first, pk = T.first + Math.round(dur * .35);
    const wk = share(T, pk - 3, pk + 4);
    parts.push((T.status === 'hosil' ? 'Hosil ' : 'Birinchi hosil ~') + fd(T.first) + (T.status === 'hosil' ? ' dan ' + fd(T.end) + ' gacha' : ', oxirgisi ~' + fd(T.end)) + '.');
    parts.push('Eng koʻp hosil ' + fdr(pk - 3, pk + 3) + ' haftasida: ~' + kgr(Y.full[0] * wk, Y.full[1] * wk) + ' kg/hafta.');
    const s14 = share(T, T.first, T.first + 14);
    parts.push('Dastlabki 2 haftada ~' + kgr(Y.full[0] * s14, Y.full[1] * s14) + ' kg, jami ~' + tot + '.');
  } else {
    parts.push((T.status === 'hosil' ? 'Yigʻish vaqti: ' : 'Yigʻishga tayyor ~') + fdr(T.first, T.end) + ', taxminan ' + tot + '.');
  }
  if (T.status === 'osish') parts.push('Pishishiga ~' + Math.max(0, T.first - today) + ' kun.');
  if (T.status === 'hosil') { const wk = share(T, today, today + 7); parts.push('Shu hafta ~' + kgr(Y.full[0] * wk, Y.full[1] * wk) + ' kg.'); }
  return parts.join(' ');
}


/* ---------- ekish meʼyorlari (urugʻ, koʻchat, tuganak), oila (almashlab ekish uchun) ----------
 kind: kochat (koʻchat dona), uya (uyaga urugʻ), tuganak (kg), tish (sarimsoq tishi), sepma (urugʻ g/m²)
 inrow: qatordagi oraliq (m), lines: bitta egatdagi qator soni, hole: uyaga urugʻ soni, tg: 1000 dona urugʻ vazni (g)
 Qiymatlar oʻrtacha agrotexnik meʼyorlar: nav va tuproqqa qarab farq qiladi. */
const SEED = {
  pomidor:   { kind: 'kochat', inrow: .4, lines: 1, tg: 3, fam: 'ituzum', spray: .08 },
  kartoshka: { kind: 'tuganak', inrow: .3, lines: 1, unit: .06, fam: 'ituzum', spray: .05 },
  bodring:   { kind: 'uya', inrow: .3, lines: 1, hole: 2, tg: 25, fam: 'qovoq', spray: .07 },
  qalampir:  { kind: 'kochat', inrow: .3, lines: 1, tg: 6, fam: 'ituzum', spray: .07 },
  piyoz:     { kind: 'sepma', rate: .9, lines: 2, fam: 'piyoz', spray: .04 },
  sarimsoq:  { kind: 'tish', inrow: .1, lines: 2, unit: .004, fam: 'piyoz', spray: .04 },
  sabzi:     { kind: 'sepma', rate: .5, lines: 2, fam: 'soyabon', spray: .04 },
  karam:     { kind: 'kochat', inrow: .4, lines: 1, tg: 4, fam: 'karam', spray: .06 },
  lavlagi:   { kind: 'sepma', rate: 1.5, lines: 2, fam: 'sho‘ra', spray: .04 },
  makka:     { kind: 'uya', inrow: .25, lines: 1, hole: 2, tg: 300, fam: 'boshoq', spray: .08 },
  tarvuz:    { kind: 'uya', inrow: 1, lines: 1, hole: 3, tg: 100, fam: 'qovoq', spray: .06 },
  qovoq:     { kind: 'uya', inrow: 1, lines: 1, hole: 2, tg: 250, fam: 'qovoq', spray: .06 }
};
const FAMN = { ituzum: 'ituzumdoshlar (pomidor, kartoshka, qalampir)', qovoq: 'qovoqdoshlar', piyoz: 'piyozdoshlar', soyabon: 'soyabonguldoshlar', karam: 'karamdoshlar', 'sho‘ra': 'sho‘radoshlar', boshoq: 'boshoqdoshlar' };
/* bitta boʻlak uchun ekish materiali: len (m), ew (egat eni, m), cnt (egatlar soni) */
function seedNeed(k, len, ew, cnt) {
  const s = SEED[k], area = len * ew * cnt, lines = s.lines || 1;
  const plants = s.inrow ? Math.floor(len / s.inrow) * lines * cnt : 0;
  if (s.kind === 'kochat') return { area, plants, items: [['koʻchat', Math.ceil(plants * 1.1), 'dona', 'koʻchat oʻlib qolishi uchun 10% zaxira bilan']],
    alt: 'Koʻchatni oʻzingiz oʻstirsangiz: ~' + g(plants * 1.6 * s.tg / 1000) + ' urugʻ' };
  if (s.kind === 'uya') return { area, plants, items: [['urugʻ', plants * s.hole * s.tg / 1000 * 1.1, 'g', 'har uyaga ' + s.hole + ' tadan; unib chiqqach 1 tasini qoldiring']] };
  if (s.kind === 'tuganak') return { area, plants, items: [['urugʻlik kartoshka', plants * s.unit, 'kg', 'tuxumdek (50–70 g) tuganaklar']] };
  if (s.kind === 'tish') return { area, plants, items: [['sarimsoq tishi', plants * s.unit, 'kg', 'yirik tishlar, egatda 2 qator']] };
  return { area, plants: 0, items: [['urugʻ', area * s.rate, 'g', 'egatda ' + lines + ' qator qilib sepiladi, keyin yagana qilinadi']] };
}
/* dorilar: 10 litr suvga miqdor (g yoki ml) */
const PREP = {
  bordo: { n: '1% Bordo suyuqligi', items: [['mis kuporosi', 100], ['soʻndirilgan ohak', 100]], how: 'kuporos va ohakni alohida idishda eritib, kuporos eritmasini ohak sutiga quying', wait: 'kamida 15 kun' },
  misxl: { n: 'Mis xloroksid', items: [['mis xloroksid', 40]], wait: 'kamida 20 kun' },
  oltin: { n: 'Kolloid oltingugurt', items: [['kolloid oltingugurt', 35]], how: 'havo +30° dan issiq boʻlsa sepmang, barg kuyadi' },
  soda: { n: 'Soda va sovun eritmasi', items: [['ichimlik sodasi', 50], ['suyuq sovun', 30]], wait: 'kutish shart emas' },
  sovun: { n: 'Sovunli suv', items: [['xoʻjalik sovuni', 200]], how: 'sovunni qirib, iliq suvda eriting', wait: 'kutish shart emas' },
  bt: { n: 'Bt biopreparati (Bacillus thuringiensis)', items: [], how: 'meʼyor preparat yorligʻida; kechqurun seping, quyoshda tez parchalanadi' },
  kmno4: { n: 'Kaliy permanganat (och pushti eritma)', items: [['kaliy permanganat', 3]], how: 'ildiz atrofiga quying, bargga emas' },
  kul: { n: 'Kul va tamaki changi (1:1)', dust: 10, how: 'qatorlar orasiga quruq holda seping, 7 kunda takrorlang' }
};
const DOSE = { fito: ['bordo', 'misxl'], alter: ['misxl'], unsh: ['oltin', 'soda'], pero: ['misxl', 'bordo'], antr: ['bordo', 'misxl'], zang: ['misxl'], tserk: ['misxl'],
  qoraoyoq: ['kmno4'], kolorado: ['bt'], kosak: ['bt'], shira: ['sovun'], oqqanot: ['sovun'], kana: ['oltin'], trips: ['sovun'], piyozp: ['kul'], sabzip: ['kul'], karamk: ['bt'] };
/* bir marta sepish uchun: eritma (L) va har bir moddaning miqdori */
function prepNeed(id, k, area) {
  const P = PREP[id]; if (!P) return null;
  if (P.dust) return { P, L: 0, items: [[P.n, P.dust * area]] };
  const L = Math.max(1, area * ((SEED[k] && SEED[k].spray) || .06));
  return { P, L, items: P.items.map(([n, q]) => [n, q * L / 10]) };
}

/* ---------- kunlik ish rejasi ----------
 ctx: {rows:[{i,k,pd,len?}] (len: qatorning teng uzunligi = maydon / ROW_W), unit ('qator' yoki 'boʻlak'), len, crops (CROPS), today (dn), day (0 bugun, 1 ertaga), wx, wxd, f (kun ob-havosi),
       water: [{i,k,l}] sugʻoriladigan qatorlar, hours (soatlik), nowHr} */
function dayPlan(ctx) {
  const { rows, len, crops, today, day, wx, wxd, f } = ctx, dn = today + day, T = [], U = '-' + (ctx.unit || 'qator');
  const infos = rows.map(r => ({ r, I: rowInfo(r.k, r.pd, r.len || len, dn, wx, wxd) })).filter(o => o.I);
  const rowsOf = list => list.map(o => (o.r.i + 1)).join(', ') + U;
  const hot = f.tx >= 30;
  // 1. sugʻorish
  if (ctx.water && ctx.water.length) {
    const tot = ctx.water.reduce((s, w) => s + w.l, 0);
    T.push({ t: hot ? '06:00–08:00' : '07:00–10:00', ic: '💧', kind: 'suv', title: 'Sugʻorish: ' + ctx.water.map(w => w.i + 1).join(', ') + U + ', jami ~' + r0(tot) + ' L',
      text: ctx.water.map(w => (w.i + 1) + U + ' (' + crops[w.k].n.toLowerCase() + ') ~' + r0(w.l) + ' L').join('; ') + '. Ildiz ostidan, bargni hoʻllamasdan' + (hot ? '; kunduzi sugʻormang.' : '.') });
  }
  // 2. hosil yigʻish
  const hv = infos.filter(o => o.I.T.status === 'hosil');
  if (hv.length) T.push({ t: '06:00–09:00', ic: '🧺', kind: 'hosil', title: 'Hosil yigʻish: ' + rowsOf(hv),
    text: [...new Set(hv.map(o => o.r.k))].map(k => { let lo = 0, hi = 0; for (const o of hv) if (o.r.k === k) { const wk = share(o.I.T, dn, dn + 7); lo += o.I.Y.full[0] * wk; hi += o.I.Y.full[1] * wk; } return crops[k].n + ' shu hafta ~' + kgr(lo, hi) + ' kg'; }).join('; ') + '. Salqinda tering, soyada saqlang.' });
  // 3. zararkunanda va kasallik: koʻzdan kechirish va dorilash
  const risky = [];
  for (const o of infos) for (const r of o.I.R) risky.push({ o, r });
  const byName = {};
  for (const x of risky) (byName[x.r.n] = byName[x.r.n] || { r: x.r, rows: [], lv: 0 }).rows.push(x.o.r.i + 1), byName[x.r.n].lv = Math.max(byName[x.r.n].lv, x.r.lv);
  const groups = Object.values(byName).sort((a, b) => b.lv - a.lv);
  if (groups.length) T.push({ t: '07:00–08:00', ic: '🔎', kind: 'tekshir', title: 'Koʻzdan kechiring: ' + groups.map(x => x.r.n.toLowerCase()).slice(0, 3).join(', '),
    text: groups.slice(0, 4).map(x => x.r.n + ' (' + x.rows.join(', ') + U + ', xavf ' + (x.lv > 1 ? 'yuqori' : 'oʻrta') + '): ' + x.r.sign).join('. ') + '.' });
  const toSpray = groups.filter(x => x.lv > 1 && x.r.spray);
  if (toSpray.length) {
    const sw = sprayWindow(ctx.hours, dn, day === 0 ? ctx.nowHr : 0), kn = day === 0 ? 'Bugun' : 'Bu kuni';
    let when = '17:00–20:00', note = '';
    if (sw && !sw.none) { when = hh(sw.h1) + '–' + hh(sw.h2); if (sw.dn !== dn) note = ' ' + kn + ' qulay vaqt yoʻq: ' + (sw.dn === today + 1 ? 'ertaga' : fd(sw.dn)) + ' ' + when + '.'; }
    else if (sw && sw.none) note = (day === 0 ? ' Yaqin' : ' Shu') + ' 2 kunda yomgʻir yoki shamol: dorilashni keyinga qoldiring.';
    else if (f.type === 'rain' || f.wind >= 6) note = ' ' + kn + ' yomgʻir yoki shamol: dorilashni keyinga qoldiring.';
    T.push({ t: sw && !sw.none && sw.dn === dn ? hh(sw.h1) : '18:00', ic: '🧪', kind: 'dori', title: 'Dorilash: ' + toSpray.slice(0, 3).map(x => x.r.n.toLowerCase()).join(', ') + (sw && !sw.none && sw.dn === dn ? ', ' + when : ''),
      text: toSpray.slice(0, 3).map(x => x.r.n + ': ' + x.r.treat).join('. ') + '. Kutish muddati (oxirgi sepishdan hosilgacha) preparat yorligʻida: shu muddat oʻtmaguncha hosil uzmang. Qoʻlqop va niqob taqing.' + note });
  }
  // 4. oʻgʻit
  const due = [];
  for (const o of infos) for (const e of o.I.F) if (!e.pre && e.dn >= dn - 2 && e.dn <= dn + 1) due.push({ o, e });
  if (due.length) T.push({ t: ctx.water && ctx.water.length ? '10:00' : '08:00', ic: '🌿', kind: 'ogit', title: 'Oʻgʻit: ' + due.map(x => (x.o.r.i + 1) + U).join(', '),
    text: due.map(x => (x.o.r.i + 1) + U + ', ' + crops[x.o.r.k].n.toLowerCase() + ', ' + x.e.name.toLowerCase() + ': ' + fertText(x.e) + ' (' + x.e.note + ')').join('. ') + '. Oʻgʻitni nam tuproqqa, qator yoniga solib, tuproq bilan aralashtiring.' });
  // 5. ob-havo himoyasi
  const tender = infos.filter(o => (o.I.T.status === 'osish' || o.I.T.status === 'hosil' || o.I.T.kill === dn) && f.tn < crops[o.r.k].frost);
  if (tender.length) T.push({ t: '17:00–18:00', ic: '🥶', kind: 'sovuq', title: 'Sovuqdan yoping: ' + rowsOf(tender),
    text: 'Kechasi ' + (f.tn > 0 ? '+' : '') + r0(f.tn) + '° gacha: agrotola yoki plyonka bilan yoping, ertalab oching.' });
  if (f.tx >= 35 && infos.some(o => o.I.T.status === 'osish' || o.I.T.status === 'hosil')) T.push({ t: '11:00', ic: '🔥', kind: 'issiq', title: 'Jaziramadan himoya', text: 'Pomidor, qalampir va bodringga soyabon toʻr torting; qatorlarni mulchalang.' });
  if (f.wind >= 10) T.push({ t: '08:00', ic: '💨', kind: 'shamol', title: 'Kuchli shamol: ' + f.wind + ' m/s', text: 'Tayoq, toʻr va plyonkalarni mahkamlang.' });
  // 6. ekish rejasi
  const plant = infos.filter(o => o.I.T.status === 'reja' && o.I.T.pd - dn <= 3);
  if (plant.length) T.push({ t: '08:00', ic: '🌱', kind: 'ekish', title: 'Ekish: ' + rowsOf(plant), text: plant.map(o => crops[o.r.k].n + ' ' + fd(o.I.T.pd) + ' da ekiladi. ' + fertText(fertEvents(o.I.T, o.r.len || len).find(e => e.pre) || { items: [] })).join('. ') + ' yerga aralashtiring.' });
  if (!T.length) T.push({ t: '', ic: '📋', kind: 'oy', title: MON[dDate(dn).getUTCMonth()][0].toUpperCase() + MON[dDate(dn).getUTCMonth()].slice(1) + ' ishlari', text: MONTH[dDate(dn).getUTCMonth()] });
  T.sort((a, b) => (a.t || '99').localeCompare(b.t || '99'));
  return { tasks: T, infos };
}

const AGRO = { SEED, FAMN, seedNeed, PREP, DOSE, prepNeed, A, DIS, PEST, MONTH, TX, TN, ROW_W, dnOf, dDate, fd, fdr, climDay, timeline, share, yieldOf, kcf, deficit0, defaultPd, encD, decD, dayFeat, risks, sprayWindow, sprayOk, fertEvents, fertText, rowInfo, statusText, harvestText, dayPlan, kg, kgr, g, hh };
if (typeof module !== 'undefined' && module.exports) module.exports = AGRO; else root.AGRO = AGRO;
})(typeof window !== 'undefined' ? window : globalThis);
