/* MOTEUR D'ANIMATION — tout est calculé à partir du temps t (images déterministes). */
(() => {
  const W = 1920, H = 1080, FPS = 30;
  const BLUE = "#1a56cf", TEAL = "#0d9488";
  const canvas = document.getElementById("c");
  const ctx = canvas.getContext("2d");
  const IMGS = {};

  // ---------- utilitaires ----------
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, p) => a + (b - a) * p;
  const ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2); // in-out cubic
  const out = (p) => 1 - Math.pow(1 - p, 3);
  const back = (p) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };
  const prog = (t, start, dur) => clamp((t - start) / dur, 0, 1);

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // ---------- fond animé ----------
  function background(t) {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#0b1430");
    g.addColorStop(0.55, "#111b4a");
    g.addColorStop(1, "#1d1458");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // deux grands cercles du logo, qui dérivent lentement
    const blob = (cx, cy, r, color, a) => {
      const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      rg.addColorStop(0, color.replace("A", a));
      rg.addColorStop(1, color.replace("A", 0));
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, W, H);
    };
    blob(420 + 120 * Math.sin(t * 0.25), 820 + 60 * Math.cos(t * 0.21), 760, "rgba(26,86,207,A)", 0.45);
    blob(1500 + 140 * Math.cos(t * 0.2), 260 + 80 * Math.sin(t * 0.27), 700, "rgba(13,148,136,A)", 0.32);
    // grain de points discret
    ctx.fillStyle = "rgba(255,255,255,0.035)";
    for (let x = 30; x < W; x += 48) for (let y = 30; y < H; y += 48) ctx.fillRect(x, y, 2, 2);
  }

  function logo(cx, cy, s, p = 1) {
    // deux cercles qui se rapprochent puis se chevauchent
    const gap = lerp(70, 16, out(p)) * s;
    ctx.globalAlpha *= 1;
    ctx.fillStyle = BLUE;
    ctx.beginPath(); ctx.arc(cx - gap, cy, 26 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(13,148,136,0.88)";
    ctx.beginPath(); ctx.arc(cx + gap, cy, 26 * s, 0, Math.PI * 2); ctx.fill();
  }

  function text(str, x, y, { size = 48, weight = 700, color = "#fff", align = "left", alpha = 1, font = "Inter" } = {}) {
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.font = `${weight} ${size}px "${font}"`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = "alphabetic";
    ctx.fillText(str, x, y);
    ctx.restore();
  }

  /** Titre révélé mot par mot (montée + fondu), avec retour à la ligne. */
  function words(str, x, y, t, { size = 46, weight = 800, color = "#fff", maxW = 1500, stagger = 0.055, align = "left", lh = 1.18 } = {}) {
    ctx.font = `${weight} ${size}px "Inter"`;
    const ws = str.split(" ");
    const lines = [[]];
    for (const w of ws) {
      const line = lines[lines.length - 1];
      const test = [...line, w].join(" ");
      if (ctx.measureText(test).width > maxW && line.length) lines.push([w]);
      else line.push(w);
    }
    let k = 0;
    lines.forEach((line, li) => {
      const lineW = ctx.measureText(line.join(" ")).width;
      let cx = align === "center" ? x - lineW / 2 : x;
      for (const w of line) {
        const p = out(prog(t, k * stagger, 0.45));
        ctx.save();
        ctx.globalAlpha *= p;
        ctx.font = `${weight} ${size}px "Inter"`;
        ctx.fillStyle = color;
        ctx.fillText(w, cx, y + li * size * lh + (1 - p) * 22);
        ctx.restore();
        cx += ctx.measureText(w + " ").width;
        k++;
      }
    });
    return lines.length;
  }

  // ---------- caméra ----------
  function camAt(cam, t) {
    if (!cam || !cam.length) return { x: 0, y: 0, w: 1920 };
    if (t <= cam[0].t) return cam[0];
    for (let i = 0; i < cam.length - 1; i++) {
      const a = cam[i], b = cam[i + 1];
      if (t <= b.t) {
        const p = ease((t - a.t) / (b.t - a.t));
        return { x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p), w: lerp(a.w, b.w, p) };
      }
    }
    return cam[cam.length - 1];
  }
  const fitCam = (c) => {
    const w = clamp(c.w, 320, 1920), h = (w * 9) / 16;
    return { x: clamp(c.x, 0, 1920 - w), y: clamp(c.y, 0, 1080 - h), w, h };
  };
  const cursorAt = (cur, t) => {
    if (!cur || !cur.length || t < cur[0].t - 0.3) return null;
    if (t <= cur[0].t) return { ...cur[0], a: prog(t, cur[0].t - 0.3, 0.3) };
    for (let i = 0; i < cur.length - 1; i++) {
      const a = cur[i], b = cur[i + 1];
      if (t <= b.t) {
        const p = ease((t - a.t) / (b.t - a.t));
        return { x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p), a: 1 };
      }
    }
    return { ...cur[cur.length - 1], a: 1 };
  };

  // ---------- scène « capture d'écran » ----------
  const CARD = { w: 1560, h: 877.5 };
  function shotScene(s, t, enter, leave) {
    const cam = fitCam(camAt(s.cam, t));
    const k = CARD.w / cam.w; // pixels écran par pixel CSS
    const appear = out(enter), vanish = leave;
    const scale = lerp(0.94, 1, appear) * lerp(1, 1.04, vanish);
    const cw = CARD.w * scale, ch = CARD.h * scale;
    const cx = W / 2 - cw / 2, cy = 175 + (1 - appear) * 60 + (CARD.h - ch) / 2;
    const map = (x, y) => [cx + (x - cam.x) * k * scale, cy + (y - cam.y) * k * scale];

    ctx.save();
    ctx.globalAlpha = appear * (1 - vanish);

    // titre
    if (s.kicker) text(s.kicker.toUpperCase(), 180, 92, { size: 22, weight: 700, color: "#5eead4" });
    if (s.title) words(s.title, 180, 145, t - 0.15, { size: 42, weight: 800, maxW: 1560 });

    // écran
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.55)";
    ctx.shadowBlur = 60;
    ctx.shadowOffsetY = 24;
    roundRect(cx, cy, cw, ch, 22);
    ctx.fillStyle = "#fff";
    ctx.fill();
    ctx.restore();
    ctx.save();
    roundRect(cx, cy, cw, ch, 22);
    ctx.clip();
    const img = IMGS[s.img];
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, cam.x * 2, cam.y * 2, cam.w * 2, cam.h * 2, cx, cy, cw, ch);

    // entourages
    for (const r of s.rings || []) {
      const p = prog(t, r.t, 0.7);
      if (p <= 0) continue;
      const [x1, y1] = map(r.box[0], r.box[1]);
      const [x2, y2] = map(r.box[2], r.box[3]);
      const pad = 10;
      const rx = x1 - pad, ry = y1 - pad, rw = x2 - x1 + pad * 2, rh = y2 - y1 + pad * 2;
      const per = 2 * (rw + rh);
      ctx.save();
      ctx.lineWidth = 5;
      ctx.strokeStyle = r.color;
      ctx.shadowColor = r.color;
      ctx.shadowBlur = 18;
      ctx.setLineDash([per * out(p), per]);
      roundRect(rx, ry, rw, rh, 14);
      ctx.stroke();
      ctx.restore();
      // pulsation douce une fois dessiné
      if (p >= 1) {
        const q = ((t - r.t - 0.7) % 1.6) / 1.6;
        ctx.save();
        ctx.globalAlpha *= (1 - q) * 0.5;
        ctx.lineWidth = 3;
        ctx.strokeStyle = r.color;
        roundRect(rx - q * 14, ry - q * 14, rw + q * 28, rh + q * 28, 18);
        ctx.stroke();
        ctx.restore();
      }
    }
    // curseur
    const c = cursorAt(s.cursor, t);
    if (c) {
      const [px, py] = map(c.x, c.y);
      for (const pt of s.cursor) {
        if (!pt.click) continue;
        const q = prog(t, pt.t, 0.6);
        if (q > 0 && q < 1) {
          ctx.save();
          ctx.globalAlpha *= 1 - q;
          ctx.strokeStyle = BLUE;
          ctx.lineWidth = 4;
          ctx.beginPath(); ctx.arc(px, py, 10 + q * 46, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        }
      }
      const press = s.cursor.some((pt) => pt.click && t >= pt.t && t < pt.t + 0.15) ? 0.85 : 1;
      ctx.save();
      ctx.globalAlpha *= c.a;
      ctx.translate(px, py);
      ctx.scale(1.25 * press, 1.25 * press);
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(0, 26); ctx.lineTo(7, 20); ctx.lineTo(12, 31); ctx.lineTo(17, 29); ctx.lineTo(12, 18); ctx.lineTo(21, 18); ctx.closePath();
      ctx.shadowColor = "rgba(0,0,0,0.35)"; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
      ctx.fillStyle = "#0f172a"; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = "#fff"; ctx.stroke();
      ctx.restore();
    }
    ctx.restore(); // fin du clip écran

    // étiquettes (hors écran si besoin : dessinées au-dessus)
    for (const r of s.rings || []) {
      if (!r.label) continue;
      const p = prog(t, r.t + 0.45, 0.45);
      if (p <= 0) continue;
      // étiquette visible seulement tant que sa zone est dans le cadre
      const bx = (r.box[0] + r.box[2]) / 2, by = (r.box[1] + r.box[3]) / 2;
      if (bx < cam.x || bx > cam.x + cam.w || by < cam.y || by > cam.y + cam.h) continue;
      const [x1, , x2, y2b] = [...map(r.box[0], r.box[1]), ...map(r.box[2], r.box[3])];
      ctx.font = `700 26px "Inter"`;
      const tw = ctx.measureText(r.label).width + 44;
      let lx = clamp((x1 + x2) / 2 - tw / 2, cx + 16, cx + cw - tw - 16);
      let ly = y2b + 26;
      if (ly + 56 > cy + ch - 10) ly = map(0, r.box[1])[1] - 26 - 52;
      const sc = back(p);
      ctx.save();
      ctx.translate(lx + tw / 2, ly + 26);
      ctx.scale(sc, sc);
      ctx.shadowColor = "rgba(0,0,0,0.35)"; ctx.shadowBlur = 20; ctx.shadowOffsetY = 8;
      roundRect(-tw / 2, -26, tw, 52, 26);
      ctx.fillStyle = r.color === "#ffffff" ? BLUE : r.color;
      ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.fillStyle = "#fff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(r.label, 0, 1);
      ctx.restore();
    }
    ctx.restore();
  }

  // ---------- scènes titre ----------
  function introScene(t, enter, leave) {
    ctx.save();
    ctx.globalAlpha = out(enter) * (1 - leave);
    const p = prog(t, 0.2, 1.1);
    logo(W / 2, 470, 2.6 * lerp(0.7, 1, out(p)), p);
    const tp = prog(t, 1.0, 0.7);
    text("sentinelle", W / 2, 640, { size: 96, weight: 700, align: "center", alpha: out(tp) });
    words("Le registre de confiance des entreprises", W / 2, 730, t - 1.7, { size: 40, weight: 500, color: "#c7d2fe", align: "center", maxW: 1600 });
    ctx.restore();
  }

  function hookScene(t, enter, leave) {
    ctx.save();
    ctx.globalAlpha = out(enter) * (1 - leave);
    const items = ["Faux RIB.", "Faux dirigeant.", "Faux site."];
    ctx.font = `800 76px "Inter"`;
    const widths = items.map((w) => ctx.measureText(w).width);
    const gap = 70;
    let start = (W - widths.reduce((a, b) => a + b, 0) - gap * (items.length - 1)) / 2;
    const xs = widths.map((w) => { const x = start; start += w + gap; return x; });
    items.forEach((s, i) => {
      const p = prog(t, 0.2 + i * 0.55, 0.4);
      const x = xs[i];
      ctx.save();
      ctx.translate(x, 470);
      ctx.scale(lerp(1.4, 1, back(p)), lerp(1.4, 1, back(p)));
      text(s, 0, 0, { size: 76, weight: 800, alpha: p, color: "#fff" });
      ctx.restore();
      // barré rouge
      const q = prog(t, 2.0 + i * 0.12, 0.35);
      if (q > 0) {
        ctx.font = `800 76px "Inter"`;
        const w = ctx.measureText(s).width;
        ctx.save();
        ctx.strokeStyle = "#ef4444"; ctx.lineWidth = 9; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(x - 6, 446); ctx.lineTo(x - 6 + (w + 12) * out(q), 446); ctx.stroke();
        ctx.restore();
      }
    });
    words("La fraude humaine vise d'abord les PME. Sentinelle la repère avant le virement.", W / 2, 650, t - 2.6, { size: 44, weight: 600, color: "#c7d2fe", align: "center", maxW: 1500 });
    ctx.restore();
  }

  function outroScene(t, enter) {
    ctx.save();
    ctx.globalAlpha = out(enter);
    logo(W / 2, 360, 2.2, prog(t, 0.1, 1));
    words("Sachez à qui vous parlez, et à qui vous payez.", W / 2, 540, t - 0.5, { size: 64, weight: 800, align: "center", maxW: 1700 });
    words("Identité vérifiée · Alertes expliquées · Confirmation par le vrai partenaire", W / 2, 640, t - 1.6, { size: 34, weight: 500, color: "#c7d2fe", align: "center", maxW: 1700, stagger: 0.03 });
    const p = prog(t, 2.6, 0.6);
    ctx.save();
    ctx.globalAlpha *= out(p);
    ctx.translate(W / 2, 760);
    ctx.scale(back(p), back(p));
    ctx.font = `700 34px "Inter"`;
    const label = "Gratuit pour se déclarer et être vérifié";
    const tw = ctx.measureText(label).width + 80;
    roundRect(-tw / 2, -40, tw, 80, 40);
    ctx.fillStyle = "#fff"; ctx.fill();
    ctx.fillStyle = BLUE; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(label, 0, 2);
    ctx.restore();
    text("sentinelle", W / 2, 940, { size: 44, weight: 700, align: "center", alpha: out(prog(t, 3.2, 0.6)) });
    ctx.restore();
  }

  // ---------- montage ----------
  const S = window.SCENES;
  const starts = [];
  let acc = 0;
  for (const s of S) { starts.push(acc); acc += s.dur; }
  const TOTAL = acc;
  const TR = 0.45; // durée des transitions

  function frame(T) {
    background(T);
    let i = starts.findIndex((st, k) => T >= st && T < st + S[k].dur);
    if (i < 0) i = S.length - 1;
    const s = S[i], t = T - starts[i];
    const enter = prog(t, 0, TR);
    const leave = i === S.length - 1 ? 0 : prog(t, s.dur - TR * 0.8, TR * 0.8);
    if (s.kind === "intro") introScene(t, enter, leave);
    else if (s.kind === "hook") hookScene(t, enter, leave);
    else if (s.kind === "outro") outroScene(t, enter);
    else shotScene(s, t, enter, leave);
    // barre de progression + marque
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(0, H - 6, W, 6);
    const g = ctx.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, BLUE); g.addColorStop(1, TEAL);
    ctx.fillStyle = g;
    ctx.fillRect(0, H - 6, (W * T) / TOTAL, 6);
    if (s.kind !== "intro" && s.kind !== "outro") {
      ctx.save(); ctx.globalAlpha = 0.85;
      logo(W - 410, 66, 0.55, 1);
      text("sentinelle", W - 380, 76, { size: 28, weight: 700 });
      ctx.restore();
    }
  }

  // ---------- API pour le pilote Node ----------
  window.VIDEO = {
    total: TOTAL,
    fps: FPS,
    async load(dir) {
      const names = [...new Set(S.filter((s) => s.img).map((s) => s.img))];
      await Promise.all(names.map((n) => new Promise((res, rej) => { const im = new Image(); im.onload = () => { IMGS[n] = im; res(); }; im.onerror = rej; im.src = `${dir}/${n}.png`; })));
      await document.fonts.load('800 40px "Inter"');
      await document.fonts.load('500 40px "Inter"');
      await document.fonts.load('700 40px "Inter"');
    },
    still(T) { frame(T); return canvas.toDataURL("image/jpeg", 0.85); },
    async encode() {
      const { Muxer, ArrayBufferTarget } = window.Mp4Muxer;
      const target = new ArrayBufferTarget();
      const muxer = new Muxer({ target, video: { codec: "avc", width: W, height: H, frameRate: FPS }, fastStart: "in-memory" });
      let err = null;
      const enc = new VideoEncoder({ output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), error: (e) => (err = e) });
      const config = { codec: "avc1.640028", width: W, height: H, bitrate: 14_000_000, framerate: FPS, avc: { format: "avc" } };
      const sup = await VideoEncoder.isConfigSupported(config);
      if (!sup.supported) throw new Error("H.264 non pris en charge par ce navigateur");
      enc.configure(config);
      const n = Math.round(TOTAL * FPS);
      for (let i = 0; i < n; i++) {
        frame(i / FPS);
        const vf = new VideoFrame(canvas, { timestamp: Math.round((i * 1e6) / FPS), duration: Math.round(1e6 / FPS) });
        enc.encode(vf, { keyFrame: i % (FPS * 2) === 0 });
        vf.close();
        while (enc.encodeQueueSize > 8) await new Promise((r) => setTimeout(r, 2));
        if (err) throw err;
        if (i % 150 === 0) console.log(`frame ${i}/${n}`);
      }
      await enc.flush();
      muxer.finalize();
      window.__mp4 = new Uint8Array(target.buffer);
      return window.__mp4.length;
    },
    chunk(start, len) {
      const b = window.__mp4.subarray(start, start + len);
      let s = "";
      for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
      return btoa(s);
    },
  };
})();
