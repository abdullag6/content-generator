import { loadFont } from "@remotion/google-fonts/Cairo";

const { fontFamily } = loadFont("normal", {
  weights: ["400", "700", "900"],
  subsets: ["arabic", "latin"],
});

export const FONT = fontFamily;

/**
 * ألوان السلامة حسب ISO 3864 — لا تُستخدم للزينة:
 * أحمر = حريق/منع، أصفر = تحذير، أزرق = إلزام، أخضر = أمان/إخلاء.
 */
export const SAFETY = {
  red: "#C1121F",
  yellow: "#F9A800",
  blue: "#005387",
  green: "#237F52",
};

export const UI = {
  ink: "#14213D",
  inkSoft: "#4A5568",
  paper: "#F4F1EA",
  card: "#FFFFFF",
  night: "#0E1A2B",
  steel: "#8A97A8",
  steelDark: "#5B6778",
  ground: "#C9C2B3",
  sky: "#DCE6EE",
};

export const SKIN = "#C68E68";
export const COVERALL = "#1F4E79";
export const REFLECTIVE = "#E8E3D3";
