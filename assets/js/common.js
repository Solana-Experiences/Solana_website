/* Shared helpers for the public site and the admin. */
(function () {
  const ROOT = window.SOLANA_ROOT || "";
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* Tiny markdown: paragraphs, line breaks, **bold**, *italic*, [link](url) */
  function md(s) {
    if (!s) return "";
    return String(s).split(/\n{2,}/).map((p) => "<p>" + esc(p)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.+?)\*/g, "<em>$1</em>")
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) => `<a href="${u.replace(/^javascript:/i, "")}">${t}</a>`)
      .replace(/\n/g, "<br>") + "</p>").join("");
  }

  let MEDIA = {};
  const setMedia = (list) => { MEDIA = {}; (list || []).forEach((m) => (MEDIA[m.id] = m)); };

  const url = (u) => !u ? "" : /^(https?:|data:|blob:|\/)/.test(u) ? u : ROOT + u;
  /* Resolve an image reference (media id or URL) to a single URL at a preferred size. */
  function src(ref, size) {
    if (!ref) return "";
    const m = MEDIA[ref];
    if (m) {
      const v = m.variants || {};
      const order = ["sm", "md", "lg", "xl"];
      let i = order.indexOf(size || "lg");
      for (let j = i; j < order.length; j++) if (v[order[j]]) return url(v[order[j]]);
      for (let j = i; j >= 0; j--) if (v[order[j]]) return url(v[order[j]]);
    }
    return url(ref);
  }
  function srcset(ref) {
    const m = MEDIA[ref];
    if (!m) return "";
    const w = { sm: 480, md: 960, lg: 1600, xl: 2400 };
    return Object.entries(m.variants || {}).map(([k, u]) => `${url(u)} ${Math.min(w[k], m.width || w[k])}w`).join(", ");
  }
  function img(ref, opts = {}) {
    if (!ref) return "";
    const m = MEDIA[ref];
    const ss = srcset(ref);
    const alt = opts.alt != null ? opts.alt : (m && m.alt) || "";
    return `<img src="${esc(src(ref, opts.size || "lg"))}"${ss ? ` srcset="${esc(ss)}" sizes="${opts.sizes || "(max-width: 800px) 100vw, 50vw"}"` : ""} alt="${esc(alt)}" loading="${opts.eager ? "eager" : "lazy"}"${opts.cls ? ` class="${opts.cls}"` : ""}>`;
  }

  /* ---------- dates ---------- */
  const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  const parseD = (s) => { const [y, m, d] = (s || "").split("-").map(Number); return new Date(y, (m || 1) - 1, d || 1); };
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  function t12(t) { if (!t) return ""; let [h, m] = t.split(":").map(Number); const ap = h >= 12 ? "pm" : "am"; h = h % 12 || 12; return h + (m ? ":" + String(m).padStart(2, "0") : "") + " " + ap; }
  function fmtDate(s, long) { if (!s) return ""; const d = parseD(s); return long ? `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}` : `${d.getDate()} ${MONTHS[d.getMonth()]}`; }
  function evDateText(e) {
    if (!e.startDate) return "Date to be announced";
    if (e.endDate && e.endDate !== e.startDate) return `${fmtDate(e.startDate)} – ${fmtDate(e.endDate, true)}`;
    return fmtDate(e.startDate, true);
  }
  const evTimeText = (e) => e.startTime ? t12(e.startTime) + (e.endTime ? " – " + t12(e.endTime) : " onwards") : "";
  const isUpcoming = (e) => !e.startDate || (e.endDate || e.startDate) >= today();
  const sortEvents = (list, dir = 1) => list.slice().sort((a, b) => dir * ((a.startDate || "9999") + (a.startTime || "")).localeCompare((b.startDate || "9999") + (b.startTime || "")));
  const eventLink = (e) => `${ROOT}event.html?e=${encodeURIComponent(e.slug || e.id)}`;

  function gcalLink(e) {
    const f = (d, t) => d ? d.replace(/-/g, "") + (t ? "T" + t.replace(":", "") + "00" : "") : "";
    let start = f(e.startDate, e.startTime), end = f(e.endDate || e.startDate, e.endTime || e.startTime);
    if (!e.startTime) { const nd = parseD(e.endDate || e.startDate); nd.setDate(nd.getDate() + 1); end = nd.getFullYear() + String(nd.getMonth() + 1).padStart(2, "0") + String(nd.getDate()).padStart(2, "0"); }
    const p = new URLSearchParams({ action: "TEMPLATE", text: e.title || "", dates: `${start}/${end}`, ctz: "Asia/Kolkata", location: e.location || "", details: (e.description || "").slice(0, 900) });
    return "https://calendar.google.com/calendar/render?" + p.toString();
  }
  function icsFile(e) {
    const f = (d, t) => d.replace(/-/g, "") + "T" + (t || "00:00").replace(":", "") + "00";
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Solana//Events//EN", "BEGIN:VEVENT", "UID:" + e.id + "@solanaexperiences.in",
      "DTSTAMP:" + new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z",
      "DTSTART;TZID=Asia/Kolkata:" + f(e.startDate, e.startTime), "DTEND;TZID=Asia/Kolkata:" + f(e.endDate || e.startDate, e.endTime || e.startTime),
      "SUMMARY:" + (e.title || ""), "LOCATION:" + (e.location || "").replace(/,/g, "\\,"), "DESCRIPTION:" + (e.description || "").replace(/\n/g, "\\n").replace(/,/g, "\\,"), "END:VEVENT", "END:VCALENDAR"];
    return new Blob([lines.join("\r\n")], { type: "text/calendar" });
  }
  function mapsLink(e) { return e.mapsUrl || (e.location ? "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(e.location) : ""); }
  function mapsEmbed(e) {
    const q = e.mapQuery || e.location; if (!q) return "";
    return "https://www.google.com/maps?q=" + encodeURIComponent(q) + "&output=embed";
  }
  function videoEmbed(u) {
    if (!u) return "";
    let m = u.match(/(?:youtu\.be\/|v=|shorts\/)([\w-]{11})/); if (m) return "https://www.youtube.com/embed/" + m[1];
    m = u.match(/vimeo\.com\/(\d+)/); if (m) return "https://player.vimeo.com/video/" + m[1];
    m = u.match(/instagram\.com\/(p|reel)\/([\w-]+)/); if (m) return `https://www.instagram.com/${m[1]}/${m[2]}/embed`;
    return "";
  }

  /* ---------- theme ---------- */
  const FONT_CHOICES = {
    display: ["DM Serif Display", "Abril Fatface", "Playfair Display", "Fraunces", "Cinzel", "Bebas Neue", "Righteous", "Alfa Slab One", "Rye", "Bungee"],
    script: ["Yellowtail", "Pacifico", "Lobster", "Kaushan Script", "Satisfy", "Damion", "Dancing Script", "Great Vibes", "Leckerli One", "Sriracha"],
    body: ["Nunito", "Outfit", "Poppins", "DM Sans", "Lato", "Work Sans", "Karla", "Montserrat", "Quicksand", "Manrope"]
  };
  function applyTheme(s, doc = document) {
    const t = (s && s.theme) || {}; const c = t.colors || {}; const f = t.fonts || {};
    const r = doc.documentElement.style;
    const map = { primary: "--c-primary", secondary: "--c-secondary", accent: "--c-accent", green: "--c-green", plum: "--c-plum", teal: "--c-teal", bg: "--c-bg", surface: "--c-surface", text: "--c-text", onDark: "--c-on-dark" };
    for (const k in map) if (c[k]) r.setProperty(map[k], c[k]);
    if (f.display) r.setProperty("--f-display", `"${f.display}", Georgia, serif`);
    if (f.script) r.setProperty("--f-script", `"${f.script}", cursive`);
    if (f.body) r.setProperty("--f-body", `"${f.body}", system-ui, sans-serif`);
    if (t.radius != null) r.setProperty("--radius", t.radius + "px");
    r.setProperty("--btn-radius", t.buttonShape === "square" ? "4px" : t.buttonShape === "rounded" ? "12px" : "999px");
    doc.documentElement.classList.toggle("no-pattern", t.pattern === false);
    doc.documentElement.classList.toggle("no-parade", t.parade === false);
    loadFonts([f.display, f.script, f.body], doc);
  }
  function loadFonts(fams, doc = document) {
    const list = fams.filter(Boolean);
    if (!list.length) return;
    const href = "https://fonts.googleapis.com/css2?" + list.map((n) => "family=" + encodeURIComponent(n).replace(/%20/g, "+") + (/(Nunito|Outfit|Poppins|DM Sans|Lato|Work Sans|Karla|Montserrat|Quicksand|Manrope)/.test(n) ? ":ital,wght@0,400;0,700;0,800;0,900;1,400" : "")).join("&") + "&display=swap";
    let l = doc.getElementById("theme-fonts");
    if (!l) { l = doc.createElement("link"); l.id = "theme-fonts"; l.rel = "stylesheet"; doc.head.appendChild(l); }
    if (l.href !== href) l.href = href;
  }

  const PAGE_FILES = { home: "index.html", about: "about.html", products: "products.html", events: "events.html", experience: "experience.html", contact: "contact.html" };
  const pageLink = (slug) => ROOT + (PAGE_FILES[slug] || "page.html?p=" + encodeURIComponent(slug));

  function download(blob, name) {
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  window.S = { ROOT, esc, md, img, src, url, setMedia, getMedia: () => MEDIA, today, parseD, fmtDate, t12, evDateText, evTimeText, isUpcoming, sortEvents, eventLink, gcalLink, icsFile, mapsLink, mapsEmbed, videoEmbed, applyTheme, loadFonts, FONT_CHOICES, PAGE_FILES, pageLink, download, MONTHS, DAYS };
})();
