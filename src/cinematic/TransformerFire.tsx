import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, random, staticFile, useCurrentFrame } from "remotion";

/**
 * فيلم قصير: حريق محوّل خيالي في محطة غاز (20 ث، 9:16، 24 fps، بلا نص أو تعليق).
 * عالم واحد ثابت بإحداثيات العالم (4000×2600)، وكل لقطة = كاميرا (مركز + تكبير).
 * لذلك هندسة المحوّل والإضاءة واتجاه الريح (يسار ← يمين) متطابقة في كل اللقطات.
 * حالة الحريق دالة على الزمن الكلي، فتتطابق بين القطعات.
 */

export const FILM = { fps: 24, frames: 480, width: 1080, height: 1920 };
const S = (sec: number) => Math.round(sec * FILM.fps);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// ── معالم العالم ──
const TX = { x0: 1700, x1: 2300, top: 1150, base: 1580 };
const BUSH = [1820, 2000, 2180];
const FAULT = { x: 2180, y: 1140 }; // قاعدة العازل الأيمن
const FAULT_F = S(5); // لحظة الوميض
const FIRE_F = S(7); // بداية ظهور اللهب
const ALARM_F = S(8);
const TRUCK = { enter: S(12), stop: S(15), stopX: 1250, y: 2400 };

/** نمو الحريق (0..1) — محدود بالجزء العلوي الأيمن من الخزان */
const fireGrowth = (f: number) => interpolate(f, [FIRE_F, S(12), S(20)], [0.12, 0.85, 1], clamp);

// ───────────── عناصر العالم ─────────────

const Sky: React.FC = () => (
  <g>
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#AFC3D3" />
        <stop offset="0.6" stopColor="#D9DCD2" />
        <stop offset="1" stopColor="#F0DFC0" />
      </linearGradient>
      <radialGradient id="sun" cx="0.12" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#FFE7B8" stopOpacity="0.85" />
        <stop offset="1" stopColor="#FFE7B8" stopOpacity="0" />
      </radialGradient>
    </defs>
    <rect x={-2000} y={-3000} width={8000} height={4600} fill="url(#sky)" />
    <rect x={-2000} y={-1000} width={6000} height={2600} fill="url(#sun)" />
  </g>
);

/** سحب رقيقة تنجرف مع الريح */
const Clouds: React.FC<{ f: number }> = ({ f }) => (
  <g fill="#FFFFFF" opacity={0.55}>
    {[
      { x: 300, y: 300, s: 1.4 },
      { x: 1900, y: 160, s: 1 },
      { x: 3200, y: 420, s: 1.2 },
      { x: 1000, y: -400, s: 1.6 },
      { x: 2600, y: -700, s: 1.3 },
    ].map((c, i) => (
      <g key={i} transform={`translate(${c.x + f * 0.6} ${c.y}) scale(${c.s})`}>
        <ellipse rx={260} ry={46} />
        <ellipse cx={-110} cy={-24} rx={130} ry={52} />
        <ellipse cx={90} cy={-36} rx={150} ry={62} />
      </g>
    ))}
  </g>
);

/** مباني التوليد والمداخن البعيدة، مع أعمدة عادم خفيفة تميل يميناً */
const Distant: React.FC<{ f: number }> = ({ f }) => {
  const stacks = [
    { x: 760, top: 640, w: 70 },
    { x: 900, top: 700, w: 70 },
    { x: 3140, top: 600, w: 80 },
  ];
  return (
    <g>
      {/* مبانٍ */}
      <rect x={250} y={1150} width={1000} height={320} fill="#A7AFB6" />
      <rect x={420} y={1040} width={420} height={140} fill="#9DA6AE" />
      <rect x={2750} y={1120} width={1050} height={350} fill="#A3ACB4" />
      <rect x={3000} y={1010} width={520} height={140} fill="#99A3AB" />
      {Array.from({ length: 14 }).map((_, i) => (
        <rect key={i} x={300 + i * 68} y={1210} width={36} height={16} fill="#B9C0C6" />
      ))}
      {Array.from({ length: 14 }).map((_, i) => (
        <rect key={`b${i}`} x={2800 + i * 70} y={1190} width={36} height={16} fill="#B6BEC4" />
      ))}
      {/* مداخن */}
      {stacks.map((s, i) => (
        <g key={i}>
          <rect x={s.x - s.w / 2} y={s.top} width={s.w} height={1470 - s.top} fill="#9AA3AB" />
          <rect x={s.x - s.w / 2 - 6} y={s.top} width={s.w + 12} height={22} fill="#8A939B" />
          {/* بخار عادم هادئ (تشغيل طبيعي) */}
          {Array.from({ length: 7 }).map((_, k) => {
            const period = 140;
            const p = ((f + k * (period / 7) + i * 40) % period) / period;
            return (
              <circle
                key={k}
                cx={s.x + p * 260 + Math.sin(p * 6 + k) * 10}
                cy={s.top - p * 260}
                r={26 + p * 70}
                fill="#F4F2EE"
                opacity={(1 - p) * 0.5}
              />
            );
          })}
        </g>
      ))}
    </g>
  );
};

/** جدار فصل الحريق الخرساني خلف المحوّل */
const FireWall: React.FC<{ glow: number }> = ({ glow }) => (
  <g>
    <rect x={1420} y={1000} width={1160} height={620} fill="#B9B4AA" />
    {Array.from({ length: 6 }).map((_, i) => (
      <rect key={i} x={1420 + i * 193} y={1000} width={4} height={620} fill="#A29C91" />
    ))}
    <rect x={1410} y={990} width={1180} height={22} fill="#A9A397" />
    {/* انعكاس اللهب على الجدار */}
    {glow > 0 ? <ellipse cx={2230} cy={1150} rx={420} ry={260} fill="#FF8A2A" opacity={glow * 0.32} /> : null}
  </g>
);

const Gravel: React.FC = () => (
  <g>
    <rect x={-2000} y={1460} width={8000} height={2000} fill="#BDB4A3" />
    {Array.from({ length: 420 }).map((_, i) => (
      <circle
        key={i}
        cx={-400 + random(`gx${i}`) * 4800}
        cy={1600 + random(`gy${i}`) * 900}
        r={3 + random(`gr${i}`) * 6}
        fill={i % 3 ? "#A89F8D" : "#CFC7B7"}
      />
    ))}
  </g>
);

/** حوض الاحتواء الخرساني */
const Basin: React.FC = () => (
  <g>
    <rect x={1480} y={1540} width={1040} height={100} fill="#CFCBC2" />
    <rect x={1480} y={1540} width={1040} height={16} fill="#E2DED6" />
    <rect x={1480} y={1640} width={1040} height={14} fill="rgba(0,0,0,0.12)" />
  </g>
);

/** المحوّل: خزان رمادي، مشعّات تبريد على الجانبين، ثلاثة عوازل بنية، خزان تمدد */
const Transformer: React.FC<{ f: number; heat: number }> = ({ f, heat }) => {
  const scorch = interpolate(f, [FIRE_F, S(14)], [0, 1], clamp);
  return (
    <g>
      {/* ظل نحو اليمين (الشمس منخفضة من اليسار) */}
      <polygon points={`${TX.x0},${TX.base} ${TX.x1 + 260},${TX.base} ${TX.x1 + 160},${TX.base + 40} ${TX.x0},${TX.base + 40}`} fill="rgba(60,50,40,0.25)" />
      {/* مشعّات يسار ويمين */}
      {[1555, 2310].map((rx, side) => (
        <g key={rx}>
          <rect x={rx} y={1190} width={135} height={18} fill="#7E878F" />
          <rect x={rx} y={1520} width={135} height={18} fill="#7E878F" />
          {Array.from({ length: 9 }).map((_, i) => (
            <rect
              key={i}
              x={rx + 4 + i * 14.5}
              y={1200}
              width={9}
              height={330}
              rx={3}
              fill={side === 0 ? (i % 2 ? "#8E979F" : "#A3ABB2") : i % 2 ? "#858E96" : "#99A1A8"}
            />
          ))}
        </g>
      ))}
      {/* الخزان */}
      <rect x={TX.x0} y={TX.top} width={TX.x1 - TX.x0} height={TX.base - TX.top} fill="#9AA2A9" />
      <rect x={TX.x0} y={TX.top} width={90} height={TX.base - TX.top} fill="#AEB5BB" />
      <rect x={TX.x1 - 70} y={TX.top} width={70} height={TX.base - TX.top} fill="#8A9299" />
      {[1240, 1360, 1480].map((y) => (
        <rect key={y} x={TX.x0} y={y} width={TX.x1 - TX.x0} height={10} fill="#8C949B" />
      ))}
      <rect x={TX.x0 - 12} y={TX.top - 14} width={TX.x1 - TX.x0 + 24} height={26} fill="#868E95" />
      {/* لوحة بيانات وصمام */}
      <rect x={1780} y={1300} width={110} height={70} fill="#C9CED2" />
      <circle cx={2120} cy={1460} r={22} fill="#6E767D" />
      {/* اسوداد الجزء العلوي الأيمن مع الحريق */}
      <rect x={2060} y={TX.top} width={240} height={190} fill="#2A2522" opacity={scorch * 0.55} />
      {/* خزان التمدد */}
      <rect x={1640} y={930} width={240} height={90} rx={45} fill="#A0A8AF" />
      <rect x={1700} y={1020} width={14} height={120} fill="#7E878F" />
      {/* العوازل */}
      {BUSH.map((bx) => (
        <g key={bx}>
          <rect x={bx - 26} y={1120} width={52} height={24} fill="#6E767D" />
          {Array.from({ length: 8 }).map((_, i) => (
            <ellipse key={i} cx={bx} cy={1110 - i * 30} rx={34 - i * 1.2} ry={11} fill={i % 2 ? "#7A4A2C" : "#8B5634"} />
          ))}
          <rect x={bx - 12} y={860} width={24} height={250} fill="#6F4226" />
          <rect x={bx - 6} y={820} width={12} height={44} fill="#B8B8B8" />
          <circle cx={bx} cy={815} r={11} fill="#C9C9C9" />
          {/* موصل علوي */}
          <path d={`M${bx} 812 L${bx + 240} 520`} stroke="#5C646B" strokeWidth={6} />
        </g>
      ))}
      {/* انعكاس اللهب المتراقص على المعدن الرمادي */}
      {heat > 0 ? (
        <g>
          <rect x={TX.x0} y={TX.top} width={TX.x1 - TX.x0} height={TX.base - TX.top} fill="#FF7A1A" opacity={heat * (0.16 + 0.08 * Math.sin(f / 2.3))} />
          <rect x={2310} y={1190} width={135} height={350} fill="#FF8A2A" opacity={heat * (0.2 + 0.1 * Math.sin(f / 1.7 + 1))} />
        </g>
      ) : null}
    </g>
  );
};

/** لهب طبقي يتراقص ويميل مع الريح نحو اليمين */
const Flame: React.FC<{ x: number; y: number; size: number; f: number; seed: string }> = ({ x, y, size, f, seed }) => {
  if (size <= 0.01) return null;
  const layers = [
    { dx: -40, s: 0.75, c: "#D9381E" },
    { dx: 38, s: 0.85, c: "#E8551C" },
    { dx: 0, s: 1.15, c: "#F7801A" },
    { dx: -15, s: 0.8, c: "#FDB034" },
    { dx: 14, s: 0.6, c: "#FFD45C" },
    { dx: 0, s: 0.4, c: "#FFF2B0" },
  ];
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <ellipse cx={0} cy={-40} rx={120} ry={90} fill="#FF8A2A" opacity={0.25} />
      {layers.map((l, i) => {
        const r = random(`${seed}${i}`);
        const flick = 1 + Math.sin(f / (1.6 + r) + r * 9) * 0.14 + Math.sin(f / 0.9 + i) * 0.05;
        const lean = 26 + Math.sin(f / (3 + r * 2) + i) * 10; // الريح يميناً
        const h = 190 * l.s * flick;
        const w = 62 * l.s;
        return (
          <path
            key={i}
            transform={`translate(${l.dx} 0)`}
            d={`M${-w} 0 C${-w} ${-h * 0.45} ${lean - w * 0.3} ${-h * 0.62} ${lean} ${-h} C${lean + w * 0.3} ${-h * 0.62} ${w} ${-h * 0.42} ${w} 0 Z`}
            fill={l.c}
          />
        );
      })}
    </g>
  );
};

/** دخان: نفثة الخلل ثم عمود كثيف يصعد ثم ينثني يميناً */
const Smoke: React.FC<{ f: number }> = ({ f }) => {
  const puffs: React.ReactNode[] = [];
  // نفثة صغيرة بعد الوميض
  if (f >= FAULT_F) {
    for (let i = 0; i < 6; i++) {
      const t = (f - FAULT_F - i * 3) / 60;
      if (t < 0 || t > 1.6) continue;
      puffs.push(
        <circle
          key={`p${i}`}
          cx={FAULT.x + 20 + t * 180 + i * 6}
          cy={FAULT.y - 20 - t * 110}
          r={18 + t * 60}
          fill="#3A3633"
          opacity={Math.max(0, 0.75 - t * 0.45)}
        />,
      );
    }
  }
  const g = fireGrowth(f);
  if (f >= FIRE_F - 6) {
    const n = 34;
    const period = 150;
    for (let i = 0; i < n; i++) {
      const p = ((f + i * (period / n)) % period) / period;
      const born = f - p * period;
      if (born < FIRE_F - 6) continue;
      const h = p * 1500;
      // يصعد عمودياً ثم ينحني مع الريح
      const bend = Math.max(0, h - 250) * 0.55 + Math.max(0, h - 700) * 0.4;
      const r = random(`sm${i}`);
      puffs.push(
        <circle
          key={`s${i}`}
          cx={2150 + (r - 0.5) * 120 + bend + Math.sin(p * 7 + i) * 30}
          cy={1150 - h}
          r={(50 + p * 260) * (0.6 + g * 0.5)}
          fill={i % 3 ? "#2B2724" : "#3D3834"}
          opacity={(1 - p) * 0.8 * Math.min(1, g * 1.6)}
        />,
      );
    }
  }
  return <g filter="url(#smokeBlur)">{puffs}</g>;
};

/** الوميض الكهربائي الأزرق-الأبيض (قصير جداً) */
const FaultFlash: React.FC<{ f: number }> = ({ f }) => {
  const t = f - FAULT_F;
  if (t < 0 || t > 4) return null;
  const k = t === 0 ? 0.7 : t <= 2 ? 1 : 0.35;
  return (
    <g transform={`translate(${FAULT.x} ${FAULT.y - 10})`}>
      <circle r={260 * k} fill="#CFE8FF" opacity={0.35 * k} />
      <circle r={110 * k} fill="#E9F4FF" opacity={0.8 * k} />
      <circle r={45 * k} fill="#FFFFFF" />
      {Array.from({ length: 7 }).map((_, i) => {
        const a = random(`fl${i}${t}`) * Math.PI * 2;
        const len = 80 + random(`fll${i}${t}`) * 120;
        return (
          <path
            key={i}
            d={`M0 0 L${Math.cos(a) * len * 0.5 + 12} ${Math.sin(a) * len * 0.5 - 10} L${Math.cos(a) * len} ${Math.sin(a) * len}`}
            stroke="#F2F8FF"
            strokeWidth={5}
            fill="none"
          />
        );
      })}
    </g>
  );
};

/** ضوء إنذار الموقع على الجدار */
const Beacon: React.FC<{ f: number }> = ({ f }) => {
  const on = f >= ALARM_F && Math.floor((f - ALARM_F) / 6) % 2 === 0;
  return (
    <g transform="translate(1470 1060)">
      <rect x={-18} y={0} width={36} height={14} fill="#555" />
      <path d="M-15 0 a15 18 0 0 1 30 0z" fill={on ? "#FF3B30" : "#7A2620"} />
      {on ? <circle r={70} fill="#FF3B30" opacity={0.25} /> : null}
    </g>
  );
};

/** السياج الشبكي المحيط بالساحة */
const Fence: React.FC<{ blur?: boolean }> = ({ blur }) => (
  <g filter={blur ? "url(#dof)" : undefined}>
    <defs>
      <pattern id="mesh" width="34" height="34" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <path d="M0 0 V34 M0 0 H34" stroke="#7C8288" strokeWidth={3} />
      </pattern>
    </defs>
    <rect x={-1000} y={1750} width={6000} height={250} fill="url(#mesh)" opacity={0.55} />
    <rect x={-1000} y={1742} width={6000} height={10} fill="#8C9298" />
    {Array.from({ length: 26 }).map((_, i) => (
      <rect key={i} x={-1000 + i * 240} y={1730} width={14} height={280} fill="#80868C" />
    ))}
  </g>
);

const Road: React.FC = () => (
  <g>
    <rect x={-3000} y={2100} width={10000} height={420} fill="#5E5F5F" />
    <rect x={-3000} y={2100} width={10000} height={14} fill="#8B8A86" />
    {Array.from({ length: 40 }).map((_, i) => (
      <rect key={i} x={-3000 + i * 260} y={2320} width={140} height={14} fill="#E8E2C8" opacity={0.8} />
    ))}
    <rect x={-3000} y={2520} width={10000} height={4000} fill="#B8AF9E" />
  </g>
);

/** سيارة إطفاء صناعية حمراء بأضواء طوارئ */
const FireEngine: React.FC<{ f: number; x: number; moving: boolean }> = ({ f, x, moving }) => {
  const flash = Math.floor(f / 4) % 2 === 0;
  const wheelRot = moving ? f * 22 : 0;
  return (
    <g transform={`translate(${x} ${TRUCK.y})`}>
      <ellipse cx={0} cy={6} rx={460} ry={22} fill="rgba(0,0,0,0.3)" />
      {/* الصندوق الخلفي */}
      <rect x={-430} y={-330} width={600} height={270} rx={14} fill="#B3171C" />
      <rect x={-430} y={-150} width={600} height={18} fill="#E9E3D2" />
      {Array.from({ length: 4 }).map((_, i) => (
        <rect key={i} x={-410 + i * 145} y={-310} width={125} height={140} rx={8} fill="#9C1418" />
      ))}
      {/* سلم على السطح */}
      <rect x={-420} y={-360} width={560} height={14} fill="#C9CDD1" />
      {Array.from({ length: 12 }).map((_, i) => (
        <rect key={i} x={-410 + i * 46} y={-366} width={8} height={26} fill="#AEB3B8" />
      ))}
      {/* الكابينة (متجهة يميناً) */}
      <path d="M170 -60 V-300 H330 Q380 -300 400 -240 L430 -150 V-60 Z" fill="#C51A20" />
      <path d="M200 -280 H320 Q350 -280 368 -236 L388 -180 H200 Z" fill="#2E3A44" />
      <rect x={410} y={-110} width={26} height={30} rx={6} fill="#FFF3C4" />
      <rect x={170} y={-80} width={265} height={20} fill="#8F1216" />
      {/* شريط الأضواء */}
      <rect x={210} y={-318} width={150} height={20} rx={8} fill="#333" />
      <rect x={216} y={-316} width={66} height={16} rx={6} fill={flash ? "#FF2A2A" : "#5A1010"} />
      <rect x={288} y={-316} width={66} height={16} rx={6} fill={flash ? "#4A1010" : "#3A7BFF"} />
      {flash ? <circle cx={249} cy={-308} r={120} fill="#FF2A2A" opacity={0.22} /> : <circle cx={321} cy={-308} r={120} fill="#3A7BFF" opacity={0.2} />}
      <rect x={-430} y={-330} width={20} height={20} fill={flash ? "#FF2A2A" : "#5A1010"} />
      {/* العجلات */}
      {[-300, -110, 330].map((wx) => (
        <g key={wx} transform={`translate(${wx} -40)`}>
          <circle r={58} fill="#1E1E1E" />
          <circle r={28} fill="#9AA0A6" />
          <g transform={`rotate(${wheelRot})`}>
            <rect x={-4} y={-26} width={8} height={52} fill="#5E646A" />
            <rect x={-26} y={-4} width={52} height={8} fill="#5E646A" />
          </g>
        </g>
      ))}
    </g>
  );
};

/** العالم كاملاً: الطبقات من الخلف للأمام */
const World: React.FC<{ f: number; fenceBlur?: boolean; showTruck?: boolean }> = ({ f, fenceBlur, showTruck }) => {
  const g = f >= FIRE_F ? fireGrowth(f) : 0;
  const heat = g;
  const truckX = interpolate(f, [TRUCK.enter, TRUCK.stop], [-900, TRUCK.stopX], { ...clamp, easing: Easing.out(Easing.cubic) });
  return (
    <g>
      <Sky />
      <Clouds f={f} />
      <Distant f={f} />
      <Gravel />
      <FireWall glow={heat} />
      <Beacon f={f} />
      <Basin />
      <Transformer f={f} heat={heat} />
      <Smoke f={f} />
      {/* اللهب: عند قاعدة العازل ثم يمتد على الجزء العلوي الأيمن من الخزان */}
      <Flame x={FAULT.x} y={FAULT.y + 6} size={f >= FIRE_F ? interpolate(f, [FIRE_F, FIRE_F + 12], [0.1, 0.35], clamp) + g * 0.65 : 0} f={f} seed="a" />
      <Flame x={2250} y={1175} size={interpolate(g, [0.3, 1], [0, 0.8], clamp)} f={f} seed="b" />
      <Flame x={2090} y={1160} size={interpolate(g, [0.45, 1], [0, 0.6], clamp)} f={f} seed="c" />
      <Flame x={2290} y={1290} size={interpolate(g, [0.6, 1], [0, 0.45], clamp)} f={f} seed="d" />
      <FaultFlash f={f} />
      <Fence blur={fenceBlur} />
      <Road />
      {showTruck && f >= TRUCK.enter ? <FireEngine f={f} x={truckX} moving={f < TRUCK.stop} /> : null}
    </g>
  );
};

// ───────────── الكاميرات واللقطات ─────────────

type Cam = { cx: number; cy: number; z: number };
const camAt = (f: number, from: number, to: number, a: Cam, b: Cam, ease = Easing.inOut(Easing.quad)): Cam => {
  const p = interpolate(f, [from, to], [0, 1], { ...clamp, easing: ease });
  return { cx: a.cx + (b.cx - a.cx) * p, cy: a.cy + (b.cy - a.cy) * p, z: a.z + (b.z - a.z) * p };
};

const SHOTS = [
  { from: 0, to: S(4) },
  { from: S(4), to: S(7) },
  { from: S(7), to: S(12) },
  { from: S(12), to: S(16) },
  { from: S(16), to: S(20) },
];

const cameraFor = (f: number): { cam: Cam; shot: number } => {
  if (f < SHOTS[1].from) return { shot: 0, cam: camAt(f, 0, SHOTS[0].to, { cx: 2000, cy: 1400, z: 0.6 }, { cx: 2000, cy: 1360, z: 0.74 }) };
  if (f < SHOTS[2].from)
    return { shot: 1, cam: camAt(f, SHOTS[1].from, SHOTS[1].to, { cx: 2170, cy: 1060, z: 2.5 }, { cx: 2175, cy: 1065, z: 2.7 }) };
  if (f < SHOTS[3].from)
    return { shot: 2, cam: camAt(f, SHOTS[2].from, SHOTS[2].to, { cx: 2130, cy: 1180, z: 1.15 }, { cx: 2080, cy: 1120, z: 0.85 }) };
  if (f < SHOTS[4].from) return { shot: 3, cam: camAt(f, SHOTS[3].from, SHOTS[3].to, { cx: 1750, cy: 1700, z: 0.42 }, { cx: 1720, cy: 1720, z: 0.45 }) };
  return { shot: 4, cam: camAt(f, SHOTS[4].from, SHOTS[4].to, { cx: 2050, cy: 1420, z: 0.62 }, { cx: 2250, cy: 760, z: 0.6 }) };
};

/** اهتزاز كاميرا محمولة خفيف */
const shake = (f: number, amp: number) => ({
  x: (Math.sin(f / 7.3) + Math.sin(f / 3.1) * 0.4) * amp,
  y: (Math.cos(f / 6.1) + Math.sin(f / 2.7) * 0.3) * amp,
});

// ───────────── اللقطة 5: رجال الإطفاء من الخلف (طبقة أمامية) ─────────────

const Firefighter: React.FC<{ x: number; y: number; scale: number; f: number; radio?: boolean; seed: string }> = ({ x, y, scale, f, radio, seed }) => {
  const breathe = Math.sin(f / 14 + random(seed) * 6) * 4;
  const raise = radio ? interpolate(f, [S(16.9), S(17.6)], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) }) : 0;
  const coat = "#C7A86A";
  const coatDark = "#A88C55";
  const stripe = "#E8E35A";
  return (
    <g transform={`translate(${x} ${y + breathe}) scale(${scale})`}>
      {/* الساقان */}
      <rect x={-120} y={420} width={110} height={420} rx={30} fill={coatDark} />
      <rect x={10} y={420} width={110} height={420} rx={30} fill={coatDark} />
      <rect x={-120} y={640} width={110} height={26} fill={stripe} />
      <rect x={10} y={640} width={110} height={26} fill={stripe} />
      {/* الذراع اليسرى */}
      <g transform="translate(-170 60) rotate(8)">
        <rect x={-45} y={0} width={90} height={360} rx={40} fill={coat} />
        <rect x={-45} y={230} width={90} height={24} fill={stripe} />
        <circle cx={0} cy={372} r={42} fill="#2A2A2A" />
      </g>
      {/* الذراع اليمنى ترفع اللاسلكي */}
      <g transform={`translate(170 60) rotate(${interpolate(raise, [0, 1], [-8, -150])})`}>
        <rect x={-45} y={0} width={90} height={190} rx={40} fill={coat} />
        <rect x={-45} y={120} width={90} height={24} fill={stripe} />
        <g transform={`translate(0 175) rotate(${interpolate(raise, [0, 1], [0, 120])})`}>
          <rect x={-42} y={-10} width={84} height={190} rx={38} fill={coat} />
          <circle cx={0} cy={186} r={42} fill="#2A2A2A" />
          {radio ? (
            <g transform="translate(0 200)">
              <rect x={-24} y={-20} width={48} height={96} rx={8} fill="#1C1C1C" />
              <rect x={10} y={-62} width={8} height={46} fill="#1C1C1C" />
              <rect x={-14} y={0} width={28} height={20} fill="#3C5A3C" opacity={raise} />
            </g>
          ) : null}
        </g>
      </g>
      {/* الجذع (معطف واقٍ) */}
      <rect x={-200} y={20} width={400} height={460} rx={70} fill={coat} />
      <rect x={-200} y={330} width={400} height={34} fill={stripe} />
      <rect x={-200} y={364} width={400} height={10} fill="#C9C9C9" />
      {/* جهاز التنفس (أسطوانة على الظهر + أحزمة) */}
      <rect x={-150} y={10} width={30} height={400} rx={12} fill="#2B2B2B" />
      <rect x={120} y={10} width={30} height={400} rx={12} fill="#2B2B2B" />
      <rect x={-82} y={-10} width={164} height={420} rx={80} fill="#C9C9C9" />
      <rect x={-82} y={-10} width={50} height={420} rx={25} fill="#E2E2E2" />
      <rect x={-82} y={330} width={164} height={22} fill="#E8B21F" />
      <rect x={-20} y={400} width={40} height={50} rx={8} fill="#4A4A4A" />
      {/* الخوذة من الخلف مع واقي الرقبة */}
      <path d="M-120 -40 Q-130 -190 0 -200 Q130 -190 120 -40 Z" fill="#1E1E1E" />
      <path d="M-150 -40 H150 Q160 -10 120 10 H-120 Q-160 -10 -150 -40 Z" fill="#141414" />
      <rect x={-118} y={-110} width={236} height={22} fill={stripe} />
      <path d="M-110 0 H110 V60 Q0 80 -110 60 Z" fill="#B58F4E" />
    </g>
  );
};

/** حافة سيارة الإطفاء المتوقفة بجانبهم (يسار الكادر) */
const TruckSide: React.FC<{ f: number; dy: number }> = ({ f, dy }) => {
  const flash = Math.floor(f / 4) % 2 === 0;
  return (
    <g transform={`translate(0 ${dy})`}>
      <rect x={-200} y={760} width={420} height={1300} fill="#B3171C" />
      <rect x={-200} y={1300} width={420} height={36} fill="#E9E3D2" />
      <rect x={-160} y={820} width={330} height={420} rx={14} fill="#9C1418" />
      <rect x={-160} y={1400} width={330} height={420} rx={14} fill="#9C1418" />
      <rect x={140} y={790} width={60} height={36} rx={8} fill={flash ? "#FF2A2A" : "#5A1010"} />
      {flash ? <circle cx={170} cy={808} r={160} fill="#FF2A2A" opacity={0.25} /> : null}
      <rect x={200} y={760} width={24} height={1300} fill="#7E1014" />
    </g>
  );
};

// ───────────── التركيب ─────────────

export const TransformerFireFilm: React.FC = () => {
  const f = useCurrentFrame();
  const { cam, shot } = cameraFor(f);
  const sh = shake(f, shot >= 2 ? 3 : 1.2);
  const tilt = shot === 4 ? interpolate(f, [SHOTS[4].from, SHOTS[4].to], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) }) : 0;
  const view = `translate(${540 + sh.x} ${960 + sh.y}) scale(${cam.z}) translate(${-cam.cx} ${-cam.cy})`;
  const fireOn = f >= FIRE_F;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <svg viewBox="0 0 1080 1920" style={{ width: "100%", height: "100%" }}>
        <defs>
          <filter id="smokeBlur" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="14" />
          </filter>
          <filter id="dof">
            <feGaussianBlur stdDeviation="5" />
          </filter>
          <filter id="grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={f % 50} />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <radialGradient id="vignette" cx="0.5" cy="0.5" r="0.75">
            <stop offset="0.55" stopColor="#000" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity="0.55" />
          </radialGradient>
        </defs>
        <g transform={view}>
          <World f={f} fenceBlur={shot === 0} showTruck={shot >= 3} />
        </g>
        {/* اللقطة 5: رجال الإطفاء وحافة السيارة في المقدمة، وتنزل مع إمالة الكاميرا للأعلى */}
        {shot === 4 ? (
          <g>
            <TruckSide f={f} dy={tilt * 380} />
            <Firefighter x={360} y={1250 + tilt * 420} scale={0.95} f={f} seed="ff1" />
            <Firefighter x={700} y={1290 + tilt * 440} scale={0.9} f={f} radio seed="ff2" />
          </g>
        ) : null}
        {/* تدرج لوني دافئ لضوء العصر + وهج الحريق */}
        <rect width={1080} height={1920} fill="#FFB36B" opacity={0.08} />
        {fireOn && shot !== 1 ? <rect width={1080} height={1920} fill="#FF6A1A" opacity={0.04 + 0.02 * Math.sin(f / 2)} /> : null}
        {/* وميض الخلل يضيء الكادر كله لحظياً */}
        {f >= FAULT_F && f <= FAULT_F + 2 ? <rect width={1080} height={1920} fill="#DDEEFF" opacity={0.35} /> : null}
        <rect width={1080} height={1920} fill="url(#vignette)" />
        <rect width={1080} height={1920} filter="url(#grain)" opacity={0.07} />
      </svg>
      <Audio src={staticFile("sfx/transformer-fire/mix.wav")} />
    </AbsoluteFill>
  );
};
