# Bogʻbon

Tomorqa rejasi va haqiqiy ob-havo boʻyicha kunlik ish rejasi: sugʻorish, oʻgʻit, kasallik va zararkunandalar, dorilash vaqti, hosil prognozi.

- **Sayt:** https://abduvahobb.github.io/Bog-bon/
- **Telegram bot:** [@TomorqaUzBot](https://t.me/TomorqaUzBot)

Prognoz va hozirgi harorat [Oʻzgidromet](https://www.meteo.uz) dan (viloyat markazlari, 4 kun). Keyingi kunlar, namlik, tuproq va oʻtgan 92 kun: [Open-Meteo](https://open-meteo.com). Prognoz boʻlmasa, rasmiy iqlim meʼyori: 26 stansiya, 1991–2020 (WMO/NOAA). Suv: FAO-56. Oʻgʻit va ekish meʼyori: agro.uz, gov.uz. Hosildorlik: FAOSTAT 2020–2024. Oʻzbekistonning 14 hududi va 209 ta joyi, yoki GPS boʻyicha aniq nuqta.

## Hisoblar (src/js/agro.js, sayt va bot uchun bitta)

- **Oʻsish bosqichi va pishish vaqti**: ekilgan kundan yigʻilgan issiqlik (gradus-kun), oʻtgan kunlar uchun haqiqiy harorat, keyingi kunlar uchun prognoz va iqlim meʼyori. Sovuq urishi ham hisobga olinadi.
- **Hosil**: qator maydoni × ekinning odatdagi hosildorligi (kg/m², past–yuqori), haftalarga taqsimlangan.
- **Oʻgʻit**: har ekin uchun bosqichga bogʻlangan jadval, grammi qator maydoniga hisoblangan.
- **Kasallik va zararkunanda xavfi**: yaqin 8 kunlik harorat va namlikdan (masalan, fitoftoroz: nam va +10…+25°).
- **Dorilash vaqti**: soatlik prognozdan yomgʻirsiz, shamolsiz va salqin soatlar.
- **Sugʻorish**: FAO ET0 × ekin koeffitsiyenti (bosqichga qarab) − yogʻin.

Hammasi taxminiy: nav, tuproq va parvarishga qarab farq qiladi. Dori meʼyori doim preparat yorligʻi boʻyicha.

## Bot qanday ishlaydi

Bot alohida server talab qilmaydi: GitHub Actions uni uzluksiz ishlatadi (`.github/workflows/bot.yml`). Har bir ishga tushish ~5 soat 40 daqiqa Telegram'ni tinglaydi va oxirida keyingisini o'zi boshlaydi; soatlik jadval zaxira uchun.

- Saytda tomorqani chizib, **«Telegram botga ulash»** tugmasini bosing: reja botga oʻtadi.
- Bot har kuni soat 06:00 da (Toshkent vaqti) kunlik ish rejasini yuboradi. GitHub jadvali kechiksa, bir necha daqiqa keyin keladi.
- Buyruqlar: `/bugun`, `/ertaga`, `/ogit`, `/himoya`, `/dorilash`, `/hosil`, `/reja`, `/sugordim`, `/toxtat`, `/davom`.
- Javob bir necha soniyada keladi. Ishga tushishlar orasida ~1 daqiqalik tanaffus boʻladi.

Obunachilar roʻyxati `bot-state` shoxchasida **shifrlangan** holda saqlanadi (AES-256-GCM, kalit `STATE_KEY` siridan, u boʻlmasa bot tokenidan olinadi). Shoxchada tarix saqlanmaydi: `/ochir` qilgan odamning maʼlumoti qolmaydi.

## Sozlash

1. Repo → **Settings → Secrets and variables → Actions → New repository secret**:
   nomi `BOT_TOKEN`, qiymati BotFather bergan token.
   Yana ikkita sir (tavsiya etiladi): `STATE_KEY` (obunachilar roʻyxati) va `APK_KEY` (APK imzo kaliti). Har biriga alohida
   uzun tasodifiy matn qoʻying (`openssl rand -hex 32`) va parol menejerida ham saqlang: yoʻqolsa, tiklab boʻlmaydi.
   Ular qoʻyilgach «Bogʻbon bot» va «Android APK» bir martadan ishlab, eski maʼlumotni yangi kalitga oʻtkazadi.
   **Faqat shundan keyin** BotFather’da tokenni almashtirish mumkin: bungacha almashtirilsa, eski maʼlumot ochilmaydi.
2. **Settings → Pages**: Source = *Deploy from a branch*, Branch = `main`, papka `/docs`.
3. **Actions** boʻlimida «Bogʻbon bot» → **Run workflow**.

## Ishlab chiqish

```bash
npm install
npm run build   # src/ → docs/ (sayt) va bot/data.json
npm test        # botni soxta Telegram/Open-Meteo bilan sinash
```

3D modellar: Blender'da shu loyiha uchun yasalgan, CC0 (`tools/blender/modellar.py`). Batafsil: `CREDITS.txt`.

Mahalla sinovi va hokim paneli: `statistika.html` (Supabase RPC: `sinov_yarat`, `sinov_yubor`, `sinov_holat`, `panel`; jadvallar faqat RPC orqali, natija kamida 5 xonadondan keyin ochiladi; baza oʻzgarishlari: `supabase/migrations/`). Video: `tools/video/` (video.js, musiqa.py, yigish.sh).
