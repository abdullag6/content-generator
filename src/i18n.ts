import { createContext, useContext } from "react";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { FONT as FONT_AR } from "./theme";
import type { ExtinguisherKind } from "./types";

const { fontFamily: FONT_EN } = loadInter("normal", { weights: ["400", "700", "900"], subsets: ["latin"] });

export type Lang = "ar" | "en";

const STR = {
  ar: {
    badge: "تدريب السلامة",
    step: (i: number) => `الخطوة ${i}`,
    of: (n: number) => `من ${n}`,
    critical: "⚠ حرجة",
    right: "التصرف الصحيح",
    wrong: "الخطأ الشائع",
    quiz: "اختبر نفسك",
    letters: ["أ", "ب", "ج", "د"],
    suits: "يصلح لـ",
    notFor: "لا يصلح لـ",
    extinguisher: (k: string) => `طفاية ${k}`,
    legendYes: "✓ يصلح",
    legendLimited: "~ محدود الفعالية",
    legendNo: "✗ لا يصلح",
    procedure: "إجراء",
    revision: "مراجعة",
    approved: "اعتُمد",
    draft: "مسودة",
    kinds: {
      water: "ماء",
      foam: "رغوة",
      co2: "CO₂",
      abc: "بودرة ABC",
      bc: "بودرة BC",
      d: "بودرة D",
      k: "كيميائي رطب",
    } as Record<ExtinguisherKind, string>,
  },
  en: {
    badge: "SAFETY TRAINING",
    step: (i: number) => `Step ${i}`,
    of: (n: number) => `of ${n}`,
    critical: "⚠ Critical",
    right: "The right way",
    wrong: "Common mistake",
    quiz: "Test yourself",
    letters: ["A", "B", "C", "D"],
    suits: "Use on",
    notFor: "Never on",
    extinguisher: (k: string) => `${k} extinguisher`,
    legendYes: "✓ Suitable",
    legendLimited: "~ Limited",
    legendNo: "✗ Not suitable",
    procedure: "Ref",
    revision: "Rev",
    approved: "Approved",
    draft: "DRAFT",
    kinds: {
      water: "Water",
      foam: "Foam",
      co2: "CO₂",
      abc: "ABC Powder",
      bc: "BC Powder",
      d: "Class D",
      k: "Wet Chemical",
    } as Record<ExtinguisherKind, string>,
  },
};

export const LangContext = createContext<Lang>("ar");

export const langStyle = (lang: Lang) => ({
  direction: (lang === "ar" ? "rtl" : "ltr") as "rtl" | "ltr",
  fontFamily: lang === "ar" ? FONT_AR : FONT_EN,
});

export const useT = () => {
  const lang = useContext(LangContext);
  return { lang, s: STR[lang], ...langStyle(lang) };
};
