import React from "react";
import { AbsoluteFill, random, useCurrentFrame, useVideoConfig } from "remotion";

/**
 * حركة مستمرة (Ambient / Idle motion): لا يبقى أي عنصر ثابتاً تماماً بعد ظهوره.
 * كل الدوال حتمية (مبنية على الفريم و random(seed)) لتعطي نفس النتيجة في كل رندر.
 * القاعدة: الحركة المستمرة خفيفة (بضع بكسلات أو درجات) حتى لا تشتت عن معلومة السلامة.
 */

/** موجة جيبية بفترة بالثواني وإزاحة طور من seed */
export const wave = (frame: number, fps: number, periodSec: number, seed: string | number = 0) =>
  Math.sin((frame / fps / periodSec) * Math.PI * 2 + random(`w${seed}`) * Math.PI * 2);

/** عنصر يطفو ببطء (صعود/نزول + ميلان خفيف) */
export const Float: React.FC<{
  children: React.ReactNode;
  seed?: string | number;
  amp?: number;
  rotate?: number;
  periodSec?: number;
  style?: React.CSSProperties;
}> = ({ children, seed = 0, amp = 6, rotate = 0, periodSec = 3.2, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const y = wave(frame, fps, periodSec, seed) * amp;
  const r = wave(frame, fps, periodSec * 1.3, `${seed}r`) * rotate;
  return <div style={{ transform: `translateY(${y}px) rotate(${r}deg)`, ...style }}>{children}</div>;
};

/** نبض تكبير خفيف لجذب العين (علامة سلامة، إجابة صحيحة) */
export const Pulse: React.FC<{
  children: React.ReactNode;
  seed?: string | number;
  amount?: number;
  periodSec?: number;
  style?: React.CSSProperties;
}> = ({ children, seed = 0, amount = 0.04, periodSec = 1.6, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = 1 + ((wave(frame, fps, periodSec, seed) + 1) / 2) * amount;
  return <div style={{ transform: `scale(${s})`, ...style }}>{children}</div>;
};

/**
 * كاميرا حيّة لمشاهد SVG: دفع بطيء للداخل (Ken Burns) + انجراف خفيف كأنها محمولة.
 * تُلف حول محتوى لوحة 1920×1080.
 */
export const CameraDrift: React.FC<{ children: React.ReactNode; push?: number; seed?: string }> = ({
  children,
  push = 0.05,
  seed = "cam",
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const p = Math.min(1, frame / Math.max(1, durationInFrames));
  const ease = 1 - Math.pow(1 - p, 2);
  const s = 1 + push * ease;
  const dx = wave(frame, fps, 7, seed) * 6;
  const dy = wave(frame, fps, 5.5, `${seed}y`) * 4;
  return <g transform={`translate(${960 + dx} ${540 + dy}) scale(${s}) translate(-960 -540)`}>{children}</g>;
};

/**
 * خلفية حيّة للمشاهد ذات الورق (PPE، الخلاصة، الأصناف...):
 * أشكال ناعمة تنجرف ببطء + خطوط تحذير قطرية تتحرك في الزاوية.
 */
export const AmbientBackdrop: React.FC<{ dark?: boolean; accent?: string }> = ({ dark, accent = "#F9A800" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const blob = dark ? "rgba(255,255,255,0.022)" : "rgba(20,33,61,0.035)";
  const stripeShift = ((frame / fps) * 24) % 56;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <svg viewBox="0 0 1920 1080" style={{ width: "100%", height: "100%" }}>
        {Array.from({ length: 7 }).map((_, i) => {
          const r = random(`blob${i}`);
          const cx = 200 + r * 1600 + wave(frame, fps, 14 + i * 2, `bx${i}`) * 60;
          const cy = 120 + random(`by${i}`) * 840 + wave(frame, fps, 11 + i * 2, `by${i}`) * 40;
          return <circle key={i} cx={cx} cy={cy} r={120 + r * 180} fill={blob} />;
        })}
        {/* شريط تحذير قطري متحرك أسفل الزاوية */}
        <defs>
          <clipPath id="ambient-stripe">
            <rect x={0} y={1064} width={1920} height={16} />
          </clipPath>
        </defs>
        <g clipPath="url(#ambient-stripe)" opacity={0.55}>
          <rect x={0} y={1064} width={1920} height={16} fill="#1A1A1A" />
          {Array.from({ length: 40 }).map((_, i) => (
            <path
              key={i}
              d={`M${i * 56 - 56 + stripeShift} 1080 l16 -16 h28 l-16 16z`}
              fill={accent}
            />
          ))}
        </g>
      </svg>
    </AbsoluteFill>
  );
};
