// كابشن عربي بتوقيت كل كلمة (محلياً عبر whisper.cpp — لا يُرسل شيء للإنترنت)
// الاستخدام: npm run captions -- <id>
import fs from "node:fs";
import path from "node:path";
import { downloadWhisperModel, transcribe, toCaptions } from "@remotion/install-whisper-cpp";
import { ROOT, WHISPER_DIR, WHISPER_VERSION, loadEpisode, run, toWav16k, wavSeconds } from "./lib.mjs";

const id = process.argv[2];
const ep = loadEpisode(id);
// النص النهائي يأتي من narration، وwhisper للتوقيت فقط: نموذج صغير سريع للإنجليزية، وكبير للعربية
const LANG = ep.lang ?? "ar";
const MODEL = LANG === "en" ? "base.en" : "large-v3-turbo";
await downloadWhisperModel({ folder: WHISPER_DIR, model: MODEL, printOutput: false });
const all = [];
let offsetSec = 0;

for (const [i, s] of ep.scenes.entries()) {
  let sceneSec = s.durationSec;
  if (s.audio) {
    const n = String(i + 1).padStart(2, "0");
    const wav = path.join(ROOT, "out", "tmp", id, `${n}.wav`);
    toWav16k(path.join(ROOT, "public", s.audio), wav);
    const audioSec = wavSeconds(wav);
    sceneSec = Math.max(sceneSec, audioSec + 0.8); // نفس منطق Root.tsx
    const out = await transcribe({
      inputPath: wav,
      whisperPath: WHISPER_DIR,
      whisperCppVersion: WHISPER_VERSION,
      model: MODEL,
      language: LANG,
      tokenLevelTimestamps: true,
    });
    const { captions } = toCaptions({ whisperCppOutput: out });
    for (const c of captions) {
      all.push({ ...c, startMs: c.startMs + offsetSec * 1000, endMs: c.endMs + offsetSec * 1000 });
    }
    console.log(`💬 المشهد ${i + 1}: ${captions.length} كلمة`);
  }
  offsetSec += Math.round(sceneSec * ep.fps) / ep.fps;
}

// ناتج whisper الخام (للتوقيت فقط) — النص النهائي يُؤخذ من narration عبر align-captions
fs.mkdirSync(path.join(ROOT, "public", "captions"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "public", "captions", `${id}.raw.json`), JSON.stringify(all, null, 1), "utf8");
run("node", ["scripts/align-captions.mjs", id]);
