# أنواع المشاهد (episodes/<id>.json)

كل مشهد يحتوي على: `type`، و`durationSec`، و`narration` (نص التعليق الصوتي حرفياً من الإجراء)، و`audio` و`lipsync` اختياريان (تكتبهما السكربتات).
إذا كان الصوت أطول من `durationSec` يطول المشهد تلقائياً.

| النوع | الغرض | الحقول |
|---|---|---|
| `title` | افتتاحية | `title`، `subtitle` |
| `hazard` | لماذا هو خطير | `equipment`، `fire`، `headline`، `points[]`، `signs[]` |
| `step` | خطوة إجراء واحدة | `index`، `total`، `text` (≤7 كلمات)، `detail`، `action`، `critical`، `signs[]`، `fire`، `equipment` |
| `wrongRight` | الخطأ الشائع مقابل الصحيح | `wrong{text,action,sign}`، `right{text,action,sign}` |
| `ppe` | معدات الحماية | `headline`، `items[{sign,label}]` (4 عناصر للشبكة) |
| `quiz` | اختبار سريع | `question`، `options[]` (حتى 4)، `answer` (يبدأ من 0) |
| `summary` | تذكّر | `headline`، `points[]` |
| `fireClasses` | أصناف الحريق (NFPA) | `headline`، `classes[{cls,name,examples}]` |
| `extinguisher` | بطاقة طفاية | `kind` (water/foam/co2/abc/bc/d/k)، `name`، `suits[]`، `notFor[]`، `note`، `noteLevel` (info/warning) |
| `matrix` | جدول طفاية × صنف | `headline`، `rows[{kind, cells{A..K: yes/no/limited}}]`. يتحقق الفاحص من اتساقه مع بطاقات `extinguisher` |

| `character` | شخصية معبّرة + فقاعة كلام (Character-driven) | `headline`، `lines[]` |
| `cutaway` | كشف داخل المعدة بالأشعة (Cutaway / X-ray) | `headline`، `points[]` |
| `boundaries` | حدود الاقتراب (Infographic) | `headline`، `rings[{kind: restricted/limited/arcflash, label, note}]`، `footnote` |
| `kinetic` | نص متحرك (Kinetic typography) | `lines[]`، `accentIndex` |
| `isoMap` | خريطة خطوات أيزومترية (Isometric 2.5D) | `headline`، `stops[]` (2 إلى 8) |
| `hazardHunt` | ابحث عن الخطر من منظور العين (POV) | `headline`، `hazards[{spot: door/lock/tool/label, text}]` (حتى 4) |

`wrongRight` يقبل `equipment` اختيارياً (مثل `switchgear`) لقصص Near-miss.
`step` على `switchgear`: حالة اللوحة تتبع `index` في إجراء العزل (NFPA 70E 120.6): 2 مقبض OFF، 4 مكثف يفرغ، 5 قفل وبطاقة، 6 الباب مفتوح، 7 وصلات تأريض.

المعدات (`equipment`): `transformer`، و`bin` (حاوية لحريق صنف A)، و`switchgear` (لوحة مفاتيح)، و`none`.
حركات الكهرباء: `lockout` (يضع القفل)، و`test` (يفحص غياب الجهد)، و`reach` (يمد يده بدون فحص: للخطأ فقط، يولّد Arc flash).
حركات الطفاية: `holdExt` للسحب والتوجيه، و`spray` للضغط، و`sweep` للرش مع التحريك يميناً ويساراً.
رموز الأصناف حسب NFPA 10: A مثلث أخضر، B مربع أحمر، C دائرة زرقاء، D نجمة صفراء، K سداسي أسود (`src/assets/Extinguishers.tsx`).

## ترتيب الحلقة المقترح
`title` ← `hazard` ← `step` × N ← `wrongRight` ← `ppe` ← `quiz` ← `summary`  (من 60 إلى 120 ثانية)

## قواعد الكتابة
- مشهد واحد = فكرة واحدة.
- نص الشاشة قصير، والتفاصيل تُقال في `narration`.
- الخطوات التي تمنع إصابة أو وفاة تُعلَّم بـ `critical: true`.
- `wrongRight` يُبنى على خطأ حقيقي متكرر في المحطة إذا ذكره المستخدم.
- `procedure.ref` و`revision` يُنقلان من رأس وثيقة الإجراء.
