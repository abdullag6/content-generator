# تثبيت مولد المحتوى

قالب Remotion لفيديوهات تدريب السلامة، مع بلجن Claude Code (سكلز ووكلاء).

## 1. المتطلبات
- **Node.js 20 أو أحدث:** https://nodejs.org
- **Claude Code:** https://claude.com/claude-code
- ويندوز 10 أو 11 (الأوامر هنا لـ PowerShell)

## 2. فك الضغط والتثبيت
فك الملف في مجلد، مثلاً `C:\content-generator`، ثم افتح PowerShell داخله:

```powershell
npm install
```

## 3. تثبيت البلجن في Claude Code

```powershell
claude plugin marketplace add .
```
```powershell
claude plugin install content-generator@content-generator
```

بعدها افتح Claude Code داخل المجلد. أول رد يعرض لوحة البداية (Project details) لاختيار نوع المشروع.

## 4. المعاينة والرندر

```powershell
npm run dev
```
```powershell
npm run render -- fire-extinguisher-types-en
```

- إضافة `--4k` تعطي نسخة 3840×2160.
- الأفلام ثلاثية الأبعاد تحتاج `--gl=angle` على ويندوز، مثلاً:

```powershell
npx remotion render src/index.ts transformer-fire-3d out/transformer-fire-3d.mp4 --gl=angle
```

## 5. أدوات اختيارية (الصوت والشفاه والكابشن)
هذه الأدوات غير مرفقة لكبر حجمها، وتُثبت داخل مجلد `tools/`:

| الأداة | الاستخدام | التثبيت |
|---|---|---|
| **Kokoro TTS** | التعليق الصوتي (إنجليزي) | Python 3.12، ثم `python -m venv tools\kokoro\.venv` و`tools\kokoro\.venv\Scripts\pip install kokoro-onnx soundfile`، وضع `kokoro-v1.0.onnx` و`voices-v1.0.bin` (من مستودع thewh1teagle/kokoro-onnx على GitHub) في `tools\kokoro\` |
| **Rhubarb Lip Sync 1.14** | مزامنة الشفاه | من مستودع DanielSWolf/rhubarb-lip-sync على GitHub، وفك نسخة ويندوز في `tools\rhubarb\` |
| **whisper.cpp** | توقيت الكابشن | `npm run setup:whisper` |

بعدها:

```powershell
npm run tts -- <episode-id>
```
```powershell
npm run lipsync -- <episode-id>
```
```powershell
npm run captions -- <episode-id>
```

## ملاحظات
- كل الإنتاج محلي، ولا يحتاج أي خدمة توليد فيديو خارجية.
- المقاس 16:9 للعرض على الداتا شو.
- الحلقات الموجودة في `episodes/` أمثلة جاهزة، وملفات الصوت والشفاه الخاصة بها مرفقة في `public/`.
