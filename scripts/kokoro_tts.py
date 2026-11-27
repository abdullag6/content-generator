"""
تعليق صوتي محلي مجاني بـ Kokoro (GitHub: thewh1teagle/kokoro-onnx — رخصة MIT/Apache).
لا يُرسل أي نص للإنترنت.

الاستخدام (عبر npm):  npm run tts -- <episode-id> [--voice am_michael] [--speed 0.95] [--only 3,5]
أصوات إنجليزية جيدة: af_heart (أنثى، الأفضل جودة)، af_bella، am_michael (ذكر)، am_fenrir، bm_george (بريطاني).
ملاحظة: Kokoro لا يدعم العربية — للحلقات العربية استخدم ElevenLabs أو تسجيلاً بشرياً.
"""
import argparse
import json
import os
import sys

import soundfile as sf
from kokoro_onnx import Kokoro

ROOT = os.getcwd()
KDIR = os.path.join(ROOT, "tools", "kokoro")

ap = argparse.ArgumentParser()
ap.add_argument("episode")
ap.add_argument("--voice", default="am_michael")
ap.add_argument("--speed", type=float, default=0.95)
ap.add_argument("--only", default="", help="أرقام مشاهد مفصولة بفواصل، مثل 3,5")
a = ap.parse_args()

ep_path = os.path.join(ROOT, "episodes", f"{a.episode}.json")
with open(ep_path, encoding="utf-8") as f:
    ep = json.load(f)

lang = ep.get("lang", "ar")
if lang != "en":
    sys.exit("Kokoro يدعم الإنجليزية فقط هنا. الحلقة لغتها: " + lang)

only = {int(x) for x in a.only.split(",") if x.strip()}
k = Kokoro(os.path.join(KDIR, "kokoro-v1.0.onnx"), os.path.join(KDIR, "voices-v1.0.bin"))
out_dir = os.path.join(ROOT, "public", "vo", ep["id"])
os.makedirs(out_dir, exist_ok=True)

for i, s in enumerate(ep["scenes"], start=1):
    if only and i not in only:
        continue
    text = s.get("narration")
    if not text:
        continue
    samples, sr = k.create(text, voice=a.voice, speed=a.speed, lang="en-us")
    name = f"{i:02d}.wav"
    sf.write(os.path.join(out_dir, name), samples, sr)
    s["audio"] = f"vo/{ep['id']}/{name}"
    print(f"🔊 {i:02d}  {len(samples) / sr:5.1f}s  {text[:60]}")

ep["voice"] = {"engine": "kokoro-v1.0", "voice": a.voice, "speed": a.speed}
with open(ep_path, "w", encoding="utf-8") as f:
    json.dump(ep, f, ensure_ascii=False, indent=2)
    f.write("\n")
print("✅ done")
