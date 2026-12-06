"use client";

import { Html, OrbitControls, QuadraticBezierLine } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { createContext, useContext, useEffect, useMemo, useRef, type RefObject } from "react";
import { Bot, Check, Fingerprint, Landmark, ListFilter, Mail, MessageSquareText, ScanSearch, Workflow, X, type LucideIcon } from "lucide-react";
import * as THREE from "three";

/**
 * Scène 3D du pool d'agents : chaque agent est une tuile d'icône simple qui s'allume selon son
 * statut, sur un sol clair. Le chef d'orchestre, au centre, porte un cadran au sol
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
const FAILED = "#dc2626";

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
const LEVEL_COLORS: Record<string, string> = { none: "#059669", low: "#059669", medium: "#d97706", high: "#ea580c", critical: "#dc2626" };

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
  return (
    <div className={`relative grid place-items-center ${large ? "size-[84px] rounded-[26px]" : "size-[58px] rounded-[18px]"}`}>
      {status === "active" && <span className="absolute inset-0 animate-ping rounded-[inherit] border-2" style={{ borderColor: tint, animationDuration: "1.4s" }} />}
      <div
        className="grid size-full place-items-center rounded-[inherit] border-2 bg-white shadow-soft transition-colors duration-500"
        style={{ borderColor: idle ? "#e2e8f0" : tint, background: status === "active" ? "#eef3fd" : undefined }}
      >
        <Icon className={large ? "size-10" : "size-7"} strokeWidth={1.6} style={{ color: idle ? "#94a3b8" : tint }} />
      </div>
      {status === "done" && (
        <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-emerald-600 text-white ring-2 ring-white">
          <Check className="size-3.5" strokeWidth={3} />
        </span>
      )}
      {status === "failed" && (
        <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-red-600 text-white ring-2 ring-white">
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
  const ring = { idle: 0, waiting: 0.6, active: 1, done: 0.45, failed: 1 }[status];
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
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
        <ringGeometry args={[radius - 0.025, radius, 96]} />
        <meshBasicMaterial color={ring === 0 ? "#dbe2ec" : tint} toneMapped={false} transparent opacity={ring === 0 ? 1 : ring} />
      </mesh>
      {status === "active" && (
        <mesh ref={column} position={[0, height / 2, 0]}>
          <cylinderGeometry args={[radius * 0.82, radius * 0.82, height, 48, 1, true]} />
          <meshBasicMaterial color={tint} alphaMap={alpha ?? undefined} transparent opacity={0.18} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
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
    const lit = new THREE.Color(level ? LEVEL_COLORS[level] ?? "#94a3b8" : "#1a56cf");
    const dim = new THREE.Color("#cbd5e1");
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
        <meshBasicMaterial color="#dbe2ec" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.0, 2.008, 160]} />
        <meshBasicMaterial color="#e2e8f0" />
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
  const chrome = useMemo(() => new THREE.MeshBasicMaterial({ color: "#b6cdf7" }), []);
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
          <div className="rounded-2xl border border-slate-200 bg-white px-4 py-1.5 text-center shadow-soft">
            <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-700">Chef d&apos;orchestre</div>
            <div className="text-[12px] text-slate-600 tabular-nums">{score != null ? `Score des règles : ${score}/100` : active ? "coordonne l'analyse" : "en attente d'un événement"}</div>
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
          <div className="rounded-full border border-slate-200 bg-white px-3 py-0.5 text-center shadow-soft">
            <span className="text-[13px] font-medium text-slate-900">{agent.name}</span>
            <span className={`ml-2 text-[11px] ${active ? "text-brand-700" : failed ? "text-red-700" : "text-slate-500"}`}>{statusLabel(agent.status)}</span>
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
        opacity={live ? 0.9 : status === "done" ? 0.45 : status === "failed" ? 0.7 : 0.18}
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
  const glow = useMemo(() => new THREE.Color(spark.color), [spark.color]);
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
    const shift = width >= 1024 ? 20 : 0;
    camera.setViewOffset(width, height, shift, Math.round(height * 0.12), width, height);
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
        <Canvas camera={{ position: [0, 6.9, 14.6], fov: 37 }} dpr={[1, 1.75]} gl={{ antialias: true, toneMapping: THREE.NoToneMapping }}>
          <color attach="background" args={["#f5f7fb"]} />
          {/* Sol clair, à plat : aucun reflet, aucune lueur (charte) */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR_Y, 0]}>
            <circleGeometry args={[7.4, 96]} />
            <meshBasicMaterial color="#eef2f8" />
          </mesh>

          <Leader active={leaderActive} score={score} level={level} color={leader?.color ?? "#1a56cf"} />
          {others.map((a) => (
            <group key={a.code}>
              <Beam to={positions[a.code]} color={a.color} status={a.status} />
              <AgentNode agent={a} position={positions[a.code]} />
            </group>
          ))}
          {sparks.map((s) => (positions[s.agent] ? <SparkMesh key={s.id} spark={s} from={positions[s.agent]} /> : null))}

          <ViewShift />
          <OrbitControls enablePan={false} enableZoom={false} autoRotate autoRotateSpeed={0.35} maxPolarAngle={Math.PI / 2.6} minPolarAngle={Math.PI / 3.6} />
        </Canvas>
      </LabelHost.Provider>
    </div>
  );
}
