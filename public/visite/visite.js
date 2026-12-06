/* MOTEUR DE LA VISITE : un clic = une étape. Caméra sur les vraies captures, coulisses animées. */
(() => {
  const W = 1600, H = 1000;
  const $ = (s) => document.querySelector(s);
  const stage = $("#stage"), camera = $("#camera"), focusEl = $("#focus"), cursor = $("#cursor");
  const shots = [$("#shot-a"), $("#shot-b")];
  const caption = $("#caption"), card = $("#card"), backstage = $("#backstage");
  let data = { boxes: {}, analysis: { steps: [] } };

  // Toutes les étapes, à plat : [{ si, st }]
  const frames = [];
  SCENES.forEach((sc, si) => (sc.type === "card" ? [0] : sc.steps.map((_, i) => i)).forEach((st) => frames.push({ si, st })));
  let cur = -1, gen = 0, curImg = null, activeShot = 0, cam = { z: 1, tx: 0, ty: 0 }, bs = null, bsScene = -1;

  /* ---------- Mise à l'échelle de la scène ---------- */
  // Pleine page : la scène prend les proportions de la fenêtre ; les écrans la couvrent entièrement
  let SW = W, SH = H;
  const fit = () => {
    const s = Math.min(innerWidth / W, innerHeight / H);
    SW = innerWidth / s; SH = innerHeight / s;
    Object.assign(stage.style, { width: SW + "px", height: SH + "px", transform: `translate(-50%, -50%) scale(${s})` });
    stage.style.setProperty("--ox", (SW - W) / 2 + "px");
    stage.style.setProperty("--oy", (SH - H) / 2 + "px");
    if (frames[cur] && SCENES[frames[cur].si].type === "screen") setCamera(camFor(cam.box, cam.want), true);
  };
  addEventListener("resize", fit);

  /* ---------- Outils ---------- */
  const later = (ms, fn) => { const g = gen; setTimeout(() => g === gen && fn(), ms); };
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  function setCaption(step, dark) {
    if (!step) { caption.classList.add("hide"); return; }
    caption.classList.remove("hide");
    caption.classList.toggle("dark", !!dark);
    caption.querySelector(".kicker").textContent = step.kicker ?? "";
    caption.querySelector("h2").innerHTML = (step.title ?? "").split(" ").map((w, i) => `<span class="w" style="animation-delay:${0.12 + i * 0.05}s">${esc(w)}</span>`).join(" ");
    caption.querySelector(".text").innerHTML = step.text ?? "";
    caption.classList.remove("swap");
    void caption.offsetWidth;
    caption.classList.add("swap");
  }

  function setImage(name) {
    if (curImg === name) return;
    curImg = name;
    const next = shots[1 - activeShot], prev = shots[activeShot];
    next.src = `/visite/captures/${name}.jpg`;
    next.classList.remove("leaving");
    next.classList.add("entering");
    void next.offsetWidth;
    next.classList.add("on");
    next.classList.remove("entering");
    prev.classList.add("leaving");
    prev.classList.remove("on");
    setTimeout(() => prev.classList.remove("leaving"), 900);
    activeShot = 1 - activeShot;
  }

  function camFor(box, want) {
    const cover = Math.max(SW / W, SH / H);
    let z = want ?? 1;
    // Le bloc montré doit tenir entièrement à l'écran (marge pour le bandeau et la légende)
    if (box) z = Math.min(z * cover, (SW * 0.86) / box.w, (SH * 0.78) / box.h);
    z = Math.max(cover, box ? z : cover);
    const cx = box ? box.x + box.w / 2 : W / 2, cy = box ? box.y + box.h / 2 : H / 2;
    let tx = SW / 2 - cx * z, ty = SH / 2 + 26 - cy * z;
    tx = Math.min(0, Math.max(SW - W * z, tx));
    ty = Math.min(0, Math.max(SH - H * z, ty));
    return { z, tx, ty, box, want };
  }
  function setCamera(c, instant) {
    cam = c;
    camera.style.transition = instant ? "none" : "";
    camera.style.transform = `translate(${c.tx}px, ${c.ty}px) scale(${c.z})`;
    if (instant) void camera.offsetWidth;
  }
  const onScreen = (box) => ({ x: (box.x + box.w / 2) * cam.z + cam.tx, y: (box.y + box.h / 2) * cam.z + cam.ty });

  function setFocus(box, tone) {
    if (!box) { focusEl.classList.remove("on"); return; }
    const p = 8;
    Object.assign(focusEl.style, { left: box.x - p + "px", top: box.y - p + "px", width: box.w + 2 * p + "px", height: box.h + 2 * p + "px" });
    focusEl.className = "on" + (tone ? " " + tone : "");
    focusEl.style.borderRadius = 10 / cam.z + "px";
  }

  function moveCursor(box, click) {
    if (!box) { cursor.classList.remove("on"); return; }
    const x = box.x + Math.min(box.w / 2, 60), y = box.y + box.h / 2;
    cursor.classList.add("on");
    cursor.style.transform = `translate(${x}px, ${y}px) scale(${1 / cam.z})`;
    if (click) later(1000, () => { cursor.classList.remove("click"); void cursor.offsetWidth; cursor.classList.add("click"); });
  }

  function placeCaption(box) {
    caption.classList.remove("right", "top");
    if (!box) return;
    const s = onScreen(box);
    if (s.x < SW * 0.42) caption.classList.add("right");
  }

  /* ---------- Cartons ---------- */
  function showCard(sc) {
    card.innerHTML = "";
    if (sc.end) card.append(el("img", "end-logo")), (card.lastChild.src = "/brand/sentinelle-logo-white.svg");
    if (sc.kicker) card.append(el("p", "act-num", esc(sc.kicker)));
    card.append(el("h1", null, esc(sc.title)));
    if (sc.sub) card.append(el("p", "sub", esc(sc.sub)));
    if (sc.persona) {
      const p = el("div", "persona");
      sc.persona.forEach(([b, s]) => p.append(el("div", null, `<b>${esc(b)}</b><span>${esc(s)}</span>`)));
      card.append(p);
    }
    card.classList.remove("on");
    void card.offsetWidth;
    card.classList.add("on");
  }

  /* ---------- Coulisses ---------- */
  function openBackstage(origin, instant) {
    backstage.style.setProperty("--cx", (origin?.x ?? SW / 2) + "px");
    backstage.style.setProperty("--cy", (origin?.y ?? SH / 2) + "px");
    if (instant) {
      backstage.style.transition = "none";
      backstage.classList.add("open");
      void backstage.offsetWidth;
      backstage.style.transition = "";
    } else backstage.classList.add("open");
  }
  function closeBackstage() { backstage.classList.remove("open"); bsScene = -1; }

  /** Fils entre deux nœuds + paquets qui voyagent dessus. */
  function makeWires(root) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "bs-wires");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    root.prepend(svg);
    const anchor = (n, side) => {
      const x = n.offsetLeft, y = n.offsetTop, w = n.offsetWidth, h = n.offsetHeight;
      return { r: [x + w, y + h / 2], l: [x, y + h / 2], t: [x + w / 2, y], b: [x + w / 2, y + h] }[side];
    };
    return {
      link(a, b, sa = "r", sb = "l") {
        const [x1, y1] = anchor(a, sa), [x2, y2] = anchor(b, sb);
        const horiz = sa === "r" || sa === "l";
        const d = horiz ? `M${x1},${y1} C${(x1 + x2) / 2},${y1} ${(x1 + x2) / 2},${y2} ${x2},${y2}` : `M${x1},${y1} C${x1},${(y1 + y2) / 2} ${x2},${(y1 + y2) / 2} ${x2},${y2}`;
        const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
        p.setAttribute("d", d);
        svg.append(p);
        return {
          live() { p.classList.add("live"); },
          send(back, fast) {
            p.classList.add("live");
            if (fast) return;
            const dot = el("span", "packet" + (back ? " back" : ""));
            root.append(dot);
            const len = p.getTotalLength(), t0 = performance.now(), dur = 850;
            const tick = (t) => {
              const k = Math.min(1, (t - t0) / dur), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
              const pt = p.getPointAtLength((back ? 1 - e : e) * len);
              dot.style.transform = `translate(${pt.x}px, ${pt.y}px)`;
              if (k < 1) requestAnimationFrame(tick); else dot.remove();
            };
            requestAnimationFrame(tick);
          },
        };
      },
    };
  }

  function node(root, { x, y, w, cls = "", html }) {
    const n = el("div", "node " + cls, html);
    Object.assign(n.style, { left: x + "px", top: y + "px", width: w + "px" });
    root.append(n);
    return n;
  }
  const show = (n, fast) => { if (fast) { n.style.transition = "none"; n.classList.add("on"); void n.offsetWidth; n.style.transition = ""; } else n.classList.add("on"); };
  function header(root, label, title, note) {
    root.append(el("p", "bs-label", esc(label)));
    root.append(el("h2", "bs-title", esc(title) + (note ? ` <span class="tag">${esc(note)}</span>` : "")));
  }
  function typeText(target, text, fast) {
    if (fast) { target.textContent = text; target.classList.add("done"); return; }
    target.textContent = "";
    target.classList.remove("done");
    let i = 0;
    const step = () => { target.textContent = text.slice(0, i); if (i++ < text.length) later(14, step); else target.classList.add("done"); };
    step();
  }
  function countTo(target, to, fast) {
    if (fast) { target.textContent = to; return; }
    const t0 = performance.now();
    const tick = (t) => { const k = Math.min(1, (t - t0) / 1400); target.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }

  const BACKSTAGES = {
    /* Inscription : les registres publics interrogés par le serveur */
    registres(root) {
      header(root, "Dans les coulisses de l'inscription", "Le serveur interroge les registres officiels", "Entreprise fictive : réponses au même format");
      const siren = "881234561", key = (12 + 3 * (Number(siren) % 97)) % 97, tva = `FR${String(key).padStart(2, "0")}${siren}`;
      const nav = node(root, { x: 70, y: 210, w: 330, html: `<h3>Navigateur de Julien</h3><p class="who">Page d'inscription</p><p class="req">GET /api/lookup/company?q=${siren}</p><p class="res">Trouvée au registre :<br>Pharmacie des Tilleuls</p>` });
      const srv = node(root, { x: 520, y: 330, w: 330, cls: "dark", html: `<h3>Serveur Sentinelle</h3><p class="who">Cache, délai court, 40 requêtes / min / IP</p><p class="req" style="background:#0b1b3f;color:#93b4f5">Une API lente ne bloque jamais l'inscription</p>` });
      const apis = [
        ["Recherche d'entreprises", "Base Sirene (INSEE), sans clé", `GET recherche-entreprises.api.gouv.fr/search?q=${siren}`, "Pharmacie des Tilleuls · SELARL<br>active · commerce de détail<br>de produits pharmaceutiques"],
        ["VIES", "Commission européenne", `GET ec.europa.eu/…/vies/rest-api/ms/FR/vat/${tva.slice(2)}`, `${tva} : numéro de TVA valide`],
        ["Base Adresse Nationale", "Géoplateforme IGN, sans clé", "GET data.geopf.fr/geocodage/search?q=22 place du Marché…", "22 Place du Marché<br>69300 Caluire-et-Cuire · score 0,97"],
        ["BODACC", "Annonces légales (DILA)", "GET bodacc-datadila.opendatasoft.com/…/annonces-commerciales", "Aucune procédure collective<br>Aucune radiation"],
      ].map(([t, who, req, res], i) => node(root, { x: 990, y: 96 + i * 212, w: 540, html: `<h3>${t}</h3><p class="who">${who}</p><p class="req">${esc(req)}</p><p class="res">${res}</p>` }));
      const keep = node(root, { x: 520, y: 600, w: 400, cls: "dark", html: `<h3>Ce qui est gardé</h3><p class="who" style="margin-top:8px;line-height:1.6">SIREN, raison sociale, adresse, TVA.<br><b style="color:#fff">Jamais :</b> les dirigeants. Ils sont comparés en direct au Registre national des entreprises, à la certification.</p>` });
      const wires = makeWires(root);
      const w0 = wires.link(nav, srv), wa = apis.map((a) => wires.link(srv, a));
      return [
        (fast) => { show(nav, fast); w0.send(false, fast); later(fast ? 0 : 500, () => { show(srv, fast); apis.forEach((a, i) => later(fast ? 0 : 250 * i, () => { show(a, fast); wa[i].send(false, fast); })); }); if (fast) { show(srv, true); apis.forEach((a, i) => { show(a, true); wa[i].live(); }); } },
        (fast) => { apis.forEach((a, i) => later(fast ? 0 : 200 * i, () => { a.classList.add("answered"); wa[i].send(true, fast); })); later(fast ? 0 : 1300, () => { w0.send(true, fast); nav.classList.add("answered"); }); if (fast) { apis.forEach((a) => a.classList.add("answered")); nav.classList.add("answered"); } },
        (fast) => { show(keep, fast); },
      ];
    },

    /* Certification : trois preuves indépendantes */
    certification(root) {
      header(root, "Dans les coulisses de la certification", "Chaque preuve est vérifiée à la source");
      const nova = node(root, { x: 130, y: 300, w: 360, cls: "dark", html: `<h3>Nova Services</h3><p class="who">SIREN 552 100 554 · Lyon</p><p class="req" id="lvl" style="background:#0b1b3f;color:#93b4f5">Niveau 3 · attesté par Banque Pro</p>` });
      const proofs = [
        ["Domaine de messagerie", "Enregistrement DNS, vérifié réellement", "TXT  nova-services.fr", "sentinelle-verify=8f3a… trouvé<br>Les mails de Nova sont reconnaissables"],
        ["Coordonnées bancaires", 'Connexion bancaire (DSP2) <span class="tag">Démo</span>', "Titulaire du compte FR76 3000 4… ?", "Titulaire confirmé : Nova Services"],
        ["Dirigeant", "Registre national des entreprises, en direct", "GET recherche-entreprises.api.gouv.fr/search → dirigeants", "Julien Moreau, gérant : correspond<br>Seul le résultat est conservé"],
      ].map(([t, who, req, res], i) => node(root, { x: 900, y: 130 + i * 205, w: 560, html: `<h3>${t}</h3><p class="who">${who}</p><p class="req">${esc(req)}</p><p class="res">${res}</p>` }));
      const page = node(root, { x: 130, y: 560, w: 360, html: `<h3>Page officielle publique</h3><p class="who">sentinelle…/v/nova-services</p><p class="res" style="max-height:none;opacity:1">Ses partenaires y vérifient un mail ou un IBAN avant de payer.</p>` });
      const wires = makeWires(root);
      const ws = proofs.map((p) => wires.link(nova, p));
      const wp = wires.link(nova, page, "b", "t");
      return [
        (fast) => { show(nova, fast); proofs.forEach((p, i) => later(fast ? 0 : 300 * i, () => { show(p, fast); ws[i].send(false, fast); })); if (fast) proofs.forEach((p, i) => { show(p, true); ws[i].live(); }); },
        (fast) => {
          proofs.forEach((p, i) => later(fast ? 0 : 250 * i, () => { p.classList.add("answered"); ws[i].send(true, fast); }));
          if (fast) proofs.forEach((p) => p.classList.add("answered"));
          later(fast ? 0 : 1200, () => { nova.querySelector("#lvl").textContent = "Niveau 4 · identité certifiée"; nova.classList.add("hot"); show(page, fast); wp.send(false, fast); });
          if (fast) { nova.querySelector("#lvl").textContent = "Niveau 4 · identité certifiée"; show(page, true); wp.live(); }
        },
      ];
    },

    /* L'analyse d'un mail : outils → règles → agent → destinataires */
    analyse(root) {
      const a = data.analysis;
      header(root, "Dans les coulisses de l'analyse", "Les outils observent, les règles jugent, l'agent explique");
      const mail = node(root, { x: 60, y: 175, w: 310, html: `<h3>Mail reçu</h3><p class="who">compta@trr-transport.fr</p><p class="req" style="background:#fef2f2;color:#991b1b">« Changement de coordonnées bancaires, URGENT »<br>IBAN LT… · 18 400 €</p>` });
      const bus = node(root, { x: 60, y: 450, w: 310, cls: "dark", html: `<h3>Bus d'événements</h3><p class="req" style="background:#0b1b3f;color:#93b4f5">email.received</p><p class="who" style="margin-top:8px">Les modules ne s'appellent jamais directement.</p>` });
      const SRC = { check_domain: "RDAP · nic.fr", check_sender: "Expéditeur", check_iban: "IBAN", analyze_message: "Texte", compare_profile: "Habitudes", check_network: "Réseau", check_legal_notices: "BODACC" };
      const WORD = { fail: "suspect", warn: "à surveiller", pass: "rassurant", info: "info" };
      const tools = node(root, { x: 440, y: 175, w: 540, html: `<h3>Algorithmes de vérification</h3><p class="who">${a.steps.length} constats, chacun indépendant</p><div class="list" style="margin-top:10px"></div>` });
      const rows = a.steps.map((s) => {
        const r = el("div", `tool ${s.outcome}`, `<span class="dot"></span><span class="name">${esc(SRC[s.tool] ?? s.tool)}</span><span class="lbl">${esc(s.label)}</span><span class="w">${WORD[s.outcome] ?? ""}</span>`);
        tools.querySelector(".list").append(r);
        return r;
      });
      const rules = node(root, { x: 1040, y: 175, w: 250, html: `<h3>Règles</h3><p class="who">Calcul fixe, sans IA</p><div class="score"><b>0</b><span>/ 100</span></div><div class="meter"><i></i><u style="left:40%"></u></div><div class="meter-legend"><span>0</span><span>seuil 40 (Équilibré)</span></div>` });
      const people = node(root, { x: 1320, y: 175, w: 230, html: `<h3>Alerte envoyée</h3><p class="who">Catégorie : faux RIB</p><div class="people"><div class="person"><i>JM</i><span>Julien Moreau<small>gérant</small></span></div><div class="person"><i>SB</i><span>Sophie Bernard<small>comptable</small></span></div></div><p class="guard">Absent ? Remplacé par son responsable.</p>` });
      const agent = node(root, { x: 1040, y: 520, w: 510, html: `<h3>Agent (modèle de langage)</h3><p class="who">Rédige l'explication et l'action à faire</p><p class="typing"></p><p class="guard">Ne peut ni baisser le score, ni décider seul. Sans clé, un texte de secours prend le relais.</p>` });
      const wires = makeWires(root);
      const w1 = wires.link(mail, bus, "b", "t"), w2 = wires.link(bus, tools), w3 = wires.link(tools, rules), w4 = wires.link(rules, agent, "b", "t"), w5 = wires.link(rules, people);
      const doneTools = (fast) => rows.forEach((r, i) => later(fast ? 0 : 140 + i * 230, () => r.classList.add("done")));
      return [
        (fast) => { show(mail, fast); w1.send(false, fast); later(fast ? 0 : 700, () => show(bus, fast)); if (fast) show(bus, true); },
        (fast) => { show(tools, fast); w2.send(false, fast); doneTools(fast); if (fast) rows.forEach((r) => r.classList.add("done")); },
        (fast) => { show(rules, fast); w3.send(false, fast); later(fast ? 0 : 400, () => { countTo(rules.querySelector(".score b"), a.score ?? 86, fast); rules.querySelector(".meter i").style.width = (a.score ?? 86) + "%"; }); if (fast) { rules.querySelector(".score b").textContent = a.score ?? 86; rules.querySelector(".meter i").style.width = (a.score ?? 86) + "%"; } },
        (fast) => { show(agent, fast); w4.send(false, fast); later(fast ? 0 : 500, () => typeText(agent.querySelector(".typing"), `${a.summary ?? ""} ${a.recommendation ?? ""}`.trim(), fast)); if (fast) typeText(agent.querySelector(".typing"), `${a.summary ?? ""} ${a.recommendation ?? ""}`.trim(), true); },
        (fast) => { show(people, fast); w5.send(false, fast); people.querySelectorAll(".person").forEach((p, i) => later(fast ? 0 : 500 + i * 300, () => p.classList.add("on"))); if (fast) people.querySelectorAll(".person").forEach((p) => p.classList.add("on")); },
      ];
    },

    /* Le réseau : double vérification et protection collective */
    reseau(root) {
      header(root, "Le réseau Sentinelle", "Chaque membre protège les autres");
      const nova = node(root, { x: 120, y: 250, w: 250, cls: "org", html: `<h3>Nova Services</h3><p class="who">a reçu le faux mail</p><span class="lvl">Niveau 4</span>` });
      const trr = node(root, { x: 1180, y: 250, w: 280, cls: "org", html: `<h3>Transports Rapides du Rhône</h3><p class="who">Élodie Faure, comptabilité</p><span class="lvl">Niveau 4</span>` });
      const base = node(root, { x: 640, y: 520, w: 320, cls: "dark", html: `<h3>Base de menaces</h3><p class="who">IBAN LT… et trr-transport.fr : fraude confirmée</p><p class="who" style="margin-top:6px">Jamais en clair, jamais qui a signalé, toujours contestable.</p>` });
      const others = ["Imprimerie Lumen", "Clinique des Lilas", "Groupe Altitude"].map((n, i) => node(root, { x: 1050 + (i % 2) * 260, y: 560 + Math.floor(i / 2) * 150 + (i % 2) * 40, w: 220, cls: "org", html: `<h3>${n}</h3><p class="who">client de TRR</p>` }));
      const ask = el("div", "bubble", "« Avez-vous changé d'IBAN ? »"); Object.assign(ask.style, { left: "620px", top: "210px" }); root.append(ask);
      const no = el("div", "bubble red", "« Ce n'est pas nous »"); Object.assign(no.style, { left: "660px", top: "330px" }); root.append(no);
      const usurp = el("div", "bubble red", "Alerte : on se fait passer pour vous"); Object.assign(usurp.style, { left: "1150px", top: "170px" }); root.append(usurp);
      const wires = makeWires(root);
      const wq = wires.link(nova, trr), wb1 = wires.link(nova, base, "b", "l"), wo = others.map((o) => wires.link(base, o));
      return [
        (fast) => { show(nova, fast); show(trr, fast); later(fast ? 0 : 400, () => { wq.send(false, fast); show(ask, fast); }); if (fast) { wq.live(); ask.classList.add("on"); } },
        (fast) => { later(fast ? 0 : 100, () => { wq.send(true, fast); }); later(fast ? 0 : 700, () => { no.classList.add("on"); nova.classList.add("safe"); }); if (fast) { no.classList.add("on"); nova.classList.add("safe"); } },
        (fast) => {
          show(base, fast); wb1.send(false, fast);
          later(fast ? 0 : 500, () => { trr.classList.add("alertee"); usurp.classList.add("on"); });
          others.forEach((o, i) => later(fast ? 0 : 900 + i * 250, () => { show(o, fast); wo[i].send(false, fast); later(fast ? 0 : 800, () => o.classList.add("safe")); }));
          if (fast) { trr.classList.add("alertee"); usurp.classList.add("on"); others.forEach((o, i) => { show(o, true); wo[i].live(); o.classList.add("safe"); }); }
        },
      ];
    },
  };

  function buildBackstage(si) {
    backstage.innerHTML = "";
    const root = el("div");
    root.style.cssText = "position:absolute;left:var(--ox);top:max(0px,var(--oy));width:1600px;height:1000px;padding:92px 56px 40px";
    backstage.append(root);
    bs = BACKSTAGES[SCENES[si].id](root);
    bsScene = si;
  }

  /* ---------- Rendu d'une étape ---------- */
  function render(i, dir) {
    gen++;
    const prev = frames[cur], f = frames[i], sc = SCENES[f.si], prevSc = prev && SCENES[prev.si];
    cur = i;
    history.replaceState(null, "", "#" + (i + 1));
    $("#progress span").style.width = ((i + 1) / frames.length) * 100 + "%";
    $("#counter").textContent = `${i + 1} / ${frames.length}`;
    document.querySelectorAll("#acts button").forEach((b, k) => b.classList.toggle("on", k === sc.act));
    const dark = sc.type !== "screen";
    $("#hint").classList.toggle("dark", dark);
    if (i > 2) $("#hint").style.opacity = "0";

    $("#toast").classList.remove("on");
    if (sc.type === "card") {
      closeBackstage();
      showCard(sc);
      setCaption(null);
      return;
    }
    card.classList.remove("on");

    if (sc.type === "screen") {
      const step = sc.steps[f.st], box = step.box ?? data.boxes[sc.img]?.[step.focus] ?? null;
      const fromBackstage = prevSc?.type === "backstage";
      setImage(sc.img);
      if (fromBackstage) closeBackstage();
      setCamera(camFor(box, step.zoom ?? 1), prevSc !== sc && !fromBackstage);
      setFocus(box, step.tone);
      moveCursor(step.click ? box : null, step.click && dir > 0);
      placeCaption(box);
      setCaption(step, false);
      const toast = $("#toast");
      toast.classList.remove("on");
      if (step.toast) {
        toast.querySelector(".from").textContent = step.toast.from;
        toast.querySelector(".subject").textContent = step.toast.subject;
        later(dir > 0 ? 700 : 0, () => toast.classList.add("on"));
      }
      return;
    }

    // Coulisses
    const step = sc.steps[f.st];
    setCaption(step, true);
    caption.classList.remove("right");
    const forwardOne = dir > 0 && prev && (prev.si === f.si ? prev.st === f.st - 1 : true);
    if (bsScene !== f.si) {
      buildBackstage(f.si);
      // Entrée « dans l'écran » : depuis l'élément montré à l'étape précédente
      const pStep = prevSc?.type === "screen" ? prevSc.steps[prev.st] : null;
      const pBox = pStep?.dive ? pStep.box ?? data.boxes[prevSc.img]?.[pStep.focus] : null;
      if (pBox && forwardOne) {
        const o = onScreen(pBox);
        setCamera({ ...cam, z: cam.z * 2.4, tx: o.x - (o.x - cam.tx) * 2.4, ty: o.y - (o.y - cam.ty) * 2.4 });
        openBackstage(o, false);
        later(450, () => bs.slice(0, f.st + 1).forEach((fn, k) => fn(k < f.st)));
        return;
      }
      openBackstage(null, !forwardOne);
      bs.slice(0, f.st + 1).forEach((fn, k) => fn(!(forwardOne && k === f.st)));
      return;
    }
    if (forwardOne) bs[f.st](false);
    else { buildBackstage(f.si); openBackstage(null, true); bs.slice(0, f.st + 1).forEach((fn) => fn(true)); }
  }

  const go = (i, dir) => { if (i >= 0 && i < frames.length && i !== cur) render(i, dir); };
  stage.addEventListener("click", () => go(cur + 1, 1));
  addEventListener("keydown", (e) => {
    if (["ArrowRight", " ", "PageDown", "Enter"].includes(e.key)) { e.preventDefault(); go(cur + 1, 1); }
    else if (["ArrowLeft", "PageUp", "Backspace"].includes(e.key)) { e.preventDefault(); go(cur - 1, -1); }
    else if (e.key === "Home") go(0, -1);
    else if (e.key === "End") go(frames.length - 1, -1);
    else if (e.key.toLowerCase() === "f") (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).then(fit, fit);
  });

  // Actes cliquables
  ACTS.forEach((name, k) => {
    const b = el("button", null, `${k + 1}. ${esc(name)}`);
    b.addEventListener("click", (e) => { e.stopPropagation(); const i = frames.findIndex((f) => SCENES[f.si].act === k); go(i, -1); });
    $("#acts").append(b);
  });

  fetch("/visite/data.json").then((r) => r.json()).then((d) => {
    data = d;
    // Préchargement des captures
    new Set(SCENES.filter((s) => s.img).map((s) => s.img)).forEach((n) => { const im = new Image(); im.src = `/visite/captures/${n}.jpg`; });
    fit();
    const start = Math.max(0, Math.min(frames.length - 1, (parseInt(location.hash.slice(1), 10) || 1) - 1));
    render(start, start ? -1 : 1);
  });
})();
