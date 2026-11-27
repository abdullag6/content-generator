// رندر حلقة بأعلى جودة (16:9 للداتا شو).
//   npm run render -- <id>            → 1920×1080
//   npm run render -- <id> --4k       → 3840×2160
//   npm run still  -- <id> --frame 300
import { ROOT, arg, loadEpisode, run } from "./lib.mjs";
import path from "node:path";

// أول وسيط ليس خياراً ولا رقماً (يدعم `npm run still -- <id> --frame N`)
const id = process.argv.slice(2).find((a) => !a.startsWith("--") && !/^\d+$/.test(a));
if (!id) {
  console.error("اكتب رقم الحلقة: npm run render -- <episode-id>");
  process.exit(1);
}
const ep = loadEpisode(id);

run("node", ["scripts/validate-episode.mjs", id]);

if (arg("still")) {
  const frame = arg("frame", "60");
  const out = path.join(ROOT, "out", "stills", `${id}-${frame}.png`);
  run("npx", ["remotion", "still", "src/index.ts", id, `"${out}"`, `--frame=${frame}`]);
  console.log(`🖼️  ${out}`);
  process.exit(0);
}

const k4 = !!arg("4k");
const suffix = k4 ? "-4k" : "";
const out = path.join(ROOT, "out", `${id}-rev${ep.procedure.revision}${suffix}.mp4`);
const args = ["remotion", "render", "src/index.ts", id, `"${out}"`];
if (k4) args.push("--scale=2");
run("npx", args);
console.log(`\n🎬 ${out}`);
