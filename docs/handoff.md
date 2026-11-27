# تسليم المشروع: مولد محتوى

> افتح Claude Code في مجلد المشروع، ثم اكتب: **«اقرأ docs/handoff.md وكمّل»**.
> آخر تحديث: 2026-11-27

## الفكرة
بلجن وسكلز لـ Claude Code يحوّل معلومات السلامة في محطات توليد الكهرباء إلى فيديو إنيميشن تدريبي احترافي بأسلوب **Flat 2D**، للمحاضرات.
راجع شروط ترخيص Remotion قبل أي استخدام تجاري.

## قرارات المستخدم (لا تُعاد مناقشتها)
| القرار | القيمة |
|---|---|
| المحرك | Remotion 4.0.529 (React/TypeScript) |
| **لغة الحلقات الجديدة** | **الإنجليزية** (`"lang": "en"`). العربية مدعومة أيضاً |
| معيار أصناف الحريق والطفايات | **NFPA** (أمريكي) |
| مصدر المحتوى | وثائق NFPA المتاحة للاطلاع المجاني (NFPA 10، و70E، و850...). يُشرح المحتوى بأسلوب خاص ولا يُنسخ حرفياً |
| أداة الصوت | **Kokoro** (GitHub `thewh1teagle/kokoro-onnx`)، محلية ومجانية، بديلاً عن ElevenLabs |
| علامة «مسودة» | ملغاة للمسودات الداخلية (`"watermark": false`) |
| أسلوب الرد | مختصر ومباشر، بالعربي. وأعلى جودة تصدير |

## الحالة الحالية
| الحلقة | الملف | الحالة |
|---|---|---|
| حريق محوّل زيت (عربي) | `episodes/transformer-oil-fire.json` | مثال تجريبي أول، بدون صوت، وعليه علامة مسودة |
| أنواع الطفايات (عربي) | `episodes/fire-extinguisher-types.json` | مكتملة: صوت ElevenLabs (موفق)، وكابشن، وشفاه ← `out/fire-extinguisher-types.mp4` |
| **Fire Extinguisher Types (EN)** | `episodes/fire-extinguisher-types-en.json` | **مكتملة:** صوت Kokoro `am_michael`، وكابشن، وشفاه، 2:26 ← `out/fire-extinguisher-types-en.mp4`، ونسخة بالحركة المستمرة `out/fire-extinguisher-types-en-motion.mp4` |
| **فيلم حريق محوّل (سينمائي، بلا نص)** | `src/cinematic/TransformerFire.tsx` (2.5D) و`TransformerFire3D.tsx` (3D) | **مكتمل:** 20 ث، 9:16، 24 fps، 5 لقطات، صوت محلي (`scripts/sfx_transformer_fire.py`) ← `out/transformer-fire-cinematic.mp4` و`out/transformer-fire-3d.mp4`. الـ 3D يحتاج `--gl=angle` في الرندر على ويندوز. السماء من Poly Haven (CC0) في `public/hdri/` |
| **Arc Flash & LOTO (EN)** | `episodes/arc-flash-loto-en.json` | **سيناريو + مشاهد جاهزة.** 18 مشهد (~2:42) تستخدم الأنماط الثمانية كلها. دققها `safety-auditor` مقابل NFPA 70E-2024 وطُبّقت كل تعديلاته. التالي: tts ← lipsync ← captions ← render |

**معلّق:**
- المستخدم يختار صوت Kokoro النهائي. العينات في `out/voice-samples/`: `am_michael` (الحالي)، `af_heart`، `bm_george`، `am_fenrir`. لتغيير الصوت:

```
npm run tts -- fire-extinguisher-types-en --voice <v>
```

  ثم أعد الشفاه والكابشن والرندر. إذا اختار صوتاً أنثوياً، اقترح إيقاف حركة فم العامل.
- لا يوجد أي git commit بعد (المستودع مُهيأ فقط).
- بداية كل محادثة: لوحة الاستوديو `plugin/skills/plant-safety-studio/references/studio-dashboard.html` (تكملة عمل أو مشروع جديد: النوع، الشكل 2D/2.5D/3D، الأنماط، المقاس، اللغة، الصوت، المدة، المرجع). القاعدة في `CLAUDE.md`. الأنماط الثمانية كلها صار لها مشاهد (`src/scenes/styles.tsx`)، ومعدات كهربائية في `src/assets/Electrical.tsx`.

## الأدوات المثبتة (كلها في `tools/`، ومستثناة من git)
- **Kokoro TTS:** `tools/kokoro` (بيئة Python مستقلة + النموذج 325 ميجا + ملف الأصوات). الإنجليزية فقط.
- **Rhubarb Lip Sync 1.14.0:** `tools/rhubarb`.
- **whisper.cpp 1.7.6:** `tools/whisper.cpp`، ومعه نموذجا `base.en` (سريع) و`large-v3-turbo` (عربي، بطيء جداً على المعالج: حوالي 15 دقيقة للحلقة).
- **26 علامة ISO 7010:** `public/signs`.
- **الخطوط:** Cairo للعربي، وInter للإنجليزي.

## خط العمل لحلقة جديدة
```
1. اكتب episodes/<id>.json         (lang: "en", watermark: false, procedure.ref: "NFPA ...")
2. سجّلها في src/Root.tsx          (import + مصفوفة EPISODES)
3. npm run validate -- <id>
4. npm run tts -- <id>             (Kokoro)
5. npm run lipsync -- <id>
6. npm run captions -- <id>        (التوقيت من whisper، والنص من narration)
7. لقطات للمراجعة: npx remotion still src/index.ts <id> out/stills/x.png --frame=N
8. npx remotion render src/index.ts <id> out/<id>.mp4
```

## البنية
- `src/scenes/`: 10 أنواع مشاهد: `title`، `hazard`، `step`، `wrongRight`، `ppe`، `quiz`، `summary`، `fireClasses`، `extinguisher`، `matrix`.
- `src/assets/`: العامل (`Worker.tsx`، 11 حركة)، والمعدات (محوّل، حاوية، حريق، دخان، رش، إنذار، لوحة عزل)، والطفايات ورموز NFPA.
- `src/i18n.ts`: نصوص الواجهة بالعربي والإنجليزي، والاتجاه، والخط.
- `scripts/`: الفحص، والرندر، و`kokoro_tts.py`، والشفاه، والكابشن، و`align-captions.mjs`.
- `plugin/`: بلجن Claude Code: 5 سكلز ووكيلان (`safety-auditor` و`visual-critic`). مربوط بـ `.claude/skills` و`.claude/agents`.
- `docs/context.md`: السياق الأصلي والأدوات التي نوقشت.

## ملاحظات تقنية مهمة
- مدة المشهد تساوي الأكبر بين `durationSec` وطول الصوت + 0.8 ثانية، وتُحسب تلقائياً في `Root.tsx`.
- الكابشن يُعرض لكل مشهد منفصلاً (`Episode.tsx`).
- `Stage.tsx`: نقطة توجيه الرش لكل معدة في `TARGET`.
- أي حركة جديدة تُضاف في 3 أماكن: `POSES` في `Worker.tsx`، ونوع `WorkerAction` في `types.ts`، و`ACTIONS` في `validate-episode.mjs`.
- **قاعدة: لا شيء ثابت.** طبقة الحركة المستمرة في `src/components/motion.tsx` (`wave`، `Float`، `Pulse`، `CameraDrift`، `AmbientBackdrop`). العامل فيه حركة خمول دائمة (تنفّس، نقل وزن، تأرجح ذراعين، إيماءة رأس مع الكلام، رمش غير منتظم)، والخلفية فيها غيوم وبخار مداخن وخط نقل يتأرجح وضوء طيران. أي مشهد جديد: لُف الـ SVG بـ `CameraDrift`، وضع `AmbientBackdrop` في المشاهد ذات الخلفية الورقية. الحركة المستمرة خفيفة دائماً (بضع بكسلات/درجات)، وتقل في وضعيات الإمساك بالطفاية حتى تبقى الفوهة على نقطة الرش.
- Kokoro يقرأ «PASS» كلمةً عادية. الحروف A وB وC تُنطق جيداً بالإنجليزي.
