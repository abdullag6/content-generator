import React from "react";
import { CalculateMetadataFunction, Composition, staticFile } from "remotion";
import { getAudioDurationInSeconds } from "@remotion/media-utils";
import type { Caption } from "@remotion/captions";
import { Episode, type EpisodeProps } from "./Episode";
import type { Episode as EpisodeT } from "./types";
import transformerOilFire from "../episodes/transformer-oil-fire.json";
import fireExtinguisherTypes from "../episodes/fire-extinguisher-types.json";
import fireExtinguisherTypesEn from "../episodes/fire-extinguisher-types-en.json";
import arcFlashLotoEn from "../episodes/arc-flash-loto-en.json";
import { FILM, TransformerFireFilm } from "./cinematic/TransformerFire";
import { FILM3D, TransformerFire3D } from "./cinematic/TransformerFire3D";

const EPISODES: EpisodeT[] = [
  transformerOilFire as EpisodeT,
  fireExtinguisherTypes as EpisodeT,
  fireExtinguisherTypesEn as EpisodeT,
  arcFlashLotoEn as EpisodeT,
];

/** مدة كل مشهد = الأكبر بين durationSec وطول صوته + هامش؛ وتحميل ملفات الشفاه والكابشن */
const calculateMetadata: CalculateMetadataFunction<EpisodeProps> = async ({ props }) => {
  const { episode } = props;
  const fps = episode.fps;
  const sceneFrames: number[] = [];
  const cues: EpisodeProps["cues"] = [];
  for (const s of episode.scenes) {
    let sec = s.durationSec;
    if (s.audio) {
      try {
        sec = Math.max(sec, (await getAudioDurationInSeconds(staticFile(s.audio))) + 0.8);
      } catch {
        /* الصوت غير موجود بعد */
      }
    }
    sceneFrames.push(Math.round(sec * fps));
    let c = null;
    if (s.lipsync) {
      try {
        c = (await (await fetch(staticFile(s.lipsync))).json()).mouthCues;
      } catch {
        c = null;
      }
    }
    cues.push(c);
  }
  let captions: Caption[] | null = null;
  if (episode.captions) {
    try {
      const r = await fetch(staticFile(episode.captions));
      if (r.ok) captions = await r.json();
    } catch {
      captions = null;
    }
  }
  return {
    durationInFrames: sceneFrames.reduce((a, b) => a + b, 0),
    fps,
    props: { ...props, sceneFrames, cues, captions },
  };
};

export const RemotionRoot: React.FC = () => (
  <>
    {EPISODES.map((ep) => (
      <React.Fragment key={ep.id}>
        <Composition
          id={ep.id}
          component={Episode}
          width={1920}
          height={1080}
          fps={ep.fps}
          durationInFrames={300}
          defaultProps={{ episode: ep }}
          calculateMetadata={calculateMetadata}
        />
      </React.Fragment>
    ))}
    {/* فيلم قصير مستقل: 9:16، 24 fps، 20 ثانية */}
    <Composition
      id="transformer-fire-cinematic"
      component={TransformerFireFilm}
      width={FILM.width}
      height={FILM.height}
      fps={FILM.fps}
      durationInFrames={FILM.frames}
    />
    {/* نفس الفيلم بـ 3D حقيقي (Three.js). الرندر على ويندوز: --gl=angle */}
    <Composition
      id="transformer-fire-3d"
      component={TransformerFire3D}
      width={FILM3D.width}
      height={FILM3D.height}
      fps={FILM3D.fps}
      durationInFrames={FILM3D.frames}
    />
  </>
);
