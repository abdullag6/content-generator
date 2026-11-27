# مولد محتوى

مولد محتوى: قالب Remotion لفيديوهات تدريب السلامة في محطات الكهرباء.

## قاعدة إلزامية: لوحة الاستوديو في بداية كل محادثة

في **أول رد من كل محادثة** في هذا المشروع، وقبل أي سيناريو أو كود أو توليد:
1. اعرض لوحة الاستوديو: انسخ محتوى `plugin/skills/plant-safety-studio/references/studio-dashboard.html` إلى `mcp__visualize__show_widget` (اقرأ `mcp__visualize__read_me` أولاً)، واستبدل `{{TASK}}` بموضوع الطلب إن ذكره المستخدم، أو بنص فارغ.
2. **توقف وانتظر** الرد. يوصل بسطر واحد بعد عنوان "Project details"، فيه: `Type`، و`Look`، و`Main style`، و`Extra styles`، و`Quality`، و`Language`، و`Audio`، و`Duration sec`، و`Reference`، و`Topic`، و`Topic files` (ملفات مرفقة بالمحادثة)، و`Topic notes`. لا تختر عنه. اللوحة بالإنجليزي، أما ردودك فتبقى بالعربي.
   - **المقاس دائماً 16:9 للعرض على الداتا شو.** لا تستخدم 9:16 أو 1:1. الجودة: `High 1080p` = 1920×1080 بإعدادات `remotion.config.ts` (CRF 14)، و`Ultra 4K` = نفس التركيب مع `--scale=2`. إذا ما اختار جودة، استخدم High 1080p.
   - الخانات الفاضية تأخذ افتراضي النوع: **Training episode** = Flat 2D، Flat 2D + Near-miss، English، Kokoro narration، 120 ث. **Cinematic film** = Real 3D، Sound effects only، 20 ث. **Short clip** = 2.5D cinematic، Kinetic typography، Sound effects only، 30 ث. قل في ردك أي افتراضي طبّقته.
   - إذا ما فيه نوع ولا موضوع، اسأل عنهم قبل أي عمل.
   - **الملفات المرفوعة:** اقرأ كل ملف وصورة مرفقة قبل كتابة السيناريو. الإجراء المرفوع هو المصدر الحرفي للسيناريو، وصور المعدات والموقع مرجع للرسم. انسخ وثائق المحطة إلى `procedures/raw/` (مستثنى من git)، ولا ترفعها لأي خدمة.
3. نفّذ بالاختيار: الشكل `Flat 2D` = مشاهد `src/scenes`، و`2.5D cinematic` = نمط `src/cinematic/TransformerFire.tsx`، و`Real 3D` = `@remotion/three` مثل `TransformerFire3D.tsx` (رندر بـ `--gl=angle`).

تظهر اللوحة أيضاً قبل أي مشروع جديد داخل المحادثة. لا تظهر إذا كان الطلب سؤالاً أو إصلاحاً تقنياً لا يُنتج محتوى بصرياً جديداً، أو تعديلاً على عمل محدد مسبقاً. لا تستخدم Higgsfield أو Seedance أو أي مولّد فيديو بالذكاء الاصطناعي: كل الإنتاج محلي في هذا المشروع.

**حدّث اللوحة** إذا انضاف نمط أو شكل: مجموعات `look` و`main_style` و`extra_styles` في `studio-dashboard.html`. اللوحة نموذج elicit بالإنجليزي بلا `<script>`: لا تضف له سكربت. وحالة الأعمال الموجودة تُتابع في `docs/handoff.md`.

- **ابدأ من `docs/handoff.md`**: فيه الحالة الحالية، وقرارات المستخدم، وما هو معلّق.
- **الخط الكامل وقواعده:** `plugin/skills/plant-safety-studio/SKILL.md`. اقرأه قبل أي عمل على حلقة.
- السكلز: `plugin/skills/*`، والوكلاء: `plugin/agents/*` (`safety-auditor` و`visual-critic`).
- لا تضف أي معلومة سلامة غير موجودة في المصدر (الإجراء المرفوع أو المعيار). لا توجد بوابة اعتماد: بعد تدقيق `safety-auditor` يكمل الإنتاج حتى الرندر النهائي.
- وثائق المحطة الخام تُحفظ في `procedures/raw/`، وهو مستثنى من git ولا يُرفع لأي خدمة.
- خلفية المشروع والأدوات التي نوقشت: `docs/context.md`.
