import React from "react";
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { SAFETY, UI } from "../theme";
import { wave } from "./motion";
import { useT } from "../i18n";
import type { Episode } from "../types";

/** علامة سلامة ISO 7010 من public/signs */
export const SafetySign: React.FC<{ code: string; size?: number; delay?: number; style?: React.CSSProperties }> = ({
  code,
  size = 140,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - delay, fps, config: { damping: 12 } });
  // بعد الظهور: تمايل ونبض خفيف مستمر، بطور مختلف لكل علامة
  const idle = 1 + ((wave(frame, fps, 1.8, code) + 1) / 2) * 0.05;
  const tilt = wave(frame, fps, 2.6, `${code}t`) * 2.5;
  return (
    <Img
      src={staticFile(`signs/${code}.svg`)}
      style={{
        width: size,
        height: size,
        objectFit: "contain",
        transform: `scale(${s * idle}) rotate(${tilt * s}deg)`,
        ...style,
      }}
    />
  );
};

/** نص عربي يظهر بانزلاق خفيف من اليمين */
export const Reveal: React.FC<{ delay?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({
  delay = 0,
  children,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - delay, fps, config: { damping: 16 } });
  return (
    <div style={{ opacity: s, transform: `translateX(${(1 - s) * 40}px)`, ...style }}>{children}</div>
  );
};

/** شارة رقم الخطوة "الخطوة 2 من 5" */
export const StepBadge: React.FC<{ index: number; total: number; critical?: boolean }> = ({ index, total, critical }) => {
  const { s } = useT();
  return (
  <div
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 18,
      background: critical ? SAFETY.red : SAFETY.blue,
      color: "#fff",
      padding: "14px 34px",
      borderRadius: 999,
      fontSize: 40,
      fontWeight: 900,
    }}
  >
    <span>{s.step(index)}</span>
    <span style={{ opacity: 0.7, fontWeight: 400 }}>{s.of(total)}</span>
    {critical ? <span style={{ fontSize: 30 }}>{s.critical}</span> : null}
  </div>
  );
};

/** شريط تقدّم بالخطوات */
export const Progress: React.FC<{ index: number; total: number }> = ({ index, total }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <div style={{ display: "flex", gap: 10 }}>
      {Array.from({ length: total }).map((_, i) => {
        const current = i === index - 1;
        // الخطوة الحالية: تمتلئ ثم يمر عليها لمعان مستمر
        const fill = current ? interpolate(frame, [6, 30], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : i < index ? 1 : 0;
        const shine = ((frame / fps) % 1.6) / 1.6;
        return (
          <div
            key={i}
            style={{
              position: "relative",
              width: 70,
              height: 12,
              borderRadius: 6,
              overflow: "hidden",
              background: "rgba(20,33,61,0.15)",
            }}
          >
            <div style={{ position: "absolute", inset: 0, width: `${fill * 100}%`, background: SAFETY.green }} />
            {current ? (
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  bottom: 0,
                  width: 24,
                  left: `${shine * 140 - 30}%`,
                  background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.7), transparent)",
                }}
              />
            ) : null}
          </div>
        );
      })}
    </div>
  );
};

/** ختم الإجراء: يظهر في كل فيديو برقم الإجراء ومراجعته */
export const ProcedureStamp: React.FC<{ procedure: Episode["procedure"] }> = ({ procedure }) => {
  const { s, direction, fontFamily } = useT();
  return (
  <div
    style={{
      position: "absolute",
      bottom: 26,
      left: 36,
      direction,
      fontFamily,
      fontSize: 22,
      color: UI.inkSoft,
      background: "rgba(255,255,255,0.8)",
      padding: "6px 18px",
      borderRadius: 8,
    }}
  >
    {s.procedure}: {procedure.ref} · {s.revision}: {procedure.revision}
    {procedure.approved && procedure.approvedDate ? ` · ${s.approved}: ${procedure.approvedDate}` : ""}
  </div>
  );
};

/** علامة «مسودة» اختيارية (تظهر فقط مع "watermark": true) */
export const DraftWatermark: React.FC = () => {
  const { s, direction, fontFamily } = useT();
  return (
  <AbsoluteFill style={{ pointerEvents: "none", alignItems: "center", justifyContent: "center" }}>
    <div
      style={{
        transform: "rotate(-18deg)",
        fontFamily,
        fontWeight: 900,
        fontSize: 110,
        color: "rgba(193,18,31,0.16)",
        border: "10px solid rgba(193,18,31,0.16)",
        padding: "10px 60px",
        borderRadius: 24,
        whiteSpace: "nowrap",
        direction,
      }}
    >
      {s.draft}
    </div>
  </AbsoluteFill>
  );
};

/** تلاشي دخول/خروج لكل مشهد */
export const SceneFade: React.FC<{ durationInFrames: number; children: React.ReactNode }> = ({
  durationInFrames,
  children,
}) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 10, durationInFrames - 10, durationInFrames], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return <AbsoluteFill style={{ opacity }}>{children}</AbsoluteFill>;
};

/** بطاقة نص */
export const Card: React.FC<{ children: React.ReactNode; style?: React.CSSProperties; accent?: string }> = ({
  children,
  style,
  accent = SAFETY.blue,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  // طفو بطيء جداً + ظل يتنفس معه (إحساس بالعمق)
  const w = wave(frame, fps, 4.5, accent);
  return (
    <div
      style={{
        background: UI.card,
        borderRadius: 28,
        padding: "40px 48px",
        boxShadow: `0 ${18 + w * 4}px ${40 + w * 8}px rgba(20,33,61,${0.12 - w * 0.02})`,
        borderInlineStart: `14px solid ${accent}`,
        transform: `translateY(${w * -4}px)`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};
