import React from "react";
import { SAFETY } from "../theme";
import { useT } from "../i18n";
import type { ExtinguisherKind, FireClass } from "../types";

/**
 * رموز أصناف الحريق حسب NFPA 10 (الأشكال الملونة):
 * A مثلث أخضر · B مربع أحمر · C دائرة زرقاء · D نجمة صفراء · K سداسي أسود
 */
export const CLASS_STYLE: Record<FireClass, { fill: string; text: string }> = {
  A: { fill: "#00A651", text: "#FFFFFF" },
  B: { fill: "#ED1C24", text: "#FFFFFF" },
  C: { fill: "#0072BC", text: "#FFFFFF" },
  D: { fill: "#FFD200", text: "#000000" },
  K: { fill: "#1A1A1A", text: "#FFFFFF" },
};

const star = (r: number, ir: number) => {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : ir;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    pts.push(`${50 + rad * Math.cos(a)},${54 + rad * Math.sin(a)}`);
  }
  return pts.join(" ");
};

const hex = () => {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i;
    pts.push(`${50 + 46 * Math.cos(a)},${50 + 46 * Math.sin(a)}`);
  }
  return pts.join(" ");
};

export const ClassBadge: React.FC<{ cls: FireClass; size?: number; dim?: boolean }> = ({ cls, size = 90, dim }) => {
  const s = CLASS_STYLE[cls];
  const { fontFamily } = useT();
  const shape =
    cls === "A" ? (
      <polygon points="50,6 96,92 4,92" fill={s.fill} />
    ) : cls === "B" ? (
      <rect x={8} y={8} width={84} height={84} rx={6} fill={s.fill} />
    ) : cls === "C" ? (
      <circle cx={50} cy={50} r={45} fill={s.fill} />
    ) : cls === "D" ? (
      <polygon points={star(50, 22)} fill={s.fill} stroke="#000" strokeWidth={2} />
    ) : (
      <polygon points={hex()} fill={s.fill} />
    );
  const ty = cls === "A" ? 76 : cls === "D" ? 68 : 66;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} style={{ opacity: dim ? 0.35 : 1, flexShrink: 0 }}>
      {shape}
      <text
        x={50}
        y={ty}
        textAnchor="middle"
        fontFamily={fontFamily}
        fontWeight={900}
        fontSize={cls === "A" ? 40 : cls === "D" ? 30 : 46}
        fill={s.text}
      >
        {cls}
      </text>
    </svg>
  );
};


/**
 * طفاية مسطحة. حسب NFPA جسم الطفايات أحمر عادةً، والتمييز بالملصق والرموز.
 * CO2: أسطوانة أسمك بلا مقياس ضغط ومع بوق. D وK: أنبوب رش طويل.
 * viewBox 0 0 240 520 — القاعدة عند y=510
 */
export const ExtinguisherArt: React.FC<{ kind: ExtinguisherKind; classes?: FireClass[] }> = ({ kind, classes = [] }) => {
  const co2 = kind === "co2";
  const bodyX = co2 ? 50 : 62;
  const bodyW = co2 ? 140 : 116;
  const body = kind === "d" ? "#C9A227" : SAFETY.red;
  const { s: str, direction, fontFamily } = useT();
  const label = str.kinds[kind];
  return (
    <svg viewBox="0 0 240 520" style={{ width: "100%", height: "100%" }}>
      <ellipse cx={120} cy={512} rx={80} ry={8} fill="rgba(0,0,0,0.15)" />
      {/* الجسم */}
      <rect x={bodyX} y={120} width={bodyW} height={390} rx={co2 ? 30 : 50} fill={body} />
      <rect x={bodyX + 14} y={140} width={14} height={340} rx={7} fill="rgba(255,255,255,0.18)" />
      {/* الرأس والمقبض */}
      <rect x={100} y={84} width={40} height={42} rx={6} fill="#3A3A3A" />
      <path d="M96 84 L60 64 L64 54 L104 72 Z" fill="#2B2B2B" />
      <path d="M138 80 L196 70 L196 82 L140 94 Z" fill="#2B2B2B" />
      {/* مسمار الأمان */}
      <circle cx={150} cy={104} r={12} fill="none" stroke="#E8E8E8" strokeWidth={5} />
      {/* مقياس ضغط (ليس في CO2) */}
      {!co2 ? (
        <g>
          <circle cx={88} cy={100} r={16} fill="#F5F5F5" stroke="#333" strokeWidth={4} />
          <path d="M88 100 L96 92" stroke={SAFETY.green} strokeWidth={4} strokeLinecap="round" />
        </g>
      ) : null}
      {/* الخرطوم/البوق/الأنبوب */}
      {co2 ? (
        <g>
          <path d="M140 110 C 230 140 230 250 200 300" stroke="#222" strokeWidth={12} fill="none" />
          <path d="M186 296 L214 296 L232 380 L168 380 Z" fill="#1E1E1E" />
        </g>
      ) : kind === "d" || kind === "k" ? (
        <g>
          <path d="M140 110 C 220 140 220 220 210 260" stroke="#222" strokeWidth={10} fill="none" />
          <rect x={202} y={250} width={16} height={200} rx={6} fill="#9A9A9A" />
        </g>
      ) : (
        <g>
          <path d="M140 110 C 230 140 230 260 205 330" stroke="#222" strokeWidth={10} fill="none" />
          <rect x={196} y={326} width={18} height={40} rx={4} fill="#222" />
        </g>
      )}
      {/* الملصق */}
      <rect x={bodyX + 10} y={230} width={bodyW - 20} height={190} rx={12} fill="#FFFFFF" />
      <text
        x={120}
        y={285}
        textAnchor="middle"
        direction={direction}
        fontFamily={fontFamily}
        fontWeight={900}
        fontSize={label.length > 6 ? 19 : 30}
        fill="#14213D"
      >
        {label}
      </text>
      {classes.map((c, i) => {
        const n = classes.length;
        const w = 32;
        const x0 = 120 - (n * w + (n - 1) * 6) / 2 + i * (w + 6);
        return (
          <g key={c} transform={`translate(${x0} 320)`}>
            <ClassBadge cls={c} size={w} />
          </g>
        );
      })}
    </svg>
  );
};
