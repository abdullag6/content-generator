import React from "react";
import { interpolate, random, useCurrentFrame, useVideoConfig } from "remotion";
import { SAFETY, UI } from "../theme";

/** محوّل قدرة مغمور بالزيت: خزان، زعانف تبريد، عوازل جهد عالٍ، خزان تمدد (Conservator) */
export const Transformer: React.FC<{ x: number; y: number; scale?: number; leak?: boolean }> = ({
  x,
  y,
  scale = 1,
  leak,
}) => {
  const frame = useCurrentFrame();
  const leakW = leak ? interpolate(frame, [0, 60], [20, 260], { extrapolateRight: "clamp" }) : 0;
  return (
    <g transform={`translate(${x} ${y}) scale(${scale}) translate(-260 -520)`}>
      {/* بقعة زيت */}
      {leak ? <ellipse cx={260} cy={512} rx={leakW} ry={leakW / 9} fill="#3A2A12" opacity={0.85} /> : null}
      {/* قاعدة */}
      <rect x={60} y={480} width={400} height={30} rx={4} fill={UI.steelDark} />
      {/* زعانف تبريد */}
      {Array.from({ length: 6 }).map((_, i) => (
        <rect key={i} x={30 + i * 12} y={250} width={8} height={220} rx={3} fill={UI.steel} />
      ))}
      {Array.from({ length: 6 }).map((_, i) => (
        <rect key={`r${i}`} x={422 + i * 12} y={250} width={8} height={220} rx={3} fill={UI.steel} />
      ))}
      {/* الخزان */}
      <rect x={110} y={210} width={300} height={275} rx={10} fill="#9AA6B5" />
      <rect x={110} y={210} width={300} height={22} rx={6} fill={UI.steelDark} />
      <rect x={130} y={260} width={70} height={46} rx={4} fill="#E9EDF2" />
      <path d="M140 272 h50 M140 284 h36 M140 296 h44" stroke="#8A97A8" strokeWidth={4} />
      {/* لوحة تحذير جهد عالٍ */}
      <path d="M330 262 l30 52 h-60z" fill={SAFETY.yellow} stroke="#000" strokeWidth={4} strokeLinejoin="round" />
      <path d="M332 276 l-9 18 h8 l-4 14 l12 -20 h-8 l5 -12z" fill="#000" />
      {/* عوازل الجهد العالي */}
      {[180, 260, 340].map((cx) => (
        <g key={cx}>
          {Array.from({ length: 5 }).map((_, i) => (
            <ellipse key={i} cx={cx} cy={196 - i * 22} rx={20} ry={7} fill="#7B4A2A" />
          ))}
          <rect x={cx - 7} y={90} width={14} height={110} fill="#6A3E22" />
          <circle cx={cx} cy={86} r={8} fill="#B0B0B0" />
        </g>
      ))}
      {/* خزان التمدد */}
      <rect x={300} y={120} width={150} height={44} rx={22} fill="#A9B4C2" />
      <rect x={430} y={164} width={10} height={50} fill={UI.steelDark} />
    </g>
  );
};

/** حاوية نفايات معدنية (حريق صنف A للتدريب على الطفاية) */
export const WasteBin: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse cx={0} cy={4} rx={110} ry={10} fill="rgba(0,0,0,0.15)" />
    <path d="M-90 -170 L90 -170 L76 0 L-76 0 Z" fill="#6F7D8C" />
    <rect x={-98} y={-184} width={196} height={20} rx={6} fill="#56616E" />
    {[-50, 0, 50].map((dx) => (
      <rect key={dx} x={dx - 5} y={-150} width={10} height={130} rx={5} fill="rgba(0,0,0,0.12)" />
    ))}
    <path d="M-60 -184 l20 -24 l30 14 l26 -20 l30 22 l24 -10 l10 18z" fill="#E9E1CF" />
  </g>
);

/** لهب Flat متعدد الطبقات يتراقص بضوضاء ثابتة (حتمي للرندر) */
export const Fire: React.FC<{ x: number; y: number; size?: number; intensity?: number; seed?: string }> = ({
  x,
  y,
  size = 1,
  intensity = 1,
  seed = "f",
}) => {
  const frame = useCurrentFrame();
  const flames = [
    { dx: -60, s: 0.7, c: "#E63946" },
    { dx: 50, s: 0.8, c: "#E63946" },
    { dx: 0, s: 1.1, c: "#F77F00" },
    { dx: -25, s: 0.75, c: "#FCBF49" },
    { dx: 25, s: 0.6, c: "#FCBF49" },
    { dx: 0, s: 0.45, c: "#FFF3B0" },
  ];
  return (
    <g transform={`translate(${x} ${y}) scale(${size * intensity})`}>
      {flames.map((f, i) => {
        const r = random(`${seed}${i}`);
        const flick = 1 + Math.sin(frame / (3 + r * 2) + r * 10) * 0.12;
        const sway = Math.sin(frame / (5 + r * 3) + i) * 8;
        const h = 170 * f.s * flick;
        const w = 70 * f.s;
        return (
          <path
            key={i}
            transform={`translate(${f.dx} 0)`}
            d={`M${-w} 0 C${-w} ${-h * 0.45} ${sway - w * 0.3} ${-h * 0.6} ${sway} ${-h} C${sway + w * 0.3} ${-h * 0.6} ${w} ${-h * 0.45} ${w} 0 Z`}
            fill={f.c}
          />
        );
      })}
    </g>
  );
};

/** دخان: دوائر رمادية تصعد وتتلاشى */
export const Smoke: React.FC<{ x: number; y: number; amount?: number }> = ({ x, y, amount = 10 }) => {
  const frame = useCurrentFrame();
  return (
    <g transform={`translate(${x} ${y})`}>
      {Array.from({ length: amount }).map((_, i) => {
        const period = 90;
        const p = ((frame + i * (period / amount)) % period) / period;
        const r = random(`s${i}`);
        return (
          <circle
            key={i}
            cx={(r - 0.5) * 120 + Math.sin(p * 6 + i) * 30 + p * 80}
            cy={-p * 420}
            r={30 + p * 70}
            fill="#4A4A4A"
            opacity={(1 - p) * 0.35}
          />
        );
      })}
    </g>
  );
};

/** جزيئات رشّ (CO2/بودرة أو ماء) من نقطة باتجاه زاوية */
export const Spray: React.FC<{ x: number; y: number; angle: number; kind: "co2" | "water"; length?: number }> = ({
  x,
  y,
  angle,
  kind,
  length = 380,
}) => {
  const frame = useCurrentFrame();
  const color = kind === "co2" ? "#F2F4F7" : "#5DADE2";
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      {Array.from({ length: 28 }).map((_, i) => {
        const p = ((frame * 2 + i * 7) % 60) / 60;
        const spread = (random(`sp${i}`) - 0.5) * p * 140;
        return (
          <circle key={i} cx={p * length} cy={spread} r={6 + p * 18} fill={color} opacity={(1 - p) * 0.9} />
        );
      })}
    </g>
  );
};

/** ضوء إنذار دوّار */
export const AlarmLight: React.FC<{ x: number; y: number }> = ({ x, y }) => {
  const frame = useCurrentFrame();
  const on = Math.floor(frame / 8) % 2 === 0;
  return (
    <g transform={`translate(${x} ${y})`}>
      {on ? <circle r={70} fill={SAFETY.red} opacity={0.18} /> : null}
      <rect x={-22} y={0} width={44} height={14} rx={3} fill="#333" />
      <path d="M-18 0 a18 22 0 0 1 36 0z" fill={on ? "#FF3B3B" : "#8E1B1B"} />
    </g>
  );
};

/** نقطة نداء إنذار حريق (Manual Call Point) */
export const CallPoint: React.FC<{ x: number; y: number; pressed?: boolean }> = ({ x, y, pressed }) => {
  const frame = useCurrentFrame();
  // قبل الضغط: نبض يجذب العين للزر. بعده: وميض تأكيد
  const ring = pressed ? (Math.floor(frame / 6) % 2 === 0 ? 0.35 : 0) : 0.12 + ((Math.sin(frame / 7) + 1) / 2) * 0.2;
  return (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-58} y={-58} width={116} height={116} rx={16} fill={SAFETY.red} opacity={ring} />
    <rect x={-40} y={-40} width={80} height={80} rx={8} fill={SAFETY.red} />
    <rect x={-26} y={-26} width={52} height={52} rx={4} fill={pressed ? "#F2B5B5" : "#FFFFFF"} />
    <path d="M-12 -12 l24 24 M12 -12 l-24 24" stroke={SAFETY.red} strokeWidth={4} opacity={pressed ? 0 : 1} />
  </g>
  );
};

/** قاطع/مفتاح عزل (لوحة تحكم) */
export const IsolationPanel: React.FC<{ x: number; y: number; off: boolean }> = ({ x, y, off }) => {
  const frame = useCurrentFrame();
  // المؤشر الفعّال ينبض بهالة خفيفة
  const glow = 0.25 + ((Math.sin(frame / 6) + 1) / 2) * 0.35;
  return (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-90} y={-150} width={180} height={300} rx={10} fill="#D5DBE3" stroke={UI.steelDark} strokeWidth={6} />
    <circle cx={0} cy={-60} r={44} fill="#2B2B2B" />
    <rect x={-8} y={-100} width={16} height={80} rx={6} fill={SAFETY.yellow} transform={`rotate(${off ? 90 : 0} 0 -60)`} />
    <circle cx={off ? 40 : -40} cy={50} r={26} fill={off ? SAFETY.green : SAFETY.red} opacity={glow} />
    <circle cx={-40} cy={50} r={14} fill={off ? "#3A3A3A" : SAFETY.red} />
    <circle cx={40} cy={50} r={14} fill={off ? SAFETY.green : "#3A3A3A"} />
    <rect x={-50} y={90} width={100} height={30} rx={4} fill="#FFFFFF" />
    <text x={0} y={113} textAnchor="middle" fontSize={22} fontWeight={900} fill={UI.ink}>
      {off ? "OFF" : "ON"}
    </text>
  </g>
  );
};

/** خلفية ساحة المحطة: سماء، أبراج نقل، سياج، أرضية حصى */
export const PlantYard: React.FC<{ dark?: boolean }> = ({ dark }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps;
  const sky = dark ? "#2A3242" : UI.sky;
  const cloud = dark ? "rgba(255,255,255,0.05)" : "rgba(255,255,255,0.75)";
  const steam = dark ? "rgba(200,210,225,0.18)" : "rgba(255,255,255,0.8)";
  // تأرجح خط النقل مع الريح
  const sag = 420 + Math.sin(sec * 0.8) * 8;
  // ضوء تحذير الطيران أعلى البرج: يومض مرة كل ثانيتين تقريباً
  const beacon = (sec % 2) < 0.35;
  return (
    <g>
      <rect width={1920} height={1080} fill={sky} />
      {/* غيوم تنجرف ببطء وتلتف عند الحافة */}
      {[
        { y: 120, s: 1.1, v: 14, o: 0 },
        { y: 210, s: 0.75, v: 22, o: 700 },
        { y: 90, s: 0.6, v: 9, o: 1400 },
      ].map((c, i) => {
        const x = ((c.o + sec * c.v) % 2300) - 250;
        return (
          <g key={i} transform={`translate(${x} ${c.y}) scale(${c.s})`} fill={cloud}>
            <ellipse cx={0} cy={0} rx={120} ry={34} />
            <ellipse cx={-50} cy={-18} rx={60} ry={36} />
            <ellipse cx={40} cy={-26} rx={70} ry={44} />
          </g>
        );
      })}
      {/* بخار يتصاعد من المداخن */}
      {[1490, 1610].map((sx, k) =>
        Array.from({ length: 6 }).map((_, i) => {
          const period = 4 + k;
          const p = ((sec + (i * period) / 6) % period) / period;
          const top = k === 0 ? 180 : 220;
          return (
            <circle
              key={`${k}${i}`}
              cx={sx + Math.sin(p * 5 + i) * 14 + p * 90}
              cy={top - p * 200}
              r={18 + p * 46}
              fill={steam}
              opacity={(1 - p) * (p < 0.08 ? p / 0.08 : 1)}
            />
          );
        }),
      )}
      {/* مبنى المحطة والمداخن */}
      <rect x={1380} y={380} width={420} height={420} fill={dark ? "#3A4456" : "#B9C5D2"} />
      <rect x={1460} y={180} width={60} height={220} fill={dark ? "#444F63" : "#A8B5C3"} />
      <rect x={1580} y={220} width={60} height={180} fill={dark ? "#444F63" : "#A8B5C3"} />
      {Array.from({ length: 4 }).map((_, i) => (
        <rect key={i} x={1410 + i * 95} y={450} width={60} height={40} fill={dark ? "#556178" : "#DDE5EC"} />
      ))}
      {/* برج نقل */}
      <g stroke={dark ? "#5A6478" : "#8D99A8"} strokeWidth={6} fill="none">
        <path d="M180 800 L250 300 L320 800 M200 650 H300 M215 520 H285 M230 410 H270 M150 360 H350 M170 440 H330" />
        <path d="M200 650 L285 520 M300 650 L215 520" />
      </g>
      <path d={`M150 360 Q 700 ${sag} 1380 400`} stroke={dark ? "#5A6478" : "#8D99A8"} strokeWidth={3} fill="none" />
      <circle cx={250} cy={296} r={beacon ? 9 : 6} fill={beacon ? "#FF3B3B" : "#7A1E1E"} />
      {beacon ? <circle cx={250} cy={296} r={26} fill="#FF3B3B" opacity={0.2} /> : null}
      {/* سياج */}
      <g stroke={dark ? "#4E586A" : "#9AA5B1"} strokeWidth={4}>
        <path d="M0 720 H1920" />
        {Array.from({ length: 33 }).map((_, i) => (
          <path key={i} d={`M${i * 60} 640 V800`} />
        ))}
      </g>
      {/* أرضية */}
      <rect y={790} width={1920} height={290} fill={dark ? "#3B3A36" : UI.ground} />
      <rect y={790} width={1920} height={10} fill={dark ? "#2E2D2A" : "#B4AC9C"} />
    </g>
  );
};
