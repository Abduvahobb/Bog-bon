# Bogʻbon AI serveri (Cloudflare Worker: Cloudflare AI yoki Google Gemini)

Bu kichik server sayt va Android ilovadagi «AI yordamchi» savollarini (va rasmni) Google Gemini modeliga yuboradi.
Kalit faqat Cloudflare sirida turadi: saytga ham, ilovaga ham chiqmaydi. Server ishlamasa, kunlik tekin limit tugasa
yoki internet yoʻq boʻlsa, ilova oʻzidagi bilimlar bazasidan javob beradi.

## 0. Eng oddiy yoʻl: faqat Cloudflare
Google kaliti boʻlmasa ham ishlaydi: server Cloudflare’ning oʻz tekin AI’sidan (Workers AI) foydalanadi.
Faqat `CLOUDFLARE_API_TOKEN` va `CLOUDFLARE_ACCOUNT_ID` sirlari kerak. Tokenga «Workers AI: Edit» ruxsatini ham qoʻshing.
`GEMINI_API_KEY` qoʻyilsa, Gemini ishlatiladi (oʻzbekchada odatda aniqroq).

## 1. Kerak boʻladi (hammasi tekin)
- Google AI Studio kaliti: https://aistudio.google.com/apikey → «Create API key». Karta kerak emas.
- Cloudflare hisobi: https://dash.cloudflare.com
  - API token: My Profile → API Tokens → Create Token → «Edit Cloudflare Workers» shabloni.
  - Account ID: Workers & Pages sahifasining oʻng tomonida.

## 2. Eng oson yoʻl: GitHub orqali
1. GitHub → repo → Settings → Secrets and variables → Actions → New repository secret. Uchta sir qoʻshing:
   `GEMINI_API_KEY`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`.
2. Actions → «AI serverni joylash» → Run workflow.
3. U serverni joylaydi, manzilni `config.js` ga yozadi, sayt va APK ni yangilaydi.

## 3. Kompyuterdan (ixtiyoriy)
```bash
cd tools/ai-worker
npm install
npx wrangler login
npx wrangler secret put GEMINI_API_KEY   # kalitni yopishtirasiz (ekranda koʻrinmaydi)
npx wrangler deploy
```
Chiqqan `https://bogbon-ai.<nom>.workers.dev` manzilini `src/js/config.js` dagi `BOGBON_AI_URL` ga yozing,
keyin `python3 tools/build_docs.py`, commit va push.

## Sozlamalar (`wrangler.toml`)
- `GEMINI_MODEL`: model nomi, standart `gemini-3.8-flash`.
- `RATE_PER_10MIN`, `RATE_TTS_PER_10MIN`: bitta IP manzildan 10 daqiqada nechta savol (20) va ovozli javob boʻlagi (80).
- `KUN_AI`, `KUN_STT`, `KUN_TTS`: hammadan jami kunlik chegara; `KUN_IP_...`: bitta manzildan kunlik chegara. Hisob Durable Object’da (`Hisobchi`) yuritiladi.
  `Origin` sarlavhasini soxtalashtirish oson, shuning uchun AI limitini asosan shu chegaralar himoya qiladi.
- `ALLOWED_ORIGINS`: qaysi saytlar ulana oladi. `null` bu Android ilova.
- Claude (pullik, aniqroq) kerak boʻlsa: `GEMINI_API_KEY` sirini oʻchirib, `ANTHROPIC_API_KEY` sirini qoʻying.

## Tekin tarif haqida
- Kunlik va daqiqalik soʻrovlar soni cheklangan. Limit tugasa ilova «limit tugadi» deydi va internetsiz yordamchiga oʻtadi.
- Tekin tarifda Google yuborilgan savollardan oʻz xizmatlarini yaxshilash uchun foydalanishi mumkin.
  Shuning uchun ilova ism va telefonni yubormaydi.
- Aniq limit va shartlar: https://ai.google.dev/gemini-api/docs/rate-limits

## Xavfsizlik
- Kalitni hech qachon `config.js` ga, kodga yoki chatga yozmang. Faqat GitHub/Cloudflare sirlariga.
- Fermerning rejasi (ekinlar, maydon, ob-havo) javob aniq boʻlishi uchun savol bilan birga yuboriladi; ism va telefon yuborilmaydi.
