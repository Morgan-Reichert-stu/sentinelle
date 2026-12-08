import Link from "next/link";
import { randomUUID } from "node:crypto";
import { requireStaff } from "@/core/staff/staff";
import { staffDb, fmtDate, isUuid } from "@/core/staff/db";
import { AUDIENCE_SHORT, RELEASE_CATEGORY_LABELS, type Audience, type ReleaseCategory } from "@/core/community/shared";
import { PageTitle, Panel, StatStrip, Table, Td, Pill, Tabs, ButtonLink, sp, qs, type PillTone } from "../_ui/ui";
import { StaffForm } from "../_ui/staff-form";
import { ReleaseForm } from "../_ui/community-release-form";
import { setReleasePublished } from "../_actions/community";

export const metadata = { title: "Notes de version" };

type Note = { id: string; title: string; body: string; category: ReleaseCategory; audience: Audience; published_at: string | null; created_at: string; updated_at: string };

const CATEGORY_TONE: Record<ReleaseCategory, PillTone> = { nouveau: "blue", amelioration: "green", correction: "amber", securite: "red" };

export default async function ReleasesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireStaff("releases.manage", "/admin/nouveautes");
  const params = await searchParams;
  const editId = isUuid(sp(params.edit)) ? sp(params.edit) : "";
  const wanted = sp(params.tab);
  const tab = wanted === "drafts" || wanted === "published" ? wanted : "all";
  const { data, error } = await staffDb()
    .from("release_notes")
    .select("id, title, body, category, audience, published_at, created_at, updated_at")
    .order("published_at", { ascending: false, nullsFirst: true })
    .order("created_at", { ascending: false })
    .limit(200);
  const all = (data ?? []) as Note[];
  const editing = editId ? all.find((n) => n.id === editId) ?? null : null;
  const published = all.filter((n) => n.published_at);
  const drafts = all.filter((n) => !n.published_at);
  const list = tab === "drafts" ? drafts : tab === "published" ? published : all;

  return (
    <>
      <PageTitle
        title="Notes de version"
        description="Ce qui change pour les clients, publié sur la page publique « Nouveautés » (au-dessus du journal existant). Une note reste en brouillon tant qu'elle n'est pas publiée ; la dépublier la retire aussitôt du site."
        help="Règles du site public : aucune donnée fictive, aucun exemple de démonstration, rien qui ne fonctionne pas réellement. Une fonctionnalité pas encore branchée se signale « en construction », pas comme une nouveauté."
        actions={editing ? <ButtonLink href="/admin/nouveautes">Nouvelle note</ButtonLink> : <ButtonLink href="/nouveautes">Voir la page publique</ButtonLink>}
      />

      <StatStrip
        items={[
          { label: "Publiées", value: published.length, hint: "visibles sur /nouveautes", tone: "green" },
          { label: "Brouillons", value: drafts.length, hint: "non visibles" },
          { label: "Dernière publication", value: <span className="text-base">{fmtDate(published[0]?.published_at)}</span> },
        ]}
      />

      <Panel
        title={editing ? `Modifier « ${editing.title} »` : "Rédiger une note"}
        id="editor"
        description={editing?.published_at ? "Note publiée : vos modifications seront visibles sur le site dès l'enregistrement." : "Enregistrée en brouillon, publiée depuis la liste ci-dessous."}
      >
        {/* key : l'éditeur repart de zéro quand on change de note */}
        <ReleaseForm
          key={editing?.id ?? "new"}
          initial={editing ? { id: editing.id, isNew: false, title: editing.title, body: editing.body, category: editing.category, audience: editing.audience } : { id: randomUUID(), isNew: true, title: "", body: "", category: "nouveau", audience: "all" }}
        />
      </Panel>

      <Tabs
        current={tab}
        items={[
          { key: "all", label: "Toutes", href: "/admin/nouveautes", count: all.length },
          { key: "published", label: "Publiées", href: qs("/admin/nouveautes", { tab: "published" }), count: published.length },
          { key: "drafts", label: "Brouillons", href: qs("/admin/nouveautes", { tab: "drafts" }), count: drafts.length },
        ]}
      />
      <Panel title="Notes" id="list" flush description={error ? "Lecture impossible : la migration 0035 est-elle appliquée ?" : undefined}>
        <Table caption="Notes de version" head={["Catégorie", "Titre", "Concerne", "État", "Modifiée", ""]} empty={!list.length}>
          {list.map((n) => (
            <tr key={n.id} className={n.id === editId ? "bg-[#eef3fd]/60" : undefined}>
              <Td><Pill tone={CATEGORY_TONE[n.category]}>{RELEASE_CATEGORY_LABELS[n.category]}</Pill></Td>
              <Td className="max-w-md">
                <span className="font-medium text-[#0d2556]">{n.title}</span>
                {n.body && <span className="mt-0.5 line-clamp-2 block text-xs text-slate-500">{n.body}</span>}
              </Td>
              <Td>{AUDIENCE_SHORT[n.audience]}</Td>
              <Td>{n.published_at ? <Pill tone="green">Publiée le {fmtDate(n.published_at)}</Pill> : <Pill>Brouillon</Pill>}</Td>
              <Td>{fmtDate(n.updated_at)}</Td>
              <Td>
                <div className="flex flex-col items-start gap-1">
                  <Link href={qs("/admin/nouveautes", { edit: n.id, tab: tab === "all" ? undefined : tab })} className="text-sm font-medium text-[#1a56cf] hover:underline">
                    Modifier<span className="sr-only"> « {n.title} »</span>
                  </Link>
                  <StaffForm
                    action={setReleasePublished}
                    submit={n.published_at ? "Dépublier" : "Publier"}
                    tone={n.published_at ? "secondary" : "primary"}
                    confirm={n.published_at ? "Retirer cette note de la page publique ?" : "Publier cette note sur la page publique « Nouveautés » ?"}
                  >
                    <input type="hidden" name="id" value={n.id} />
                    <input type="hidden" name="publish" value={String(!n.published_at)} />
                  </StaffForm>
                </div>
              </Td>
            </tr>
          ))}
        </Table>
      </Panel>
    </>
  );
}
