import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { PlantYard } from "../assets/Equipment";
import { ArcFlash, Switchgear } from "../assets/Electrical";
import { Worker } from "../assets/Worker";
import type { MouthCues } from "../assets/lipsync";
import { AmbientBackdrop, CameraDrift, Float, wave } from "../components/motion";
import { Card, Reveal } from "../components/ui";
import { SAFETY, UI } from "../theme";
import type {
  BoundariesScene as BoundariesT,
  CharacterScene as CharacterT,
  CutawayScene as CutawayT,
  HazardHuntScene as HuntT,
  HazardSpot,
  IsoMapScene as IsoT,
  KineticScene as KineticT,
} from "../types";

const base: React.CSSProperties = { color: UI.ink };
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// ───────────── Character-driven: شخصية قريبة معبّرة + فقاعة كلام ─────────────
export const CharacterScene: React.FC<{ scene: CharacterT; cues?: MouthCues | null }> = ({ scene, cues }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const pop = spring({ frame: frame - 6, fps, config: { damping: 11 } });
  const gap = (durationInFrames * 0.7) / Math.max(1, scene.lines.length);
  return (
    <AbsoluteFill style={{ ...base, background: "#FAEEDA" }}>
      <AmbientBackdrop accent={SAFETY.yellow} />
      <svg viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
        <CameraDrift push={0.06} seed="char">
          {/* شعاعات خلفية تدور ببطء */}
          <g transform={`translate(520 520) rotate(${frame * 0.15})`} opacity={0.18}>
            {Array.from({ length: 16 }).map((_, i) => (
              <path key={i} d="M0 0 L-40 -900 L40 -900 Z" fill={SAFETY.yellow} transform={`rotate(${i * 22.5})`} />
            ))}
          </g>
          <Worker action="point" x={520} y={1240} scale={1.45} facing={1} cues={cues} talking={!cues} expression="alarmed" />
        </CameraDrift>
      </svg>
      {/* فقاعة الكلام */}
      <div
        style={{
          position: "absolute",
          left: 900,
          top: 110,
          width: 900,
          transform: `scale(${pop}) rotate(${wave(frame, fps, 3, "bub") * 0.8}deg)`,
          transformOrigin: "0% 60%",
        }}
      >
        <div style={{ background: "#fff", borderRadius: 40, padding: "44px 56px", boxShadow: "0 20px 50px rgba(20,33,61,0.15)", position: "relative" }}>
          <div style={{ position: "absolute", left: -46, top: 260, width: 0, height: 0, borderTop: "28px solid transparent", borderBottom: "28px solid transparent", borderRight: "56px solid #fff" }} />
          <div style={{ fontSize: 76, fontWeight: 900, lineHeight: 1.1, marginBottom: 26 }}>{scene.headline}</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 18 }}>
            {scene.lines.map((l, i) => {
              const s = spring({ frame: frame - 20 - i * gap, fps, config: { damping: 9 } });
              return (
                <div
                  key={i}
                  style={{
                    fontSize: 40,
                    fontWeight: 700,
                    background: i % 2 ? "#FCE8E8" : "#FFF4D6",
                    color: i % 2 ? SAFETY.red : "#8A5A00",
                    padding: "12px 26px",
                    borderRadius: 999,
                    transform: `scale(${s}) translateY(${wave(frame, fps, 2.4, `l${i}`) * 3}px)`,
                    opacity: s,
                  }}
                >
                  ⚡ {l}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ───────────── Cutaway / X-ray: كشف داخل المعدة ─────────────
export const CutawayScene: React.FC<{ scene: CutawayT }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const r = interpolate(frame, [12, 40], [0, 330], clamp);
  const cx = 560 + wave(frame, fps, 6, "xr") * 10;
  const cy = 560 + wave(frame, fps, 5, "xry") * 8;
  // قوس يتكرر كل 3 ثوانٍ تقريباً حتى تبقى الحركة مستمرة
  const period = Math.round(fps * 3);
  const arcs = Array.from({ length: Math.ceil(durationInFrames / period) }, (_, i) => 50 + i * period);
  return (
    <AbsoluteFill style={{ ...base, background: UI.night }}>
      <AmbientBackdrop dark accent={SAFETY.red} />
      <svg viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
        <defs>
          <clipPath id="xray-hole">
            <circle cx={cx} cy={cy} r={r} />
          </clipPath>
        </defs>
        <CameraDrift push={0.05} seed="cut">
          <Switchgear x={560} y={940} scale={1.45} state={{ label: true }} />
          <g clipPath="url(#xray-hole)">
            <rect width={1920} height={1080} fill="#0B1420" />
            <Switchgear x={560} y={940} scale={1.45} state={{ doorOpen: true }} />
            {arcs.map((at) => (
              <ArcFlash key={at} x={560} y={560} at={at} size={0.8} />
            ))}
          </g>
          {/* حلقة الأشعة السينية تدور */}
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke="#5DADE2"
            strokeWidth={10}
            strokeDasharray="30 18"
            transform={`rotate(${frame * 1.5} ${cx} ${cy})`}
          />
          <text x={cx} y={cy - r - 24} textAnchor="middle" fontSize={30} fontWeight={900} fill="#5DADE2" opacity={r > 100 ? 1 : 0}>
            X-RAY VIEW
          </text>
        </CameraDrift>
      </svg>
      <div style={{ position: "absolute", right: 80, top: 0, bottom: 120, width: 820, display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <Card accent={SAFETY.red}>
          <Reveal>
            <div style={{ fontSize: 62, fontWeight: 900, marginBottom: 20 }}>{scene.headline}</div>
          </Reveal>
          {scene.points.map((p, i) => (
            <Reveal key={i} delay={30 + i * 22}>
              <div style={{ fontSize: 38, lineHeight: 1.45, display: "flex", gap: 16, marginTop: 8 }}>
                <span style={{ color: SAFETY.red, fontWeight: 900 }}>●</span>
                <span>{p}</span>
              </div>
            </Reveal>
          ))}
        </Card>
      </div>
    </AbsoluteFill>
  );
};

// ───────────── Infographic: حدود الاقتراب ─────────────
const RING_STYLE = {
  restricted: { color: SAFETY.red, dash: undefined as string | undefined },
  limited: { color: SAFETY.yellow, dash: undefined as string | undefined },
  arcflash: { color: "#F77F00", dash: "26 16" },
};

export const BoundariesScene: React.FC<{ scene: BoundariesT }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const grow = (i: number) => spring({ frame: frame - 14 - i * 22, fps, config: { damping: 14 } });
  const radius = (kind: BoundariesT["rings"][number]["kind"]) =>
    kind === "restricted" ? 130 : kind === "limited" ? 270 : 200 + wave(frame, fps, 4, "afb") * 130;
  // شخص غير مؤهل يقترب ويتوقف عند الحد المحدود
  const walker = interpolate(frame, [40, 120], [500, 285], clamp);
  return (
    <AbsoluteFill style={{ ...base, background: UI.paper }}>
      <AmbientBackdrop />
      <svg viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
        <g transform="translate(470 520)">
          {/* شبكة أرضية (منظر علوي) */}
          {Array.from({ length: 13 }).map((_, i) => (
            <g key={i} stroke="rgba(20,33,61,0.06)" strokeWidth={2}>
              <path d={`M${-420 + i * 70} -420 V420`} />
              <path d={`M-420 ${-420 + i * 70} H420`} />
            </g>
          ))}
          {scene.rings
            .slice()
            .sort((a, b) => radius(b.kind) - radius(a.kind))
            .map((rg) => {
              const i = scene.rings.indexOf(rg);
              const st = RING_STYLE[rg.kind];
              const g = grow(i);
              return (
                <g key={rg.kind} opacity={g}>
                  <circle
                    r={radius(rg.kind) * g}
                    fill={rg.kind === "arcflash" ? "none" : st.color}
                    fillOpacity={0.12}
                    stroke={st.color}
                    strokeWidth={rg.kind === "arcflash" ? 8 : 6}
                    strokeDasharray={st.dash}
                    strokeDashoffset={rg.kind === "arcflash" ? -frame * 1.5 : 0}
                  />
                </g>
              );
            })}
          {/* الجزء المكهرب في المركز */}
          <rect x={-46} y={-60} width={92} height={120} rx={8} fill="#7E8A99" />
          <path d="M-12 -30 l-14 30 h16 l-8 28 l28 -38 h-16 l10 -20z" fill={SAFETY.yellow} />
          <circle r={70 + ((frame % 40) / 40) * 30} fill="none" stroke={SAFETY.yellow} strokeWidth={3} opacity={1 - (frame % 40) / 40} />
          {/* شخص غير مؤهل (منظر علوي) */}
          <g transform={`translate(${walker} 40)`}>
            <circle r={26} fill="#9AA6B5" />
            <circle r={14} fill="#5B6778" />
            {walker <= 290 ? (
              <text x={0} y={-44} textAnchor="middle" fontSize={40} fontWeight={900} fill={SAFETY.red}>
                ✋
              </text>
            ) : null}
          </g>
          <text x={0} y={-370} textAnchor="middle" fontSize={26} fontWeight={700} fill="#F77F00" opacity={grow(2)}>
            arc flash boundary varies ↔
          </text>
        </g>
      </svg>
      <div style={{ position: "absolute", right: 80, top: 70, width: 900 }}>
        <Reveal>
          <div style={{ fontSize: 66, fontWeight: 900, marginBottom: 26 }}>{scene.headline}</div>
        </Reveal>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {scene.rings.map((rg, i) => {
            const st = RING_STYLE[rg.kind];
            return (
              <Reveal key={rg.kind} delay={16 + i * 22}>
                <Float seed={`ring${i}`} amp={3}>
                  <div style={{ display: "flex", gap: 22, alignItems: "flex-start", background: UI.card, borderRadius: 20, padding: "18px 26px" }}>
                    <div
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 22,
                        flexShrink: 0,
                        marginTop: 4,
                        border: `7px ${st.dash ? "dashed" : "solid"} ${st.color}`,
                        background: st.dash ? "transparent" : `${st.color}22`,
                      }}
                    />
                    <div>
                      <div style={{ fontSize: 38, fontWeight: 900 }}>{rg.label}</div>
                      <div style={{ fontSize: 30, color: UI.inkSoft, lineHeight: 1.35 }}>{rg.note}</div>
                    </div>
                  </div>
                </Float>
              </Reveal>
            );
          })}
        </div>
        {scene.footnote ? (
          <Reveal delay={90}>
            <div style={{ fontSize: 27, color: UI.inkSoft, marginTop: 22, lineHeight: 1.4, borderLeft: `8px solid #F77F00`, paddingLeft: 18 }}>
              {scene.footnote}
            </div>
          </Reveal>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

// ───────────── Kinetic typography ─────────────
export const KineticScene: React.FC<{ scene: KineticT }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const n = scene.lines.length;
  const gap = (durationInFrames * 0.8) / n;
  const current = Math.min(n - 1, Math.floor(Math.max(0, frame - 8) / gap));
  return (
    <AbsoluteFill style={{ ...base, background: UI.night, color: "#fff", justifyContent: "center", paddingLeft: 180 }}>
      <AmbientBackdrop dark accent={SAFETY.yellow} />
      {/* خطوط سرعة تعبر الخلفية */}
      <svg viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
        {Array.from({ length: 9 }).map((_, i) => {
          const y = 80 + i * 115;
          const x = ((frame * (14 + (i % 3) * 6) + i * 400) % 2600) - 500;
          return <rect key={i} x={x} y={y} width={220 + (i % 4) * 80} height={4} rx={2} fill="rgba(255,255,255,0.08)" />;
        })}
      </svg>
      <div style={{ position: "relative", display: "flex", flexDirection: "column", gap: 6 }}>
        {scene.lines.map((l, i) => {
          const s = spring({ frame: frame - 8 - i * gap, fps, config: { damping: 12, mass: 0.6 } });
          const isCur = i === current;
          const accent = i === (scene.accentIndex ?? -1);
          const shake = isCur && accent ? wave(frame, fps, 0.12, "sh") * 2 : 0;
          return (
            <div
              key={i}
              style={{
                fontSize: isCur ? 170 : 110,
                fontWeight: 900,
                lineHeight: 1.05,
                letterSpacing: -2,
                color: accent ? SAFETY.yellow : "#fff",
                opacity: s * (isCur ? 1 : 0.35),
                transform: `translateX(${(1 - s) * -160 + shake}px) skewX(${(1 - s) * -12}deg)`,
                transition: "none",
              }}
            >
              {l}
            </div>
          );
        })}
        <div
          style={{
            height: 14,
            borderRadius: 7,
            background: SAFETY.yellow,
            width: interpolate(frame, [8, durationInFrames * 0.85], [0, 900], clamp),
            marginTop: 20,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

// ───────────── Isometric 2.5D: خريطة المسار ─────────────
const ISO = { cx: 600, cy: 400, k: 58 };
const iso = (x: number, y: number, z = 0) => [ISO.cx + (x - y) * 0.866 * ISO.k, ISO.cy + (x + y) * 0.5 * ISO.k - z * ISO.k] as const;
const isoPoly = (pts: [number, number, number][]) => pts.map((p) => iso(...p).join(",")).join(" ");

const IsoBlock: React.FC<{ x: number; y: number; h: number; top: string; left: string; right: string }> = ({ x, y, h, top, left, right }) => (
  <g>
    <polygon points={isoPoly([[x, y + 1, 0], [x + 1, y + 1, 0], [x + 1, y + 1, h], [x, y + 1, h]])} fill={left} />
    <polygon points={isoPoly([[x + 1, y, 0], [x + 1, y + 1, 0], [x + 1, y + 1, h], [x + 1, y, h]])} fill={right} />
    <polygon points={isoPoly([[x, y, h], [x + 1, y, h], [x + 1, y + 1, h], [x, y + 1, h]])} fill={top} />
  </g>
);

export const IsoMapScene: React.FC<{ scene: IsoT }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const n = scene.stops.length;
  // محطات على مسار متعرج فوق أرضية أيزومترية
  // محطات على خط أيزومتري واحد، والبطاقات تتناوب فوق وتحت حتى لا تتداخل
  const STEP = 2.2;
  const pos = scene.stops.map((_, i) => ({ x: i * STEP, y: 0 }));
  const gap = (durationInFrames * 0.75) / n;
  const prog = interpolate(frame, [10, 10 + gap * (n - 1)], [0, n - 1], clamp);
  const seg = Math.min(n - 2, Math.floor(prog));
  const f = prog - seg;
  const dot = { x: pos[seg].x + (pos[seg + 1].x - pos[seg].x) * f + 0.5, y: pos[seg].y + (pos[seg + 1].y - pos[seg].y) * f + 0.5 };
  const [dx, dy] = iso(dot.x, dot.y, 0.05);
  return (
    <AbsoluteFill style={{ ...base, background: "#E6EEF5" }}>
      <AmbientBackdrop accent={SAFETY.blue} />
      <svg viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
        <CameraDrift push={0.05} seed="iso">
          {/* الأرضية */}
          <polygon points={isoPoly([[-1, -1.5, 0], [(n - 1) * STEP + 2, -1.5, 0], [(n - 1) * STEP + 2, 2.5, 0], [-1, 2.5, 0]])} fill="#C9C2B3" />
          <polygon points={isoPoly([[-1, 2.5, 0], [(n - 1) * STEP + 2, 2.5, 0], [(n - 1) * STEP + 2, 2.5, -0.3], [-1, 2.5, -0.3]])} fill="#A89F8E" />
          {/* المسار */}
          <polyline
            points={pos.map((p) => iso(p.x + 0.5, p.y + 0.5, 0.02).join(",")).join(" ")}
            fill="none"
            stroke="#8A97A8"
            strokeWidth={10}
            strokeDasharray="22 14"
            strokeDashoffset={-frame * 2}
          />
          {pos.map((p, i) => {
            const on = prog >= i - 0.05;
            const s = spring({ frame: frame - 10 - i * gap, fps, config: { damping: 10 } });
            const h = 0.5 + (on ? s * 0.5 : 0);
            const below = i % 2 === 1;
            const [tx, ty0] = iso(p.x + 0.5, p.y + 0.5, h + 0.55);
            const ty = below ? ty0 + 250 : ty0;
            return (
              <g key={i}>
                <IsoBlock x={p.x} y={p.y} h={h} top={on ? "#5BE38A" : "#D5DBE3"} left={on ? SAFETY.green : "#9AA6B5"} right={on ? "#1B6442" : "#7E8A99"} />
                <g transform={`translate(${tx} ${ty + wave(frame, fps, 2.2, `t${i}`) * 4})`}>
                  {below ? <path d="M0 -190 V-80" stroke={on ? SAFETY.green : "#B5BEC9"} strokeWidth={4} strokeDasharray="8 8" /> : null}
                  <rect x={-118} y={-74} width={236} height={58} rx={14} fill={on ? UI.card : "rgba(255,255,255,0.6)"} stroke={on ? SAFETY.green : "#B5BEC9"} strokeWidth={4} />
                  <text x={-96} y={-34} fontSize={30} fontWeight={900} fill={on ? SAFETY.green : UI.inkSoft}>
                    {i + 1}
                  </text>
                  <text x={-68} y={-34} fontSize={26} fontWeight={700} fill={UI.ink}>
                    {scene.stops[i]}
                  </text>
                </g>
              </g>
            );
          })}
          {/* نقطة الطاقة المتحركة */}
          <circle cx={dx} cy={dy} r={18} fill={SAFETY.yellow} stroke="#fff" strokeWidth={5} />
          <circle cx={dx} cy={dy} r={18 + ((frame % 24) / 24) * 26} fill="none" stroke={SAFETY.yellow} strokeWidth={4} opacity={1 - (frame % 24) / 24} />
        </CameraDrift>
      </svg>
      <div style={{ position: "absolute", left: 90, top: 70 }}>
        <Reveal>
          <div style={{ fontSize: 30, color: SAFETY.blue, fontWeight: 700 }}>NFPA 70E · 120.6</div>
          <div style={{ fontSize: 72, fontWeight: 900 }}>{scene.headline}</div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

// ───────────── POV / Hazard hunt ─────────────
const SG = { x: 760, y: 990, s: 1.5 };
const spotXY = (spot: HazardSpot): [number, number] => {
  const L: Record<HazardSpot, [number, number]> = { door: [-35, 240], lock: [318, 160], tool: [150, 250], label: [150, 80] };
  const [lx, ly] = L[spot];
  return [SG.x + (lx - 150) * SG.s, SG.y + (ly - 460) * SG.s];
};

export const HazardHuntScene: React.FC<{ scene: HuntT }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const revealStart = Math.round(durationInFrames * 0.32);
  const gap = (durationInFrames * 0.55) / Math.max(1, scene.hazards.length);
  const found = scene.hazards.filter((_, i) => frame >= revealStart + i * gap).length;
  const timer = interpolate(frame, [10, revealStart], [1, 0], clamp);
  // اهتزاز رأس خفيف (منظور العين)
  const bobX = wave(frame, fps, 3.3, "pov") * 8;
  const bobY = Math.abs(wave(frame, fps, 1.6, "povy")) * 6;
  return (
    <AbsoluteFill style={{ ...base, background: UI.sky }}>
      <svg viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
        <g transform={`translate(${bobX} ${bobY})`}>
          <CameraDrift push={0.04} seed="pov">
            <PlantYard />
            <Switchgear x={SG.x} y={SG.y} scale={SG.s} state={{ doorOpen: true, toolInside: true }} />
            {scene.hazards.map((h, i) => {
              const at = revealStart + i * gap;
              if (frame < at) return null;
              const s = spring({ frame: frame - at, fps, config: { damping: 9 } });
              const [x, y] = spotXY(h.spot);
              return (
                <g key={i} transform={`translate(${x} ${y})`}>
                  <circle r={(84 + wave(frame, fps, 1.2, `hr${i}`) * 6) * s} fill="none" stroke={SAFETY.red} strokeWidth={10} />
                  <circle cx={62} cy={-62} r={30 * s} fill={SAFETY.red} />
                  <text x={62} y={-50} textAnchor="middle" fontSize={34} fontWeight={900} fill="#fff" opacity={s}>
                    {i + 1}
                  </text>
                </g>
              );
            })}
          </CameraDrift>
        </g>
        {/* إطار الكاميرا (منظور العين) */}
        <g stroke="#14213D" strokeWidth={10} fill="none" opacity={0.8}>
          <path d="M60 160 V60 H160 M1760 60 H1860 V160 M60 920 V1020 H160 M1760 1020 H1860 V920" />
        </g>
        <rect x={0} y={((frame * 6) % 1200) - 60} width={1920} height={60} fill="rgba(255,255,255,0.08)" />
        <circle cx={110} cy={110} r={12} fill={SAFETY.red} opacity={Math.floor(frame / 15) % 2 ? 1 : 0.2} />
      </svg>
      <div style={{ position: "absolute", left: 140, top: 92 }}>
        <div style={{ fontSize: 30, fontWeight: 900, color: SAFETY.red, letterSpacing: 2 }}>POV</div>
      </div>
      {/* اللوحة الجانبية */}
      <div style={{ position: "absolute", right: 110, top: 110, width: 640, display: "flex", flexDirection: "column", gap: 18 }}>
        <Card accent={SAFETY.yellow} style={{ padding: "30px 36px" }}>
          <div style={{ fontSize: 56, fontWeight: 900 }}>{scene.headline}</div>
          <div style={{ fontSize: 34, color: UI.inkSoft, marginTop: 6 }}>
            {found}/{scene.hazards.length} found
          </div>
          {frame < revealStart ? (
            <div style={{ height: 12, borderRadius: 6, background: "rgba(20,33,61,0.12)", marginTop: 16 }}>
              <div style={{ width: `${timer * 100}%`, height: "100%", borderRadius: 6, background: SAFETY.yellow }} />
            </div>
          ) : null}
        </Card>
        {scene.hazards.map((h, i) => {
          const at = revealStart + i * gap;
          if (frame < at) return null;
          return (
            <Reveal key={i}>
              <div style={{ display: "flex", gap: 18, alignItems: "center", background: UI.card, borderRadius: 18, padding: "14px 22px", fontSize: 34, fontWeight: 700 }}>
                <span style={{ width: 52, height: 52, borderRadius: 26, background: SAFETY.red, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, flexShrink: 0 }}>
                  {i + 1}
                </span>
                {h.text}
              </div>
            </Reveal>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
