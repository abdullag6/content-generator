// قراءة ناتج Rhubarb Lip Sync (rhubarb -f json) وتحويله لفتحة فم 0..1
// أشكال Rhubarb: A مغلق (م/ب)، B أسنان، C مفتوح، D مفتوح جداً، E دائري، F (و)، G (ف)، H (ل)، X صمت

export type MouthCue = { start: number; end: number; value: string };
export type MouthCues = MouthCue[];

const OPEN: Record<string, number> = { X: 0, A: 0, B: 0.25, C: 0.6, D: 1, E: 0.7, F: 0.35, G: 0.2, H: 0.5 };

export const mouthOpenAt = (cues: MouthCues, sec: number): number => {
  const cue = cues.find((c) => sec >= c.start && sec < c.end);
  return cue ? OPEN[cue.value] ?? 0 : 0;
};
