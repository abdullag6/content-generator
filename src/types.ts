// بنية حلقة التدريب (السيناريو). المرجع الكامل: schema/episode.schema.json

export type SignCode = string; // رمز ISO 7010 مثل "F001" — الملف في public/signs/<code>.svg

export type WorkerAction =
  | "idle"
  | "point"
  | "phone"
  | "pressAlarm"
  | "spray"
  | "run"
  | "stop"
  | "isolate"
  | "water"
  /** يمسك الطفاية دون رش (اسحب/وجّه) */
  | "holdExt"
  /** يرش مع تحريك يمين-يسار (حرّك) */
  | "sweep"
  /** يضع القفل والبطاقة على مقبض الفصل */
  | "lockout"
  /** يفحص غياب الجهد بجهاز الفحص */
  | "test"
  /** يمد يده داخل اللوحة (خطأ: بدون فحص) */
  | "reach";

export type Equipment = "transformer" | "bin" | "switchgear" | "none";

/** أصناف الحريق حسب NFPA 10 */
export type FireClass = "A" | "B" | "C" | "D" | "K";
export type ExtinguisherKind = "water" | "foam" | "co2" | "abc" | "bc" | "d" | "k";

type SceneBase = {
  durationSec: number;
  /** نص التعليق الصوتي لهذا المشهد (يُنقل حرفياً من الإجراء المعتمد) */
  narration?: string;
  /** ملف صوت المشهد داخل public/ مثل "vo/transformer-oil-fire/03.mp3" */
  audio?: string;
  /** ملف مزامنة شفاه Rhubarb (JSON) داخل public/ */
  lipsync?: string;
};

export type TitleScene = SceneBase & { type: "title"; title: string; subtitle?: string };

export type HazardScene = SceneBase & {
  type: "hazard";
  equipment: Equipment;
  fire: boolean;
  headline: string;
  points: string[];
  signs?: SignCode[];
};

export type StepScene = SceneBase & {
  type: "step";
  index: number;
  total: number;
  text: string;
  detail?: string;
  action: WorkerAction;
  equipment?: Equipment;
  fire?: boolean;
  signs?: SignCode[];
  /** خطوة حرجة تُبرز بإطار أحمر */
  critical?: boolean;
};

export type WrongRightScene = SceneBase & {
  type: "wrongRight";
  equipment?: Equipment;
  wrong: { text: string; action: WorkerAction; sign?: SignCode };
  right: { text: string; action: WorkerAction; sign?: SignCode };
};

export type PPEScene = SceneBase & {
  type: "ppe";
  headline: string;
  items: { sign: SignCode; label: string }[];
};

export type QuizScene = SceneBase & {
  type: "quiz";
  question: string;
  options: string[];
  /** رقم الإجابة الصحيحة (يبدأ من 0) */
  answer: number;
};

export type SummaryScene = SceneBase & { type: "summary"; headline: string; points: string[] };

/** شبكة أصناف الحريق */
export type FireClassesScene = SceneBase & {
  type: "fireClasses";
  headline: string;
  classes: { cls: FireClass; name: string; examples: string }[];
};

/** بطاقة طفاية واحدة: يصلح لـ / لا يصلح لـ */
export type ExtinguisherScene = SceneBase & {
  type: "extinguisher";
  kind: ExtinguisherKind;
  name: string;
  suits: FireClass[];
  notFor: FireClass[];
  note?: string;
  /** warning = ملاحظة تحذيرية حمراء */
  noteLevel?: "info" | "warning";
};

export type MatrixCell = "yes" | "no" | "limited";

/** جدول مقارنة الطفايات × الأصناف */
export type MatrixScene = SceneBase & {
  type: "matrix";
  headline: string;
  rows: { kind: ExtinguisherKind; cells: Partial<Record<FireClass, MatrixCell>> }[];
};

// ───── أنماط الإنيميشن الإضافية ─────

/** Character-driven: شخصية معبّرة قريبة مع فقاعة كلام */
export type CharacterScene = SceneBase & { type: "character"; headline: string; lines: string[] };

/** Cutaway / X-ray: فتح المعدة لرؤية ما بداخلها */
export type CutawayScene = SceneBase & { type: "cutaway"; headline: string; points: string[] };

/** Infographic: حدود الاقتراب حول جزء مكهرب */
export type BoundariesScene = SceneBase & {
  type: "boundaries";
  headline: string;
  rings: { kind: "restricted" | "limited" | "arcflash"; label: string; note: string }[];
  footnote?: string;
};

/** Kinetic typography: كلمات تتحرك مع الصوت */
export type KineticScene = SceneBase & { type: "kinetic"; lines: string[]; accentIndex?: number };

/** Isometric 2.5D: خريطة مسار بمحطات مرقمة */
export type IsoMapScene = SceneBase & { type: "isoMap"; headline: string; stops: string[] };

/** POV / Hazard hunt: ابحث عن الخطر ثم يُكشف */
export type HazardSpot = "door" | "lock" | "tool" | "label";
export type HazardHuntScene = SceneBase & {
  type: "hazardHunt";
  headline: string;
  hazards: { spot: HazardSpot; text: string }[];
};

export type Scene =
  | CharacterScene
  | CutawayScene
  | BoundariesScene
  | KineticScene
  | IsoMapScene
  | HazardHuntScene
  | FireClassesScene
  | ExtinguisherScene
  | MatrixScene
  | TitleScene
  | HazardScene
  | StepScene
  | WrongRightScene
  | PPEScene
  | QuizScene
  | SummaryScene;

export type Episode = {
  id: string;
  title: string;
  procedure: {
    /** المرجع: رقم الإجراء أو المعيار (مثل NFPA 10) */
    ref: string;
    revision: string;
    /** حقل قديم اختياري، لا يمنع الرندر */
    approved?: boolean;
    approvedBy?: string | null;
    approvedDate?: string | null;
  };
  fps: number;
  /** لغة الحلقة: ar (عربي، من اليمين) أو en (إنجليزي، من اليسار). الافتراضي ar */
  lang?: "ar" | "en";
  /** true = إظهار علامة «مسودة». الافتراضي: لا تظهر */
  watermark?: boolean;
  /** ملف الكابشن داخل public/ — يكتبه scripts/captions.mjs */
  captions?: string | null;
  scenes: Scene[];
};
