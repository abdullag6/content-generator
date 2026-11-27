import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

export const ROOT = process.cwd();
export const RHUBARB = path.join(ROOT, "tools", "rhubarb", "Rhubarb-Lip-Sync-1.14.0-Windows", "rhubarb.exe");
export const WHISPER_DIR = path.join(ROOT, "tools", "whisper.cpp");
export const WHISPER_VERSION = "1.7.6";

export const episodePath = (id) => path.join(ROOT, "episodes", `${id}.json`);
export const loadEpisode = (id) => JSON.parse(fs.readFileSync(episodePath(id), "utf8"));
export const saveEpisode = (ep) => fs.writeFileSync(episodePath(ep.id), JSON.stringify(ep, null, 2) + "\n", "utf8");

export const arg = (name, fallback = undefined) => {
  const i = process.argv.indexOf(`--${name}`);
  if (i === -1) return fallback;
  const v = process.argv[i + 1];
  return v && !v.startsWith("--") ? v : true;
};

export const run = (cmd, args, opts = {}) => {
  const r = spawnSync(cmd, args, { stdio: "inherit", shell: process.platform === "win32", ...opts });
  if (r.status !== 0) throw new Error(`فشل الأمر: ${cmd} ${args.join(" ")}`);
};

/** تحويل أي صوت إلى WAV أحادي 16kHz باستخدام ffmpeg المرفق مع Remotion */
export const toWav16k = (input, output) => {
  fs.mkdirSync(path.dirname(output), { recursive: true });
  run("npx", ["remotion", "ffmpeg", "-y", "-loglevel", "error", "-i", `"${input}"`, "-ar", "16000", "-ac", "1", `"${output}"`]);
};

/** مدة WAV (PCM 16bit) بالثواني من حجم البيانات */
export const wavSeconds = (file) => {
  const buf = fs.readFileSync(file);
  const sampleRate = buf.readUInt32LE(24);
  const channels = buf.readUInt16LE(22);
  const bits = buf.readUInt16LE(34);
  let off = 12;
  while (off < buf.length - 8) {
    const id = buf.toString("ascii", off, off + 4);
    const size = buf.readUInt32LE(off + 4);
    if (id === "data") return size / (sampleRate * channels * (bits / 8));
    off += 8 + size;
  }
  return 0;
};
