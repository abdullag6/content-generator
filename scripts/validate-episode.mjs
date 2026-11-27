// فحص سيناريو حلقة قبل الرندر: البنية، العلامات، والملفات.
// الاستخدام: npm run validate -- transformer-oil-fire
import fs from "node:fs";
import path from "node:path";
import { ROOT, loadEpisode } from "./lib.mjs";

const id = process.argv[2];
if (!id) {
  console.error("اكتب رقم الحلقة: npm run validate -- <episode-id>");
  process.exit(1);
}
const ep = loadEpisode(id);
const errors = [];
const warns = [];

const TYPES = ["title", "hazard", "step", "wrongRight", "ppe", "quiz", "summary", "fireClasses", "extinguisher", "matrix", "character", "cutaway", "boundaries", "kinetic", "isoMap", "hazardHunt"];
const ACTIONS = ["idle", "point", "phone", "pressAlarm", "spray", "run", "stop", "isolate", "water", "holdExt", "sweep", "lockout", "test", "reach"];
const KINDS = ["water", "foam", "co2", "abc", "bc", "d", "k"];
const FCLASSES = ["A", "B", "C", "D", "K"];
const signExists = (c) => fs.existsSync(path.join(ROOT, "public", "signs", `${c}.svg`));
const pubExists = (f) => fs.existsSync(path.join(ROOT, "public", f));

if (!/^[a-z0-9-]+$/.test(ep.id)) errors.push("id يجب أن يكون بأحرف إنجليزية صغيرة وأرقام وشرطات فقط");
if (!ep.procedure?.ref) errors.push("procedure.ref مطلوب (المرجع، مثل NFPA 10)");

const signsUsed = new Set();
ep.scenes.forEach((s, i) => {
  const at = `المشهد ${i + 1} (${s.type})`;
  if (!TYPES.includes(s.type)) errors.push(`${at}: نوع غير معروف`);
  if (!(s.durationSec > 0)) errors.push(`${at}: durationSec مطلوب`);
  if (!s.narration) warns.push(`${at}: لا يوجد نص تعليق صوتي (narration)`);
  if (s.audio && !pubExists(s.audio)) errors.push(`${at}: ملف الصوت غير موجود public/${s.audio}`);
  if (s.lipsync && !pubExists(s.lipsync)) errors.push(`${at}: ملف الشفاه غير موجود public/${s.lipsync}`);
  if (s.action && !ACTIONS.includes(s.action)) errors.push(`${at}: action غير معروف "${s.action}"`);
  (s.signs ?? []).forEach((c) => signsUsed.add(c));
  (s.items ?? []).forEach((it) => signsUsed.add(it.sign));
  if (s.wrong?.sign) signsUsed.add(s.wrong.sign);
  if (s.right?.sign) signsUsed.add(s.right.sign);
  if (s.type === "quiz" && !(s.answer >= 0 && s.answer < s.options.length)) errors.push(`${at}: answer خارج الخيارات`);
  if (s.type === "step" && s.text && s.text.split(/\s+/).length > 9)
    warns.push(`${at}: نص الخطوة طويل (${s.text.split(/\s+/).length} كلمات) — الأفضل 7 كلمات أو أقل`);
  if (s.type === "wrongRight" && s.wrong?.action === s.right?.action) warns.push(`${at}: الخطأ والصحيح بنفس الحركة`);
  if (s.type === "isoMap" && !(s.stops?.length >= 2 && s.stops.length <= 8)) errors.push(`${at}: stops بين 2 و8`);
  if (s.type === "hazardHunt") {
    if (!(s.hazards?.length >= 1 && s.hazards.length <= 4)) errors.push(`${at}: hazards بين 1 و4`);
    (s.hazards ?? []).forEach((h) => !["door", "lock", "tool", "label"].includes(h.spot) && errors.push(`${at}: spot غير معروف "${h.spot}"`));
  }
  if (s.wrong?.action && !ACTIONS.includes(s.wrong.action)) errors.push(`${at}: action غير معروف "${s.wrong.action}"`);
  if (s.right?.action && !ACTIONS.includes(s.right.action)) errors.push(`${at}: action غير معروف "${s.right.action}"`);
  if (s.type === "extinguisher") {
    if (!KINDS.includes(s.kind)) errors.push(`${at}: kind غير معروف "${s.kind}"`);
    [...(s.suits ?? []), ...(s.notFor ?? [])].forEach((c) => !FCLASSES.includes(c) && errors.push(`${at}: صنف غير معروف "${c}"`));
    const both = (s.suits ?? []).filter((c) => (s.notFor ?? []).includes(c));
    if (both.length) errors.push(`${at}: الصنف ${both.join(",")} في «يصلح» و«لا يصلح» معاً`);
  }
  if (s.type === "matrix") {
    (s.rows ?? []).forEach((r) => !KINDS.includes(r.kind) && errors.push(`${at}: kind غير معروف "${r.kind}"`));
    // اتساق الجدول مع بطاقات الطفايات في نفس الحلقة
    ep.scenes
      .filter((x) => x.type === "extinguisher")
      .forEach((x) => {
        const row = s.rows.find((r) => r.kind === x.kind);
        if (!row) return;
        x.suits.forEach((c) => row.cells[c] !== "yes" && errors.push(`${at}: الجدول يخالف بطاقة ${x.kind} في الصنف ${c}`));
        x.notFor.forEach((c) => row.cells[c] === "yes" && errors.push(`${at}: الجدول يخالف بطاقة ${x.kind} في الصنف ${c}`));
      });
  }
});
signsUsed.forEach((c) => !signExists(c) && errors.push(`علامة غير موجودة: public/signs/${c}.svg`));

const steps = ep.scenes.filter((s) => s.type === "step");
steps.forEach((s, i) => {
  if (s.index !== i + 1 || s.total !== steps.length) errors.push(`ترقيم الخطوات غير متسق عند الخطوة "${s.text}"`);
});
if (!ep.scenes.some((s) => s.type === "wrongRight")) warns.push("لا يوجد مشهد «الخطأ الشائع مقابل الصحيح»");

const total = ep.scenes.reduce((a, s) => a + s.durationSec, 0);
console.log(`\n📋 ${ep.title} — ${ep.scenes.length} مشهد، ~${Math.round(total)} ثانية`);
warns.forEach((w) => console.log(`⚠️  ${w}`));
errors.forEach((e) => console.log(`❌ ${e}`));
if (errors.length) process.exit(1);
console.log("✅ السيناريو سليم بنيوياً");
