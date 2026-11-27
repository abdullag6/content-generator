import React, { useLayoutEffect, useMemo, useState } from "react";
import { AbsoluteFill, Audio, Easing, continueRender, delayRender, interpolate, random, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";

/**
 * نسخة 3D حقيقية من فيلم حريق المحوّل (20 ث، 9:16، 24 fps).
 * عالم واحد بوحدات المتر، وكل لقطة = موضع كاميرا + نقطة نظر.
 * الريح باتجاه +x (يسار ← يمين)، والشمس منخفضة من اليسار.
 * السماء والانعكاسات من HDRI مجاني (Poly Haven, CC0): public/hdri/.
 */

export const FILM3D = { fps: 24, frames: 480, width: 1080, height: 1920 };
const S = (sec: number) => Math.round(sec * FILM3D.fps);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const FAULT = new THREE.Vector3(1.8, 4.75, 0.35); // قاعدة العازل الأيمن
const FAULT_F = S(5);
const FIRE_F = S(7);
const ALARM_F = S(8);
const TRUCK = { enter: S(12), stop: S(15), z: 15, stopX: -8.5 };

const fireGrowth = (f: number) => (f < FIRE_F ? 0 : interpolate(f, [FIRE_F, S(12), S(20)], [0.12, 0.85, 1], clamp));

// ───────────── خامات مولّدة (حتمية) ─────────────

const canvasTex = (size: number, draw: (c: CanvasRenderingContext2D, s: number) => void, repeat?: [number, number]) => {
  const cv = document.createElement("canvas");
  cv.width = cv.height = size;
  draw(cv.getContext("2d")!, size);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
};

const useTextures = () =>
  useMemo(() => {
    const soft = canvasTex(128, (c, s) => {
      const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(0.45, "rgba(255,255,255,0.55)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, s, s);
    });
    const gravel = canvasTex(
      512,
      (c, s) => {
        c.fillStyle = "#a99f8c";
        c.fillRect(0, 0, s, s);
        for (let i = 0; i < 9000; i++) {
          const v = 120 + Math.floor(random(`g${i}`) * 90);
          c.fillStyle = `rgb(${v},${v - 6},${v - 18})`;
          c.beginPath();
          c.arc(random(`gx${i}`) * s, random(`gy${i}`) * s, 1 + random(`gr${i}`) * 3, 0, Math.PI * 2);
          c.fill();
        }
      },
      [40, 40],
    );
    const concrete = canvasTex(
      256,
      (c, s) => {
        c.fillStyle = "#b8b2a6";
        c.fillRect(0, 0, s, s);
        for (let i = 0; i < 2500; i++) {
          const v = 160 + Math.floor(random(`c${i}`) * 40);
          c.fillStyle = `rgba(${v},${v - 4},${v - 12},0.5)`;
          c.fillRect(random(`cx${i}`) * s, random(`cy${i}`) * s, 2, 2);
        }
        c.fillStyle = "rgba(90,85,78,0.5)";
        c.fillRect(0, 0, 3, s);
      },
      [4, 2],
    );
    const mesh = canvasTex(
      64,
      (c, s) => {
        c.clearRect(0, 0, s, s);
        c.strokeStyle = "rgba(150,156,162,1)";
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(0, s / 2);
        c.lineTo(s / 2, 0);
        c.lineTo(s, s / 2);
        c.lineTo(s / 2, s);
        c.closePath();
        c.stroke();
      },
      [120, 5],
    );
    const road = canvasTex(
      256,
      (c, s) => {
        c.fillStyle = "#4b4c4d";
        c.fillRect(0, 0, s, s);
        for (let i = 0; i < 3000; i++) {
          c.fillStyle = `rgba(255,255,255,${random(`r${i}`) * 0.06})`;
          c.fillRect(random(`rx${i}`) * s, random(`ry${i}`) * s, 2, 2);
        }
        c.fillStyle = "#e8e2c8";
        c.fillRect(0, s / 2 - 4, s * 0.55, 8);
      },
      [30, 1],
    );
    return { soft, gravel, concrete, mesh, road };
  }, []);

// ───────────── البيئة: سماء HDRI + إضاءة ─────────────

const Environment: React.FC = () => {
  const { gl, scene, advance } = useThree();
  const [handle] = useState(() => delayRender("Loading HDRI sky"));
  useLayoutEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    new HDRLoader().load(
      staticFile("hdri/industrial_sunset_02_puresky_2k.hdr"),
      (tex) => {
        tex.mapping = THREE.EquirectangularReflectionMapping;
        scene.environment = pmrem.fromEquirectangular(tex).texture;
        scene.environmentIntensity = 0.55;
        scene.background = tex;
        scene.backgroundIntensity = 0.85;
        scene.backgroundRotation.set(0, Math.PI * 0.35, 0);
        scene.environmentRotation.set(0, Math.PI * 0.35, 0);
        // ThreeCanvas يرسم عند تغيّر الفريم فقط: نرسم مرة بعد التحميل قبل التصوير
        advance(performance.now());
        requestAnimationFrame(() => continueRender(handle));
      },
      undefined,
      (err) => {
        console.error("HDRI_LOAD_FAILED", String(err));
        continueRender(handle);
      },
    );
  }, [gl, scene, handle, advance]);
  return null;
};

// ───────────── المعدات ─────────────

const steel = { color: "#8e979e", metalness: 0.75, roughness: 0.42 } as const;

const Bushing: React.FC<{ x: number }> = ({ x }) => (
  <group position={[x, 4.6, 0.35]}>
    <mesh position={[0, 0.12, 0]} castShadow>
      <cylinderGeometry args={[0.32, 0.36, 0.25, 24]} />
      <meshStandardMaterial {...steel} />
    </mesh>
    <mesh position={[0, 1.45, 0]} castShadow>
      <cylinderGeometry args={[0.12, 0.16, 2.6, 16]} />
      <meshStandardMaterial color="#6a3c22" roughness={0.35} />
    </mesh>
    {Array.from({ length: 10 }).map((_, i) => (
      <mesh key={i} position={[0, 0.35 + i * 0.24, 0]} castShadow>
        <cylinderGeometry args={[0.3 - i * 0.008, 0.3 - i * 0.008, 0.08, 24]} />
        <meshStandardMaterial color={i % 2 ? "#7a4a2c" : "#8b5634"} roughness={0.25} metalness={0.05} />
      </mesh>
    ))}
    <mesh position={[0, 2.9, 0]}>
      <cylinderGeometry args={[0.07, 0.07, 0.4, 12]} />
      <meshStandardMaterial color="#c9c9c9" metalness={0.9} roughness={0.2} />
    </mesh>
    {/* موصل علوي مائل للأعلى نحو الخلف */}
    <mesh position={[0, 4.6, -1.6]} rotation={[0.75, 0, 0]}>
      <cylinderGeometry args={[0.03, 0.03, 4, 6]} />
      <meshStandardMaterial color="#5c646b" metalness={0.8} roughness={0.4} />
    </mesh>
  </group>
);

const Radiator: React.FC<{ side: 1 | -1 }> = ({ side }) => (
  <group position={[side * 3.75, 2.5, 0]}>
    {Array.from({ length: 12 }).map((_, i) => (
      <mesh key={i} position={[0, 0, -1.3 + i * 0.235]} castShadow receiveShadow>
        <boxGeometry args={[1.1, 3.4, 0.07]} />
        <meshStandardMaterial color="#959da4" metalness={0.6} roughness={0.5} />
      </mesh>
    ))}
    <mesh position={[-side * 0.62, 1.55, 0]}>
      <cylinderGeometry args={[0.1, 0.1, 2.8, 10]} />
      <meshStandardMaterial {...steel} />
    </mesh>
  </group>
);

const Transformer: React.FC<{ f: number; soft: THREE.Texture }> = ({ f, soft }) => {
  const scorch = interpolate(f, [FIRE_F, S(15)], [0, 1], clamp);
  return (
    <group>
      {/* الخزان */}
      <mesh position={[0, 2.45, 0]} castShadow receiveShadow>
        <boxGeometry args={[6, 4.3, 3]} />
        <meshStandardMaterial color="#9aa2a9" metalness={0.7} roughness={0.45} />
      </mesh>
      {/* أضلاع تقوية */}
      {[-2, -0.7, 0.7, 2].map((x) => (
        <mesh key={x} position={[x, 2.45, 1.53]} castShadow>
          <boxGeometry args={[0.12, 4.3, 0.08]} />
          <meshStandardMaterial {...steel} />
        </mesh>
      ))}
      {/* الغطاء العلوي */}
      <mesh position={[0, 4.65, 0]} castShadow receiveShadow>
        <boxGeometry args={[6.3, 0.15, 3.3]} />
        <meshStandardMaterial color="#868e95" metalness={0.7} roughness={0.4} />
      </mesh>
      {/* اسوداد الجزء العلوي الأيمن */}
      <mesh position={[1.6, 4.1, 1.52]}>
        <planeGeometry args={[2.6, 1.3]} />
        <meshStandardMaterial color="#1e1a17" alphaMap={soft} transparent opacity={scorch * 0.8} roughness={1} depthWrite={false} />
      </mesh>
      <mesh position={[1.6, 4.735, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.8, 3.2]} />
        <meshStandardMaterial color="#1e1a17" alphaMap={soft} transparent opacity={scorch * 0.85} roughness={1} depthWrite={false} />
      </mesh>
      {/* لوحة بيانات وصمام */}
      <mesh position={[-1.6, 2.6, 1.52]}>
        <boxGeometry args={[0.8, 0.5, 0.03]} />
        <meshStandardMaterial color="#cfd4d8" metalness={0.3} roughness={0.5} />
      </mesh>
      <mesh position={[1.2, 1.1, 1.62]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.18, 0.18, 0.2, 16]} />
        <meshStandardMaterial color="#6e767d" metalness={0.8} roughness={0.35} />
      </mesh>
      <Radiator side={-1} />
      <Radiator side={1} />
      {/* خزان التمدد */}
      <mesh position={[-1.9, 6.1, -0.9]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.55, 0.55, 2.6, 24]} />
        <meshStandardMaterial {...steel} />
      </mesh>
      <mesh position={[-1.9, 5.25, -0.9]}>
        <cylinderGeometry args={[0.08, 0.08, 1.2, 8]} />
        <meshStandardMaterial {...steel} />
      </mesh>
      {[-1.8, 0, 1.8].map((x) => (
        <Bushing key={x} x={x} />
      ))}
    </group>
  );
};

const YardStructures: React.FC<{ tex: ReturnType<typeof useTextures>; f: number }> = ({ tex, f }) => {
  const beaconOn = f >= ALARM_F && Math.floor((f - ALARM_F) / 6) % 2 === 0;
  return (
    <group>
      {/* أرضية الحصى */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[400, 400]} />
        <meshStandardMaterial map={tex.gravel} roughness={1} />
      </mesh>
      {/* حوض الاحتواء */}
      {(
        [
          [0, 0.2, 3.6, 10.6, 0.4, 0.3],
          [0, 0.2, -3.2, 10.6, 0.4, 0.3],
          [-5.15, 0.2, 0.2, 0.3, 0.4, 7.1],
          [5.15, 0.2, 0.2, 0.3, 0.4, 7.1],
        ] as const
      ).map(([x, y, z, w, h, d], i) => (
        <mesh key={i} position={[x, y, z]} castShadow receiveShadow>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial map={tex.concrete} roughness={0.9} />
        </mesh>
      ))}
      <mesh position={[0, 0.02, 0.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[10, 6.5]} />
        <meshStandardMaterial color="#9c9688" roughness={0.95} />
      </mesh>
      {/* جدار فصل الحريق */}
      <mesh position={[0, 3.2, -4.2]} castShadow receiveShadow>
        <boxGeometry args={[12, 6.4, 0.45]} />
        <meshStandardMaterial map={tex.concrete} roughness={0.92} />
      </mesh>
      {/* ضوء إنذار الموقع على الجدار */}
      <mesh position={[-5.4, 6.55, -3.9]}>
        <sphereGeometry args={[0.18, 16, 12]} />
        <meshStandardMaterial color={beaconOn ? "#ff3b30" : "#5a1a16"} emissive="#ff2a1a" emissiveIntensity={beaconOn ? 6 : 0} />
      </mesh>
      {beaconOn ? <pointLight position={[-5.4, 6.6, -3.5]} color="#ff2a1a" intensity={40} distance={12} decay={2} /> : null}
      {/* السياج */}
      <mesh position={[0, 1.3, 9]}>
        <planeGeometry args={[60, 2.6]} />
        <meshStandardMaterial map={tex.mesh} transparent alphaTest={0.3} side={THREE.DoubleSide} metalness={0.6} roughness={0.5} />
      </mesh>
      {Array.from({ length: 21 }).map((_, i) => (
        <mesh key={i} position={[-30 + i * 3, 1.35, 9]} castShadow>
          <cylinderGeometry args={[0.05, 0.05, 2.7, 8]} />
          <meshStandardMaterial color="#8c9298" metalness={0.7} roughness={0.4} />
        </mesh>
      ))}
      <mesh position={[0, 2.65, 9]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.035, 0.035, 60, 8]} />
        <meshStandardMaterial color="#8c9298" metalness={0.7} roughness={0.4} />
      </mesh>
      {/* الطريق */}
      <mesh position={[0, 0.015, TRUCK.z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[300, 7]} />
        <meshStandardMaterial map={tex.road} roughness={0.85} />
      </mesh>
    </group>
  );
};

/** مبانٍ ومداخن بعيدة مع عادم هادئ يميل مع الريح */
const Distant: React.FC<{ tex: ReturnType<typeof useTextures>; f: number }> = ({ tex, f }) => {
  const stacks = [
    [-26, -70, 34],
    [-20, -70, 30],
    [30, -80, 38],
  ] as const;
  return (
    <group>
      {(
        [
          [-28, -75, 30, 14, 16],
          [-10, -95, 22, 20, 18],
          [26, -85, 34, 12, 20],
          [48, -110, 26, 18, 24],
        ] as const
      ).map(([x, z, w, h, d], i) => (
        <mesh key={i} position={[x, h / 2, z]} castShadow receiveShadow>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial color={i % 2 ? "#a2abb3" : "#98a2ab"} roughness={0.8} metalness={0.2} />
        </mesh>
      ))}
      {stacks.map(([x, z, h], i) => (
        <group key={i}>
          <mesh position={[x, h / 2, z]} castShadow>
            <cylinderGeometry args={[1.3, 1.6, h, 20]} />
            <meshStandardMaterial color="#a4acb3" roughness={0.75} />
          </mesh>
          {Array.from({ length: 8 }).map((_, k) => {
            const period = 150;
            const p = ((f + k * (period / 8) + i * 50) % period) / period;
            const sc = 3 + p * 9;
            return (
              <sprite key={k} position={[x + p * 14, h + 1 + p * 12, z]} scale={[sc, sc, 1]}>
                <spriteMaterial map={tex.soft} color="#f3f1ec" transparent opacity={(1 - p) * 0.45} depthWrite={false} />
              </sprite>
            );
          })}
        </group>
      ))}
    </group>
  );
};

// ───────────── النار والدخان والوميض ─────────────

const Fire: React.FC<{ tex: ReturnType<typeof useTextures>; f: number }> = ({ tex, f }) => {
  const g = fireGrowth(f);
  if (g <= 0) return null;
  // مصادر اللهب: قاعدة العازل ثم سطح الخزان العلوي الأيمن
  const sources = [
    { x: 1.8, y: 4.8, z: 0.35, at: 0 },
    { x: 2.5, y: 4.75, z: -0.4, at: 0.3 },
    { x: 1.2, y: 4.75, z: 0.9, at: 0.45 },
    { x: 2.8, y: 4.75, z: 0.9, at: 0.6 },
    { x: 2.2, y: 4.3, z: 1.56, at: 0.7 },
  ];
  const flames: React.ReactNode[] = [];
  sources.forEach((s, si) => {
    const local = interpolate(g, [s.at, Math.min(1, s.at + 0.35)], [0, 1], clamp);
    if (local <= 0) return;
    for (let i = 0; i < 14; i++) {
      const period = 16 + Math.floor(random(`fp${si}${i}`) * 10);
      const p = ((f + i * 3.7 + si * 5) % period) / period;
      const h = p * 1.9 * local;
      const sc = (0.9 - p * 0.6) * (0.6 + local * 0.9);
      const lean = h * 0.35; // الريح
      const col = p < 0.25 ? "#fff0b0" : p < 0.55 ? "#ffb02e" : "#ff5a14";
      flames.push(
        <sprite
          key={`${si}-${i}`}
          position={[s.x + (random(`fx${si}${i}`) - 0.5) * 0.6 + lean, s.y + h, s.z + (random(`fz${si}${i}`) - 0.5) * 0.6]}
          scale={[sc, sc * 1.4, 1]}
        >
          <spriteMaterial map={tex.soft} color={col} transparent opacity={(1 - p) * 0.95} blending={THREE.AdditiveBlending} depthWrite={false} />
        </sprite>,
      );
    }
  });
  const flick = 0.8 + 0.2 * Math.sin(f / 1.7) + 0.1 * Math.sin(f / 0.8);
  return (
    <group>
      {flames}
      <pointLight position={[2.1, 5.6, 1.2]} color="#ff7a24" intensity={g * 380 * flick} distance={30} decay={2} castShadow={false} />
      <pointLight position={[2.4, 5.2, -2.6]} color="#ff8a2a" intensity={g * 160 * flick} distance={14} decay={2} />
    </group>
  );
};

const Smoke: React.FC<{ tex: ReturnType<typeof useTextures>; f: number }> = ({ tex, f }) => {
  const items: React.ReactNode[] = [];
  // نفثة الخلل الصغيرة
  for (let i = 0; i < 8; i++) {
    const t = (f - FAULT_F - i * 2) / 48;
    if (t < 0 || t > 1.6) continue;
    const sc = 0.4 + t * 1.6;
    items.push(
      <sprite key={`p${i}`} position={[FAULT.x + 0.2 + t * 1.6, FAULT.y + 0.2 + t * 1.2, FAULT.z]} scale={[sc, sc, 1]}>
        <spriteMaterial map={tex.soft} color="#2a2623" transparent opacity={Math.max(0, 0.85 - t * 0.5)} depthWrite={false} />
      </sprite>,
    );
  }
  const g = fireGrowth(f);
  if (g > 0) {
    const n = 46;
    const period = 170;
    for (let i = 0; i < n; i++) {
      const p = ((f + i * (period / n)) % period) / period;
      if (f - p * period < FIRE_F - 4) continue;
      const h = p * 30;
      const bend = Math.max(0, h - 3) * 0.45 + Math.max(0, h - 10) * 0.35;
      const sc = (1.2 + p * 9) * (0.6 + g * 0.5);
      items.push(
        <sprite
          key={`s${i}`}
          position={[2 + (random(`sx${i}`) - 0.5) * 1.2 + bend, 5.4 + h, (random(`sz${i}`) - 0.5) * 1.5 - h * 0.05]}
          scale={[sc, sc, 1]}
        >
          <spriteMaterial map={tex.soft} color={i % 3 ? "#26221f" : "#3a3531"} transparent opacity={(1 - p) * 0.82 * Math.min(1, g * 1.6)} depthWrite={false} />
        </sprite>,
      );
    }
  }
  return <group>{items}</group>;
};

const FaultFlash: React.FC<{ tex: ReturnType<typeof useTextures>; f: number }> = ({ tex, f }) => {
  const t = f - FAULT_F;
  if (t < 0 || t > 3) return null;
  const k = t <= 1 ? 1 : 0.35;
  return (
    <group position={FAULT}>
      <sprite scale={[3.5 * k, 3.5 * k, 1]}>
        <spriteMaterial map={tex.soft} color="#dcefff" transparent blending={THREE.AdditiveBlending} depthWrite={false} />
      </sprite>
      <sprite scale={[1.2, 1.2, 1]}>
        <spriteMaterial map={tex.soft} color="#ffffff" transparent blending={THREE.AdditiveBlending} depthWrite={false} />
      </sprite>
      <pointLight color="#cfe6ff" intensity={2500 * k} distance={40} decay={2} />
    </group>
  );
};

// ───────────── سيارة الإطفاء ورجال الإطفاء ─────────────

const FireEngine: React.FC<{ f: number; tex: ReturnType<typeof useTextures> }> = ({ f, tex }) => {
  if (f < TRUCK.enter) return null;
  const x = interpolate(f, [TRUCK.enter, TRUCK.stop], [-45, TRUCK.stopX], { ...clamp, easing: Easing.out(Easing.cubic) });
  const moving = f < TRUCK.stop;
  const flash = Math.floor(f / 4) % 2 === 0;
  const red = { color: "#b3171c", metalness: 0.5, roughness: 0.35 } as const;
  return (
    <group position={[x, 0, TRUCK.z]}>
      {/* الصندوق */}
      <mesh position={[-1.2, 1.75, 0]} castShadow receiveShadow>
        <boxGeometry args={[6, 2.6, 2.5]} />
        <meshStandardMaterial {...red} />
      </mesh>
      <mesh position={[-1.2, 1.25, 1.26]}>
        <boxGeometry args={[6, 0.15, 0.02]} />
        <meshStandardMaterial color="#e9e3d2" emissive="#e9e3d2" emissiveIntensity={0.15} />
      </mesh>
      {/* سلم */}
      <mesh position={[-1.2, 3.15, 0]}>
        <boxGeometry args={[5.6, 0.12, 0.8]} />
        <meshStandardMaterial color="#c9cdd1" metalness={0.8} roughness={0.3} />
      </mesh>
      {/* الكابينة (تتجه +x) */}
      <mesh position={[2.9, 1.6, 0]} castShadow>
        <boxGeometry args={[2.2, 2.3, 2.5]} />
        <meshStandardMaterial {...red} />
      </mesh>
      <mesh position={[3.6, 2.1, 0]}>
        <boxGeometry args={[0.85, 0.9, 2.3]} />
        <meshStandardMaterial color="#1f2a33" metalness={0.9} roughness={0.08} />
      </mesh>
      {/* نوافذ الكابينة الجانبية */}
      {[1.26, -1.26].map((wz) => (
        <mesh key={wz} position={[3.05, 2.15, wz]}>
          <boxGeometry args={[1.5, 0.8, 0.02]} />
          <meshStandardMaterial color="#1f2a33" metalness={0.9} roughness={0.08} />
        </mesh>
      ))}
      <mesh position={[2.0, 1.6, 1.26]}>
        <boxGeometry args={[0.04, 2.1, 0.03]} />
        <meshStandardMaterial color="#7e1014" />
      </mesh>
      <mesh position={[4.02, 1.0, 0.85]}>
        <boxGeometry args={[0.05, 0.25, 0.4]} />
        <meshStandardMaterial color="#fff5d0" emissive="#fff5d0" emissiveIntensity={3} />
      </mesh>
      <mesh position={[4.02, 1.0, -0.85]}>
        <boxGeometry args={[0.05, 0.25, 0.4]} />
        <meshStandardMaterial color="#fff5d0" emissive="#fff5d0" emissiveIntensity={3} />
      </mesh>
      {/* شريط الأضواء */}
      <mesh position={[2.9, 2.85, 0.45]}>
        <boxGeometry args={[0.5, 0.2, 0.8]} />
        <meshStandardMaterial color="#ff2a2a" emissive="#ff2a2a" emissiveIntensity={flash ? 8 : 0.2} />
      </mesh>
      <mesh position={[2.9, 2.85, -0.45]}>
        <boxGeometry args={[0.5, 0.2, 0.8]} />
        <meshStandardMaterial color="#3a7bff" emissive="#3a7bff" emissiveIntensity={flash ? 0.2 : 8} />
      </mesh>
      <pointLight position={[2.9, 3.4, 0]} color={flash ? "#ff2a2a" : "#3a7bff"} intensity={160} distance={18} decay={2} />
      {flash ? (
        <sprite position={[2.9, 2.9, 0.6]} scale={[2.2, 2.2, 1]}>
          <spriteMaterial map={tex.soft} color="#ff3030" transparent blending={THREE.AdditiveBlending} depthWrite={false} />
        </sprite>
      ) : (
        <sprite position={[2.9, 2.9, -0.6]} scale={[2.2, 2.2, 1]}>
          <spriteMaterial map={tex.soft} color="#4a86ff" transparent blending={THREE.AdditiveBlending} depthWrite={false} />
        </sprite>
      )}
      {/* العجلات */}
      {[-3, -1.2, 2.9].map((wx) =>
        [1.15, -1.15].map((wz) => (
          <group key={`${wx}${wz}`} position={[wx, 0.55, wz]} rotation={[Math.PI / 2, 0, 0]}>
            <mesh castShadow rotation={[0, moving ? -f * 0.5 : 0, 0]}>
              <cylinderGeometry args={[0.55, 0.55, 0.4, 20]} />
              <meshStandardMaterial color="#1c1c1c" roughness={0.9} />
            </mesh>
            <mesh position={[0, wz > 0 ? 0.21 : -0.21, 0]}>
              <cylinderGeometry args={[0.28, 0.28, 0.02, 16]} />
              <meshStandardMaterial color="#a0a6ab" metalness={0.9} roughness={0.3} />
            </mesh>
          </group>
        )),
      )}
    </group>
  );
};

/** إطفائي ببدلة واقية وخوذة وجهاز تنفس، يُرى من الخلف (يواجه -z نحو الحريق) */
const Firefighter: React.FC<{ x: number; z: number; f: number; radio?: boolean; seed: string }> = ({ x, z, f, radio, seed }) => {
  const breathe = Math.sin(f / 14 + random(seed) * 6) * 0.015;
  const raise = radio ? interpolate(f, [S(16.9), S(17.6)], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) }) : 0;
  const coat = { color: "#b99a5e", roughness: 0.85 } as const;
  const stripe = { color: "#e6e35a", emissive: "#e6e35a", emissiveIntensity: 0.25, roughness: 0.4 } as const;
  return (
    <group position={[x, breathe, z]}>
      {/* الساقان */}
      {[-0.13, 0.13].map((lx) => (
        <group key={lx}>
          <mesh position={[lx, 0.45, 0]} castShadow>
            <capsuleGeometry args={[0.11, 0.7, 6, 12]} />
            <meshStandardMaterial {...coat} color="#9f844f" />
          </mesh>
          <mesh position={[lx, 0.35, 0]}>
            <cylinderGeometry args={[0.118, 0.118, 0.07, 12]} />
            <meshStandardMaterial {...stripe} />
          </mesh>
        </group>
      ))}
      {/* الجذع */}
      <mesh position={[0, 1.25, 0]} castShadow>
        <capsuleGeometry args={[0.27, 0.6, 8, 16]} />
        <meshStandardMaterial {...coat} />
      </mesh>
      <mesh position={[0, 0.95, 0]}>
        <cylinderGeometry args={[0.285, 0.285, 0.08, 16]} />
        <meshStandardMaterial {...stripe} />
      </mesh>
      {/* أسطوانة جهاز التنفس على الظهر (+z لأن الكاميرا خلفهم) */}
      <mesh position={[0, 1.3, 0.3]} castShadow>
        <capsuleGeometry args={[0.1, 0.5, 6, 12]} />
        <meshStandardMaterial color="#d8d8d8" metalness={0.85} roughness={0.25} />
      </mesh>
      <mesh position={[0, 1.05, 0.3]}>
        <cylinderGeometry args={[0.105, 0.105, 0.06, 12]} />
        <meshStandardMaterial color="#e8b21f" />
      </mesh>
      {[-0.17, 0.17].map((sx) => (
        <mesh key={sx} position={[sx, 1.35, 0.24]}>
          <boxGeometry args={[0.05, 0.75, 0.04]} />
          <meshStandardMaterial color="#222" />
        </mesh>
      ))}
      {/* الخوذة */}
      <mesh position={[0, 1.88, 0]} castShadow>
        <sphereGeometry args={[0.17, 20, 14]} />
        <meshStandardMaterial color="#151515" roughness={0.3} metalness={0.2} />
      </mesh>
      <mesh position={[0, 1.8, 0.04]}>
        <cylinderGeometry args={[0.24, 0.26, 0.04, 20]} />
        <meshStandardMaterial color="#101010" roughness={0.4} />
      </mesh>
      <mesh position={[0, 1.9, 0]}>
        <torusGeometry args={[0.165, 0.015, 6, 24]} />
        <meshStandardMaterial {...stripe} />
      </mesh>
      {/* الذراع اليسرى */}
      <mesh position={[-0.36, 1.25, 0]} rotation={[0, 0, 0.1]} castShadow>
        <capsuleGeometry args={[0.08, 0.55, 6, 10]} />
        <meshStandardMaterial {...coat} />
      </mesh>
      {/* الذراع اليمنى ترفع اللاسلكي */}
      <group position={[0.34, 1.55, 0]} rotation={[0, 0, interpolate(raise, [0, 1], [-0.1, 2.3])]}>
        <mesh position={[0, -0.3, 0]} castShadow>
          <capsuleGeometry args={[0.08, 0.5, 6, 10]} />
          <meshStandardMaterial {...coat} />
        </mesh>
        {radio ? (
          <mesh position={[0, -0.65, -0.03]}>
            <boxGeometry args={[0.07, 0.18, 0.05]} />
            <meshStandardMaterial color="#1a1a1a" />
          </mesh>
        ) : null}
      </group>
    </group>
  );
};

// ───────────── الكاميرات ─────────────

type Cam = { pos: [number, number, number]; look: [number, number, number]; fov: number };
const lerp3 = (a: number[], b: number[], p: number) => a.map((v, i) => v + (b[i] - v) * p) as [number, number, number];

const SHOTS: { from: number; to: number; a: Cam; b: Cam }[] = [
  // 1: واسعة من خارج الساحة، دفع بطيء
  { from: 0, to: S(4), a: { pos: [0, 3.2, 34], look: [0, 3.4, 0], fov: 46 }, b: { pos: [0, 3.2, 27], look: [0, 3.4, 0], fov: 46 } },
  // 2: قريبة على قاعدة العازل الأيمن
  { from: S(4), to: S(7), a: { pos: [3.7, 5.3, 4.3], look: [1.9, 5.0, 0.3], fov: 36 }, b: { pos: [3.4, 5.25, 3.8], look: [1.9, 5.0, 0.3], fov: 36 } },
  // 3: متوسطة ثلاثة أرباع، سحب بطيء للخلف
  { from: S(7), to: S(12), a: { pos: [9, 6.2, 9.5], look: [1.2, 4, 0], fov: 44 }, b: { pos: [12.5, 7.2, 13.5], look: [1.2, 4.6, 0], fov: 44 } },
  // 4: أوسع والطريق في المقدمة
  { from: S(12), to: S(16), a: { pos: [-7, 2.6, 38], look: [-4, 3.6, 0], fov: 50 }, b: { pos: [-6.5, 2.6, 37], look: [-3.5, 3.7, 0], fov: 50 } },
  // 5: خلف الإطفائيين، إمالة للأعلى تكشف عمود الدخان
  { from: S(16), to: S(20), a: { pos: [-1.3, 1.85, 24.2], look: [0.5, 2.6, 0], fov: 52 }, b: { pos: [-1.3, 2.0, 24.2], look: [3, 12, 0], fov: 52 } },
];

const CameraRig: React.FC<{ f: number }> = ({ f }) => {
  const { camera } = useThree();
  const shot = SHOTS.find((s) => f < s.to) ?? SHOTS[SHOTS.length - 1];
  const p = interpolate(f, [shot.from, shot.to], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const pos = lerp3(shot.a.pos, shot.b.pos, p);
  const look = lerp3(shot.a.look, shot.b.look, p);
  const amp = SHOTS.indexOf(shot) >= 2 ? 0.035 : 0.012;
  const shx = (Math.sin(f / 7.3) + Math.sin(f / 3.1) * 0.4) * amp;
  const shy = (Math.cos(f / 6.1) + Math.sin(f / 2.7) * 0.3) * amp;
  useLayoutEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    cam.fov = shot.a.fov;
    cam.near = 0.1;
    cam.far = 1000;
    cam.position.set(pos[0] + shx, pos[1] + shy, pos[2]);
    cam.lookAt(look[0], look[1], look[2]);
    cam.updateProjectionMatrix();
  });
  return null;
};

// ───────────── المشهد ─────────────

const Scene: React.FC = () => {
  const f = useCurrentFrame();
  const tex = useTextures();
  return (
    <>
      <Environment />
      <CameraRig f={f} />
      <fog attach="fog" args={["#d8d2c4", 60, 220]} />
      <ambientLight intensity={0.15} />
      {/* شمس العصر منخفضة من اليسار */}
      <directionalLight
        position={[-40, 22, 18]}
        intensity={2.4}
        color="#ffe2b8"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-30}
        shadow-camera-right={30}
        shadow-camera-top={30}
        shadow-camera-bottom={-30}
        shadow-camera-near={1}
        shadow-camera-far={120}
        shadow-bias={-0.0004}
      />
      <Distant tex={tex} f={f} />
      <YardStructures tex={tex} f={f} />
      <Transformer f={f} soft={tex.soft} />
      <Fire tex={tex} f={f} />
      <Smoke tex={tex} f={f} />
      <FaultFlash tex={tex} f={f} />
      <FireEngine f={f} tex={tex} />
      {f >= S(16) ? (
        <>
          <Firefighter x={-1.75} z={20.4} f={f} seed="a" />
          <Firefighter x={-0.6} z={20.6} f={f} radio seed="b" />
        </>
      ) : null}
    </>
  );
};

export const TransformerFire3D: React.FC = () => {
  const f = useCurrentFrame();
  const fireOn = f >= FIRE_F;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas width={FILM3D.width} height={FILM3D.height} shadows gl={{ antialias: true, preserveDrawingBuffer: true }}>
        <Scene />
      </ThreeCanvas>
      {/* معالجة سينمائية: تدرج دافئ، وهج النار، وميض الخلل، تعتيم أطراف، حبيبات */}
      <svg viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
        <defs>
          <radialGradient id="vig3d" cx="0.5" cy="0.5" r="0.75">
            <stop offset="0.55" stopColor="#000" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity="0.5" />
          </radialGradient>
          <filter id="grain3d">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={f % 50} />
            <feColorMatrix type="saturate" values="0" />
          </filter>
        </defs>
        <rect width={1080} height={1920} fill="#ffb36b" opacity={0.05} />
        {fireOn ? <rect width={1080} height={1920} fill="#ff6a1a" opacity={0.03 + 0.015 * Math.sin(f / 2)} /> : null}
        {f >= FAULT_F && f <= FAULT_F + 1 ? <rect width={1080} height={1920} fill="#ddeeff" opacity={0.3} /> : null}
        <rect width={1080} height={1920} fill="url(#vig3d)" />
        <rect width={1080} height={1920} filter="url(#grain3d)" opacity={0.06} />
      </svg>
      <Audio src={staticFile("sfx/transformer-fire/mix.wav")} />
    </AbsoluteFill>
  );
};
