/* Shareable event card generator (Instagram post / story / square). Used by the admin and the public event page. */
(function () {
  const FORMATS = { post: [1080, 1350], story: [1080, 1920], square: [1080, 1080], wide: [1200, 630] };
  const STYLES = {
    maroon: { bg: "#6E1F33", ground: "#4A1E4F", text: "#FBF1D9", accent: "#E2A33B" },
    plum: { bg: "#4A1E4F", ground: "#6E1F33", text: "#FBF1D9", accent: "#E2A33B" },
    fire: { bg: "#D9481C", ground: "#6E1F33", text: "#FFF6E5", accent: "#FFD27A" },
    green: { bg: "#1E5E3A", ground: "#0F3A23", text: "#FBF1D9", accent: "#E2A33B" },
    gold: { bg: "#E2A33B", ground: "#6E1F33", text: "#2B1418", accent: "#6E1F33" },
    cream: { bg: "#FBF1D9", ground: "#6E1F33", text: "#2B1418", accent: "#D9481C" }
  };

  function loadImg(u) {
    return new Promise((res) => {
      if (!u) return res(null);
      const i = new Image(); i.crossOrigin = "anonymous";
      i.onload = () => res(i); i.onerror = () => res(null); i.src = u;
    });
  }
  function cover(ctx, img, x, y, w, h) {
    const r = Math.max(w / img.width, h / img.height);
    const sw = w / r, sh = h / r;
    ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
  }
  function wrap(ctx, text, maxW) {
    const words = String(text || "").split(/\s+/); const lines = []; let line = "";
    for (const w of words) { const t = line ? line + " " + w : w; if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
    if (line) lines.push(line); return lines;
  }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

  async function draw(e, settings, opts = {}) {
    const [W, H] = FORMATS[opts.format || "post"];
    const st = STYLES[opts.style || e.cardStyle || "maroon"] || STYLES.maroon;
    const f = (settings.theme && settings.theme.fonts) || {};
    const FD = `"${f.display || "DM Serif Display"}", Georgia, serif`, FS = `"${f.script || "Yellowtail"}", cursive`, FB = `"${f.body || "Nunito"}", sans-serif`;
    try { await Promise.all([document.fonts.load(`80px ${FD}`), document.fonts.load(`80px ${FS}`), document.fonts.load(`800 30px ${FB}`)]); } catch (_) {}

    const R = window.SOLANA_ROOT || "";
    const art = ["guitarist", "dancer-red", "drummer", "maracas-man", "toucan", "parrot"].map((n) => R + "assets/img/art/" + n + ".png");
    const [coverImg, logo, ...arts] = await Promise.all([loadImg(S.src(opts.image || e.cover, "lg")), loadImg(S.url(st.text.startsWith("#2") ? settings.logo : settings.logoLight)), ...art.map(loadImg)]);

    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const x = c.getContext("2d");
    x.fillStyle = st.bg; x.fillRect(0, 0, W, H);
    // sun rays
    x.save(); x.translate(W / 2, H * 0.62); x.globalAlpha = 0.09; x.fillStyle = st.accent;
    for (let i = 0; i < 36; i++) { x.rotate(Math.PI / 18); x.beginPath(); x.moveTo(0, 0); x.lineTo(-40, -H); x.lineTo(40, -H); x.fill(); }
    x.restore();

    const wide = W / H > 1.5;
    const imgH = wide ? H : Math.round(H * (opts.format === "story" ? 0.42 : opts.format === "square" ? 0.42 : 0.46));
    const imgW = wide ? Math.round(W * 0.46) : W;
    if (coverImg) {
      x.save();
      if (wide) { cover(x, coverImg, W - imgW, 0, imgW, H); const g = x.createLinearGradient(W - imgW, 0, W - imgW + 220, 0); g.addColorStop(0, st.bg); g.addColorStop(1, st.bg + "00"); x.fillStyle = g; x.fillRect(W - imgW, 0, 220, H); }
      else { cover(x, coverImg, 0, 0, W, imgH); const g = x.createLinearGradient(0, imgH - 260, 0, imgH); g.addColorStop(0, st.bg + "00"); g.addColorStop(1, st.bg); x.fillStyle = g; x.fillRect(0, imgH - 260, W, 262); }
      x.restore();
    }
    const pad = wide ? 64 : 80;
    if (logo) { const lw = wide ? 150 : 190; x.drawImage(logo, pad - 10, pad - 20, lw, lw * logo.height / logo.width); }

    // date badge
    if (e.startDate) {
      const d = S.parseD(e.startDate);
      const bw = wide ? 150 : 190, bh = wide ? 170 : 210, bx = wide ? W - imgW - bw / 2 - 10 : W - pad - bw, by = wide ? H / 2 - bh / 2 : pad - 20;
      x.save(); x.shadowColor = "rgba(0,0,0,.35)"; x.shadowBlur = 30; x.fillStyle = st.accent; rr(x, bx, by, bw, bh, 26); x.fill(); x.restore();
      x.fillStyle = st.bg === "#E2A33B" ? "#FBF1D9" : st.bg; x.textAlign = "center";
      x.font = `900 ${wide ? 24 : 30}px ${FB}`; x.fillText(S.MONTHS[d.getMonth()].toUpperCase(), bx + bw / 2, by + (wide ? 44 : 54));
      x.font = `${wide ? 84 : 104}px ${FD}`; x.fillText(String(d.getDate()), bx + bw / 2, by + (wide ? 124 : 152));
      x.font = `800 ${wide ? 20 : 24}px ${FB}`; x.fillText(S.DAYS[d.getDay()].toUpperCase(), bx + bw / 2, by + bh - (wide ? 18 : 22));
    }

    // text block
    x.textAlign = "left";
    const tw = (wide ? W - imgW - 40 : W) - pad * 2;
    let y = wide ? 250 : imgH + (opts.format === "story" ? 60 : 10);
    if (e.subtitle) { x.fillStyle = st.accent; x.font = `${wide ? 46 : 64}px ${FS}`; x.fillText(e.subtitle, pad, y); y += wide ? 20 : 30; }
    x.fillStyle = st.text;
    let ts = wide ? 66 : opts.format === "square" ? 80 : 96;
    x.font = `${ts}px ${FD}`;
    let lines = wrap(x, e.title, tw);
    while (lines.length > 3 && ts > 50) { ts -= 6; x.font = `${ts}px ${FD}`; lines = wrap(x, e.title, tw); }
    for (const l of lines) { y += ts * 1.02; x.fillText(l, pad, y); }
    y += wide ? 36 : 52;
    x.font = `800 ${wide ? 26 : 34}px ${FB}`;
    const rows = [[S.evDateText(e), ""], [S.evTimeText(e), ""], [e.location, ""]].filter((r) => r[0]);
    const icons = ["◆", "◆", "◆"];
    rows.forEach((r, i) => {
      x.fillStyle = st.accent; x.fillText(icons[i], pad, y);
      x.fillStyle = st.text; const ls = wrap(x, r[0], tw - 50).slice(0, 2);
      ls.forEach((l, j) => { x.fillText(l, pad + 44, y); y += (wide ? 36 : 46); });
      y += 6;
    });
    if (e.price) { x.fillStyle = st.accent; x.fillText(e.price, pad + 44, y); y += 46; }

    // parade along the bottom
    const gh = wide ? 0 : opts.format === "square" ? 110 : 150;
    if (gh) {
      x.fillStyle = st.ground; x.beginPath(); x.moveTo(0, H); x.lineTo(0, H - gh * 0.55); x.quadraticCurveTo(W / 2, H - gh * 0.95, W, H - gh * 0.55); x.lineTo(W, H); x.fill();
      const pos = [0.05, 0.2, 0.74, 0.88];
      [arts[4], arts[1], arts[2], arts[0]].forEach((a, i) => { if (!a) return; const h = gh * 1.25; const w = h * a.width / a.height; x.drawImage(a, W * pos[i] - w / 2 + (i > 1 ? 0 : 40), H - h - 10, w, h); });
      x.fillStyle = st.ground === "#6E1F33" || st.ground === "#4A1E4F" || st.ground === "#0F3A23" ? "#FBF1D9" : "#fff";
      x.textAlign = "center"; x.font = `900 ${opts.format === "square" ? 24 : 28}px ${FB}`;
      x.fillText((window.SOLANA_CONFIG.SITE_URL || "").replace(/^https?:\/\//, ""), W / 2, H - 26);
    } else {
      x.fillStyle = st.accent; x.font = `800 26px ${FB}`; x.fillText((window.SOLANA_CONFIG.SITE_URL || "").replace(/^https?:\/\//, "") + "  ·  " + (settings.tagline || ""), pad, H - 50);
    }
    return c;
  }

  async function blob(e, settings, opts) { const c = await draw(e, settings, opts); return new Promise((r) => c.toBlob(r, "image/png")); }
  window.EventCard = { draw, blob, FORMATS, STYLES };
})();
