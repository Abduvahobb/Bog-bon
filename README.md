# Bogʻbon

Tomorqa rejasi va haqiqiy ob-havo boʻyicha sugʻorish maslahati.

- **Sayt:** https://abduvahobb.github.io/Bog-bon/
- **Telegram bot:** [@TomorqaUzBot](https://t.me/TomorqaUzBot)

Ob-havo [Open-Meteo](https://open-meteo.com) dan olinadi (16 kunlik prognoz, Oʻzbekistonning 14 hududi va 209 ta joyi).

## Bot qanday ishlaydi

Bot alohida server talab qilmaydi: GitHub Actions uni har 5 daqiqada ishga tushiradi (`.github/workflows/bot.yml`).

- Saytda tomorqani chizib, **«Telegram botga ulash»** tugmasini bosing: reja botga oʻtadi.
- Bot har kuni ertalab (07:00 dan keyin, Toshkent vaqti) qaysi qatorni qancha sugʻorish kerakligini yozadi.
- Buyruqlar: `/bugun`, `/ertaga`, `/reja`, `/sugordim`, `/toxtat`, `/davom`.
- Javob 5–15 daqiqada keladi (GitHub jadvali shunday ishlaydi).

Obunachilar roʻyxati `bot-state` shoxchasida **shifrlangan** holda saqlanadi (AES-256-GCM, kalit bot tokenidan olinadi).

## Sozlash

1. Repo → **Settings → Secrets and variables → Actions → New repository secret**:
   nomi `BOT_TOKEN`, qiymati BotFather bergan token.
2. **Settings → Pages**: Source = *Deploy from a branch*, Branch = `main`, papka `/docs`.
3. **Actions** boʻlimida «Bogʻbon bot» → **Run workflow**.

## Ishlab chiqish

```bash
npm install
npm run build   # src/ → docs/ (sayt) va bot/data.json
npm test        # botni soxta Telegram/Open-Meteo bilan sinash
```

3D modellar: Quaternius (CC0). Batafsil: `CREDITS.txt`.
