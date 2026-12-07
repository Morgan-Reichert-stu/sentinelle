import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { env } from "@/lib/env";
import { Arrow, Bubble, Label, Mail, NumberCell, Office, P, Scene, Shop, Verified } from "@/components/illustrations/kit";
import { SceneDoubleVerif } from "@/components/illustrations/scenes";
import { IconConfirme, IconInscription, IconVerdict } from "@/components/illustrations/icons";
import * as Now from "@/components/site/illustrations";
import * as Old from "./old-icons";

export const metadata: Metadata = { title: "Illustrations : le compromis", robots: { index: false } };

/* ---------- A. L'ancien schéma au trait (copie pour comparaison) ---------- */
const NIGHT = "#0d2556";
const hex = (cx: number, cy: number, r: number) => [0, 1, 2, 3, 4, 5].map((i) => { const a = (Math.PI / 3) * i - Math.PI / 2; return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`; }).join(" ");
const S = { fill: "none", stroke: NIGHT, strokeWidth: 1.5, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const T = { fill: NIGHT, fontSize: 13, fontFamily: "var(--font-display), system-ui, sans-serif" };
function OldSchema() {
  const clients: [number, number][] = [[420, 52], [446, 140], [420, 228]];
  return (
    <svg viewBox="0 0 484 280" className="h-auto w-full" role="img" aria-label="Ancien schéma au trait">
      <polygon points={hex(48, 140, 42)} {...S} />
      <text x={48} y={145} textAnchor="middle" {...T} fontSize={15}>Vous</text>
      <path d="M96 128h102" {...S} /><path d="M190 122l8 6-8 6" {...S} />
      <text x={147} y={114} textAnchor="middle" {...T}>« C&apos;est vous ? »</text>
      <path d="M198 154H96" {...S} strokeDasharray="4 4" /><path d="M104 148l-8 6 8 6" {...S} />
      <text x={147} y={180} textAnchor="middle" {...T}>« Pas nous »</text>
      <polygon points={hex(252, 140, 52)} fill="#f08a24" stroke="#f08a24" />
      <text x={252} y={136} textAnchor="middle" {...T}>Le vrai</text><text x={252} y={153} textAnchor="middle" {...T}>fournisseur</text>
      {clients.map(([x, y]) => (
        <g key={`${x}${y}`}>
          <path d={`M300 140L${x - 30} ${y}`} {...S} /><polygon points={hex(x, y, 32)} {...S} />
          <path d={`M${x - 9} ${y}l6 6 12-12`} fill="none" stroke={NIGHT} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ))}
    </svg>
  );
}

/* ---------- C. Le compromis : un schéma en étapes, dessiné avec le kit ---------- */
/**
 * Règles du compromis (à appliquer à tous les visuels qui EXPLIQUENT) :
 * 1. Une question, 3 étapes au plus, lues de gauche à droite (de haut en bas sur mobile).
 * 2. Chaque étape : une alvéole numérotée + un objet du kit + une légende de 2 à 5 mots, toujours visible.
 * 3. Des flèches entre les étapes ; le dialogue en bulles courtes (ce qu'on se dit vraiment).
 * 4. Une seule touche orange : le moment où il faut réagir. Vert : ce qui est vérifié.
 * 5. Des personnages seulement s'ils portent le sens ; sinon des objets (plus lisibles en petit).
 */
function CompromisDoubleVerif() {
  return (
    <Scene w={720} h={330} className="h-auto w-full" title="La double vérification en trois étapes" desc="1. Un nouveau RIB vous paraît suspect : vous demandez au fournisseur. 2. Le vrai fournisseur répond : ce n'est pas nous. 3. Ses autres clients sont prévenus automatiquement.">
      {/* Étape 1 */}
      <NumberCell n={1} x={92} y={22} />
      <Mail alert x={62} y={84} s={1} />
      <Shop x={50} y={166} s={0.85} />
      <Label x={110} y={300} size={19} weight={700}>Un RIB vous semble faux</Label>
      {/* Flèche + question */}
      <Bubble text="C'est vous ?" w={112} x={194} y={138} />
      <Arrow from={[200, 196]} to={[300, 196]} />
      {/* Étape 2 */}
      <NumberCell n={2} x={342} y={22} tone="beacon" />
      <Office x={312} y={96} s={0.95} />
      <Bubble text="Ce n'est pas nous" tone="alert" w={164} tail="left" x={392} y={58} />
      <Label x={360} y={300} size={19} weight={700}>Le vrai fournisseur répond</Label>
      {/* Flèche */}
      <Arrow from={[440, 196]} to={[520, 196]} />
      {/* Étape 3 */}
      <NumberCell n={3} x={592} y={22} />
      {([[528, 84], [612, 84], [570, 176]] as const).map(([x, y], i) => (
        <g key={i}>
          <Shop x={x} y={y} s={0.55} />
          <Verified x={x + 62} y={y - 6} s={0.55} />
        </g>
      ))}
      <Label x={610} y={300} size={19} weight={700}>Ses autres clients prévenus</Label>
      <rect x={0} y={0} width={0} height={0} fill={P.sky} />
    </Scene>
  );
}

export default function CompromisPage() {
  if (!env.DEMO_MODE) notFound();
  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Illustrations : le compromis</h1>
      <p className="mt-2 max-w-2xl text-slate-600">Le même message, « On demande au vrai fournisseur », dessiné de trois façons.</p>
      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <figure className="rounded-2xl border border-slate-200 bg-white p-4">
          <OldSchema />
          <figcaption className="mt-3 text-sm text-slate-700"><b>A. Ancien schéma.</b> Très clair (étapes, dialogue), mais froid et abstrait.</figcaption>
        </figure>
        <figure className="rounded-2xl border border-slate-200 bg-white p-4">
          <SceneDoubleVerif className="h-auto w-full" />
          <figcaption className="mt-3 text-sm text-slate-700"><b>B. Scène du kit.</b> Chaleureuse, mais on ne voit ni l&apos;ordre ni la conséquence.</figcaption>
        </figure>
        <figure className="rounded-2xl border-2 border-brand-600 bg-white p-4">
          <CompromisDoubleVerif />
          <figcaption className="mt-3 text-sm text-slate-700"><b>C. Compromis.</b> Le style du kit, la clarté du schéma : étapes numérotées, légendes, flèches.</figcaption>
        </figure>
      </div>
      <h2 className="mt-14 text-xl font-semibold text-slate-900">Les petites vignettes de l&apos;accueil</h2>
      <p className="mt-1 max-w-2xl text-slate-600">En petit, une scène perd ses détails. Le compromis : le trait simple d&apos;avant, les aplats Ciel du kit, et une seule alvéole pleine qui porte le sens.</p>
      {([["Avant (au trait)", [Old.IlluSimple, Old.IlluMail, Old.IlluNetwork]], ["Maintenant (scènes réduites)", [Now.IlluSimple, Now.IlluMail, Now.IlluNetwork]], ["Compromis proposé (posé sur le fond, sans boîte)", [IconInscription, IconVerdict, IconConfirme]]] as const).map(([label, list], row) => (
        <div key={label} className={`mt-5 rounded-2xl border bg-white p-5 ${row === 2 ? "border-2 border-brand-600" : "border-slate-200"}`}>
          <p className="text-sm font-semibold text-slate-700">{label}</p>
          <div className="mt-3 grid grid-cols-3 gap-6">
            {list.map((I, i) => (
              <div key={i}>
                <div className={row === 2 ? "" : "inline-flex rounded-2xl bg-brand-50 p-3"}><I /></div>
                <p className="mt-3 font-display text-lg font-semibold text-slate-900">{["Une inscription guidée par le SIREN", "Un verdict, une raison, une action", "Le vrai partenaire confirme"][i]}</p>
              </div>
            ))}
          </div>
        </div>
      ))}
    </main>
  );
}
