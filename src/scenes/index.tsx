import React from "react";
import { AbsoluteFill, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { PlantYard, Fire, Smoke } from "../assets/Equipment";
import { AmbientBackdrop, CameraDrift, Float, Pulse } from "../components/motion";
import type { MouthCues } from "../assets/lipsync";
import { Card, Progress, Reveal, SafetySign, StepBadge } from "../components/ui";
import { Stage } from "../components/Stage";
import { SAFETY, UI } from "../theme";
import { useT } from "../i18n";
import type {
  HazardScene as HazardT,
  PPEScene as PPET,
  QuizScene as QuizT,
  StepScene as StepT,
  SummaryScene as SummaryT,
  TitleScene as TitleT,
  WrongRightScene as WrongRightT,
} from "../types";

// الاتجاه والخط يُورثان من جذر الحلقة (LangContext)
const base: React.CSSProperties = { color: UI.ink };

/** لوحة النص على اليمين (بداية القراءة في RTL) */
const TextPanel: React.FC<{ children: React.ReactNode; width?: number }> = ({ children, width = 760 }) => (
  <div
    style={{
      position: "absolute",
      top: 70,
      right: 60,
      bottom: 90,
      width,
      display: "flex",
      flexDirection: "column",
      justifyContent: "center",
      gap: 30,
    }}
  >
    {children}
  </div>
);

// ───────────── العنوان ─────────────
export const TitleScene: React.FC<{ scene: TitleT }> = ({ scene }) => {
  const { s: str } = useT();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - 8, fps, config: { damping: 14 } });
  return (
    <AbsoluteFill style={base}>
      <svg viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
        <CameraDrift push={0.08}>
          <PlantYard dark />
          <Smoke x={1580} y={760} amount={8} />
          <Fire x={1580} y={800} size={1.4} seed="title" />
        </CameraDrift>
      </svg>
      <AbsoluteFill style={{ background: "linear-gradient(270deg, rgba(14,26,43,0.95) 35%, rgba(14,26,43,0.2))" }} />
      <TextPanel width={1000}>
        <Reveal>
          <div
            style={{
              display: "inline-block",
              background: SAFETY.red,
              color: "#fff",
              fontSize: 36,
              fontWeight: 700,
              padding: "8px 28px",
              borderRadius: 10,
            }}
          >
            {str.badge}
          </div>
        </Reveal>
        <div
          style={{
            fontSize: 108,
            fontWeight: 900,
            lineHeight: 1.15,
            color: "#fff",
            opacity: s,
            transform: `translateY(${(1 - s) * 30}px)`,
          }}
        >
          {scene.title}
        </div>
        <div style={{ width: interpolate(s, [0, 1], [0, 260]), height: 10, background: SAFETY.yellow, borderRadius: 5 }} />
        {scene.subtitle ? (
          <Reveal delay={18}>
            <div style={{ fontSize: 46, color: "#C9D3DF" }}>{scene.subtitle}</div>
          </Reveal>
        ) : null}
      </TextPanel>
    </AbsoluteFill>
  );
};

// ───────────── الخطر ─────────────
export const HazardScene: React.FC<{ scene: HazardT; cues?: MouthCues | null }> = ({ scene, cues }) => (
  <AbsoluteFill style={base}>
    <Stage action="point" equipment={scene.equipment} fire={scene.fire} cues={cues} talking={!!scene.audio} />
    <TextPanel width={700}>
      <Card accent={SAFETY.yellow}>
        <Reveal>
          <div style={{ fontSize: 62, fontWeight: 900, marginBottom: 20 }}>{scene.headline}</div>
        </Reveal>
        {scene.points.map((p, i) => (
          <Reveal key={i} delay={14 + i * 14}>
            <div style={{ fontSize: 40, lineHeight: 1.5, display: "flex", gap: 16 }}>
              <span style={{ color: SAFETY.yellow, fontWeight: 900 }}>▲</span>
              <span>{p}</span>
            </div>
          </Reveal>
        ))}
        {scene.signs?.length ? (
          <div style={{ display: "flex", gap: 20, marginTop: 28 }}>
            {scene.signs.map((c, i) => (
              <SafetySign key={c} code={c} size={120} delay={20 + scene.points.length * 14 + i * 6} />
            ))}
          </div>
        ) : null}
      </Card>
    </TextPanel>
  </AbsoluteFill>
);

// ───────────── خطوة إجراء ─────────────
export const StepScene: React.FC<{ scene: StepT; cues?: MouthCues | null }> = ({ scene, cues }) => (
  <AbsoluteFill style={base}>
    <Stage
      action={scene.action}
      equipment={scene.equipment ?? "transformer"}
      fire={scene.fire ?? true}
      cues={cues}
      progress={scene.index}
    />
    <TextPanel width={720}>
      <Reveal>
        <StepBadge index={scene.index} total={scene.total} critical={scene.critical} />
      </Reveal>
      <Card accent={scene.critical ? SAFETY.red : SAFETY.blue}>
        <Reveal delay={8}>
          <div style={{ fontSize: 60, fontWeight: 900, lineHeight: 1.3 }}>{scene.text}</div>
        </Reveal>
        {scene.detail ? (
          <Reveal delay={20}>
            <div style={{ fontSize: 38, lineHeight: 1.5, color: UI.inkSoft, marginTop: 18 }}>{scene.detail}</div>
          </Reveal>
        ) : null}
        {scene.signs?.length ? (
          <div style={{ display: "flex", gap: 18, marginTop: 26 }}>
            {scene.signs.map((c, i) => (
              <SafetySign key={c} code={c} size={110} delay={28 + i * 6} />
            ))}
          </div>
        ) : null}
      </Card>
      <Progress index={scene.index} total={scene.total} />
    </TextPanel>
  </AbsoluteFill>
);

// ───────────── الخطأ الشائع مقابل الصحيح ─────────────
const Verdict: React.FC<{ ok: boolean; delay: number }> = ({ ok, delay }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - delay, fps, config: { damping: 9 } });
  return (
    <div
      style={{
        position: "absolute",
        top: 24,
        left: 24,
        width: 120,
        height: 120,
        borderRadius: 60,
        background: ok ? SAFETY.green : SAFETY.red,
        color: "#fff",
        fontSize: 84,
        fontWeight: 900,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        transform: `scale(${s * (1 + Math.max(0, Math.sin((frame - delay) / 6)) * 0.06 * s)})`,
      }}
    >
      {ok ? "✓" : "✗"}
    </div>
  );
};

const Panel: React.FC<{
  ok: boolean;
  text: string;
  action: StepT["action"];
  sign?: string;
  delay: number;
  equipment?: StepT["equipment"];
}> = ({ ok, text, action, sign, delay, equipment }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - delay, fps, config: { damping: 16 } });
  const color = ok ? SAFETY.green : SAFETY.red;
  const { s: str } = useT();
  return (
    <div
      style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        gap: 22,
        opacity: s,
        transform: `translateY(${(1 - s) * 40}px)`,
      }}
    >
      <div style={{ fontSize: 50, fontWeight: 900, color }}>{ok ? str.right : str.wrong}</div>
      <div
        style={{
          position: "relative",
          height: 560,
          borderRadius: 28,
          overflow: "hidden",
          border: `10px solid ${color}`,
          background: UI.sky,
        }}
      >
        {/* المسرح يبدأ مع ظهور اللوحة */}
        <Sub from={delay}>
          <Stage
            action={action}
            equipment={equipment ?? "transformer"}
            fire={(equipment ?? "transformer") !== "switchgear"}
            viewBox="120 220 1060 740"
          />
        </Sub>
        <Verdict ok={ok} delay={delay + 40} />
        {sign ? (
          <div style={{ position: "absolute", bottom: 20, left: 20 }}>
            <SafetySign code={sign} size={120} delay={delay + 46} />
          </div>
        ) : null}
      </div>
      <div style={{ fontSize: 40, lineHeight: 1.45, fontWeight: 700 }}>{text}</div>
    </div>
  );
};

/** يزيح الزمن لعنصر داخلي */
const Sub: React.FC<{ from: number; children: React.ReactNode }> = ({ from, children }) => (
  <Sequence from={from} layout="none">
    {children}
  </Sequence>
);

export const WrongRightScene: React.FC<{ scene: WrongRightT }> = ({ scene }) => {
  const { durationInFrames } = useVideoConfig();
  return (
    <AbsoluteFill style={{ ...base, background: UI.paper, padding: "70px 80px", gap: 60, flexDirection: "row" }}>
      {/* RTL: الأول على اليمين = الخطأ */}
      <Panel ok={false} text={scene.wrong.text} action={scene.wrong.action} sign={scene.wrong.sign} delay={0} equipment={scene.equipment} />
      <Panel
        ok
        text={scene.right.text}
        action={scene.right.action}
        sign={scene.right.sign}
        equipment={scene.equipment}
        delay={Math.round(durationInFrames * 0.45)}
      />
    </AbsoluteFill>
  );
};

// ───────────── معدات الحماية ─────────────
export const PPEScene: React.FC<{ scene: PPET }> = ({ scene }) => (
  <AbsoluteFill style={{ ...base, background: UI.paper, padding: "80px 100px", justifyContent: "center" }}>
    <AmbientBackdrop accent={SAFETY.blue} />
    <Reveal>
      <div style={{ fontSize: 72, fontWeight: 900, marginBottom: 50 }}>{scene.headline}</div>
    </Reveal>
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${scene.items.length > 4 ? 3 : 4}, 1fr)`, gap: scene.items.length > 4 ? 28 : 40 }}>
      {scene.items.map((it, i) => (
        <Reveal key={it.sign} delay={10 + i * 10}>
          <Float seed={`ppe${i}`} amp={7}>
          <div
            style={{
              background: UI.card,
              borderRadius: 28,
              padding: scene.items.length > 4 ? "20px 24px" : 30,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 20,
              boxShadow: "0 14px 30px rgba(20,33,61,0.10)",
            }}
          >
            <SafetySign code={it.sign} size={scene.items.length > 4 ? 130 : 200} delay={10 + i * 10} />
            <div style={{ fontSize: scene.items.length > 4 ? 32 : 40, fontWeight: 700, textAlign: "center" }}>{it.label}</div>
          </div>
          </Float>
        </Reveal>
      ))}
    </div>
  </AbsoluteFill>
);

// ───────────── اختبار سريع ─────────────
export const QuizScene: React.FC<{ scene: QuizT }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const revealAt = Math.round(durationInFrames * 0.62);
  const revealed = frame >= revealAt;
  const { s: str } = useT();
  const timer = interpolate(frame, [20, revealAt], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ ...base, background: UI.night, color: "#fff", padding: "80px 120px" }}>
      <AmbientBackdrop dark />
      <Reveal>
        <div style={{ fontSize: 38, color: SAFETY.yellow, fontWeight: 700 }}>{str.quiz}</div>
        <div style={{ fontSize: 66, fontWeight: 900, margin: "16px 0 30px", lineHeight: 1.3 }}>{scene.question}</div>
      </Reveal>
      <div style={{ height: 12, borderRadius: 6, background: "rgba(255,255,255,0.15)", marginBottom: 40 }}>
        <div style={{ width: `${timer * 100}%`, height: "100%", borderRadius: 6, background: SAFETY.yellow }} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        {scene.options.map((o, i) => {
          const correct = i === scene.answer;
          const bg = revealed ? (correct ? SAFETY.green : "rgba(255,255,255,0.06)") : "rgba(255,255,255,0.1)";
          return (
            <Reveal key={i} delay={12 + i * 8}>
              <Pulse seed={`q${i}`} amount={revealed && correct ? 0.035 : 0.008} periodSec={revealed && correct ? 0.9 : 2.4 + i * 0.3}>
              <div
                style={{
                  fontSize: 46,
                  padding: "22px 36px",
                  borderRadius: 18,
                  background: bg,
                  opacity: revealed && !correct ? 0.45 : 1,
                  display: "flex",
                  gap: 24,
                  alignItems: "center",
                }}
              >
                <span style={{ fontWeight: 900, color: revealed && correct ? "#fff" : SAFETY.yellow }}>
                  {str.letters[i]}
                </span>
                <span>{o}</span>
                {revealed && correct ? <span style={{ marginRight: "auto", fontWeight: 900 }}>✓</span> : null}
              </div>
              </Pulse>
            </Reveal>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ───────────── الخلاصة ─────────────
export const SummaryScene: React.FC<{ scene: SummaryT }> = ({ scene }) => (
  <AbsoluteFill style={{ ...base, background: UI.paper, padding: "90px 140px", justifyContent: "center" }}>
    <AmbientBackdrop accent={SAFETY.green} />
    <Reveal>
      <div style={{ fontSize: 76, fontWeight: 900, marginBottom: 46 }}>{scene.headline}</div>
    </Reveal>
    <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
      {scene.points.map((p, i) => (
        <Reveal key={i} delay={12 + i * 14}>
          <div style={{ display: "flex", gap: 26, alignItems: "center", fontSize: 48, fontWeight: 700 }}>
            <Pulse seed={`sum${i}`} amount={0.08} periodSec={2.2}>
            <span
              style={{
                width: 64,
                height: 64,
                borderRadius: 16,
                background: SAFETY.green,
                color: "#fff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              ✓
            </span>
            </Pulse>
            <span>{p}</span>
          </div>
        </Reveal>
      ))}
    </div>
  </AbsoluteFill>
);
