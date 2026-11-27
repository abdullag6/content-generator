// تثبيت whisper.cpp (من GitHub: ggml-org/whisper.cpp) + نموذج يدعم العربي.
// الاستخدام: npm run setup:whisper  [اختياري: --model medium]
import fs from "node:fs";
import path from "node:path";
import { installWhisperCpp, downloadWhisperModel } from "@remotion/install-whisper-cpp";
import { WHISPER_DIR, WHISPER_VERSION } from "./lib.mjs";

const modelArg = process.argv.indexOf("--model");
const model = modelArg > -1 ? process.argv[modelArg + 1] : "large-v3-turbo";

// نسخة ويندوز تُفك في Release/ بينما Remotion يبحث في build/bin/
const fixLayout = () => {
  const rel = path.join(WHISPER_DIR, "Release");
  const bin = path.join(WHISPER_DIR, "build", "bin");
  if (fs.existsSync(rel) && !fs.existsSync(path.join(bin, "whisper-cli.exe"))) {
    fs.mkdirSync(bin, { recursive: true });
    for (const f of fs.readdirSync(rel)) fs.copyFileSync(path.join(rel, f), path.join(bin, f));
  }
};

fixLayout();
await installWhisperCpp({ to: WHISPER_DIR, version: WHISPER_VERSION, printOutput: true });
fixLayout();
await downloadWhisperModel({ folder: WHISPER_DIR, model, printOutput: true });
console.log(`\n✅ whisper.cpp ${WHISPER_VERSION} + نموذج ${model} جاهز في tools/whisper.cpp`);
