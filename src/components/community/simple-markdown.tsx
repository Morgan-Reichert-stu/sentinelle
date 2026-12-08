import type { ReactNode } from "react";

/**
 * Markdown SIMPLE et sûr (notes de version, bilans d'incident) : paragraphes, listes « - », titres « ### »,
 * **gras**, `code` et liens [texte](https://…). Aucun HTML injecté : tout est rendu en éléments React.
 * Utilisable côté serveur et dans l'aperçu de la console (aucune dépendance au navigateur).
 */
const INLINE = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\((?:https:\/\/|\/)[^)\s]+\))/g;

function inline(text: string, key: string): ReactNode[] {
  return text.split(INLINE).map((part, i) => {
    const k = `${key}-${i}`;
    if (/^\*\*[^*]+\*\*$/.test(part)) return <strong key={k} className="font-semibold">{part.slice(2, -2)}</strong>;
    if (/^`[^`]+`$/.test(part)) return <code key={k} className="rounded bg-slate-100 px-1 font-mono text-[0.9em]">{part.slice(1, -1)}</code>;
    const link = /^\[([^\]]+)\]\(((?:https:\/\/|\/)[^)\s]+)\)$/.exec(part);
    if (link) {
      const external = link[2].startsWith("https://");
      return (
        <a key={k} href={link[2]} className="font-medium underline underline-offset-4" {...(external ? { rel: "noopener noreferrer nofollow", target: "_blank" } : {})}>
          {link[1]}
          {external && <span className="sr-only"> (nouvel onglet)</span>}
        </a>
      );
    }
    return part;
  });
}

export function SimpleMarkdown({ source, className = "" }: { source: string; className?: string }) {
  const blocks = source.replace(/\r\n/g, "\n").trim().split(/\n{2,}/);
  return (
    <div className={`space-y-3 ${className}`}>
      {blocks.map((block, bi) => {
        const lines = block.split("\n");
        if (lines.every((l) => /^\s*[-*] /.test(l))) {
          return (
            <ul key={bi} className="list-disc space-y-1 pl-5">
              {lines.map((l, li) => <li key={li}>{inline(l.replace(/^\s*[-*] /, ""), `${bi}-${li}`)}</li>)}
            </ul>
          );
        }
        const h = /^#{1,3} (.+)$/.exec(lines[0]);
        if (h && lines.length === 1) return <p key={bi} className="font-semibold text-slate-900">{inline(h[1], `${bi}`)}</p>;
        return (
          <p key={bi}>
            {lines.map((l, li) => (
              <span key={li}>
                {li > 0 && <br />}
                {inline(l, `${bi}-${li}`)}
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}
