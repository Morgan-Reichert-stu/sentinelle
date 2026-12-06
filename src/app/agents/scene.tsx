"use client";

import { Environment, Html, Lightformer, MeshReflectorMaterial, OrbitControls, QuadraticBezierLine, Sparkles } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import { createContext, useContext, useEffect, useMemo, useRef, type RefObject } from "react";
import { Bot, Check, Fingerprint, Landmark, ListFilter, Mail, MessageSquareText, ScanSearch, Workflow, X, type LucideIcon } from "lucide-react";
import * as THREE from "three";

/**
 * Scène 3D du pool d'agents : chaque agent est une tuile d'icône simple qui s'allume selon son
 * statut, au-dessus d'un sol miroir. Le chef d'orchestre, au centre, porte un cadran au sol
 * (score des règles). Une tâche confiée = un arc de lumière et des impulsions qui partent du
 * centre ; un constat = une étincelle qui revient vers le centre par le même arc.
 */

export type SceneAgent = {
  code: string;
  name: string;
  color: string;
  status: "idle" | "waiting" | "active" | "done" | "failed";
};
export type Spark = { id: string | number; agent: string; color: string; born: number };

const RADIUS = 4.9;
const FLOOR_Y = -0.95;
const GEM_Y = 0.15;
const LEADER_Y = 0.45;
const FAILED = "#ef4444";

/**
 * Conteneur DOM stable pour les étiquettes <Html>. Sans lui, drei vise le parent du canevas,
 * qui n'existe pas encore au premier rendu : la racine React de l'étiquette est recréée et le
 * démontage différé de l'ancienne (React 19) vide la nouvelle. Une étiquette qui ne change plus
 * (le chef d'orchestre au repos) restait alors vide.
 */
const LabelHost = createContext<RefObject<HTMLDivElement | null> | null>(null);
function Label({ position, children }: { position: [number, number, number]; children: React.ReactNode }) {
  const host = useContext(LabelHost);
  return (
    <Html position={position} center zIndexRange={[10, 0]} portal={(host ?? undefined) as RefObject<HTMLElement> | undefined}>
      {children}
    </Html>
  );
}
const LEVEL_COLORS: Record<string, string> = { none: "#34d399", low: "#34d399", medium: "#fbbf24", high: "#f97316", critical: "#ef4444" };

function ringPosition(i: number, n: number): [number, number, number] {
  const a = (i / n) * Math.PI * 2 + Math.PI / 2;
  return [Math.cos(a) * RADIUS, GEM_Y, Math.sin(a) * RADIUS];
}

function statusLabel(s: SceneAgent["status"]) {
  return { idle: "en veille", waiting: "tâche reçue", active: "au travail", done: "terminé", failed: "en échec" }[s];
}

/* ───────────────────────── Icônes des agents ───────────────────────── */

const ICONS: Record<string, LucideIcon> = {
  leader: Workflow,
  triage: ListFilter,
  email_analyst: Mail,
  identity_verifier: Fingerprint,
  payment_guard: Landmark,
  reviewer: ScanSearch,
  assistant: MessageSquareText,
};

/** Tuile d'icône : la couleur de l'agent, une lueur selon le statut, une onde quand il travaille. */
function IconTile({ code, color, status, large = false }: { code: string; color: string; status: SceneAgent["status"]; large?: boolean }) {
  const Icon = ICONS[code] ?? Bot;
  const tint = status === "failed" ? FAILED : color;
  const idle = status === "idle";
  const glow = { idle: "none", waiting: `0 0 18px -2px ${tint}99`, active: `0 0 34px 0 ${tint}cc`, done: `0 0 14px -4px ${tint}88`, failed: `0 0 26px 0 ${tint}cc` }[status];
  return (
    <div className={`relative grid place-items-center ${large ? "size-[84px] rounded-[26px]" : "size-[58px] rounded-[18px]"}`}>
      {status === "active" && <span className="absolute inset-0 animate-ping rounded-[inherit] border-2" style={{ borderColor: tint, animationDuration: "1.4s" }} />}
      <div
        className="grid size-full place-items-center rounded-[inherit] border bg-[#07130d]/90 backdrop-blur-md transition-all duration-500"
        style={{ borderColor: idle ? "rgba(255,255,255,0.12)" : tint, boxShadow: `${glow}, inset 0 1px 0 rgba(255,255,255,0.08)`, background: idle ? undefined : `linear-gradient(160deg, ${tint}26, #07130d 70%)` }}
      >
        <Icon className={large ? "size-10" : "size-7"} strokeWidth={1.6} style={{ color: tint, opacity: idle ? 0.6 : 1 }} />
      </div>
      {status === "done" && (
        <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-emerald-400 text-[#04110a] shadow-[0_0_10px_rgba(52,211,153,0.8)]">
          <Check className="size-3.5" strokeWidth={3} />
        </span>
      )}
      {status === "failed" && (
        <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-red-500 text-white shadow-[0_0_10px_rgba(239,68,68,0.8)]">
          <X className="size-3.5" strokeWidth={3} />
        </span>
      )}
    </div>
  );
}

/** Dégradé vertical (opaque en bas, transparent en haut) pour les colonnes de lumière. */
let COLUMN_ALPHA: THREE.Texture | null = null;
function columnAlpha() {
  if (COLUMN_ALPHA || typeof document === "undefined") return COLUMN_ALPHA;
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, "#000");
  g.addColorStop(1, "#fff");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 4, 128);
  COLUMN_ALPHA = new THREE.CanvasTexture(c);
  return COLUMN_ALPHA;
}

/** Socle au sol : disque de métal sombre et anneau lumineux, colonne de lumière quand l'agent travaille. */
function Pad({ color, status, radius = 0.72 }: { color: string; status: SceneAgent["status"]; radius?: number }) {
  const tint = status === "failed" ? FAILED : color;
  const ring = { idle: 0.35, waiting: 1.4, active: 3, done: 1.6, failed: 2.2 }[status];
  const column = useRef<THREE.Mesh>(null);
  const alpha = columnAlpha();
  const height = GEM_Y - FLOOR_Y + 0.6;
  useFrame(() => {
    if (!column.current) return;
    const m = column.current.material as THREE.MeshBasicMaterial;
    m.opacity = 0.16 + 0.06 * Math.sin(performance.now() / 160);
  });
  return (
    <group position={[0, FLOOR_Y + 0.01, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[radius, 64]} />
        <meshStandardMaterial color="#050c08" metalness={0.6} roughness={0.55} envMapIntensity={0.12} transparent opacity={0.85} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
        <ringGeometry args={[radius - 0.025, radius, 96]} />
        <meshBasicMaterial color={tint} toneMapped={false} transparent opacity={Math.min(1, ring)} />
      </mesh>
      {status === "active" && (
        <mesh ref={column} position={[0, height / 2, 0]}>
          <cylinderGeometry args={[radius * 0.82, radius * 0.82, height, 48, 1, true]} />
          <meshBasicMaterial color={tint} alphaMap={alpha ?? undefined} transparent opacity={0.18} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
      )}
    </group>
  );
}

/** Cadran au sol autour du chef d'orchestre : graduations allumées jusqu'au score des règles. */
const TICKS = 96;
function ScoreDial({ score, level }: { score: number | null; level: string | null }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    const lit = new THREE.Color(level ? LEVEL_COLORS[level] ?? "#94a3b8" : "#4ade80").multiplyScalar(2.2);
    const dim = new THREE.Color("#163325");
    const on = Math.round(((score ?? 0) / 100) * TICKS);
    for (let i = 0; i < TICKS; i++) {
      // Départ à l'avant (vers la caméra), sens horaire vu du dessus
      const a = Math.PI / 2 - (i / TICKS) * Math.PI * 2;
      const major = i % 8 === 0;
      m.compose(
        new THREE.Vector3(Math.cos(a) * 2.35, 0, Math.sin(a) * 2.35),
        new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a),
        new THREE.Vector3(major ? 0.3 : 0.18, 1, 1),
      );
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, score != null && i < on ? lit : dim);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [score, level]);
  return (
    <group position={[0, FLOOR_Y + 0.012, 0]}>
      <instancedMesh ref={ref} args={[undefined, undefined, TICKS]}>
        <boxGeometry args={[1, 0.01, 0.028]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.62, 2.635, 160]} />
        <meshBasicMaterial color="#1f4d35" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.0, 2.008, 160]} />
        <meshBasicMaterial color="#173a28" />
      </mesh>
    </group>
  );
}

function Leader({ active, score, level, color }: { active: boolean; score: number | null; level: string | null; color: string }) {
  const gyro = useRef<THREE.Group>(null);
  const status: SceneAgent["status"] = active ? "active" : score != null ? "done" : "waiting";
  useFrame((_, dt) => {
    if (!gyro.current) return;
    const k = active ? 1 : 0.3;
    gyro.current.children.forEach((r, i) => {
      r.rotation.x += dt * k * (0.5 + i * 0.25);
      r.rotation.y += dt * k * (0.35 - i * 0.2);
    });
  });
  const chrome = useMemo(() => new THREE.MeshStandardMaterial({ color: "#d7e5de", metalness: 1, roughness: 0.12, envMapIntensity: 2 }), []);
  const bead = useMemo(() => new THREE.MeshBasicMaterial({ color, toneMapped: false }), [color]);
  useEffect(() => () => (chrome.dispose(), bead.dispose()), [chrome, bead]);

  return (
    <group>
      {/* Gyroscope : trois anneaux chromés, chacun avec une perle lumineuse */}
      <group ref={gyro} position={[0, LEADER_Y, 0]}>
        {[1.3, 1.42, 1.54].map((r, i) => (
          <group key={r} rotation={[i * 0.9, i * 0.6, 0]}>
            <mesh material={chrome}>
              <torusGeometry args={[r, 0.009, 10, 160]} />
            </mesh>
            <mesh position={[r, 0, 0]} material={bead}>
              <sphereGeometry args={[0.035, 16, 16]} />
            </mesh>
          </group>
        ))}
      </group>
      <Pad color={color} status={status} radius={1.05} />
      <ScoreDial score={score} level={level} />
      <Label position={[0, LEADER_Y - 0.15, 0]}>
        <div className="pointer-events-none flex select-none flex-col items-center gap-2 whitespace-nowrap">
          <IconTile code="leader" color={color} status={status} large />
          <div className="rounded-2xl border border-white/10 bg-[#030806]/75 px-4 py-1.5 text-center shadow-[0_10px_30px_-10px_rgba(0,0,0,0.9)] backdrop-blur-md">
            <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-green-300">Chef d&apos;orchestre</div>
            <div className="text-[12px] text-white/70 tabular-nums">{score != null ? `Score des règles : ${score}/100` : active ? "coordonne l'analyse" : "en attente d'un événement"}</div>
          </div>
        </div>
      </Label>
    </group>
  );
}

function AgentNode({ agent, position }: { agent: SceneAgent; position: [number, number, number] }) {
  const active = agent.status === "active";
  const failed = agent.status === "failed";
  return (
    <group position={position}>
      <Label position={[0, 0.25, 0]}>
        <div className="pointer-events-none flex select-none flex-col items-center gap-1.5 whitespace-nowrap">
          <IconTile code={agent.code} color={agent.color} status={agent.status} />
          <div className="rounded-full border border-white/10 bg-[#030806]/70 px-3 py-0.5 text-center shadow-[0_8px_24px_-8px_rgba(0,0,0,0.9)] backdrop-blur-md">
            <span className="text-[13px] font-medium text-white/90">{agent.name}</span>
            <span className={`ml-2 text-[11px] ${active ? "text-white" : failed ? "text-red-300" : "text-white/40"}`}>{statusLabel(agent.status)}</span>
          </div>
        </div>
      </Label>
    </group>
  );
}

/** Arc de lumière centre → agent ; impulsions qui avancent le long de l'arc quand une tâche lui est confiée. */
function arcFor(to: [number, number, number]) {
  const start = new THREE.Vector3(0, LEADER_Y, 0);
  const end = new THREE.Vector3(...to);
  const mid = start.clone().lerp(end, 0.5).setY(1.9);
  return { start, end, mid, curve: new THREE.QuadraticBezierCurve3(start, mid, end) };
}

function Beam({ to, color, status }: { to: [number, number, number]; color: string; status: SceneAgent["status"] }) {
  const pulses = useRef<THREE.Group>(null);
  const live = status === "active" || status === "waiting";
  const arc = useMemo(() => arcFor(to), [to]);
  useFrame(() => {
    if (!pulses.current) return;
    const t = performance.now() / 1000;
    const n = pulses.current.children.length;
    pulses.current.children.forEach((p, i) => {
      const k = (t * (status === "active" ? 0.65 : 0.4) + i / n) % 1;
      arc.curve.getPoint(k, p.position);
      p.scale.setScalar(0.6 + Math.sin(k * Math.PI) * 0.6);
      p.visible = live;
    });
  });
  return (
    <group>
      <QuadraticBezierLine
        start={arc.start}
        end={arc.end}
        mid={arc.mid}
        color={status === "failed" ? FAILED : color}
        lineWidth={live ? 1.8 : 1}
        transparent
        opacity={live ? 0.85 : status === "done" ? 0.4 : status === "failed" ? 0.6 : 0.12}
        toneMapped={false}
      />
      <group ref={pulses}>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i}>
            <sphereGeometry args={[0.055, 16, 16]} />
            <meshBasicMaterial color={color} toneMapped={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** Étincelle : un constat qui revient de l'agent vers le chef d'orchestre, par l'arc. */
function SparkMesh({ spark, from }: { spark: Spark; from: [number, number, number] }) {
  const ref = useRef<THREE.Mesh>(null);
  const arc = useMemo(() => arcFor(from), [from]);
  const glow = useMemo(() => new THREE.Color(spark.color).multiplyScalar(3), [spark.color]);
  useFrame(() => {
    if (!ref.current) return;
    const k = Math.min(1, (performance.now() - spark.born) / 1100);
    arc.curve.getPoint(1 - k, ref.current.position);
    ref.current.scale.setScalar(1 - k * 0.5);
    ref.current.visible = k < 1;
  });
  return (
    <mesh ref={ref}>
      <icosahedronGeometry args={[0.12, 1]} />
      <meshBasicMaterial color={glow} toneMapped={false} />
    </mesh>
  );
}

/** Décale le cadrage vers la gauche quand le fil de l'analyse occupe la droite de l'écran. */
function ViewShift() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const { width, height } = useThree((s) => s.size);
  useEffect(() => {
    const shift = width >= 1024 ? Math.round(width * 0.1) : 0;
    camera.setViewOffset(width, height, shift, Math.round(height * 0.07), width, height);
    camera.updateProjectionMatrix();
    return () => {
      camera.clearViewOffset();
    };
  }, [camera, width, height]);
  return null;
}

export default function AgentsScene({ agents, leaderActive, score, level, sparks }: { agents: SceneAgent[]; leaderActive: boolean; score: number | null; level: string | null; sparks: Spark[] }) {
  const others = agents.filter((a) => a.code !== "leader");
  const leader = agents.find((a) => a.code === "leader");
  const positions = useMemo(() => Object.fromEntries(others.map((a, i) => [a.code, ringPosition(i, others.length)])) as Record<string, [number, number, number]>, [others]);

  const labels = useRef<HTMLDivElement>(null);
  return (
    <div ref={labels} data-agents-scene className="relative h-full w-full overflow-hidden">
      <LabelHost.Provider value={labels}>
        <Canvas camera={{ position: [0, 6.9, 14.6], fov: 37 }} dpr={[1, 1.75]} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}>
          <color attach="background" args={["#020604"]} />
          <fog attach="fog" args={["#020604", 12, 30]} />
          <ambientLight intensity={0.15} color="#d1fae5" />
          <directionalLight position={[3, 9, 6]} intensity={1.2} color="#f0fdf4" />
          {/* Studio de lumière généré localement (aucun fichier téléchargé) : reflets du verre et du chrome */}
          <Environment resolution={256} frames={1}>
            <Lightformer form="rect" intensity={3} color="#ffffff" position={[0, 6, -7]} scale={[14, 2.5, 1]} />
            <Lightformer form="rect" intensity={1.6} color="#86efac" position={[-7, 1.5, 0]} rotation-y={Math.PI / 2} scale={[9, 1.2, 1]} />
            <Lightformer form="rect" intensity={1.4} color="#99f6e4" position={[7, 2, 2]} rotation-y={-Math.PI / 2} scale={[9, 1, 1]} />
            <Lightformer form="ring" intensity={2.5} color="#ffffff" position={[0, 9, 0]} rotation-x={Math.PI / 2} scale={5} />
            <Lightformer form="rect" intensity={0.8} color="#ffffff" position={[0, 1, 9]} scale={[10, 1, 1]} />
          </Environment>
          <pointLight position={[0, 2.5, 0]} intensity={18} distance={9} color={leader?.color ?? "#4ade80"} />
          <Sparkles count={70} scale={[18, 5, 18]} size={1.8} speed={0.25} color="#a7f3d0" opacity={0.3} />

          {/* Sol miroir sombre, reflet flouté */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR_Y, 0]}>
            <planeGeometry args={[60, 60]} />
            <MeshReflectorMaterial
              blur={[400, 120]}
              resolution={512}
              mixBlur={1}
              mixStrength={22}
              mirror={0.6}
              roughness={0.85}
              depthScale={1.1}
              minDepthThreshold={0.4}
              maxDepthThreshold={1.3}
              color="#040a07"
              metalness={0.55}
            />
          </mesh>

          <Leader active={leaderActive} score={score} level={level} color={leader?.color ?? "#4ade80"} />
          {others.map((a) => (
            <group key={a.code}>
              <Beam to={positions[a.code]} color={a.color} status={a.status} />
              <AgentNode agent={a} position={positions[a.code]} />
            </group>
          ))}
          {sparks.map((s) => (positions[s.agent] ? <SparkMesh key={s.id} spark={s} from={positions[s.agent]} /> : null))}

          <EffectComposer multisampling={4}>
            <Bloom mipmapBlur intensity={1.05} luminanceThreshold={0.82} luminanceSmoothing={0.25} radius={0.72} />
            <Vignette offset={0.3} darkness={0.6} />
          </EffectComposer>

          <ViewShift />
          <OrbitControls enablePan={false} enableZoom={false} autoRotate autoRotateSpeed={0.35} maxPolarAngle={Math.PI / 2.6} minPolarAngle={Math.PI / 3.6} />
        </Canvas>
      </LabelHost.Provider>
    </div>
  );
}
