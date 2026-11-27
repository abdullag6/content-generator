import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import {
  AlarmLight,
  CallPoint,
  Fire,
  IsolationPanel,
  PlantYard,
  Smoke,
  Spray,
  Transformer,
  WasteBin,
} from "../assets/Equipment";
import { Worker } from "../assets/Worker";
import type { MouthCues } from "../assets/lipsync";
import { CameraDrift } from "./motion";
import type { Equipment, WorkerAction } from "../types";
import { ArcFlash, Switchgear, TesterReadout, type SwitchgearState } from "../assets/Electrical";

/** حالة لوحة المفاتيح حسب الحركة ورقم الخطوة في إجراء العزل (NFPA 70E 120.6) */
const switchgearState = (action: WorkerAction, progress: number): SwitchgearState => ({
  label: true,
  // reach (الخطأ): المقبض OFF لكن القضبان ما زالت مكهربة، ولم يُقفل ولم يُفحص
  off: action === "isolate" || action === "lockout" || action === "test" || action === "reach" || progress >= 2,
  energized: action === "reach",
  offAt: action === "isolate" ? 30 : undefined,
  locked: action === "lockout" || action === "test" || progress >= 5,
  lockAt: action === "lockout" ? 34 : undefined,
  doorOpen: action === "test" || action === "reach" || progress >= 6,
  discharge: progress === 4,
  grounds: progress === 7,
});

/** موضع الحريق ونقطة توجيه الرش لكل معدة */
const TARGET: Partial<Record<Exclude<Equipment, "none">, { fires: { x: number; y: number; size: number }[]; smoke: { x: number; y: number }; aim: number }>> = {
  transformer: {
    fires: [
      { x: 420, y: 515, size: 1.3 },
      { x: 420, y: 800, size: 1 },
    ],
    smoke: { x: 420, y: 500 },
    aim: 137,
  },
  bin: {
    fires: [{ x: 440, y: 640, size: 0.85 }],
    smoke: { x: 440, y: 600 },
    aim: 152,
  },
};

/**
 * مسرح المشهد: خلفية المحطة + المعدة + الحريق + العامل وحركته.
 * يرسم على لوحة 1920×1080، ويمكن قصّه بـ viewBox لعرضه في نصف الشاشة.
 */
export const Stage: React.FC<{
  action: WorkerAction;
  equipment?: Equipment;
  fire?: boolean;
  talking?: boolean;
  cues?: MouthCues | null;
  viewBox?: string;
  dark?: boolean;
  style?: React.CSSProperties;
  /** رقم الخطوة في إجراء العزل: يحدد حالة لوحة المفاتيح */
  progress?: number;
}> = ({ action, equipment = "transformer", fire = false, talking, cues, viewBox = "0 0 1920 1080", dark, style, progress = 0 }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const spraying = action === "spray" || action === "sweep";

  // شدة الحريق: تخمد مع الإطفاء الصحيح، وتشتد مع الماء (خطأ)
  let intensity = 1;
  if (spraying) {
    intensity = interpolate(frame, [25, durationInFrames * 0.85], [1, 0.08], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else if (action === "water") {
    intensity = interpolate(frame, [25, durationInFrames * 0.8], [1, 1.6], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  }

  const target = equipment !== "none" ? TARGET[equipment] : null;
  const showFire = fire && !!target;
  const runX = action === "run" ? interpolate(frame, [10, durationInFrames], [860, 1500], { extrapolateRight: "clamp" }) : 860;
  const flash = action === "water" && frame > 30 && Math.floor(frame / 5) % 4 === 0;
  const sg = equipment === "switchgear";
  const arcAt = 40;
  const arcFlash = sg && action === "reach" ? interpolate(frame, [arcAt, arcAt + 3, arcAt + 18], [0, 0.85, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 0;
  const aim = (target?.aim ?? 140) + (action === "sweep" ? Math.sin(frame / 7) * 9 : 0);

  return (
    <svg viewBox={viewBox} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", ...style }}>
      <CameraDrift>
      <PlantYard dark={dark} />
      {equipment === "transformer" ? <Transformer x={420} y={800} scale={0.95} leak={showFire} /> : null}
      {equipment === "bin" ? <WasteBin x={440} y={800} /> : null}
      {sg ? <Switchgear x={520} y={800} state={switchgearState(action, progress)} /> : null}
      {showFire && target ? (
        <>
          <Smoke x={target.smoke.x} y={target.smoke.y} amount={Math.round(8 * intensity) + 2} />
          {target.fires.map((f, i) => (
            <Fire key={i} x={f.x} y={f.y} size={f.size} intensity={intensity} seed={`${equipment}${i}`} />
          ))}
        </>
      ) : null}
      {showFire && equipment === "transformer" && action !== "isolate" ? <AlarmLight x={1080} y={300} /> : null}

      {action === "pressAlarm" ? (
        <g>
          <rect x={732} y={480} width={16} height={320} fill="#7A8594" />
          <CallPoint x={740} y={458} pressed={frame > 30} />
        </g>
      ) : null}
      {action === "isolate" && !sg ? <IsolationPanel x={720} y={640} off={frame > 35} /> : null}

      <Worker
        action={action}
        startFrame={6}
        x={runX}
        y={800}
        scale={0.75}
        facing={action === "run" ? 1 : -1}
        talking={talking || action === "phone"}
        cues={cues}
      />

      {spraying ? <Spray x={722} y={492} angle={aim} kind="co2" length={equipment === "bin" ? 340 : 430} /> : null}
      {action === "water" ? <Spray x={770} y={575} angle={150} kind="water" length={430} /> : null}
      {sg && action === "reach" ? <ArcFlash x={560} y={520} at={arcAt} /> : null}
      {sg && action === "test" ? <TesterReadout x={860} y={300} at={70} /> : null}
      </CameraDrift>
      {arcFlash > 0 ? <rect width={1920} height={1080} fill="#FFFFFF" opacity={arcFlash} /> : null}
      {flash ? (
        <g>
          <rect width={1920} height={1080} fill="#FFFFFF" opacity={0.25} />
          <path d="M520 420 l-60 120 h50 l-40 120 l110 -150 h-55 l45 -90z" fill={"#FFE14D"} stroke="#000" strokeWidth={4} />
        </g>
      ) : null}
    </svg>
  );
};
