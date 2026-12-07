"use client";

import { useState } from "react";
import { StaffForm } from "./staff-form";
import { createAnnouncement } from "../_actions/tools";

type Template = { key: string; label: string; tone: string; title: string; body: string };

const input = "h-10 rounded-md border border-slate-300 bg-white px-3 text-sm focus-visible:border-[#1a56cf] focus-visible:outline-3 focus-visible:outline-[#1a56cf]/30";
const label = "mb-1 block text-sm font-medium text-slate-800";

/** Rédaction d'une annonce : un modèle pré-remplit les champs, tout reste modifiable avant publication. */
export function AnnouncementForm({ templates }: { templates: Template[] }) {
  const [tpl, setTpl] = useState("");
  const [tone, setTone] = useState("info");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [audience, setAudience] = useState("console");
  const [orgId, setOrgId] = useState("");

  return (
    <StaffForm action={createAnnouncement} submit="Publier l'annonce">
      <div className="flex flex-wrap gap-3">
        <div>
          <label htmlFor="a-tpl" className={label}>Modèle</label>
          <select
            id="a-tpl"
            className={input}
            value={tpl}
            onChange={(e) => {
              const t = templates.find((x) => x.key === e.target.value);
              setTpl(e.target.value);
              if (t) {
                setTone(t.tone);
                setTitle(t.title);
                setBody(t.body);
              }
            }}
          >
            <option value="">Annonce libre</option>
            {templates.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
          </select>
          <input type="hidden" name="template_key" value={tpl} />
        </div>
        <div>
          <label htmlFor="a-aud" className={label}>Audience</label>
          <select id="a-aud" className={input} value={audience} onChange={(e) => setAudience(e.target.value)}>
            <option value="console">Console (toutes les entreprises)</option>
            <option value="partners">Partenaires</option>
            <option value="public">Site public</option>
            <option value="org">Une entreprise</option>
          </select>
          <input type="hidden" name="audience" value={audience === "org" ? `org:${orgId.trim()}` : audience} />
        </div>
        {audience === "org" && (
          <div>
            <label htmlFor="a-org" className={label}>Identifiant de l&apos;entreprise</label>
            <input id="a-org" className={`${input} w-96 font-mono`} value={orgId} onChange={(e) => setOrgId(e.target.value)} required />
          </div>
        )}
        <div>
          <label htmlFor="a-tone" className={label}>Ton</label>
          <select id="a-tone" name="tone" className={input} value={tone} onChange={(e) => setTone(e.target.value)}>
            <option value="info">Information</option>
            <option value="warning">Important</option>
            <option value="incident">Incident</option>
          </select>
        </div>
      </div>
      <label htmlFor="a-title" className={`${label} mt-3`}>Titre</label>
      <input id="a-title" name="title" required minLength={3} maxLength={140} className={`${input} w-full`} value={title} onChange={(e) => setTitle(e.target.value)} />
      <label htmlFor="a-body" className={`${label} mt-3`}>Texte</label>
      <textarea id="a-body" name="body" rows={4} maxLength={2000} className={`${input} h-auto w-full py-2`} value={body} onChange={(e) => setBody(e.target.value)} />
      <p className="mt-1 text-xs text-slate-500">Remplacez les éléments entre [crochets] : la publication est refusée tant qu&apos;il en reste.</p>
      <div className="mt-3 flex flex-wrap gap-3">
        <div><label htmlFor="a-start" className={label}>Début (vide = maintenant)</label><input id="a-start" name="starts_at" type="datetime-local" className={input} /></div>
        <div><label htmlFor="a-end" className={label}>Fin (facultatif)</label><input id="a-end" name="ends_at" type="datetime-local" className={input} /></div>
      </div>
    </StaffForm>
  );
}
