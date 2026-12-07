import { requireStaff } from "@/core/staff/staff";
import { staffDb, fmtDate, nowMs } from "@/core/staff/db";
import { ANNOUNCEMENT_TEMPLATES } from "@/core/staff/announcements";
import { PageTitle, Panel, Table, Td, Pill } from "../_ui/ui";
import { StaffForm } from "../_ui/staff-form";
import { AnnouncementForm } from "../_ui/announcement-form";
import { endAnnouncement } from "../_actions/tools";

export const metadata = { title: "Annonces" };

const TONE: Record<string, { label: string; tone: "blue" | "amber" | "red" }> = { info: { label: "Information", tone: "blue" }, warning: { label: "Important", tone: "amber" }, incident: { label: "Incident", tone: "red" } };

function audienceLabel(a: string) {
  if (a === "public") return "Site public";
  if (a === "console") return "Console";
  if (a === "partners") return "Partenaires";
  return `Entreprise ${a.slice(4, 12)}…`;
}

export default async function AnnouncementsPage() {
  await requireStaff("announcements.manage", "/admin/annonces");
  const { data } = await staffDb().from("announcements").select("*").order("created_at", { ascending: false }).limit(50);
  const now = nowMs();

  return (
    <>
      <PageTitle title="Annonces" description="Bandeau affiché sur le site public, dans la console, chez les partenaires ou pour une seule entreprise. Visible sous 30 secondes." />
      <Panel title="Nouvelle annonce" id="new">
        <AnnouncementForm templates={ANNOUNCEMENT_TEMPLATES} />
      </Panel>
      <Panel title="Annonces récentes" id="list">
        <Table caption="50 dernières annonces" head={["Ton", "Titre", "Audience", "Début", "Fin", "État", ""]} empty={!data?.length}>
          {(data ?? []).map((a: { id: string; tone: string; title: string; audience: string; starts_at: string; ends_at: string | null }) => {
            const live = new Date(a.starts_at).getTime() <= now && (!a.ends_at || new Date(a.ends_at).getTime() > now);
            const upcoming = new Date(a.starts_at).getTime() > now;
            return (
              <tr key={a.id}>
                <Td><Pill tone={TONE[a.tone]?.tone ?? "blue"}>{TONE[a.tone]?.label ?? a.tone}</Pill></Td>
                <Td className="max-w-md">{a.title}</Td>
                <Td>{audienceLabel(a.audience)}</Td>
                <Td>{fmtDate(a.starts_at)}</Td>
                <Td>{fmtDate(a.ends_at)}</Td>
                <Td>{live ? <Pill tone="green">en ligne</Pill> : upcoming ? <Pill tone="amber">programmée</Pill> : <Pill>terminée</Pill>}</Td>
                <Td>{(live || upcoming) && (
                  <StaffForm action={endAnnouncement} submit="Retirer" tone="secondary">
                    <input type="hidden" name="id" value={a.id} />
                  </StaffForm>
                )}</Td>
              </tr>
            );
          })}
        </Table>
      </Panel>
    </>
  );
}
