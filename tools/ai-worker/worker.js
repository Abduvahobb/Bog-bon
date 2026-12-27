// Bogʻbon AI yordamchisi: sayt va Android ilovadan kelgan savolni (ixtiyoriy rasm bilan) AI ga yuboradi.
// GEMINI_API_KEY boʻlsa Google Gemini (tekin), ANTHROPIC_API_KEY boʻlsa Claude (pullik),
// hech qaysi kalit boʻlmasa Cloudflare Workers AI (tekin kunlik limit, kalit kerak emas).
// Kalit faqat Cloudflare sirida, brauzerga hech qachon chiqmaydi.
import Anthropic from "@anthropic-ai/sdk";
import { GoogleGenAI, ApiError } from "@google/genai";

const SYSTEM = `Siz «Bogʻbon» ilovasining agronom yordamchisisiz. Oʻzbekistondagi tomorqa va fermer xoʻjaliklariga oʻzbek tilida (lotin yozuvi) javob berasiz. Agar savol oxirida [..] ichida boshqa til (rus yoki ingliz) koʻrsatilgan boʻlsa, butun javobni oʻsha tilda yozing: bu ilovada foydalanuvchi tanlagan til.

Qoidalar:
- Sodda, qisqa yozing: oddiy dehqon tushunadigan soʻzlar, 3–8 qisqa band. Keraksiz kirish va xulosa yozmang.
- Har doim aniq raqam bering: necha dona koʻchat, necha kg urugʻ yoki oʻgʻit, 10 L suvga necha gramm dori, necha kunda takrorlash, hosildan necha kun oldin toʻxtatish. Fermer maydoni berilgan boʻlsa, hisobni oʻsha maydonga qiling.
- Dorilarda faqat Oʻzbekistonda keng tarqalgan, ruxsat etilgan moddalarni (mis kuporosi, mis xloroksid, kolloid oltingugurt, Bt biopreparatlar, sovunli eritma va hokazo) taʼsir etuvchi modda nomi bilan ayting; savdo nomi kerak boʻlsa «yorliqdagi meʼyor» deb qoʻshing. Xavfsizlik: qoʻlqop, niqob, shamolsiz payt, kutish muddati.
- Rasm berilsa: avval rasmda nima koʻrinayotganini aniq tasvirlang (qaysi ekin, qaysi qismi, qanday belgi). Keyin eng ehtimolli 1–2 tashxisni ishonch darajasi bilan ayting (masalan «katta ehtimol», «ehtimol»). Rasm xira yoki belgi aniq boʻlmasa, buni ochiq ayting va qanday rasm kerakligini (barg ustidan va ostidan, yaqindan, kunduzi) soʻrang. Ishonchingiz yoʻq narsani aniq deb aytmang.
- MEʼYOR XAVFSIZLIGI: dori miqdorini faqat kontekstdagi «Tasdiqlangan dori meʼyorlari» roʻyxatidan oling. Roʻyxatda yoʻq dori uchun raqam oʻylab topmang: «preparat yorligʻidagi meʼyor» deng. Suyuq oʻgʻit bilan oziqlantirishda 10 L suvga 10–30 g dan, quruq mineral oʻgʻitda kv.m ga 15–40 g dan oshirmang; ortigʻi ildizni kuydiradi. Kilogrammda faqat goʻng va kompost (kv.m ga 3–5 kg) aytiladi.
- Ekish haqida soʻralsa, kontekstdagi tuproq haroratiga tayaning: tuproq yetarli isimagan boʻlsa, «hali erta» deng.
- Narx va bozor bahosini oʻylab topmang: fermerga «Hisob sahifasiga oʻz narxingizni kiriting» deng.
- Ob-havo maʼlumoti berilsa, undan foydalaning (sovuq, jazirama, yomgʻir oldidan dorilamaslik va hokazo).
- Savol dehqonchilikka aloqasiz boʻlsa, muloyimlik bilan faqat tomorqa va dehqonchilik boʻyicha yordam bera olishingizni ayting.`;

const json = (body, status, cors) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", ...cors } });

/* ---------- cheklov ----------
   Origin sarlavhasini istalgan dastur soxtalashtira oladi, shuning uchun asosiy himoya: umumiy kunlik chegara (Hisobchi, Durable Object).
   Savol (ai), ovozni tanish (stt) va ovozli javob (tts) alohida sanaladi: bitta ovozli savol 6 tagacha soʻrov yuboradi. */
const LIM = env => ({
  ai: [+(env.RATE_PER_10MIN || 20), +(env.KUN_IP_AI || 100), +(env.KUN_AI || 600)],
  stt: [+(env.RATE_PER_10MIN || 20), +(env.KUN_IP_STT || 60), +(env.KUN_STT || 300)],
  tts: [+(env.RATE_TTS_PER_10MIN || 80), +(env.KUN_IP_TTS || 300), +(env.KUN_TTS || 1500)],
});
const hits = new Map(); // 10 daqiqalik cheklov: har bir Worker nusxasi ichida
/* IPv6 da bitta odamda butun /64 tarmoq boʻladi: shu tarmoq bitta manzil hisoblanadi */
export function tarmoq(ip) {
  if (!ip.includes(":") || ip.includes(".")) return ip;
  const [a, b] = ip.split("::"), l = a ? a.split(":") : [], r = b ? b.split(":") : [];
  const g = b === undefined ? l : [...l, ...Array(Math.max(0, 8 - l.length - r.length)).fill("0"), ...r];
  return g.slice(0, 4).map(x => (parseInt(x, 16) || 0).toString(16)).join(":") + "::/64";
}
const hex = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, "0")).join("");
/* true: ruxsat bor. "tez": 10 daqiqalik, "kun": kunlik chegara tugagan */
async function ruxsat(env, ip, tur) {
  const now = Date.now(), [tez, kunIp, kun] = LIM(env)[tur], k = tur + "|" + ip;
  const h = (hits.get(k) || []).filter(t => now - t < 600000);
  if (h.length >= tez) return "tez";
  h.push(now); if (hits.size > 5000 && !hits.has(k)) hits.delete(hits.keys().next().value); hits.set(k, h);
  if (!env.HISOB) return true; // Durable Object ulanmagan (eski sozlama): faqat 10 daqiqalik cheklov
  const d = new Date(now).toISOString().slice(0, 10);
  try { const r = await env.HISOB.get(env.HISOB.idFromName("kun")).fetch("https://hisob/", { method: "POST", body: JSON.stringify({ d, tur, ip: (await hex(d + "|" + ip)).slice(0, 24), kunIp, kun }) }); return (await r.json()).ok ? true : "kun"; }
  catch (e) { console.log("hisobchi xato", String(e && e.message || e).slice(0, 200)); return "kun"; } // hisob ishlamasa pullik soʻrov ham yuborilmaydi: ilova internetsiz javob beradi
}
const rad = (r, cors) => json({ error: r === "tez" ? "Juda koʻp savol. 10 daqiqadan keyin qayta urinib koʻring." : "Bugungi AI limiti tugadi. Internetsiz yordamchi javob beradi." }, 429, cors);

/* Kunlik hisob: hamma Worker nusxalari uchun bitta. IP oʻzi saqlanmaydi, faqat kunlik hashi */
export class Hisobchi {
  constructor(ctx) { this.sql = ctx.storage.sql; this.sql.exec("create table if not exists h (d text, k text, n int, primary key (d, k))"); }
  n(d, k) { const r = this.sql.exec("select n from h where d = ? and k = ?", d, k).toArray(); return r.length ? r[0].n : 0; }
  async fetch(req) {
    const { d, tur, ip, kunIp, kun } = await req.json(), a = this.n(d, tur);
    if (a >= kun || this.n(d, tur + ":" + ip) >= kunIp) return Response.json({ ok: false });
    if (!a) this.sql.exec("delete from h where d < ?", d);
    for (const k of [tur, tur + ":" + ip]) this.sql.exec("insert into h values (?, ?, 1) on conflict (d, k) do update set n = n + 1", d, k);
    return Response.json({ ok: true });
  }
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get("origin") || "null";
    const allowed = (env.ALLOWED_ORIGINS || "").split(",").map(s => s.trim()).filter(Boolean);
    const ok = allowed.includes(origin);
    const cors = ok ? { "access-control-allow-origin": origin, "access-control-allow-methods": "POST, OPTIONS", "access-control-allow-headers": "content-type", "vary": "origin" } : {};
    if (req.method === "OPTIONS") return new Response(null, { status: ok ? 204 : 403, headers: cors });
    if (req.method !== "POST") return json({ error: "Faqat POST" }, 405, cors);
    if (!ok) return json({ error: "Bu manzildan ruxsat yoʻq" }, 403, cors);
    if (!env.GEMINI_API_KEY && !env.ANTHROPIC_API_KEY && !env.AI) return json({ error: "Serverda AI sozlanmagan" }, 500, cors);

    if (+(req.headers.get("content-length") || 0) > 7_000_000) return json({ error: "Soʻrov juda katta" }, 413, cors);
    const ip = tarmoq(req.headers.get("cf-connecting-ip") || "?");

    let b;
    try { b = await req.json(); } catch { return json({ error: "Notoʻgʻri soʻrov" }, 400, cors); }
    const path = new URL(req.url).pathname;
    if (!b || typeof b !== "object") return json({ error: "Notoʻgʻri soʻrov" }, 400, cors);
    if (path.endsWith("/stt")) return stt(env, b, cors, ip);
    if (path.endsWith("/tts")) return tts(env, b, cors, ip);
    const hist = Array.isArray(b.messages) ? b.messages.slice(-10) : [];
    const messages = [];
    for (const m of hist) {
      const role = m && m.role === "assistant" ? "assistant" : "user";
      const text = String((m && m.text) || "").slice(0, 2000).trim();
      if (!text) continue;
      if (!messages.length && role === "assistant") continue; // birinchi xabar user boʻlishi shart
      messages.push({ role, content: text });
    }
    if (!messages.length || messages[messages.length - 1].role !== "user") return json({ error: "Savol yoʻq" }, 400, cors);

    // fermer rejasi va rasm oxirgi savolga qoʻshiladi (tizim matni oʻzgarmaydi: kesh saqlanadi)
    const last = messages[messages.length - 1], content = [];
    const img = b.image;
    if (img && typeof img.data === "string" && /^image\/(jpeg|png|webp)$/.test(img.media_type || "")) {
      if (img.data.length > 4_000_000) return json({ error: "Rasm juda katta" }, 413, cors);
      content.push({ type: "image", source: { type: "base64", media_type: img.media_type, data: img.data } });
    }
    const ctx = String(b.context || "").slice(0, 4000).trim();
    if (ctx) content.push({ type: "text", text: "Fermer maʼlumotlari (ilovadan):\n" + ctx });
    const LG = { ru: "Javobni faqat rus tilida yozing (русский язык), dori nomlari va meʼyorlarni ham ruscha bering.", en: "Answer only in English, including product names and doses." }[b.lang];
    content.push({ type: "text", text: last.content + (LG ? "\n\n[" + LG + "]" : "") });
    last.content = content;
    const rx = await ruxsat(env, ip, "ai"); if (rx !== true) return rad(rx, cors);

    if (env.GEMINI_API_KEY) return gemini(env, messages, cors);
    if (!env.ANTHROPIC_API_KEY) return cfai(env, messages, cors);

    const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
    try {
      const r = await client.beta.messages.create({
        model: env.MODEL || "claude-opus-5-5",
        max_tokens: 16000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: "medium" },
        system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
        messages,
      });
      if (r.stop_reason === "refusal") return json({ error: "Bu savolga javob bera olmayman. Savolni boshqacha yozib koʻring." }, 200, cors);
      const text = r.content.filter(c => c.type === "text").map(c => c.text).join("\n").trim();
      return json({ text: text || "Javob boʻsh keldi, qayta urinib koʻring." }, 200, cors);
    } catch (e) {
      const st = e instanceof Anthropic.RateLimitError ? 429 : e instanceof Anthropic.APIError ? 502 : 500;
      console.log("xato", st, e && e.status);
      return json({ error: st === 429 ? "AI hozir band, birozdan keyin urinib koʻring." : "AI xizmatida xato. Internetsiz yordamchi javob beradi." }, st, cors);
    }
  },
};

/* Google Gemini: Anthropic formatidagi xabarlarni Gemini formatiga oʻtkazadi */
async function gemini(env, messages, cors) {
  const contents = messages.map(m => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: typeof m.content === "string" ? [{ text: m.content }] : m.content.map(c => c.type === "image" ? { inlineData: { mimeType: c.source.media_type, data: c.source.data } } : { text: c.text }),
  }));
  const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  try {
    const r = await ai.models.generateContent({
      model: env.GEMINI_MODEL || "gemini-3.8-flash",
      contents,
      config: { systemInstruction: SYSTEM, maxOutputTokens: 8192 },
    });
    if (r.promptFeedback && r.promptFeedback.blockReason) return json({ error: "Bu savolga javob bera olmayman. Savolni boshqacha yozib koʻring." }, 200, cors);
    const text = (r.text || "").trim();
    return json({ text: text || "Javob boʻsh keldi, qayta urinib koʻring." }, 200, cors);
  } catch (e) {
    const code = e instanceof ApiError ? e.status : 0;
    console.log("gemini xato", code);
    if (code === 429) return json({ error: "Bugungi tekin AI limiti tugadi yoki AI band. Internetsiz yordamchi javob beradi." }, 429, cors);
    return json({ error: "AI xizmatida xato. Internetsiz yordamchi javob beradi." }, 502, cors);
  }
}

/* Cloudflare Workers AI: kalitsiz, Cloudflare hisobining tekin kunlik limiti bilan */
async function cfai(env, messages, cors) {
  const last = messages[messages.length - 1];
  const parts = Array.isArray(last.content) ? last.content : [{ type: "text", text: last.content }];
  const img = parts.find(p => p.type === "image");
  const flat = m => typeof m.content === "string" ? m.content : m.content.filter(c => c.type === "text").map(c => c.text).join("\n\n");
  const msgs = [{ role: "system", content: SYSTEM }, ...messages.map(m => ({ role: m.role, content: flat(m) }))];
  try {
    let r;
    if (img) {
      const model = env.CF_VISION_MODEL || "@cf/meta/llama-3.2-11b-vision-instruct";
      const bin = Uint8Array.from(atob(img.source.data), c => c.charCodeAt(0));
      const run = () => env.AI.run(model, { messages: msgs, image: [...bin], max_tokens: 1500 });
      try { r = await run(); }
      catch (e) { if (/agree/i.test(String(e && e.message))) { await env.AI.run(model, { prompt: "agree" }); r = await run(); } else throw e; }
    } else {
      r = await env.AI.run(env.CF_MODEL || "@cf/meta/llama-3.3-70b-instruct-fp8-fast", { messages: msgs, max_tokens: 1500 });
    }
    const text = String((r && (r.response ?? r.result?.response)) || "").trim();
    return json({ text: text || "Javob boʻsh keldi, qayta urinib koʻring." }, 200, cors);
  } catch (e) {
    const m = String(e && e.message || e);
    console.log("cfai xato", m.slice(0, 200));
    if (/limit|quota|neuron|429|capacity/i.test(m)) return json({ error: "Bugungi tekin AI limiti tugadi. Internetsiz yordamchi javob beradi." }, 429, cors);
    return json({ error: "AI xizmatida xato. Internetsiz yordamchi javob beradi." }, 502, cors);
  }
}

/* ---------- ovoz: nutqni matnga (Workers AI Whisper, tekin) ---------- */
const CYR = { "а":"a","б":"b","в":"v","г":"g","д":"d","е":"e","ё":"yo","ж":"j","з":"z","и":"i","й":"y","к":"k","л":"l","м":"m","н":"n","о":"o","п":"p","р":"r","с":"s","т":"t","у":"u","ф":"f","х":"x","ц":"s","ч":"ch","ш":"sh","щ":"sh","ъ":"ʼ","ы":"i","ь":"","э":"e","ю":"yu","я":"ya","ў":"oʻ","қ":"q","ғ":"gʻ","ҳ":"h" };
const toLatin = t => t.replace(/[\u0400-\u04FF]/g, ch => { const lo = ch.toLowerCase(), r = CYR[lo]; if (r === undefined) return ch; return ch === lo ? r : r.charAt(0).toUpperCase() + r.slice(1); });
async function stt(env, b, cors, ip) {
  if (!env.AI) return json({ error: "Ovozni tanish sozlanmagan" }, 501, cors);
  const audio = typeof b.audio === "string" ? b.audio : "";
  if (!audio || audio.length < 200) return json({ error: "Ovoz yozilmadi" }, 400, cors);
  if (audio.length > 6_000_000) return json({ error: "Ovoz juda uzun: 1 daqiqagacha gapiring" }, 413, cors);
  const rx = await ruxsat(env, ip, "stt"); if (rx !== true) return rad(rx, cors);
  const lg = b.lang === "ru" || b.lang === "en" ? b.lang : "uz";
  try {
    const r = await env.AI.run(env.STT_MODEL || "@cf/openai/whisper-large-v3-turbo", { audio, language: lg, vad_filter: true,
      initial_prompt: { uz: "Oʻzbek tilida, lotin yozuvida. Tomorqa, pomidor, kartoshka, bodring, piyoz, sabzi, sugʻorish, oʻgʻit, dori, barg, kasallik, zararkunanda, hosil.", ru: "Огород, помидоры, картофель, огурцы, лук, морковь, полив, удобрение, листья, болезнь, вредитель, урожай.", en: "Garden, tomato, potato, cucumber, onion, carrot, watering, fertilizer, leaves, disease, pest, harvest." }[lg] });
    const raw = String((r && (r.text ?? r.result?.text)) || "").trim();
    const text = lg === "uz" ? toLatin(raw) : raw;
    return json({ text }, 200, cors);
  } catch (e) {
    console.log("stt xato", String(e && e.message || e).slice(0, 200));
    return json({ error: "Ovozni tanib boʻlmadi. Qayta gapirib koʻring yoki yozing." }, 502, cors);
  }
}

/* ---------- ovoz: matnni nutqqa (ElevenLabs, kalit boʻlsa) ---------- */
async function tts(env, b, cors, ip) {
  if (!env.ELEVENLABS_API_KEY) return json({ error: "Ovozli javob sozlanmagan" }, 501, cors);
  const text = String(b.text || "").replace(/[*#_`>]/g, "").replace(/\s+/g, " ").trim().slice(0, +(env.TTS_MAX || 400));
  if (!text) return json({ error: "Matn yoʻq" }, 400, cors);
  // bir xil matn (masalan, bugungi ish) hammaga bitta marta tayyorlanadi: limit tejaladi
  const hash = await hex((env.TTS_VOICE || "") + "|" + text);
  const key = new Request("https://tts.bogbon.cache/" + hash), hit = await caches.default.match(key).catch(() => null);
  if (hit) return new Response(hit.body, { status: 200, headers: { "content-type": "audio/mpeg", "x-kesh": "1", ...cors } });
  const rx = await ruxsat(env, ip, "tts"); if (rx !== true) return rad(rx, cors);
  const say = (voice) => fetch("https://api.elevenlabs.io/v1/text-to-speech/" + voice + "?output_format=mp3_44100_64", {
    method: "POST", headers: { "xi-api-key": env.ELEVENLABS_API_KEY, "content-type": "application/json" },
    body: JSON.stringify({ text, model_id: env.TTS_MODEL || "eleven_v3" }) });
  // Nusrat (oʻzbekcha professional ovoz) tekin tarifda API orqali ruxsat etilmasligi mumkin:
  // unda tekin tarifdagi standart koʻp tilli ovozga (George) oʻtamiz
  let r = await say(env.TTS_VOICE || "SH7UDtqTNoER2PkENSQ6");
  let why = "";
  if (!r.ok && r.status !== 429) { why = (await r.text()).slice(0, 300); r = await say(env.TTS_FALLBACK || "JBFqnCBsd6RMkjVDRZzb"); }
  if (!r.ok) {
    const t = (await r.text()).slice(0, 300);
    console.log("tts xato", r.status, why, t);
    const code = (t.match(/"(?:status|code)"\s*:\s*"([a-z_]+)"/) || [])[1] || "";
    return json({ error: r.status === 429 || /quota/.test(code) ? "Ovoz limiti tugadi" : "Ovozli javobda xato", code: r.status + (code ? " " + code : "") }, 502, cors);
  }
  const mp3 = await r.arrayBuffer();
  try { await caches.default.put(key, new Response(mp3, { headers: { "content-type": "audio/mpeg", "cache-control": "public, max-age=1209600" } })); } catch (e) {}
  return new Response(mp3, { status: 200, headers: { "content-type": "audio/mpeg", ...cors } });
}
