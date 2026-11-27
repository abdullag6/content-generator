import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { ClassBadge, ExtinguisherArt } from "../assets/Extinguishers";
import { Reveal } from "../components/ui";
import { AmbientBackdrop, Float, wave } from "../components/motion";
import { SAFETY, UI } from "../theme";
import { useT } from "../i18n";
import type {
  ExtinguisherScene as ExtT,
  FireClass,
  FireClassesScene as ClassesT,
  MatrixCell,
  MatrixScene as MatrixT,
} from "../types";

// الاتجاه والخط يُورثان من جذر الحلقة (LangContext)
const base: React.CSSProperties = { color: UI.ink };
const CLASSES: FireClass[] = ["A", "B", "C", "D", "K"];

// ───────────── أصناف الحريق ─────────────
export const FireClassesScene: React.FC<{ scene: ClassesT }> = ({ scene }) => (
  <AbsoluteFill style={{ ...base, background: UI.paper, padding: "50px 90px 100px", justifyContent: "center" }}>
    <AmbientBackdrop />
    <Reveal>
      <div style={{ fontSize: 66, fontWeight: 900, marginBottom: 30 }}>{scene.headline}</div>
    </Reveal>
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {scene.classes.map((c, i) => (
        <Reveal key={c.cls} delay={10 + i * 12}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 34,
              background: UI.card,
              borderRadius: 22,
              padding: "12px 34px",
              boxShadow: "0 10px 24px rgba(20,33,61,0.08)",
            }}
          >
            <Float seed={`cls${c.cls}`} amp={4} rotate={4} periodSec={2.4}>
              <ClassBadge cls={c.cls} size={88} />
            </Float>
            <div style={{ fontSize: 42, fontWeight: 900, width: 700, whiteSpace: "nowrap" }}>{c.name}</div>
            <div style={{ fontSize: 36, color: UI.inkSoft }}>{c.examples}</div>
          </div>
        </Reveal>
      ))}
    </div>
  </AbsoluteFill>
);

// ───────────── بطاقة طفاية ─────────────
const Verdicts: React.FC<{ list: FireClass[]; ok: boolean; delay: number }> = ({ list, ok, delay }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { s: str } = useT();
  if (!list.length) return null;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
      <div style={{ fontSize: 42, fontWeight: 900, color: ok ? SAFETY.green : SAFETY.red, width: 230 }}>
        {ok ? str.suits : str.notFor}
      </div>
      {list.map((c, i) => {
        const s = spring({ frame: frame - delay - i * 8, fps, config: { damping: 10 } });
        return (
          <div key={c} style={{ position: "relative", transform: `scale(${s}) translateY(${wave(frame, fps, 2.2, `${c}${ok}`) * 4}px)` }}>
            <ClassBadge cls={c} size={110} dim={!ok} />
            <div
              style={{
                position: "absolute",
                bottom: -8,
                left: -8,
                width: 50,
                height: 50,
                borderRadius: 25,
                background: ok ? SAFETY.green : SAFETY.red,
                color: "#fff",
                fontSize: 34,
                fontWeight: 900,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "4px solid #fff",
              }}
            >
              {ok ? "✓" : "✗"}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export const ExtinguisherScene: React.FC<{ scene: ExtT }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 13 } });
  const bob = Math.sin(frame / 20) * 6;
  const sway = wave(frame, fps, 3.4, scene.kind) * 1.8;
  const warn = scene.noteLevel === "warning";
  const { s: str } = useT();
  const notesDelay = 24 + (scene.suits.length + scene.notFor.length) * 8;
  return (
    <AbsoluteFill style={{ ...base, background: UI.paper }}>
      <AmbientBackdrop accent={SAFETY.red} />
      {/* الطفاية على اليسار */}
      <div
        style={{
          position: "absolute",
          left: 160,
          top: 120,
          width: 380,
          height: 820,
          transform: `translateY(${(1 - s) * 200 + bob}px) rotate(${sway}deg)`,
          transformOrigin: "50% 100%",
          opacity: s,
        }}
      >
        <ExtinguisherArt kind={scene.kind} classes={scene.suits} />
      </div>
      {/* المعلومات على اليمين */}
      <div
        style={{
          position: "absolute",
          right: 90,
          top: 110,
          bottom: 110,
          width: 1060,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 40,
        }}
      >
        <Reveal>
          <div style={{ fontSize: 34, color: SAFETY.red, fontWeight: 700 }}>{str.extinguisher(str.kinds[scene.kind])}</div>
          <div style={{ fontSize: 84, fontWeight: 900, lineHeight: 1.15 }}>{scene.name}</div>
        </Reveal>
        <Reveal delay={14}>
          <Verdicts list={scene.suits} ok delay={18} />
        </Reveal>
        {scene.notFor.length ? (
          <Reveal delay={18 + scene.suits.length * 8}>
            <Verdicts list={scene.notFor} ok={false} delay={22 + scene.suits.length * 8} />
          </Reveal>
        ) : null}
        {scene.note ? (
          <Reveal delay={notesDelay}>
            <div
              style={{
                fontSize: 40,
                lineHeight: 1.45,
                background: warn ? "#FCE8E8" : "#E6EEF5",
                borderInlineStart: `12px solid ${warn ? SAFETY.red : SAFETY.blue}`,
                padding: "22px 32px",
                borderRadius: 16,
                fontWeight: 700,
              }}
            >
              {warn ? "⚠ " : "ℹ "}
              {scene.note}
            </div>
          </Reveal>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

// ───────────── جدول المقارنة ─────────────
const Cell: React.FC<{ v?: MatrixCell; delay: number }> = ({ v = "no", delay }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - delay, fps, config: { damping: 12 } });
  const map = {
    yes: { c: SAFETY.green, t: "✓" },
    no: { c: "#D9D4C9", t: "✗" },
    limited: { c: SAFETY.yellow, t: "~" },
  }[v];
  return (
    <div style={{ display: "flex", justifyContent: "center" }}>
      <div
        style={{
          width: 72,
          height: 72,
          borderRadius: 18,
          background: map.c,
          color: v === "no" ? "#8A8473" : "#fff",
          fontSize: 44,
          fontWeight: 900,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          // الخلايا "نعم" تلمع بموجة تمر على الجدول
          transform: `scale(${s * (v === "yes" ? 1 + Math.max(0, Math.sin((frame - delay * 3) / 9)) * 0.06 : 1)})`,
        }}
      >
        {map.t}
      </div>
    </div>
  );
};

export const MatrixScene: React.FC<{ scene: MatrixT }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const cols = "320px repeat(5, 1fr)";
  const { s: str } = useT();
  return (
    <AbsoluteFill style={{ ...base, background: UI.paper, padding: "60px 110px", justifyContent: "center" }}>
      <AmbientBackdrop />
      <Reveal>
        <div style={{ fontSize: 64, fontWeight: 900, marginBottom: 26 }}>{scene.headline}</div>
      </Reveal>
      <div style={{ background: UI.card, borderRadius: 28, padding: "22px 30px", boxShadow: "0 14px 30px rgba(20,33,61,0.08)" }}>
        <div style={{ display: "grid", gridTemplateColumns: cols, alignItems: "center", paddingBottom: 12 }}>
          <div />
          {CLASSES.map((c) => (
            <div key={c} style={{ display: "flex", justifyContent: "center" }}>
              <ClassBadge cls={c} size={74} />
            </div>
          ))}
        </div>
        {scene.rows.map((r, i) => (
          <div
            key={r.kind}
            style={{
              display: "grid",
              gridTemplateColumns: cols,
              alignItems: "center",
              padding: "9px 0",
              borderTop: "2px solid #EEE9DF",
              opacity: interpolate(frame - 8 - i * 7, [0, 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
            }}
          >
            <div style={{ fontSize: 40, fontWeight: 900 }}>{str.kinds[r.kind]}</div>
            {CLASSES.map((c, j) => (
              <Cell key={c} v={r.cells[c]} delay={12 + i * 7 + j * 2} />
            ))}
          </div>
        ))}
      </div>
      <Reveal delay={20 + scene.rows.length * 7}>
        <div style={{ display: "flex", gap: 40, fontSize: 30, color: UI.inkSoft, marginTop: 18 }}>
          <span>{str.legendYes}</span>
          <span>{str.legendLimited}</span>
          <span>{str.legendNo}</span>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};
