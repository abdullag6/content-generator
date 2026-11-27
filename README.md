# مولد محتوى

فيديوهات تدريب سلامة لمحطات الكهرباء: **إجراء أو معيار ← سيناريو JSON ← تدقيق ← فيديو.**

## التشغيل السريع

```powershell
npm run dev                                          # معاينة حية (Remotion Studio)
npm run validate -- transformer-oil-fire             # فحص السيناريو
npm run render -- transformer-oil-fire --4k          # نسخة 4K
npm run lipsync -- transformer-oil-fire              # مزامنة شفاه (Rhubarb، محلي)
npm run captions -- transformer-oil-fire             # كابشن عربي (whisper.cpp، محلي)
```

## الأدوات المثبتة

| الأداة | المصدر | المكان | الاستخدام |
|---|---|---|---|
| Remotion 4.0.529 | npm | `node_modules` | المحرك والرندر (مجاني للأفراد) |
| Rhubarb Lip Sync 1.14.0 | GitHub `DanielSWolf/rhubarb-lip-sync` | `tools/rhubarb` | أشكال الفم من الصوت |
| Kokoro TTS v1.0 (kokoro-onnx) | GitHub `thewh1teagle/kokoro-onnx` | `tools/kokoro` | تعليق صوتي إنجليزي محلي ومجاني (`npm run tts -- <id>`) |
| whisper.cpp 1.7.6 + large-v3-turbo | GitHub `ggml-org/whisper.cpp` | `tools/whisper.cpp` | كابشن عربي بتوقيت الكلمة |
| علامات ISO 7010 (26 علامة) | Wikimedia Commons | `public/signs` | إشارات السلامة الرسمية |
| خط Cairo | Google Fonts | يُحمّل تلقائياً | نص عربي |

`tools/` مستثنى من git. لإعادة تثبيت whisper: `npm run setup:whisper`.

## البنية

```
episodes/        سيناريو كل حلقة (JSON)
src/assets/      العامل (أجزاء منفصلة + وضعيات) والمعدات والحريق والدخان
src/components/  المسرح وعناصر الواجهة (علامات، خطوات، ختم الإجراء، علامة المسودة)
src/scenes/      أنواع المشاهد السبعة
scripts/         فحص، رندر، شفاه، كابشن
plugin/          بلجن Claude Code (سكلز + وكلاء)
```

## تثبيت البلجن في Claude Code

داخل هذا المشروع تعمل السكلز والوكلاء مباشرة، لأن `.claude/skills` و`.claude/agents` روابط (junction) تشير إلى `plugin/`.
لاستخدام البلجن في مشاريع أخرى (يحتاج Claude Code CLI):

```powershell
claude plugin marketplace add .
```
```powershell
claude plugin install content-generator@content-generator
```

## ⚠️ الحلقة الموجودة مثال تجريبي
`transformer-oil-fire.json` مثال لاختبار القالب، وخطواته عامة وليست من إجراء معتمد. استبدل نصه بإجراء محطتك عبر سكل `procedure-to-script`.
