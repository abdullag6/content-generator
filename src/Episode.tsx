import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { createTikTokStyleCaptions, type Caption } from "@remotion/captions";
import type { MouthCues } from "./assets/lipsync";
import { DraftWatermark, ProcedureStamp, SceneFade } from "./components/ui";
import { HazardScene, PPEScene, QuizScene, StepScene, SummaryScene, TitleScene, WrongRightScene } from "./scenes";
import { ExtinguisherScene, FireClassesScene, MatrixScene } from "./scenes/extinguishers";
import { BoundariesScene, CharacterScene, CutawayScene, HazardHuntScene, IsoMapScene, KineticScene } from "./scenes/styles";
import { LangContext, langStyle } from "./i18n";
import type { Episode as EpisodeT, Scene } from "./types";

export type EpisodeProps = {
  episode: EpisodeT;
  /** تُحسب تلقائياً في calculateMetadata */
  sceneFrames?: number[];
  cues?: (MouthCues | null)[];
  captions?: Caption[] | null;
};

const renderScene = (scene: Scene, cues: MouthCues | null) => {
  switch (scene.type) {
    case "title":
      return <TitleScene scene={scene} />;
    case "hazard":
      return <HazardScene scene={scene} cues={cues} />;
    case "step":
      return <StepScene scene={scene} cues={cues} />;
    case "wrongRight":
      return <WrongRightScene scene={scene} />;
    case "ppe":
      return <PPEScene scene={scene} />;
    case "quiz":
      return <QuizScene scene={scene} />;
    case "summary":
      return <SummaryScene scene={scene} />;
    case "fireClasses":
      return <FireClassesScene scene={scene} />;
    case "extinguisher":
      return <ExtinguisherScene scene={scene} />;
    case "matrix":
      return <MatrixScene scene={scene} />;
    case "character":
      return <CharacterScene scene={scene} cues={cues} />;
    case "cutaway":
      return <CutawayScene scene={scene} />;
    case "boundaries":
      return <BoundariesScene scene={scene} />;
    case "kinetic":
      return <KineticScene scene={scene} />;
    case "isoMap":
      return <IsoMapScene scene={scene} />;
    case "hazardHunt":
      return <HazardHuntScene scene={scene} />;
  }
};

/** كابشن مشهد واحد (لا تختلط جملة نهاية مشهد ببداية التالي). offsetMs = بداية المشهد */
const Captions: React.FC<{ captions: Caption[]; offsetMs: number }> = ({ captions, offsetMs }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ms = (frame / fps) * 1000 + offsetMs;
  const { pages } = createTikTokStyleCaptions({ captions, combineTokensWithinMilliseconds: 1400 });
  const page = pages.find((p) => ms >= p.startMs && ms < p.startMs + p.durationMs);
  if (!page) return null;
  return (
    <div
      style={{
        position: "absolute",
        bottom: 80,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          fontSize: 44,
          fontWeight: 700,
          color: "#fff",
          background: "rgba(14,26,43,0.82)",
          padding: "10px 30px",
          borderRadius: 14,
          maxWidth: 1500,
        }}
      >
        {page.text}
      </div>
    </div>
  );
};

export const Episode: React.FC<EpisodeProps> = ({ episode, sceneFrames, cues, captions }) => {
  const { fps } = useVideoConfig();
  const frames = sceneFrames ?? episode.scenes.map((s) => Math.round(s.durationSec * fps));
  const lang = episode.lang ?? "ar";
  let from = 0;
  return (
    <LangContext.Provider value={lang}>
    <AbsoluteFill style={{ background: "#F4F1EA", ...langStyle(lang) }}>
      {episode.scenes.map((scene, i) => {
        const dur = frames[i];
        const start = from;
        from += dur;
        return (
          <Sequence key={i} from={start} durationInFrames={dur} name={`${i + 1}. ${scene.type}`}>
            <SceneFade durationInFrames={dur}>{renderScene(scene, cues?.[i] ?? null)}</SceneFade>
            {scene.audio ? <Audio src={staticFile(scene.audio)} /> : null}
            {captions?.length ? (
              <Captions
                offsetMs={(start / fps) * 1000}
                captions={captions.filter(
                  (c) => c.startMs >= (start / fps) * 1000 && c.startMs < ((start + dur) / fps) * 1000,
                )}
              />
            ) : null}
          </Sequence>
        );
      })}
      <ProcedureStamp procedure={episode.procedure} />
      {episode.watermark === true ? <DraftWatermark /> : null}
    </AbsoluteFill>
    </LangContext.Provider>
  );
};
