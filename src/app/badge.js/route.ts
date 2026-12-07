import { featureGuard } from "@/core/staff/features";

/**
 * GET /badge.js — script à poser sur le site d'une entreprise certifiée :
 *   <div data-sentinelle-badge="mon-entreprise"></div>
 *   <script src="https://…/badge.js" async></script>
 * Le badge est rendu dans un Shadow DOM (le site hôte ne peut pas le restyler)
 * et son statut est toujours demandé au serveur Sentinelle.
 */
const SCRIPT = String.raw`(function () {
  var OFF = __OFF__;
  var me = document.currentScript || document.querySelector('script[src*="/badge.js"]');
  var BASE = me ? new URL(me.src).origin : location.origin;
  var LOGO = '<img src="' + BASE + '/brand/sentinelle-mark.svg" width="21" height="24" alt="" aria-hidden="true" style="display:block">';
  var CSS = ':host{all:initial;display:inline-block;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}' +
    'a{display:flex;align-items:center;gap:10px;text-decoration:none;border-radius:14px;padding:10px 14px;border:1px solid #e2e8f0;background:#fff;color:#0f172a;box-shadow:0 1px 2px rgba(15,23,42,.06);transition:box-shadow .15s}' +
    'a:hover{box-shadow:0 4px 14px rgba(15,23,42,.12)}a:focus-visible{outline:3px solid #1a56cf;outline-offset:2px}' +
    '.t{font-size:13px;font-weight:700;line-height:1.2;display:flex;align-items:center;gap:5px}.s{font-size:11px;color:#475569;line-height:1.3}' +
    '.ok .t{color:#047857}.bad{border-color:#fca5a5;background:#fef2f2}.bad .t{color:#b91c1c}.bad .s{color:#7f1d1d}.na .t{color:#475569}';
  var CHECK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
  var WARN = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/></svg>';
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function render(el, slug) {
    el.setAttribute("data-sb-done", "1");
    var root = el.attachShadow ? el.attachShadow({ mode: "closed" }) : el;
    var link = BASE + "/v/" + encodeURIComponent(slug);
    root.innerHTML = '<style>' + CSS + '</style><a class="na" href="' + link + '" target="_blank" rel="noopener"><span class="s">Vérification Sentinelle…</span></a>';
    if (OFF) {
      root.innerHTML = '<style>' + CSS + '</style><a class="na" href="' + link + '" target="_blank" rel="noopener">' + LOGO + '<span><span class="t">Vérification indisponible</span><span class="s">Consultez la fiche sur Sentinelle.</span></span></a>';
      return;
    }
    var url = BASE + "/api/badge/" + encodeURIComponent(slug);
    fetch(url, { credentials: "omit" }).then(function (r) { return r.json(); }).then(function (b) {
      var html;
      if (b.status === "valid") {
        html = '<a class="ok" href="' + link + '" target="_blank" rel="noopener" title="Vérifier sur Sentinelle">' + LOGO +
          '<span><span class="t">' + CHECK + 'Entreprise vérifiée</span><span class="s">' + esc(b.name) + ' · Niveau ' + b.level + ' · Sentinelle</span></span></a>';
      } else if (b.status === "foreign_site") {
        html = '<a class="bad" href="' + link + '" target="_blank" rel="noopener">' + LOGO +
          '<span><span class="t">' + WARN + 'Badge non valide sur ce site</span><span class="s">Ce site n\'appartient pas à ' + esc(b.name) + '. Voir la fiche officielle.</span></span></a>';
      } else {
        html = '<a class="na" href="' + link + '" target="_blank" rel="noopener">' + LOGO + '<span><span class="t">Vérification impossible</span><span class="s">Consultez la fiche sur Sentinelle.</span></span></a>';
      }
      root.innerHTML = '<style>' + CSS + '</style>' + html;
    }).catch(function () {});
  }
  function scan() {
    var els = document.querySelectorAll("[data-sentinelle-badge]:not([data-sb-done])");
    for (var i = 0; i < els.length; i++) render(els[i], els[i].getAttribute("data-sentinelle-badge"));
  }
  window.SentinelleBadge = { scan: scan };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", scan); else scan();
})();`;

const ON_SCRIPT = SCRIPT.replace("__OFF__", "false");
/** Badge coupé par l'équipe : rendu NEUTRE (jamais vert), sans appel au serveur. */
const OFF_SCRIPT = SCRIPT.replace("__OFF__", "true");

// Lu à chaque requête (coupe-circuit) : jamais figé au build
export const dynamic = "force-dynamic";

export async function GET() {
  const off = await featureGuard("badge", { writes: false });
  return new Response(off ? OFF_SCRIPT : ON_SCRIPT, {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": off ? "public, max-age=60" : "public, max-age=300",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
