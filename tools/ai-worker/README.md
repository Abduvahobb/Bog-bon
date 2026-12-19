# Bogʻbon AI serveri (Cloudflare Worker + Claude)

Bu kichik server sayt va Android ilovadagi «AI yordamchi» savollarini (va rasmni) Claude modeliga yuboradi.
Kalit faqat Cloudflare sirida turadi: saytga ham, ilovaga ham chiqmaydi. Server ishlamasa yoki internet yoʻq boʻlsa,
ilova oʻzidagi bilimlar bazasidan javob beradi.

## 1. Kerak boʻladi
- Anthropic hisobi va API kaliti: https://platform.claude.com (Settings → API keys). Hisobga oz miqdorda pul qoʻying.
- Bepul Cloudflare hisobi: https://dash.cloudflare.com
- Kompyuterda Node.js 20 yoki yangisi.

## 2. Joylash (bir marta)
```bash
cd tools/ai-worker
npm install
npx wrangler login                        # brauzerda Cloudflare ga kirasiz
npx wrangler secret put ANTHROPIC_API_KEY # kalitni shu yerga yopishtirasiz (ekranda koʻrinmaydi)
npx wrangler deploy
```
Oxirida `https://bogbon-ai.<sizning-nom>.workers.dev` manzili chiqadi.

## 3. Saytga ulash
`src/js/config.js` faylida shu manzilni yozing:
```js
window.BOGBON_AI_URL = 'https://bogbon-ai.<sizning-nom>.workers.dev';
```
Keyin `python3 tools/build_docs.py`, commit va push. Sayt va APK (GitHub Actions oʻzi yigʻadi) yangilanadi.

## Sozlamalar (`wrangler.toml`)
- `MODEL` — model nomi. Standart: `claude-opus-5-5` (eng aniq javob va rasm tahlili).
  Arzonroq qilish uchun `claude-sonnet-5-5` yozish mumkin.
- `RATE_PER_10MIN` — bitta IP manzildan 10 daqiqada nechta savol (standart 20). Begona odamlar pulingizni sarflamasligi uchun.
- `ALLOWED_ORIGINS` — qaysi saytlar ulana oladi. `null` — Android ilova.

## Narx haqida
Har bir savol uchun toʻlov Anthropic hisobidan yechiladi (kirish va chiqish tokenlari boʻyicha, rasm qoʻshilsa biroz koʻproq).
Narxlar: https://platform.claude.com/docs/en/about-claude/pricing. Anthropic konsolida oylik limit qoʻyib qoʻying.

## Xavfsizlik
- Kalitni hech qachon `config.js` ga, kodga yoki chatga yozmang. Faqat `wrangler secret put` orqali.
- Fermerning rejasi (ekinlar, maydon, ob-havo) javob aniq boʻlishi uchun savol bilan birga yuboriladi; ism va telefon yuborilmaydi.
