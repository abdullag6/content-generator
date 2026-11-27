import React from "react";
import { interpolate, random, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { SAFETY, UI } from "../theme";

/**
 * لوحة توزيع/مفاتيح (Switchgear) Flat 2D.
 * نقطة الارتكاز: منتصف القاعدة (x, y). العرض 300 والارتفاع 460.
 * مقبض الفصل على الجانب الأيمن (جهة العامل) عند (x+150, y-300).
 */
export type SwitchgearState = {
  doorOpen?: boolean;
  /** المقبض على OFF */
  off?: boolean;
  /** فريم بداية دوران المقبض إلى OFF (للحركة) */
  offAt?: number;
  /** قفل وبطاقة على المقبض، ويظهر من الفريم lockAt */
  locked?: boolean;
  lockAt?: number;
  /** ملصق تحذير Arc flash على الباب */
  label?: boolean;
  /** أداة منسية داخل اللوحة */
  toolInside?: boolean;
  /** وصلات تأريض على القضبان */
  grounds?: boolean;
  /** مكثف يفرغ شحنته (مؤشر يتناقص) */
  discharge?: boolean;
  /** القضبان ما زالت مكهربة رغم أن المقبض على OFF (تغذية عكسية أو ريشة لم تفتح) */
  energized?: boolean;
};

export const Switchgear: React.FC<{ x: number; y: number; scale?: number; state: SwitchgearState }> = ({
  x,
  y,
  scale = 1,
  state,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps;
  const offT = state.off
    ? state.offAt !== undefined
      ? spring({ frame: frame - state.offAt, fps, config: { damping: 12 } })
      : 1
    : 0;
  const lockT = state.locked ? (state.lockAt !== undefined ? spring({ frame: frame - state.lockAt, fps, config: { damping: 10 } }) : 1) : 0;
  const live = offT < 0.5;
  const ledPulse = 0.55 + ((Math.sin(sec * 6) + 1) / 2) * 0.45;
  const hum = live ? Math.sin(sec * 50) * 0.4 : 0;
  const charge = state.discharge ? interpolate(frame, [20, 140], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1;

  return (
    <g transform={`translate(${x + hum} ${y}) scale(${scale}) translate(-150 -460)`}>
      <ellipse cx={150} cy={462} rx={190} ry={12} fill="rgba(0,0,0,0.14)" />
      {/* الهيكل */}
      <rect x={0} y={0} width={300} height={460} rx={8} fill="#7E8A99" />
      <rect x={0} y={0} width={300} height={26} rx={6} fill={UI.steelDark} />
      {/* فتحات تهوية */}
      {Array.from({ length: 5 }).map((_, i) => (
        <rect key={i} x={30 + i * 50} y={8} width={34} height={8} rx={4} fill="#4A5568" />
      ))}
      {/* الداخل: قضبان نحاسية ثلاثية الطور */}
      <rect x={20} y={40} width={260} height={400} fill="#2B3440" />
      {[80, 150, 220].map((bx, i) => (
        <g key={bx}>
          <rect x={bx - 10} y={60} width={20} height={300} rx={4} fill="#C47A3D" />
          <rect x={bx - 10} y={60} width={6} height={300} fill="#E3A066" />
          <text x={bx} y={392} textAnchor="middle" fontSize={22} fontWeight={900} fill="#AAB4C0">
            {["L1", "L2", "L3"][i]}
          </text>
          {/* وهج الجهد */}
          {live || state.energized ? <rect x={bx - 14} y={60} width={28} height={300} rx={8} fill="#FFD27A" opacity={0.12 + ledPulse * 0.08} /> : null}
          {state.grounds ? (
            <g>
              <path d={`M${bx} 300 C ${bx + 10} 380 ${bx + 30} 420 150 438`} stroke="#3FA34D" strokeWidth={8} fill="none" />
              <path d={`M${bx} 300 C ${bx + 10} 380 ${bx + 30} 420 150 438`} stroke="#F2D649" strokeWidth={8} strokeDasharray="14 14" fill="none" />
              <rect x={bx - 14} y={286} width={28} height={22} rx={4} fill="#444" />
            </g>
          ) : null}
        </g>
      ))}
      {state.grounds ? <rect x={110} y={430} width={80} height={14} rx={4} fill="#3FA34D" /> : null}
      {/* مكثف يفرغ */}
      {state.discharge ? (
        <g transform="translate(250 150)">
          <rect x={-18} y={-40} width={36} height={80} rx={10} fill="#5B6778" />
          <rect x={-10} y={30 - 64 * charge} width={20} height={64 * charge} rx={4} fill={charge > 0.05 ? SAFETY.yellow : SAFETY.green} />
        </g>
      ) : null}
      {/* أداة منسية */}
      {state.toolInside ? (
        <g transform="translate(150 250) rotate(-28)">
          <rect x={-60} y={-7} width={80} height={14} rx={6} fill="#D23C2F" />
          <rect x={18} y={-4} width={54} height={8} fill="#B9C0C8" />
        </g>
      ) : null}
      {/* الباب: مغلق أو مفتوح على المفصل الأيسر */}
      {state.doorOpen ? (
        <path d="M0 0 L-70 26 L-70 440 L0 460 Z" fill="#9AA6B5" stroke={UI.steelDark} strokeWidth={4} />
      ) : (
        <g>
          <rect x={4} y={30} width={292} height={426} rx={6} fill="#9AA6B5" stroke={UI.steelDark} strokeWidth={4} />
          {/* نافذة رؤية ريش الفصل */}
          <rect x={40} y={70} width={110} height={70} rx={6} fill="#1E2833" />
          <rect x={52} y={82} width={86} height={46} rx={4} fill={live ? "#3A1D1D" : "#1D3A27"} />
          <text x={95} y={113} textAnchor="middle" fontSize={20} fontWeight={900} fill={live ? "#FF6B6B" : "#5BE38A"}>
            {live ? "CLOSED" : "OPEN"}
          </text>
          <rect x={240} y={210} width={14} height={60} rx={5} fill="#5B6778" />
        </g>
      )}
      {/* ملصق Arc flash */}
      {state.label && !state.doorOpen ? (
        <g transform="translate(60 300)">
          <rect width={180} height={110} rx={6} fill="#FFFFFF" stroke="#222" strokeWidth={3} />
          <rect width={180} height={30} rx={4} fill={SAFETY.yellow} />
          <text x={90} y={22} textAnchor="middle" fontSize={17} fontWeight={900} fill="#111">
            ⚠ WARNING
          </text>
          <text x={90} y={52} textAnchor="middle" fontSize={14} fontWeight={700} fill="#111">
            Arc flash hazard
          </text>
          {[66, 80, 94].map((ly) => (
            <rect key={ly} x={20} y={ly} width={140} height={6} rx={3} fill="#C9CED6" />
          ))}
        </g>
      ) : null}
      {/* مؤشر LIVE / OFF أعلى الباب */}
      <circle cx={262} cy={60} r={13} fill={live ? SAFETY.red : SAFETY.green} opacity={live ? ledPulse : 1} />
      {/* مقبض الفصل على الجانب */}
      <g transform="translate(300 160)">
        <rect x={0} y={-50} width={26} height={100} rx={6} fill="#4A5568" />
        <g transform={`rotate(${interpolate(offT, [0, 1], [-40, 40])} 13 0)`}>
          <rect x={6} y={-6} width={56} height={12} rx={6} fill={SAFETY.red} />
        </g>
        <text x={36} y={-56} fontSize={16} fontWeight={900} fill={UI.ink}>
          ON
        </text>
        <text x={36} y={78} fontSize={16} fontWeight={900} fill={UI.ink}>
          OFF
        </text>
        {lockT > 0 ? (
          <g transform={`translate(42 54) scale(${lockT})`}>
            <path d="M-9 -8 v-10 a9 9 0 0 1 18 0 v10" stroke="#9AA0A6" strokeWidth={5} fill="none" />
            <rect x={-13} y={-10} width={26} height={22} rx={4} fill={SAFETY.red} />
            <path d="M0 12 L0 30" stroke="#444" strokeWidth={2} />
            <g transform={`rotate(${Math.sin(sec * 2.2) * 6} 0 30)`}>
              <rect x={-20} y={30} width={40} height={56} rx={4} fill="#FFFFFF" stroke="#222" strokeWidth={2} />
              <rect x={-20} y={30} width={40} height={14} fill={SAFETY.red} />
              <text x={0} y={41} textAnchor="middle" fontSize={9} fontWeight={900} fill="#fff">
                DANGER
              </text>
              <text x={0} y={60} textAnchor="middle" fontSize={7} fontWeight={700} fill="#111">
                DO NOT
              </text>
              <text x={0} y={70} textAnchor="middle" fontSize={7} fontWeight={700} fill="#111">
                OPERATE
              </text>
            </g>
          </g>
        ) : null}
      </g>
    </g>
  );
};

/** انفجار القوس الكهربائي: وميض، أشعة، شرر معدن منصهر، وموجة ضغط */
export const ArcFlash: React.FC<{ x: number; y: number; at: number; size?: number }> = ({ x, y, at, size = 1 }) => {
  const frame = useCurrentFrame();
  const t = frame - at;
  if (t < 0) return null;
  const core = interpolate(t, [0, 4, 30], [0.2, 1.3, 0.8], { extrapolateRight: "clamp" });
  const wave = interpolate(t, [0, 24], [0, 1], { extrapolateRight: "clamp" });
  const flicker = 0.75 + random(`af${frame}`) * 0.25;
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      {/* موجة الضغط */}
      <circle r={40 + wave * 420} fill="none" stroke="#FFFFFF" strokeWidth={14 * (1 - wave)} opacity={1 - wave} />
      {/* أشعة */}
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i / 12) * Math.PI * 2 + random(`ray${i}`) * 0.3;
        const len = (90 + random(`rl${i}${Math.floor(t / 2)}`) * 120) * core;
        return (
          <path
            key={i}
            d={`M0 0 L${Math.cos(a - 0.08) * len} ${Math.sin(a - 0.08) * len} L${Math.cos(a + 0.08) * len} ${Math.sin(a + 0.08) * len} Z`}
            fill={i % 2 ? "#FFB703" : "#FFF3B0"}
            opacity={0.85 * flicker}
          />
        );
      })}
      <circle r={70 * core} fill="#FFD166" opacity={0.9 * flicker} />
      <circle r={42 * core} fill="#FFFFFF" />
      {/* شرر معدن منصهر */}
      {Array.from({ length: 26 }).map((_, i) => {
        const a = random(`sp-a${i}`) * Math.PI * 2;
        const v = 6 + random(`sp-v${i}`) * 12;
        const px = Math.cos(a) * v * t;
        const py = Math.sin(a) * v * t + 0.35 * t * t;
        const o = interpolate(t, [0, 40], [1, 0], { extrapolateRight: "clamp" });
        return <circle key={i} cx={px} cy={py} r={4 + random(`sp-r${i}`) * 4} fill={i % 3 ? "#FF8C1A" : "#FFE066"} opacity={o} />;
      })}
    </g>
  );
};

/** شاشة قراءة جهاز الفحص: "---" ثم "0 V" أخضر */
export const TesterReadout: React.FC<{ x: number; y: number; at: number }> = ({ x, y, at }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - 8, fps, config: { damping: 14 } });
  const done = frame >= at;
  const phase = done ? "0 V" : ["L1-L2", "L2-L3", "L1-L3"][Math.floor(frame / 10) % 3];
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-160} y={-56} width={320} height={112} rx={18} fill="#1E2833" stroke={SAFETY.yellow} strokeWidth={6} />
      <text x={0} y={-16} textAnchor="middle" fontSize={22} fontWeight={700} fill="#AAB4C0">
        {done ? "ABSENCE OF VOLTAGE" : "TESTING " + phase}
      </text>
      <text x={0} y={34} textAnchor="middle" fontSize={50} fontWeight={900} fill={done ? "#5BE38A" : "#FFD27A"}>
        {done ? "0 V" : "· · ·"}
      </text>
    </g>
  );
};
