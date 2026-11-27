// مزامنة الشفاه: لكل مشهد له audio → Rhubarb Lip Sync → public/lipsync/<id>/<n>.json
// الاستخدام: npm run lipsync -- <id>
import fs from "node:fs";
import path from "node:path";
import { RHUBARB, ROOT, loadEpisode, run, saveEpisode, toWav16k } from "./lib.mjs";

const id = process.argv[2];
const ep = loadEpisode(id);
if (!fs.existsSync(RHUBARB)) throw new Error("Rhubarb غير مثبت في tools/rhubarb — راجع README");

ep.scenes.forEach((s, i) => {
  if (!s.audio) return;
  const n = String(i + 1).padStart(2, "0");
  const wav = path.join(ROOT, "out", "tmp", id, `${n}.wav`);
  const rel = `lipsync/${id}/${n}.json`;
  const outFile = path.join(ROOT, "public", rel);
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  toWav16k(path.join(ROOT, "public", s.audio), wav);
  // phonetic = يعمل مع العربية (لا يعتمد على قاموس إنجليزي)
  run(`"${RHUBARB}"`, ["-r", "phonetic", "-f", "json", "-q", "-o", `"${outFile}"`, `"${wav}"`]);
  s.lipsync = rel;
  console.log(`👄 المشهد ${i + 1} → public/${rel}`);
});
saveEpisode(ep);
