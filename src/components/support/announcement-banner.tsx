import { connection } from "next/server";
import { activeAnnouncements, type AnnouncementTone } from "@/core/staff/announcements";

/**
 * Bandeau des annonces de l'équipe Sentinelle (composant serveur).
 * Console : <AnnouncementBanner audience="console" orgId={session.organization.id} />
 * Site public : <AnnouncementBanner audience="public" />
 */
const TONE: Record<AnnouncementTone, { box: string; label: string }> = {
  info: { box: "border-[#1a56cf]/30 bg-[#eef3fd] text-[#0d2556]", label: "Information" },
  warning: { box: "border-amber-300 bg-amber-50 text-amber-950", label: "Important" },
  incident: { box: "border-red-300 bg-red-50 text-red-950", label: "Incident" },
};

export async function AnnouncementBanner({ audience, orgId }: { audience: "public" | "console" | "partners"; orgId?: string }) {
  // Rendu à chaque requête : sans cela, les pages statiques du site figeraient les annonces au moment du build
  await connection();
  const list = await activeAnnouncements(audience, orgId).catch(() => []);
  if (!list.length) return null;
  return (
    <section aria-label="Annonces de l'équipe Sentinelle" className="space-y-2 px-2 pt-2">
      {list.map((a) => (
        <div key={a.id} role={a.tone === "incident" ? "alert" : "status"} className={`rounded-lg border px-4 py-2.5 text-sm ${TONE[a.tone].box}`}>
          <p>
            <span className="font-semibold">{TONE[a.tone].label} : </span>
            <span className="font-semibold">{a.title}</span>
          </p>
          {a.body && <p className="mt-0.5 whitespace-pre-line">{a.body}</p>}
        </div>
      ))}
    </section>
  );
}
