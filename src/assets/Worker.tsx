import React from "react";
import { interpolate, random, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COVERALL, REFLECTIVE, SAFETY, SKIN } from "../theme";
import type { WorkerAction } from "../types";
import { mouthOpenAt, type MouthCues } from "./lipsync";

/**
 * عامل Flat 2D بأجزاء منفصلة (رأس، خوذة، جذع، ذراعان بمفصلين، ساقان).
 * كل وضعية = زوايا للأكتاف والأكواع. الانتقال بين الوضعيات بـ spring.
 * viewBox: 0 0 300 620 — نقطة الارتكاز عند القدمين.
 */

type Pose = { lShoulder: number; lElbow: number; rShoulder: number; rElbow: number; lean: number };

const POSES: Record<WorkerAction, Pose> = {
  idle: { lShoulder: 8, lElbow: 4, rShoulder: -8, rElbow: -4, lean: 0 },
  point: { lShoulder: 8, lElbow: 4, rShoulder: -100, rElbow: -5, lean: -3 },
  phone: { lShoulder: 8, lElbow: 4, rShoulder: -35, rElbow: -140, lean: 0 },
  pressAlarm: { lShoulder: 8, lElbow: 4, rShoulder: -85, rElbow: -30, lean: -6 },
  spray: { lShoulder: -70, lElbow: -15, rShoulder: -55, rElbow: -40, lean: -5 },
  run: { lShoulder: 40, lElbow: 70, rShoulder: -40, rElbow: -70, lean: -10 },
  stop: { lShoulder: 8, lElbow: 4, rShoulder: -150, rElbow: -10, lean: 0 },
  isolate: { lShoulder: -60, lElbow: -50, rShoulder: -60, rElbow: -50, lean: -4 },
  water: { lShoulder: -75, lElbow: -10, rShoulder: -60, rElbow: -30, lean: -6 },
  holdExt: { lShoulder: -40, lElbow: -30, rShoulder: -35, rElbow: -55, lean: -2 },
  sweep: { lShoulder: -70, lElbow: -15, rShoulder: -55, rElbow: -40, lean: -5 },
  lockout: { lShoulder: 8, lElbow: 4, rShoulder: -72, rElbow: -18, lean: -4 },
  test: { lShoulder: -45, lElbow: -40, rShoulder: -78, rElbow: -14, lean: -5 },
  reach: { lShoulder: 12, lElbow: 6, rShoulder: -90, rElbow: -4, lean: -9 },
};

const Arm: React.FC<{ x: number; shoulder: number; elbow: number; hold?: React.ReactNode }> = ({
  x,
  shoulder,
  elbow,
  hold,
}) => (
  <g transform={`translate(${x} 205) rotate(${shoulder})`}>
    <rect x={-17} y={-6} width={34} height={92} rx={17} fill={COVERALL} />
    <rect x={-17} y={50} width={34} height={10} fill={REFLECTIVE} />
    <g transform={`translate(0 82) rotate(${elbow})`}>
      <rect x={-15} y={-4} width={30} height={84} rx={15} fill={COVERALL} />
      <circle cx={0} cy={86} r={17} fill="#3B3B3B" />
      {hold ? <g transform="translate(0 86)">{hold}</g> : null}
    </g>
  </g>
);

const Extinguisher: React.FC = () => (
  <g transform="rotate(90)">
    <rect x={-16} y={-10} width={32} height={70} rx={10} fill={SAFETY.red} />
    <rect x={-6} y={-24} width={12} height={16} fill="#333" />
    <path d="M6 -20 L40 -34" stroke="#222" strokeWidth={6} strokeLinecap="round" />
  </g>
);

/** قفل عزل أحمر مع بطاقة "DANGER - DO NOT OPERATE" */
const Padlock: React.FC = () => (
  <g transform="rotate(90)">
    <path d="M-9 -10 v-10 a9 9 0 0 1 18 0 v10" stroke="#9AA0A6" strokeWidth={5} fill="none" />
    <rect x={-13} y={-11} width={26} height={22} rx={4} fill={SAFETY.red} />
    <path d="M10 6 L30 30" stroke="#444" strokeWidth={2} />
    <rect x={22} y={28} width={22} height={32} rx={3} fill="#FFFFFF" stroke="#222" strokeWidth={2} />
    <rect x={22} y={28} width={22} height={9} fill={SAFETY.red} />
  </g>
);

/** جهاز فحص جهد بمِجسّين */
const Tester: React.FC = () => (
  <g transform="rotate(90)">
    <rect x={-14} y={-18} width={28} height={40} rx={6} fill={SAFETY.yellow} stroke="#222" strokeWidth={2} />
    <rect x={-9} y={-12} width={18} height={12} rx={2} fill="#1E2A1E" />
    <path d="M-6 22 C-14 40 -30 44 -40 40 M6 22 C10 44 -10 56 -30 58" stroke="#C1121F" strokeWidth={3} fill="none" />
    <path d="M-40 40 l-16 -4 M-30 58 l-16 0" stroke="#222" strokeWidth={4} strokeLinecap="round" />
  </g>
);

const Phone: React.FC = () => <rect x={-9} y={-30} width={18} height={34} rx={4} fill="#222" />;

const Hose: React.FC = () => (
  <g transform="rotate(90)">
    <path d="M0 0 L0 60" stroke="#444" strokeWidth={10} strokeLinecap="round" />
    <rect x={-8} y={-26} width={16} height={28} rx={4} fill="#B8B8B8" />
  </g>
);

export const Worker: React.FC<{
  action: WorkerAction;
  /** وضعية سابقة لانتقال سلس */
  from?: WorkerAction;
  /** بداية الانتقال (بالفريم داخل المشهد) */
  startFrame?: number;
  talking?: boolean;
  cues?: MouthCues | null;
  /** -1 ليواجه اليسار */
  facing?: 1 | -1;
  scale?: number;
  x: number;
  y: number;
  helmetColor?: string;
  /** alarmed: حاجبان مرفوعان وعينان أوسع (للمشاهد المعبّرة) */
  expression?: "neutral" | "alarmed";
}> = ({ action, from = "idle", startFrame = 0, talking, cues, facing = 1, scale = 1, x, y, helmetColor = "#FFFFFF", expression = "neutral" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = spring({ frame: frame - startFrame, fps, config: { damping: 14, mass: 0.7 } });
  const a = POSES[from];
  const b = POSES[action];
  const running = action === "run";
  const mouthOpen = cues ? mouthOpenAt(cues, frame / fps) : talking ? (Math.sin(frame / 2.2) + 1) / 2 : 0;

  // حركة خمول مستمرة (Idle): تنفّس، نقل وزن، تأرجح ذراعين، إيماءة رأس أثناء الكلام
  const sec = frame / fps;
  const breathe = Math.sin(sec * 2.4) * 2.5;
  // الوضعيات التي تمسك أداة تتحرك أقل حتى تبقى فوهة الرش على نقطة خروج الرذاذ في Stage
  const holding =
    action === "spray" || action === "sweep" || action === "holdExt" || action === "water" || action === "lockout" || action === "test";
  const weight = running ? 0 : Math.sin(sec * 0.9) * (holding ? 0.5 : 1.6);
  const armAmp = holding ? 1 : 4;
  const armL = running ? 0 : Math.sin(sec * 1.7 + 1) * armAmp;
  const armR = running ? 0 : Math.sin(sec * 1.5 + 2.3) * armAmp;
  // ارتداد خفيف عند الرش (ارتداد الطفاية)
  const recoil = action === "spray" || action === "water" ? Math.sin(sec * 22) * 0.5 : 0;
  const speaking = mouthOpen > 0.05 || !!talking;
  const nod = speaking ? Math.sin(sec * 3.1) * 2.5 + mouthOpen * 1.5 : Math.sin(sec * 0.7) * 1.2;
  const mix = (k: keyof Pose) => a[k] + (b[k] - a[k]) * t;

  const swing = running ? Math.sin(frame / 3) * 35 : 0;
  const bob = running ? Math.abs(Math.sin(frame / 3)) * -10 : 0;

  const hold =
    action === "spray" || action === "sweep" || action === "holdExt" ? <Extinguisher /> : action === "phone" ? <Phone /> : action === "water" ? <Hose /> : action === "lockout" ? <Padlock /> : action === "test" ? <Tester /> : null;

  // رمش بفواصل غير منتظمة (أكثر طبيعية من دورة ثابتة)
  const cycle = Math.floor(frame / 75);
  const blinkAt = Math.floor(random(`blink${cycle}`) * 60);
  const blink = frame % 75 >= blinkAt && frame % 75 < blinkAt + 4 ? 0.15 : 1;

  return (
    <g transform={`translate(${x} ${y + bob}) scale(${scale * facing} ${scale}) translate(-150 -620)`}>
      {/* ظل */}
      <ellipse cx={150} cy={612} rx={80} ry={10} fill="rgba(0,0,0,0.12)" />
      <g transform={`rotate(${mix("lean") + weight + recoil} 150 600)`}>
        {/* ساقان */}
        <g transform={`rotate(${swing} 128 380)`}>
          <rect x={108} y={370} width={40} height={220} rx={16} fill={COVERALL} />
          <rect x={108} y={500} width={40} height={12} fill={REFLECTIVE} />
          <path d="M102 578 h52 v26 h-62 a10 10 0 0 1 10-26z" fill="#2B2B2B" />
        </g>
        <g transform={`rotate(${-swing} 172 380)`}>
          <rect x={152} y={370} width={40} height={220} rx={16} fill={COVERALL} />
          <rect x={152} y={500} width={40} height={12} fill={REFLECTIVE} />
          <path d="M146 578 h52 v26 h-62 a10 10 0 0 1 10-26z" fill="#2B2B2B" />
        </g>
        {/* الذراع الخلفية */}
        <Arm x={110} shoulder={mix("lShoulder") + armL + (running ? -swing : 0)} elbow={mix("lElbow") + armL * 0.6} />
        {/* الجذع */}
        <g transform={`translate(0 ${breathe * 0.5})`}>
          <rect x={98} y={190} width={104} height={200} rx={30} fill={COVERALL} />
          <rect x={98} y={300} width={104} height={14} fill={REFLECTIVE} />
          <rect x={98} y={330} width={104} height={14} fill={REFLECTIVE} />
          <rect x={98} y={370} width={104} height={14} fill="#173A5C" />
          <rect x={160} y={220} width={26} height={30} rx={4} fill="#173A5C" />
        </g>
        {/* الرأس */}
        <g transform={`translate(0 ${breathe}) rotate(${nod} 150 190)`}>
          <rect x={138} y={160} width={24} height={36} fill={SKIN} />
          <circle cx={150} cy={130} r={46} fill={SKIN} />
          <path d="M108 128 q0-40 42-42 q30 0 40 24 q-26-8-40 6 q-20-12-42 12z" fill="#2E2018" />
          {/* عينان */}
          {expression === "alarmed" ? (
            <>
              <circle cx={168} cy={128} r={8} fill="#FFFFFF" />
              <circle cx={140} cy={128} r={8} fill="#FFFFFF" />
            </>
          ) : null}
          <ellipse cx={168} cy={128} rx={5} ry={6 * blink} fill="#1E1E1E" />
          <ellipse cx={140} cy={128} rx={5} ry={6 * blink} fill="#1E1E1E" />
          {expression === "alarmed" ? (
            <path d={`M160 ${110 + Math.sin(sec * 4) * 1.5} q8 -6 16 0 M132 ${110 + Math.sin(sec * 4) * 1.5} q8 -6 16 0`} stroke="#2E2018" strokeWidth={4} strokeLinecap="round" fill="none" />
          ) : (
            <path d="M160 116 h16 M132 116 h16" stroke="#2E2018" strokeWidth={4} strokeLinecap="round" />
          )}
          {/* فم (مزامنة شفاه) */}
          <ellipse cx={156} cy={154} rx={11} ry={2 + mouthOpen * 8} fill="#6B2E2E" />
          {/* خوذة */}
          <path d="M100 118 q0-56 52-56 q52 0 52 56z" fill={helmetColor} />
          <rect x={92} y={112} width={120} height={12} rx={6} fill={helmetColor} />
          <rect x={146} y={64} width={10} height={50} rx={5} fill="rgba(0,0,0,0.08)" />
        </g>
        {/* الذراع الأمامية */}
        <Arm x={190} shoulder={mix("rShoulder") + armR + (running ? swing : 0)} elbow={mix("rElbow") + armR * 0.6} hold={hold} />
      </g>
    </g>
  );
};

/** ظهور تدريجي للعامل من الأسفل */
export const useEnter = (delay = 0) => {
  const frame = useCurrentFrame();
  return interpolate(frame - delay, [0, 18], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
};
