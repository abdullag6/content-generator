// يصحّح نص الكابشن: يأخذ التوقيت من whisper والنص من narration المعتمد.
// المدخل: public/captions/<id>.raw.json (ناتج whisper)  → المخرج: public/captions/<id>.json
// الاستخدام: node scripts/align-captions.mjs <id>
import fs from "node:fs";
import path from "node:path";
import { ROOT, loadEpisode, saveEpisode, toWav16k, wavSeconds } from "./lib.mjs";

const id = process.argv[2];
const ep = loadEpisode(id);
const raw = JSON.parse(fs.readFileSync(path.join(ROOT, "public", "captions", `${id}.raw.json`), "utf8"));

// حدود كل مشهد بالمللي ثانية (نفس منطق Root.tsx)
const bounds = [];
let off = 0;
for (const [i, s] of ep.scenes.entries()) {
  let sec = s.durationSec;
  if (s.audio) {
    const wav = path.join(ROOT, "out", "tmp", id, `${String(i + 1).padStart(2, "0")}.wav`);
    if (!fs.existsSync(wav)) toWav16k(path.join(ROOT, "public", s.audio), wav);
    sec = Math.max(sec, wavSeconds(wav) + 0.8);
  }
  const dur = Math.round(sec * ep.fps) / ep.fps;
  bounds.push([off * 1000, (off + dur) * 1000]);
  off += dur;
}

const out = [];
ep.scenes.forEach((s, i) => {
  if (!s.narration || !s.audio) return;
  const [a, b] = bounds[i];
  const tokens = raw.filter((t) => t.startMs >= a && t.startMs < b && t.text.trim());
  if (!tokens.length) return;
  // تجميع التوكنات في كلمات (التوكن الذي يبدأ بمسافة = كلمة جديدة)
  const words = [];
  for (const t of tokens) {
    if (!words.length || t.text.startsWith(" ")) words.push({ startMs: t.startMs, endMs: t.endMs });
    else words[words.length - 1].endMs = t.endMs;
  }
  const target = s.narration.split(/\s+/).filter(Boolean);
  const start = words[0].startMs;
  const end = words[words.length - 1].endMs;
  target.forEach((w, k) => {
    let st, en;
    if (words.length === target.length) {
      ({ startMs: st, endMs: en } = words[k]);
    } else {
      // توزيع نسبي حسب طول الكلمات على مدة الكلام
      const total = target.reduce((x, y) => x + y.length, 0);
      const before = target.slice(0, k).reduce((x, y) => x + y.length, 0);
      st = start + ((end - start) * before) / total;
      en = start + ((end - start) * (before + w.length)) / total;
    }
    out.push({ text: (k === 0 ? "" : " ") + w, startMs: Math.round(st), endMs: Math.round(en), timestampMs: Math.round((st + en) / 2), confidence: 1 });
  });
});

const rel = `captions/${id}.json`;
fs.writeFileSync(path.join(ROOT, "public", rel), JSON.stringify(out, null, 1), "utf8");
ep.captions = rel;
saveEpisode(ep);
console.log(`✅ ${out.length} كلمة من النص المعتمد ← public/${rel}`);
