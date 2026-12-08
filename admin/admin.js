/* SOLANA admin — edit pages, sections, theme, media, carousels, popups, events, products and messages. */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const RECOVERY = /type=(recovery|invite)/.test(location.hash);
  const esc = S.esc;
  const clone = Store.clone;

  /* ---------- tiny DOM helper ---------- */
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else if (k === "class") el.className = v;
      else if (k === "html") el.innerHTML = v;
      else if (k === "style" && typeof v === "object") Object.assign(el.style, v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const k of kids.flat()) if (k != null && k !== false) el.append(k.nodeType ? k : document.createTextNode(k));
    return el;
  }
  function toast(msg, err) { const t = h("div", { class: err ? "err" : "" }, msg); $("#toast").append(t); setTimeout(() => t.remove(), err ? 5000 : 2600); }
  const fail = (e) => { console.error(e); toast("Something went wrong: " + (e.message || e), true); };

  /* ---------- state ---------- */
  const DB = { settings: null, pages: [], products: [], events: [], carousels: [], popups: [], media: [], messages: [] };
  const COLLECTIONS = ["pages", "products", "events", "carousels", "popups", "media", "messages"];
  async function loadAll() {
    DB.settings = await Store.getSettings();
    for (const c of COLLECTIONS) DB[c] = await Store.list(c);
    S.setMedia(DB.media);
  }
  let dirty = false;
  const setDirty = (v = true) => { dirty = v; const d = $(".savebar .dirty"); if (d) d.textContent = v ? "● Unsaved changes" : ""; };
  addEventListener("beforeunload", (e) => { if (dirty) { e.preventDefault(); e.returnValue = ""; } });

  /* ---------- modal ---------- */
  function modal(title, content, { size, footer, onClose } = {}) {
    const bg = h("div", { class: "modal-bg" });
    const close = () => { bg.remove(); onClose && onClose(); };
    const m = h("div", { class: "modal " + (size || "") },
      h("div", { class: "modal-h" }, h("h2", {}, title), h("button", { class: "btn ic", onclick: close }, "✕")),
      h("div", { class: "modal-b" }, content),
      footer ? h("div", { class: "modal-f" }, footer(close)) : null);
    bg.append(m);
    bg.addEventListener("mousedown", (e) => { if (e.target === bg) close(); });
    $("#modal-root").append(bg);
    return { close, el: m };
  }
  function confirmBox(text, okLabel = "Delete") {
    return new Promise((res) => {
      modal("Are you sure?", h("p", {}, text), { size: "sm", onClose: () => res(false), footer: (close) => [h("button", { class: "btn", onclick: () => { close(); } }, "Cancel"), h("button", { class: "btn pri", onclick: () => { res(true); close(); } }, okLabel)] });
    });
  }
  function prompt2(title, fields, initial = {}) {
    return new Promise((res) => {
      const obj = clone(initial);
      let done = false;
      modal(title, buildForm(fields, obj), { size: "sm", onClose: () => { if (!done) res(null); }, footer: (close) => [h("button", { class: "btn", onclick: close }, "Cancel"), h("button", { class: "btn pri", onclick: () => { done = true; res(obj); close(); } }, "OK")] });
    });
  }

  /* ---------- path helpers ---------- */
  const getP = (o, p) => p.split(".").reduce((a, k) => (a == null ? undefined : a[k]), o);
  const setP = (o, p, v) => { const ks = p.split("."); let a = o; ks.slice(0, -1).forEach((k) => { if (a[k] == null || typeof a[k] !== "object") a[k] = {}; a = a[k]; }); a[ks[ks.length - 1]] = v; };
  const slugify = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);

  /* ---------- form engine ---------- */
  function buildForm(fields, obj, onChange) {
    const root = h("div", { class: "fgrid" });
    const render = () => {
      root.innerHTML = "";
      for (const f of fields) {
        if (f.show && !f.show(obj)) continue;
        root.append(field(f, obj, () => { onChange && onChange(f); if (f.rerender) render(); }));
      }
    };
    render();
    root.rerender = render;
    return root;
  }
  function field(f, obj, changed) {
    const wrap = h("div", { class: "f" + (f.half ? " half" : "") });
    const val = getP(obj, f.k);
    const set = (v) => { setP(obj, f.k, v); changed(); };
    if (f.t !== "bool" && f.l) wrap.append(h("label", {}, f.l));
    let input;
    switch (f.t || "text") {
      case "text": case "url": case "number": case "date": case "time": case "email": case "password":
        input = h("input", { type: f.t || "text", value: val == null ? "" : val, placeholder: f.ph || "", list: f.list || null, min: f.min, max: f.max, step: f.step });
        input.addEventListener("input", () => set(f.t === "number" ? (input.value === "" ? "" : +input.value) : input.value));
        if (f.rerender) input.addEventListener("change", () => changed());
        break;
      case "textarea": case "md": case "code":
        input = h("textarea", { class: f.t === "code" ? "code" : "", placeholder: f.ph || "", rows: f.rows || 4 }); input.value = val || "";
        input.addEventListener("input", () => set(input.value));
        if (f.t === "md" && !f.help) f.help = "Blank line = new paragraph. **bold**, *italic*, [link text](https://…)";
        break;
      case "select": {
        const opts = typeof f.opts === "function" ? f.opts(obj) : f.opts;
        input = h("select", {}, opts.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return h("option", { value: v, selected: String(v) === String(val ?? f.def ?? "") }, l); }));
        input.addEventListener("change", () => set(input.value));
        break;
      }
      case "ref": {
        const list = DB[f.table] || [];
        input = h("select", {}, h("option", { value: "" }, "— choose —"), list.map((d) => h("option", { value: d.id, selected: d.id === val }, d.name || d.title || d.id)));
        input.addEventListener("change", () => set(input.value));
        break;
      }
      case "bool":
        input = h("label", { class: "switch" }, h("input", { type: "checkbox", checked: f.invert ? !val : !!val, onchange: (e) => set(f.invert ? !e.target.checked : e.target.checked) }), f.l);
        break;
      case "color": {
        const txt = h("input", { type: "text", value: val || "", class: "inp", style: { maxWidth: "120px" } });
        const col = h("input", { type: "color", value: /^#[0-9a-f]{6}$/i.test(val) ? val : "#000000" });
        col.addEventListener("input", () => { txt.value = col.value; set(col.value); });
        txt.addEventListener("input", () => { if (/^#[0-9a-f]{6}$/i.test(txt.value)) col.value = txt.value; set(txt.value); });
        input = h("div", { class: "colorf" }, col, txt);
        break;
      }
      case "range": {
        const out = h("b", {}, val ?? "");
        const r = h("input", { type: "range", min: f.min ?? 0, max: f.max ?? 100, step: f.step ?? 1, value: val ?? f.min ?? 0 });
        r.addEventListener("input", () => { out.textContent = r.value; set(+r.value); });
        input = h("div", { class: "rangef" }, r, out);
        break;
      }
      case "tags":
        input = h("input", { type: "text", value: (val || []).join(", "), placeholder: f.ph || "Comma, separated, values" });
        input.addEventListener("input", () => set(input.value.split(",").map((s) => s.trim()).filter(Boolean)));
        break;
      case "button": {
        const b = val || {};
        const l = h("input", { type: "text", value: b.label || "", placeholder: "Button text (leave empty to hide)" });
        const u = h("input", { type: "text", value: b.href || "", placeholder: "Link e.g. events.html or https://…", list: "dl-links" });
        const upd = () => set({ label: l.value, href: u.value });
        l.addEventListener("input", upd); u.addEventListener("input", upd);
        input = h("div", { class: "grid2", style: { gap: "8px" } }, l, u);
        break;
      }
      case "image": {
        const pv = h("div", { class: "pv" }, val ? "" : "No image");
        if (val) pv.style.backgroundImage = `url("${S.src(val, "sm")}")`;
        input = h("div", { class: "imgf" }, pv,
          h("div", { class: "btns" },
            h("button", { class: "btn sm", type: "button", onclick: () => pickMedia((r) => { set(r[0]); refresh(); }) }, val ? "Change" : "Choose image"),
            val ? h("button", { class: "btn sm bad", type: "button", onclick: () => { set(""); refresh(); } }, "Remove") : null,
            val && DB.media.find((m) => m.id === val) ? h("span", { class: "muted", style: { fontSize: "12px" } }, sizeText(DB.media.find((m) => m.id === val))) : null));
        const refresh = () => wrap.replaceWith(field(f, obj, changed));
        break;
      }
      case "images": {
        const arr = Array.isArray(val) ? val : [];
        const refresh = () => wrap.replaceWith(field(f, obj, changed));
        input = h("div", { class: "imgs" },
          arr.map((ref, i) => h("div", { class: "it", style: { backgroundImage: `url("${S.src(ref, "sm")}")` } },
            h("div", { class: "ctl" },
              h("button", { type: "button", title: "Move left", onclick: () => { if (i) { [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; set(arr); refresh(); } } }, "‹"),
              h("button", { type: "button", title: "Remove", onclick: () => { arr.splice(i, 1); set(arr); refresh(); } }, "✕"),
              h("button", { type: "button", title: "Move right", onclick: () => { if (i < arr.length - 1) { [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]]; set(arr); refresh(); } } }, "›")))),
          h("button", { class: "add", type: "button", onclick: () => pickMedia((r) => { set(arr.concat(r)); refresh(); }, true) }, "+ Add"));
        break;
      }
      case "list": {
        const arr = Array.isArray(val) ? val : [];
        const refresh = () => wrap.replaceWith(field(f, obj, changed));
        const label = (it, i) => (f.itemLabel ? f.itemLabel(it) : it.title || it.label || it.name) || `${f.itemName || "Item"} ${i + 1}`;
        input = h("div", { class: "listf" },
          arr.map((it, i) => {
            const li = h("div", { class: "li" + (f.open ? "" : " closed") });
            const tl = h("b", {}, label(it, i));
            li.append(h("div", { class: "lh", onclick: (e) => { if (!e.target.closest("button")) li.classList.toggle("closed"); } },
              h("span", { class: "muted" }, "▸"), tl,
              h("button", { class: "btn sm ic", type: "button", onclick: () => { if (i) { [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; set(arr); refresh(); } } }, "↑"),
              h("button", { class: "btn sm ic", type: "button", onclick: () => { if (i < arr.length - 1) { [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]]; set(arr); refresh(); } } }, "↓"),
              h("button", { class: "btn sm ic bad", type: "button", onclick: () => { arr.splice(i, 1); set(arr); refresh(); } }, "✕")),
              h("div", { class: "lb" }, buildForm(f.fields, it, () => { tl.textContent = label(it, i); set(arr); })));
            return li;
          }),
          h("div", {}, h("button", { class: "btn sm", type: "button", onclick: () => { arr.push(clone(f.newItem || {})); set(arr); f.open = true; refresh(); f.open = false; } }, "+ Add " + (f.itemName || "item").toLowerCase())));
        break;
      }
      case "font": {
        const choices = S.FONT_CHOICES[f.group] || [];
        const custom = val && !choices.includes(val);
        const sample = h("div", { class: "font-sample", style: { fontFamily: `"${val}"` } }, f.sample || "Every pour has a story");
        const sel = h("select", {}, choices.map((c) => h("option", { value: c, selected: c === val }, c)), h("option", { value: "__custom", selected: custom }, "Other Google Font…"));
        const txt = h("input", { type: "text", class: "inp", value: custom ? val : "", placeholder: "Exact Google Fonts name, e.g. Caveat", style: { display: custom ? "block" : "none", marginTop: "6px" } });
        const apply = (v) => { S.loadFonts([v]); sample.style.fontFamily = `"${v}"`; set(v); };
        sel.addEventListener("change", () => { if (sel.value === "__custom") { txt.style.display = "block"; txt.focus(); } else { txt.style.display = "none"; apply(sel.value); } });
        txt.addEventListener("change", () => txt.value && apply(txt.value.trim()));
        S.loadFonts([val]);
        input = h("div", {}, sel, txt, sample);
        break;
      }
      default: input = h("div", {}, "?");
    }
    wrap.append(input);
    if (f.help) wrap.append(h("div", { class: "help" }, f.help));
    return wrap;
  }
  const sizeText = (m) => m ? `${m.width}×${m.height}px · ${Object.keys(m.variants || {}).join("/")}` : "";

  /* ---------- link suggestions ---------- */
  function linkList() {
    let dl = $("#dl-links");
    if (!dl) { dl = h("datalist", { id: "dl-links" }); document.body.append(dl); }
    dl.innerHTML = "";
    DB.pages.forEach((p) => dl.append(h("option", { value: S.PAGE_FILES[p.slug] || "page.html?p=" + p.slug }, p.title)));
    DB.events.forEach((e) => dl.append(h("option", { value: "event.html?e=" + (e.slug || e.id) }, "Event: " + e.title)));
    DB.products.forEach((p) => dl.append(h("option", { value: "products.html#" + (p.slug || p.id) }, "Product: " + p.name)));
  }

  /* ---------- media picker ---------- */
  const LIBRARY = [].concat(
    ["logo.png", "logo-cream.png", "logo-black.png"].map((f) => "assets/img/brand/" + f),
    ["praia-front.jpg", "fogo-front.jpg", "floresta-front.jpg", "praia-label.jpg", "fogo-label.jpg", "floresta-label.jpg"].map((f) => "assets/img/products/" + f),
    Array.from({ length: 30 }, (_, i) => "assets/img/gallery/post-" + String(i).padStart(2, "0") + ".jpg"),
    ["beach-sun", "toucan", "parrot", "guitarist", "drummer", "dancer-red", "dancer-hat", "maracas-man", "palm", "drum", "coconut", "carnival-mask", "black-bird"].map((f) => "assets/img/art/" + f + ".png")
  );
  function pickMedia(cb, multi) {
    const sel = new Set();
    let tab = DB.media.length ? "up" : "lib";
    const body = h("div");
    const m = modal(multi ? "Choose images" : "Choose an image", body, {
      footer: (close) => [h("span", { class: "muted", style: { marginRight: "auto" } }, multi ? "Tip: click several images, then Insert." : ""), h("button", { class: "btn", onclick: close }, "Cancel"),
        h("button", { class: "btn pri", onclick: () => { if (sel.size) { cb([...sel]); close(); } } }, "Insert")]
    });
    const toggle = (ref, card) => {
      if (!multi) { sel.clear(); body.querySelectorAll(".mcard.sel").forEach((c) => c.classList.remove("sel")); }
      if (sel.has(ref)) { sel.delete(ref); card.classList.remove("sel"); } else { sel.add(ref); card.classList.add("sel"); }
    };
    const render = () => {
      body.innerHTML = "";
      body.append(h("div", { class: "tabs" },
        h("button", { class: tab === "up" ? "on" : "", onclick: () => { tab = "up"; render(); } }, `Uploads (${DB.media.length})`),
        h("button", { class: tab === "lib" ? "on" : "", onclick: () => { tab = "lib"; render(); } }, "Brand library"),
        h("button", { class: tab === "url" ? "on" : "", onclick: () => { tab = "url"; render(); } }, "Paste a link")));
      if (tab === "up") {
        body.append(uploader(() => render()));
        body.append(h("div", { class: "media-grid" }, DB.media.slice().reverse().map((md) => {
          const c = h("div", { class: "mcard" + (sel.has(md.id) ? " sel" : ""), onclick: () => toggle(md.id, c) }, h("div", { class: "im", style: { backgroundImage: `url("${S.src(md.id, "sm")}")` } }), h("div", { class: "nm" }, md.name), h("span", { class: "chk" }, "✓"));
          return c;
        })));
      } else if (tab === "lib") {
        body.append(h("div", { class: "media-grid" }, LIBRARY.map((p) => {
          const c = h("div", { class: "mcard" + (sel.has(p) ? " sel" : ""), onclick: () => toggle(p, c) }, h("div", { class: "im", style: { backgroundImage: `url("${S.url(p)}")` } }), h("div", { class: "nm" }, p.split("/").pop()), h("span", { class: "chk" }, "✓"));
          return c;
        })));
      } else {
        const inp = h("input", { class: "inp", type: "url", placeholder: "https://…/image.jpg" });
        body.append(h("div", { class: "f" }, h("label", {}, "Image address"), inp, h("div", { class: "help" }, "Use a direct link to an image file. Uploading is better: it creates small, medium and large versions automatically.")),
          h("p", {}, h("button", { class: "btn pri", onclick: () => { if (inp.value) { cb([inp.value.trim()]); m.close(); } } }, "Use this link")));
      }
    };
    render();
  }
  function uploader(after) {
    const prog = h("div", { class: "prog", style: { display: "none" } }, h("i"));
    const file = h("input", { type: "file", accept: "image/*", multiple: true, style: { display: "none" } });
    const drop = h("div", { class: "drop" },
      h("p", { style: { margin: "0 0 8px" } }, h("b", {}, "Drag images here"), " or ", h("button", { class: "btn sm gold", type: "button", onclick: () => file.click() }, "Browse files")),
      h("div", { class: "muted", style: { fontSize: "12px" } }, "Each upload is saved in up to four sizes — small (480px), medium (960px), large (1600px) and extra-large (2400px) — and the site picks the right one for each screen."),
      prog, file);
    const go = async (files) => {
      files = [...files].filter((f) => f.type.startsWith("image/"));
      if (!files.length) return;
      prog.style.display = "block";
      let i = 0;
      for (const f of files) {
        try { const doc = await Store.uploadImage(f, (p) => (prog.firstChild.style.width = ((i + p) / files.length) * 100 + "%")); DB.media.push(doc); S.setMedia(DB.media); }
        catch (e) { fail(e); }
        i++;
      }
      toast(`${files.length} image${files.length > 1 ? "s" : ""} uploaded`);
      after && after();
    };
    file.addEventListener("change", () => go(file.files));
    drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("over"); });
    drop.addEventListener("dragleave", () => drop.classList.remove("over"));
    drop.addEventListener("drop", (e) => { e.preventDefault(); drop.classList.remove("over"); go(e.dataTransfer.files); });
    return drop;
  }

  /* ---------- section definitions ---------- */
  const BG = [["cream", "Cream"], ["white", "Light"], ["maroon", "Maroon"], ["gold", "Sun gold"], ["fire", "Fogo fire"], ["green", "Floresta green"], ["plum", "Praia plum"], ["teal", "Sea teal"], ["pattern", "Carnival pattern"]];
  const bgF = { k: "bg", l: "Background", t: "select", opts: BG, half: true };
  const head3 = [{ k: "eyebrow", l: "Small heading", half: true }, { k: "title", l: "Title", half: true }, { k: "subtitle", l: "Intro text", t: "textarea", rows: 2 }];
  const typesOf = () => [["", "All types"]].concat((DB.settings.productTypes || []).map((t) => t.name));
  const subtypesOf = (o) => [["", "All sub-types"]].concat(((DB.settings.productTypes || []).find((t) => t.name === o.type) || { subtypes: [] }).subtypes);
  const SECTIONS = {
    hero: { label: "Hero banner", icon: "☀️", desc: "Big opening banner with headline and buttons", def: { title: "New headline", script: "Olá", height: "md", showArt: true, buttons: [] },
      fields: [{ k: "eyebrow", l: "Small heading", half: true }, { k: "script", l: "Script word (handwritten style)", half: true }, { k: "title", l: "Headline" }, { k: "subtitle", l: "Text", t: "textarea", rows: 3 },
        { k: "bgImage", l: "Background image (optional — otherwise the sunburst)", t: "image" }, { k: "overlay", l: "Image darkness", t: "range", min: 0, max: 1, step: 0.05, half: true },
        { k: "height", l: "Height", t: "select", opts: [["sm", "Short"], ["md", "Medium"], ["lg", "Tall"], ["full", "Full screen"]], half: true },
        { k: "align", l: "Text alignment", t: "select", opts: [["center", "Centre"], ["left", "Left"]], half: true }, { k: "showArt", l: "Show illustrated parade along the bottom", t: "bool", half: true },
        { k: "buttons", l: "Buttons", t: "list", itemName: "Button", newItem: { label: "Button", href: "", style: "primary" }, itemLabel: (b) => b.label, fields: [{ k: "label", l: "Text", half: true }, { k: "href", l: "Link", list: "dl-links", half: true }, { k: "style", l: "Style", t: "select", opts: [["primary", "Gold (solid)"], ["ghost", "Outline"]] }] }] },
    marquee: { label: "Scrolling ticker", icon: "〰️", desc: "A tilted band of moving text", def: { text: "Beer ✺ Barbecue ✺ Bossa Nova ✺ ", bg: "gold" }, fields: [{ k: "text", l: "Text (repeats)" }, bgF] },
    text: { label: "Text + image", icon: "📝", desc: "Story block with an optional image", def: { title: "A new story", body: "Write something wonderful.", imageSide: "right", imageSize: "md", bg: "cream" },
      fields: [{ k: "eyebrow", l: "Small heading", half: true }, { k: "title", l: "Title", half: true }, { k: "body", l: "Text", t: "md", rows: 7 }, { k: "image", l: "Image", t: "image" }, { k: "imageAlt", l: "Image description (for accessibility)" },
        { k: "imageSide", l: "Image side", t: "select", opts: [["right", "Right"], ["left", "Left"]], half: true }, { k: "imageSize", l: "Image size", t: "select", opts: [["sm", "Small"], ["md", "Medium"], ["lg", "Large"]], half: true },
        { k: "button", l: "Button", t: "button" }, bgF] },
    image: { label: "Image", icon: "🖼️", desc: "A single image, any size", def: { size: "lg", bg: "cream" },
      fields: [{ k: "image", l: "Image", t: "image" }, { k: "size", l: "Display size", t: "select", opts: [["sm", "Small (420px)"], ["md", "Medium (760px)"], ["lg", "Large (page width)"], ["full", "Full bleed (edge to edge)"]], half: true }, { k: "caption", l: "Caption", half: true }, { k: "alt", l: "Image description" }, bgF] },
    products: { label: "Products", icon: "🍺", desc: "Current or upcoming products", def: { title: "Our beers", filter: "current", limit: 6, bg: "cream" },
      fields: head3.concat([{ k: "filter", l: "Show", t: "select", opts: [["current", "Current line-up"], ["upcoming", "Upcoming"], ["featured", "Featured"], ["all", "All (except retired)"]], half: true },
        { k: "layout", l: "Layout", t: "select", opts: [["cards", "Cards"], ["detailed", "Detailed rows"]], half: true },
        { k: "type", l: "Only this type", t: "select", opts: typesOf, rerender: true, half: true }, { k: "subtype", l: "Only this sub-type", t: "select", opts: subtypesOf, half: true, show: (o) => !!o.type },
        { k: "limit", l: "Maximum to show", t: "number", half: true }, bgF]) },
    events: { label: "Events", icon: "📅", desc: "Upcoming or past events list", def: { title: "Upcoming gatherings", filter: "upcoming", limit: 3, showAllLink: true, bg: "maroon" },
      fields: head3.concat([{ k: "filter", l: "Show", t: "select", opts: [["upcoming", "Upcoming"], ["past", "Past"], ["all", "All"]], half: true }, { k: "limit", l: "Maximum", t: "number", half: true },
        { k: "tag", l: "Only events tagged", half: true }, bgF, { k: "showAllLink", l: "Show 'All events' button", t: "bool" }]) },
    pillars: { label: "Feature cards", icon: "🃏", desc: "Grid of cards with image or icon", def: { title: "Why Solana", items: [{ title: "Card", text: "Text", icon: "☀️" }], bg: "cream" },
      fields: head3.concat([{ k: "items", l: "Cards", t: "list", itemName: "Card", newItem: { title: "New card", text: "" }, fields: [{ k: "title", l: "Title", half: true }, { k: "icon", l: "Emoji icon (if no image)", half: true }, { k: "text", l: "Text", t: "textarea", rows: 2 }, { k: "image", l: "Image", t: "image" }, { k: "link", l: "Link (optional)", list: "dl-links" }] },
        { k: "button", l: "Button below cards", t: "button" }, bgF]) },
    carousel: { label: "Carousel", icon: "🎠", desc: "Sliding images — pick one of your carousels", def: { title: "", carouselId: "", bg: "cream" },
      fields: head3.slice(0, 2).concat([{ k: "carouselId", l: "Carousel", t: "ref", table: "carousels", help: "Create and edit carousels under Carousels in the menu." }, { k: "fullWidth", l: "Edge to edge", t: "bool", half: true }, bgF]) },
    gallery: { label: "Gallery", icon: "🌴", desc: "Grid of photos with lightbox", def: { title: "Gallery", images: [], columns: 4, bg: "cream" },
      fields: head3.slice(0, 2).concat([{ k: "images", l: "Images", t: "images" }, { k: "columns", l: "Columns", t: "select", opts: ["2", "3", "4", "5", "6"], half: true }, bgF]) },
    cta: { label: "Call to action", icon: "📣", desc: "Bold banner with one button", def: { title: "Come for the beer.", button: { label: "Write to us", href: "contact.html" }, bg: "fire" },
      fields: [{ k: "title", l: "Headline" }, { k: "text", l: "Text" }, { k: "button", l: "Button", t: "button" }, bgF] },
    contact: { label: "Contact form", icon: "✉️", desc: "Write-to-us form + contact details", def: { title: "Write to us", subjects: ["General hello"], showInfo: true, bg: "cream" },
      fields: [{ k: "eyebrow", l: "Small heading", half: true }, { k: "title", l: "Title", half: true }, { k: "subtitle", l: "Intro text" }, { k: "subjects", l: "Topics in the dropdown", t: "tags" },
        { k: "showInfo", l: "Show contact details card", t: "bool", half: true }, { k: "showMap", l: "Show map of address", t: "bool", half: true }, bgF] },
    html: { label: "Custom HTML / embed", icon: "🧩", desc: "Paste an Instagram, Spotify or YouTube embed", def: { html: "", bg: "cream" },
      fields: head3.slice(0, 2).concat([{ k: "html", l: "HTML code", t: "code", help: "Paste embed code from Instagram, Spotify, YouTube, Google Forms etc." }, bgF]) },
    spacer: { label: "Spacer", icon: "↕️", desc: "Empty space between sections", def: { height: 60, bg: "cream" }, fields: [{ k: "height", l: "Height (px)", t: "number", half: true }, bgF] }
  };
  const anchorF = { k: "anchor", l: "Section link name (optional)", help: "Lets you link to this section, e.g. about.html#story", half: true };

  /* ---------- router ---------- */
  const NAV = [
    ["grp", "Overview"], ["dashboard", "🏠", "Dashboard"],
    ["grp", "Website"], ["pages", "📄", "Pages & sections"], ["theme", "🎨", "Theme: fonts & colours"], ["media", "🖼️", "Media library"], ["carousels", "🎠", "Carousels"], ["popups", "💬", "Popups"],
    ["grp", "Content"], ["events", "📅", "Events"], ["products", "🍺", "Products"], ["messages", "✉️", "Messages"],
    ["grp", "System"], ["settings", "⚙️", "Site settings & backup"]
  ];
  async function route() {
    if (dirty && !(await confirmBox("You have unsaved changes. Leave without saving?", "Leave"))) { history.replaceState(null, "", route.last || "#/dashboard"); return; }
    setDirty(false);
    route.last = location.hash;
    const [, view, id] = (location.hash || "#/dashboard").split("/");
    document.querySelectorAll(".side nav a").forEach((a) => a.classList.toggle("on", a.dataset.v === view));
    $(".side").classList.remove("open");
    const V = VIEWS[view] || VIEWS.dashboard;
    const el = $("#view"); el.innerHTML = "";
    linkList();
    try { await V(el, id ? decodeURIComponent(id) : null); } catch (e) { fail(e); }
    scrollTo(0, 0);
  }
  const setTitle = (t, ...actions) => { $("#ttl").textContent = t; const a = $("#top-actions"); a.innerHTML = ""; a.append(...actions.filter(Boolean)); };
  const saveBar = (onSave, extra = []) => h("div", { class: "savebar" }, h("button", { class: "btn pri", onclick: onSave }, "💾 Save"), ...extra, h("span", { class: "dirty" }));
  const pill = (txt, cls) => h("span", { class: "pill " + (cls || "") }, txt);

  /* ---------- shell ---------- */
  function shell() {
    const unread = DB.messages.filter((m) => !m.read).length;
    $("#root").innerHTML = "";
    $("#root").append(h("div", { class: "app" },
      h("aside", { class: "side" },
        h("a", { class: "logo", href: "#/dashboard" }, h("img", { src: S.url(DB.settings.logoLight || "assets/img/brand/logo-cream.png") }), h("b", {}, "Admin")),
        h("nav", {}, NAV.map((n) => n[0] === "grp" ? h("div", { class: "grp" }, n[1]) : h("a", { href: "#/" + n[0], "data-v": n[0] }, n[1], " ", n[2], n[0] === "messages" && unread ? h("span", { class: "badge" }, unread) : null))),
        h("div", { class: "foot" }, h("a", { href: "../index.html", target: "_blank" }, "↗ View website"), Store.mode === "supabase" ? h("a", { href: "#", onclick: async (e) => { e.preventDefault(); await Store.signOut(); location.reload(); } }, "Sign out") : h("span", {}, "Preview mode"))),
      h("div", { class: "main" },
        h("div", { class: "top" }, h("button", { class: "menu-btn", onclick: () => $(".side").classList.toggle("open") }, "☰"), h("h1", { id: "ttl" }, ""), h("div", { class: "sp" }), h("div", { class: "btns", id: "top-actions" })),
        h("div", { class: "view", id: "view" }))));
  }
  const modeBanner = () => Store.mode === "local"
    ? h("div", { class: "banner", html: "<b>Preview mode.</b> Changes are saved in <i>this browser only</i> so you can try everything out. Once the database is connected, edits go live for everyone. Use <a href='#/settings'>Site settings → Backup</a> to export your work." })
    : h("div", { class: "banner live", html: "<b>Live.</b> Changes you save are published to solanaexperiences.in immediately." });

  /* ---------- views ---------- */
  const VIEWS = {};

  VIEWS.dashboard = (el) => {
    setTitle("Olá! 👋", h("a", { class: "btn", href: "../index.html", target: "_blank" }, "View site ↗"));
    const up = S.sortEvents(DB.events.filter(S.isUpcoming));
    const unread = DB.messages.filter((m) => !m.read);
    const starter = Store.mode === "supabase" && !DB.pages.length
      ? h("div", { class: "banner" }, h("b", {}, "Your live database is empty. "), "Load the Solana starter pages, products and sample events to begin (or restore a backup from Site settings). ",
          h("button", { class: "btn sm pri", onclick: async (ev) => { ev.target.disabled = true; try { await Store.importAll(window.SOLANA_SEED); await loadAll(); toast("Starter content loaded ✓"); shell(); route(); } catch (e) { fail(e); } } }, "Load starter content"))
      : null;
    el.append(modeBanner(), starter || "",
      h("div", { class: "cards" },
        [["Upcoming events", up.length, "#/events"], ["Products", DB.products.length, "#/products"], ["Pages", DB.pages.length, "#/pages"], ["Unread messages", unread.length, "#/messages"], ["Images", DB.media.length, "#/media"], ["Active popups", DB.popups.filter((p) => p.enabled).length, "#/popups"]]
          .map(([l, n, href]) => h("a", { class: "card stat", href, style: { textDecoration: "none", color: "inherit" } }, h("b", {}, n), h("span", { class: "muted" }, l)))),
      h("h2", { style: { marginTop: "28px" } }, "Quick actions"),
      h("div", { class: "btns" },
        h("button", { class: "btn pri", onclick: () => newEvent() }, "+ New event"), h("button", { class: "btn", onclick: () => newProduct() }, "+ New product"), h("button", { class: "btn", onclick: () => newPage() }, "+ New page"),
        h("a", { class: "btn", href: "#/media" }, "Upload images"), h("a", { class: "btn", href: "#/theme" }, "Change fonts & colours")),
      h("div", { class: "grid2", style: { marginTop: "26px" } },
        h("div", { class: "card" }, h("h3", {}, "Next up"), up.length ? up.slice(0, 4).map((e) => h("p", {}, h("a", { href: "#/events/" + e.id }, e.title), h("br"), h("span", { class: "muted" }, S.evDateText(e) + " · " + S.evTimeText(e)))) : h("p", { class: "muted" }, "No upcoming events yet.")),
        h("div", { class: "card" }, h("h3", {}, "Latest messages"), unread.length ? unread.slice(-4).reverse().map((m) => h("p", {}, h("b", {}, m.name || m.email), " — ", h("span", { class: "muted" }, (m.subject || m.kind) + ": " + (m.message || "").slice(0, 80)))) : h("p", { class: "muted" }, "Inbox zero. 🌴"))));
  };

  /* ----- pages ----- */
  async function newPage() {
    const r = await prompt2("New page", [{ k: "title", l: "Page title" }, { k: "showInNav", l: "Show in the menu", t: "bool" }], { title: "", showInNav: true });
    if (!r || !r.title) return;
    let slug = slugify(r.title) || "page";
    while (DB.pages.some((p) => p.slug === slug)) slug += "-2";
    const doc = await Store.save("pages", { title: r.title, slug, navLabel: r.title, showInNav: r.showInNav, navOrder: DB.pages.length, published: true,
      sections: [{ id: Store.uid("s"), type: "hero", data: { title: r.title, eyebrow: "", height: "sm", showArt: true } }] });
    DB.pages.push(doc); location.hash = "#/pages/" + doc.id;
  }
  VIEWS.pages = async (el, id) => {
    if (id) return pageEditor(el, id);
    setTitle("Pages", h("button", { class: "btn pri", onclick: newPage }, "+ New page"));
    const list = DB.pages.slice().sort((a, b) => (a.navOrder || 0) - (b.navOrder || 0));
    const move = async (i, d) => { const a = list[i], b = list[i + d]; if (!b) return; [a.navOrder, b.navOrder] = [i + d, i]; list.forEach((p, k) => { if (p !== a && p !== b) p.navOrder = k; }); await Store.saveMany("pages", list); route(); };
    el.append(modeBanner(), h("p", { class: "muted" }, "Pages in the order they appear in the menu. Use the arrows to reorder the menu."),
      h("table", { class: "list" }, h("tr", {}, h("th", {}, "Menu order"), h("th", {}, "Page"), h("th", {}, "Address"), h("th", {}, "Status"), h("th", {}, "")),
        list.map((p, i) => h("tr", {},
          h("td", {}, h("div", { class: "btns" }, h("button", { class: "btn sm ic", onclick: () => move(i, -1), disabled: !i }, "↑"), h("button", { class: "btn sm ic", onclick: () => move(i, 1), disabled: i === list.length - 1 }, "↓"))),
          h("td", {}, h("a", { href: "#/pages/" + p.id }, h("b", {}, p.title)), h("div", { class: "muted", style: { fontSize: "12px" } }, (p.sections || []).length + " sections")),
          h("td", { class: "muted" }, "/" + (S.PAGE_FILES[p.slug] || "page.html?p=" + p.slug).replace("index.html", "")),
          h("td", {}, p.published === false ? pill("Hidden", "off") : pill("Live", "ok"), " ", p.showInNav ? pill("In menu", "m") : ""),
          h("td", {}, h("div", { class: "btns" }, h("a", { class: "btn sm", href: "#/pages/" + p.id }, "Edit"), h("a", { class: "btn sm", href: S.pageLink(p.slug), target: "_blank" }, "View ↗"),
            h("button", { class: "btn sm bad", onclick: async () => { if (await confirmBox(`Delete the page “${p.title}”?` + (S.PAGE_FILES[p.slug] ? " This is one of the main pages — its address will show a 'page not found' message." : ""))) { await Store.remove("pages", p.id); DB.pages = DB.pages.filter((x) => x.id !== p.id); route(); } } }, "Delete")))))));
  };
  function pageEditor(el, id) {
    const orig = DB.pages.find((p) => p.id === id);
    if (!orig) { el.append(h("p", {}, "Page not found.")); return; }
    const page = clone(orig);
    page.sections = page.sections || [];
    const open = new Set();
    setTitle("Edit: " + page.title, h("a", { class: "btn", href: "#/pages" }, "← All pages"), h("a", { class: "btn", href: S.pageLink(page.slug), target: "_blank" }, "View ↗"));
    const save = async () => {
      try { const d = await Store.save("pages", page); Object.assign(orig, d); setDirty(false); toast("Page saved ✓"); reloadPreview(); } catch (e) { fail(e); }
    };
    const list = h("div");
    const frame = h("iframe", { class: "preview-frame", src: S.pageLink(page.slug) + (S.pageLink(page.slug).includes("?") ? "&" : "?") + "preview=1" });
    const reloadPreview = () => { frame.src = frame.src; };
    let dragFrom = null;
    const renderList = () => {
      list.innerHTML = "";
      page.sections.forEach((s, i) => {
        const def = SECTIONS[s.type] || { label: s.type, icon: "?", fields: [] };
        const title = s.data.title || s.data.script || s.data.text || def.label;
        const item = h("div", { class: "sec-item" + (open.has(s.id) ? "" : " closed") + (s.hidden ? " hidden-sec" : ""), draggable: false });
        const mv = (d) => { const j = i + d; if (j < 0 || j >= page.sections.length) return; [page.sections[i], page.sections[j]] = [page.sections[j], page.sections[i]]; setDirty(); renderList(); };
        const grip = h("span", { class: "grip", title: "Drag to reorder", onmousedown: () => (item.draggable = true) }, "⠿");
        item.addEventListener("dragstart", (e) => { dragFrom = i; e.dataTransfer.effectAllowed = "move"; });
        item.addEventListener("dragend", () => { item.draggable = false; });
        item.addEventListener("dragover", (e) => { e.preventDefault(); item.classList.add("drag-over"); });
        item.addEventListener("dragleave", () => item.classList.remove("drag-over"));
        item.addEventListener("drop", (e) => { e.preventDefault(); item.classList.remove("drag-over"); if (dragFrom == null || dragFrom === i) return; const [m] = page.sections.splice(dragFrom, 1); page.sections.splice(i, 0, m); dragFrom = null; setDirty(); renderList(); });
        const tt = h("span", { class: "tt" }, h("small", {}, def.label), h("b", {}, String(title).slice(0, 70)));
        tt.addEventListener("click", () => { open.has(s.id) ? open.delete(s.id) : open.add(s.id); item.classList.toggle("closed"); });
        item.append(
          h("div", { class: "sec-h" }, grip, h("span", { class: "ico" }, def.icon), tt,
            h("button", { class: "btn sm ic", title: "Move up", onclick: () => mv(-1), disabled: !i }, "↑"),
            h("button", { class: "btn sm ic", title: "Move down", onclick: () => mv(1), disabled: i === page.sections.length - 1 }, "↓"),
            h("button", { class: "btn sm ic", title: s.hidden ? "Show" : "Hide", onclick: () => { s.hidden = !s.hidden; setDirty(); renderList(); } }, s.hidden ? "🙈" : "👁"),
            h("button", { class: "btn sm ic", title: "Duplicate", onclick: () => { const c = clone(s); c.id = Store.uid("s"); page.sections.splice(i + 1, 0, c); setDirty(); renderList(); } }, "⧉"),
            h("button", { class: "btn sm ic bad", title: "Delete", onclick: async () => { if (await confirmBox(`Delete this “${def.label}” section?`)) { page.sections.splice(i, 1); setDirty(); renderList(); } } }, "✕")),
          h("div", { class: "sec-b" }, buildForm(def.fields.concat([anchorF]), s.data, () => { setDirty(); tt.lastChild.textContent = String(s.data.title || s.data.script || s.data.text || def.label).slice(0, 70); }),
            s.type === "carousel" ? h("p", {}, h("a", { href: "#/carousels" + (s.data.carouselId ? "/" + s.data.carouselId : "") }, "Edit carousel slides →")) : null));
        list.append(item);
      });
    };
    const addSection = () => {
      const m = modal("Add a section", h("div", { class: "add-sec" }, Object.entries(SECTIONS).map(([type, d]) => h("button", { onclick: () => {
        const s = { id: Store.uid("s"), type, data: clone(d.def) };
        if (type === "carousel" && DB.carousels[0]) s.data.carouselId = DB.carousels[0].id;
        page.sections.push(s); open.add(s.id); setDirty(); renderList(); m.close();
        setTimeout(() => list.lastChild.scrollIntoView({ behavior: "smooth", block: "center" }), 50);
      } }, h("b", {}, d.icon + " " + d.label), h("span", {}, d.desc)))));
    };
    const pageFields = [{ k: "title", l: "Page title", half: true }, { k: "navLabel", l: "Menu label", half: true },
      { k: "slug", l: "Address", half: true, help: S.PAGE_FILES[orig.slug] ? "Main page — address is fixed." : "Page will be at page.html?p=" + page.slug },
      { k: "seoDescription", l: "Google description", half: true }, { k: "showInNav", l: "Show in menu", t: "bool", half: true }, { k: "published", l: "Hidden from the public", t: "bool", invert: true, half: true }];
    const pf = buildForm(S.PAGE_FILES[orig.slug] ? pageFields.filter((f) => f.k !== "slug").concat([]) : pageFields, page, (f) => { if (f.k === "slug") page.slug = slugify(page.slug); setDirty(); });
    renderList();
    el.append(
      h("div", { class: "split" },
        h("div", {},
          h("details", { class: "card", style: { marginBottom: "16px" } }, h("summary", { style: { cursor: "pointer", fontWeight: 800 } }, "Page settings (title, menu, address)"), h("div", { style: { marginTop: "12px" } }, pf)),
          h("div", { class: "btns", style: { marginBottom: "10px", justifyContent: "space-between" } }, h("h3", { style: { margin: 0 } }, "Sections"),
            h("div", { class: "btns" }, h("button", { class: "btn sm", onclick: () => { page.sections.forEach((s) => open.add(s.id)); renderList(); } }, "Expand all"), h("button", { class: "btn sm", onclick: () => { open.clear(); renderList(); } }, "Collapse all"))),
          list,
          h("button", { class: "btn gold", onclick: addSection, style: { width: "100%", justifyContent: "center", padding: "12px" } }, "+ Add section")),
        h("div", { class: "sticky" },
          h("div", { class: "btns dev" }, h("b", { style: { marginRight: "auto" } }, "Live preview"), h("span", { class: "muted", style: { fontSize: "12px" } }, "updates when you save"),
            h("button", { class: "btn sm", onclick: () => (frame.style.width = "100%") }, "🖥"), h("button", { class: "btn sm", onclick: () => (frame.style.width = "390px") }, "📱")),
          frame)),
      saveBar(save));
  }

  /* ----- theme ----- */
  VIEWS.theme = (el) => {
    const s = clone(DB.settings);
    setTitle("Theme: fonts & colours");
    const frame = h("iframe", { class: "preview-frame", src: "../index.html?preview=1", style: { height: "720px" } });
    const push = () => { try { frame.contentWindow.postMessage({ type: "solana-theme", settings: s }, location.origin); } catch (_) {} };
    const C = (k, l) => ({ k: "theme.colors." + k, l, t: "color", half: true });
    const colors = buildForm([C("primary", "Main colour (maroon)"), C("secondary", "Highlight (sun gold)"), C("accent", "Accent (Fogo fire)"), C("green", "Floresta green"), C("plum", "Praia plum"), C("teal", "Sea teal"),
      C("bg", "Page background (cream)"), C("surface", "Cards & light sections"), C("text", "Text"), C("onDark", "Text on dark backgrounds")], s, () => { setDirty(); push(); });
    const fonts = buildForm([{ k: "theme.fonts.display", l: "Headings", t: "font", group: "display", sample: "Three beers. Three stories." }, { k: "theme.fonts.script", l: "Script / handwritten", t: "font", group: "script", sample: "Solana" },
      { k: "theme.fonts.body", l: "Body text", t: "font", group: "body", sample: "Come for the beer. Stay for the experience." }], s, () => { setDirty(); push(); });
    const style = buildForm([{ k: "theme.radius", l: "Corner roundness", t: "range", min: 0, max: 36, half: true }, { k: "theme.buttonShape", l: "Button shape", t: "select", opts: [["pill", "Pill"], ["rounded", "Rounded"], ["square", "Square"]], half: true },
      { k: "theme.pattern", l: "Carnival pattern background available", t: "bool", half: true }, { k: "theme.parade", l: "Show illustrated parade (dancers & musicians)", t: "bool", half: true },
      { k: "logo", l: "Logo (on light backgrounds)", t: "image" }, { k: "logoLight", l: "Logo (on dark backgrounds — header/footer)", t: "image" }, { k: "favicon", l: "Browser tab icon", t: "image" }], s, () => { setDirty(); push(); });
    const reset = async () => { if (!(await confirmBox("Restore the original Solana colours and fonts?", "Restore"))) return; s.theme = clone(window.SOLANA_SEED.settings.theme); DB.settings = s; await Store.saveSettings(s); toast("Theme restored"); route(); };
    el.append(h("div", { class: "split" },
      h("div", {}, h("div", { class: "card" }, h("h3", {}, "Colours"), colors), h("div", { class: "card", style: { marginTop: "14px" } }, h("h3", {}, "Fonts"), fonts),
        h("div", { class: "card", style: { marginTop: "14px" } }, h("h3", {}, "Style & logos"), style)),
      h("div", { class: "sticky" }, h("div", { class: "btns dev" }, h("b", {}, "Live preview"), h("span", { class: "muted", style: { fontSize: "12px" } }, "— changes show instantly")), frame)),
      saveBar(async () => { try { await Store.saveSettings(s); DB.settings = s; setDirty(false); toast("Theme saved ✓"); } catch (e) { fail(e); } }, [h("button", { class: "btn", onclick: reset }, "Restore Solana defaults")]));
    addEventListener("message", function onReady(ev) { if (ev.data && ev.data.type === "solana-ready" && ev.source === frame.contentWindow) push(); });
  };

  /* ----- media ----- */
  VIEWS.media = (el) => {
    setTitle("Media library");
    const grid = h("div", { class: "media-grid" });
    const render = () => {
      grid.innerHTML = "";
      if (!DB.media.length) grid.append(h("div", { class: "empty", style: { gridColumn: "1/-1" } }, "No uploads yet. The brand library (logos, labels and social posts) is always available when choosing an image."));
      DB.media.slice().reverse().forEach((m) => grid.append(h("div", { class: "mcard", onclick: () => mediaDetail(m, render) }, h("div", { class: "im", style: { backgroundImage: `url("${S.src(m.id, "sm")}")` } }), h("div", { class: "nm" }, m.name, h("br"), h("span", { class: "muted" }, `${m.width}×${m.height}`)))));
    };
    render();
    el.append(modeBanner(), uploader(render), grid);
  };
  function mediaDetail(m, after) {
    const W = { sm: 480, md: 960, lg: 1600, xl: 2400 }, L = { sm: "Small", md: "Medium", lg: "Large", xl: "Extra large" };
    const obj = clone(m);
    const body = h("div", { class: "grid2" },
      h("img", { src: S.src(m.id, "lg"), style: { width: "100%", borderRadius: "10px", background: "#eee" } }),
      h("div", {}, buildForm([{ k: "name", l: "Name" }, { k: "alt", l: "Description (shown to screen readers & Google)" }], obj),
        h("h3", { style: { marginTop: "16px" } }, "Available sizes"),
        h("table", { class: "list" }, Object.keys(m.variants || {}).map((k) => {
          const w = Math.min(W[k], m.width), hh = Math.round(m.height * w / m.width);
          return h("tr", {}, h("td", {}, h("b", {}, L[k])), h("td", { class: "muted" }, `${w}×${hh}px`),
            h("td", {}, Store.mode === "supabase" ? h("button", { class: "btn sm", onclick: async () => { await navigator.clipboard.writeText(m.variants[k]); toast("Link copied"); } }, "Copy link") : h("a", { class: "btn sm", href: m.variants[k], download: `${m.name}-${k}.webp` }, "Download")));
        })),
        h("p", { class: "muted", style: { fontSize: "12px" } }, "Where an image is used, you choose its display size (e.g. small, large, full width) and the site automatically serves the best file for each screen.")));
    modal(m.name, body, { footer: (close) => [
      h("button", { class: "btn bad", style: { marginRight: "auto" }, onclick: async () => { if (await confirmBox("Delete this image? Any section using it will show no image.")) { await Store.remove("media", m.id); DB.media = DB.media.filter((x) => x.id !== m.id); S.setMedia(DB.media); close(); after(); } } }, "Delete"),
      h("button", { class: "btn", onclick: close }, "Close"),
      h("button", { class: "btn pri", onclick: async () => { const d = await Store.save("media", obj); Object.assign(m, d); S.setMedia(DB.media); toast("Saved"); close(); after(); } }, "Save")] });
  }

  /* ----- carousels ----- */
  VIEWS.carousels = (el, id) => {
    if (id) return carouselEditor(el, id);
    setTitle("Carousels", h("button", { class: "btn pri", onclick: async () => { const d = await Store.save("carousels", { name: "New carousel", autoplay: true, interval: 5, aspect: "16/9", showDots: true, showArrows: true, slides: [] }); DB.carousels.push(d); location.hash = "#/carousels/" + d.id; } }, "+ New carousel"));
    const used = (cid) => DB.pages.filter((p) => (p.sections || []).some((s) => s.type === "carousel" && s.data.carouselId === cid)).map((p) => p.title);
    el.append(h("p", { class: "muted" }, "Make as many carousels as you like, then add them to any page with a “Carousel” section."),
      DB.carousels.length ? h("table", { class: "list" }, h("tr", {}, h("th", {}, ""), h("th", {}, "Name"), h("th", {}, "Slides"), h("th", {}, "Used on"), h("th", {}, "")),
        DB.carousels.map((c) => h("tr", {}, h("td", {}, h("img", { class: "thumb", src: S.src((c.slides[0] || {}).image, "sm") })), h("td", {}, h("a", { href: "#/carousels/" + c.id }, h("b", {}, c.name))), h("td", {}, c.slides.length), h("td", { class: "muted" }, used(c.id).join(", ") || "—"),
          h("td", {}, h("div", { class: "btns" }, h("a", { class: "btn sm", href: "#/carousels/" + c.id }, "Edit"), h("button", { class: "btn sm bad", onclick: async () => { if (await confirmBox(`Delete “${c.name}”?`)) { await Store.remove("carousels", c.id); DB.carousels = DB.carousels.filter((x) => x.id !== c.id); route(); } } }, "Delete")))))) : h("div", { class: "empty" }, "No carousels yet."));
  };
  function carouselEditor(el, id) {
    const orig = DB.carousels.find((c) => c.id === id); if (!orig) return el.append(h("p", {}, "Not found"));
    const c = clone(orig);
    setTitle("Carousel: " + c.name, h("a", { class: "btn", href: "#/carousels" }, "← All carousels"));
    const pv = h("div");
    const renderPv = () => {
      pv.innerHTML = "";
      const slides = c.slides || []; let i = 0;
      if (!slides.length) return pv.append(h("div", { class: "empty" }, "Add slides to see a preview"));
      const im = h("img", { style: { width: "100%", aspectRatio: c.aspect || "16/9", objectFit: "cover", borderRadius: "12px", display: "block" } });
      const cap = h("p", { class: "muted" });
      const show = () => { const s = slides[i]; im.src = S.src(s.image, "lg"); cap.textContent = `${i + 1}/${slides.length} · ${s.title || ""} ${s.caption ? "— " + s.caption : ""}`; };
      pv.append(im, h("div", { class: "btns", style: { marginTop: "8px" } }, h("button", { class: "btn sm", onclick: () => { i = (i - 1 + slides.length) % slides.length; show(); } }, "‹"), h("button", { class: "btn sm", onclick: () => { i = (i + 1) % slides.length; show(); } }, "›"), cap));
      show();
    };
    const form = buildForm([{ k: "name", l: "Name (for you)", half: true }, { k: "aspect", l: "Shape", t: "select", opts: [["16/9", "Wide 16:9"], ["21/9", "Cinema 21:9"], ["3/1", "Banner 3:1"], ["4/3", "Classic 4:3"], ["1/1", "Square"], ["4/5", "Portrait 4:5"]], half: true },
      { k: "autoplay", l: "Play automatically", t: "bool", half: true }, { k: "interval", l: "Seconds per slide", t: "number", half: true, show: (o) => o.autoplay, step: 0.5 },
      { k: "showArrows", l: "Show arrows", t: "bool", half: true }, { k: "showDots", l: "Show dots", t: "bool", half: true },
      { k: "slides", l: "Slides", t: "list", itemName: "Slide", newItem: { image: "", title: "", caption: "", link: "" }, fields: [{ k: "image", l: "Image", t: "image" }, { k: "title", l: "Title", half: true }, { k: "caption", l: "Caption", half: true }, { k: "link", l: "Link when clicked (optional)", list: "dl-links" }] }], c, () => { setDirty(); renderPv(); });
    renderPv();
    el.append(h("div", { class: "split" }, h("div", { class: "card" }, form,
      h("button", { class: "btn gold", style: { marginTop: "10px" }, onclick: () => pickMedia((refs) => { c.slides = (c.slides || []).concat(refs.map((r) => ({ image: r, title: "", caption: "", link: "" }))); setDirty(); form.rerender(); renderPv(); }, true) }, "+ Add several images at once")),
      h("div", { class: "card sticky" }, h("h3", {}, "Preview"), pv)),
      saveBar(async () => { try { const d = await Store.save("carousels", c); Object.assign(orig, d); setDirty(false); toast("Carousel saved ✓"); } catch (e) { fail(e); } }));
  }

  /* ----- popups ----- */
  VIEWS.popups = (el, id) => {
    if (id) return popupEditor(el, id);
    setTitle("Popups", h("button", { class: "btn pri", onclick: async () => {
      const d = await Store.save("popups", { name: "New popup", enabled: false, title: "Olá!", body: "Something exciting is coming.", buttonText: "Find out more", buttonLink: "events.html", dismissText: "", bgColor: "#FFF9EC", textColor: "#2B1418", accentColor: "#6E1F33", radius: 20, width: "md", position: "center", animation: "zoom", trigger: "delay", delay: 5, frequency: "session", pages: "all" });
      DB.popups.push(d); location.hash = "#/popups/" + d.id; } }, "+ New popup"));
    el.append(h("p", { class: "muted" }, "Announcements, sign-up forms and banners. Design them, choose when they appear and on which pages."),
      DB.popups.length ? h("table", { class: "list" }, h("tr", {}, h("th", {}, "On"), h("th", {}, "Popup"), h("th", {}, "Appears"), h("th", {}, "")),
        DB.popups.map((p) => h("tr", {},
          h("td", {}, h("label", { class: "switch" }, h("input", { type: "checkbox", checked: !!p.enabled, onchange: async (e) => { p.enabled = e.target.checked; await Store.save("popups", p); toast(p.enabled ? "Popup switched on" : "Popup switched off"); } }))),
          h("td", {}, h("a", { href: "#/popups/" + p.id }, h("b", {}, p.name)), h("div", { class: "muted", style: { fontSize: "12px" } }, p.title)),
          h("td", { class: "muted" }, triggerText(p)),
          h("td", {}, h("div", { class: "btns" }, h("a", { class: "btn sm", href: "#/popups/" + p.id }, "Edit"), h("button", { class: "btn sm bad", onclick: async () => { if (await confirmBox(`Delete “${p.name}”?`)) { await Store.remove("popups", p.id); DB.popups = DB.popups.filter((x) => x.id !== p.id); route(); } } }, "Delete")))))) : h("div", { class: "empty" }, "No popups yet."));
  };
  const triggerText = (p) => ({ load: "As the page opens", delay: `After ${p.delay || 5}s`, scroll: `After scrolling ${p.scroll || 50}%`, exit: "When leaving" }[p.trigger] || "") + " · " + ({ always: "every visit", session: "once per visit", once: "only once ever", days: `every ${p.days || 7} days` }[p.frequency] || "") + (p.pages && p.pages !== "all" ? " · on " + p.pages : "");
  function popupEditor(el, id) {
    const orig = DB.popups.find((p) => p.id === id); if (!orig) return el.append(h("p", {}, "Not found"));
    const p = clone(orig);
    setTitle("Popup: " + p.name, h("a", { class: "btn", href: "#/popups" }, "← All popups"));
    const frame = h("iframe", { class: "preview-frame", src: "../index.html?preview=1" });
    const push = () => { try { frame.contentWindow.postMessage({ type: "solana-popup", popup: Object.assign({}, p, { animation: "fade" }), media: DB.media }, location.origin); } catch (_) {} };
    addEventListener("message", (ev) => { if (ev.data && ev.data.type === "solana-ready" && ev.source === frame.contentWindow) push(); });
    const pageOpts = "all, " + DB.pages.map((x) => x.slug).join(", ") + ", event";
    const content = buildForm([{ k: "name", l: "Name (for you)", half: true }, { k: "enabled", l: "Switched on", t: "bool", half: true },
      { k: "title", l: "Heading" }, { k: "body", l: "Text", t: "textarea", rows: 3 }, { k: "image", l: "Image", t: "image" },
      { k: "imagePosition", l: "Image placement", t: "select", opts: [["top", "Above text"], ["left", "Beside text"], ["background", "Behind text"]], half: true },
      { k: "collectEmail", l: "Collect email sign-ups (go to Messages)", t: "bool", half: true, rerender: true },
      { k: "buttonText", l: "Button text", half: true }, { k: "buttonLink", l: "Button link", list: "dl-links", half: true, show: (o) => !o.collectEmail },
      { k: "dismissText", l: "'No thanks' link text (optional)", half: true }], p, () => { setDirty(); push(); });
    const design = buildForm([{ k: "bgColor", l: "Background", t: "color", half: true }, { k: "textColor", l: "Text colour", t: "color", half: true }, { k: "accentColor", l: "Button colour", t: "color", half: true },
      { k: "radius", l: "Corner roundness", t: "range", min: 0, max: 40, half: true },
      { k: "width", l: "Size", t: "select", opts: [["sm", "Small"], ["md", "Medium"], ["lg", "Large"]], half: true },
      { k: "position", l: "Position", t: "select", opts: [["center", "Centre (dims the page)"], ["bottom-right", "Bottom right corner"], ["bottom-left", "Bottom left corner"], ["top-bar", "Bar across the top"], ["bottom-bar", "Bar across the bottom"]], half: true },
      { k: "animation", l: "Entrance", t: "select", opts: [["fade", "Fade"], ["zoom", "Pop"], ["slide", "Slide up"]], half: true }], p, () => { setDirty(); push(); });
    const rules = buildForm([{ k: "trigger", l: "When it appears", t: "select", opts: [["load", "As soon as the page opens"], ["delay", "After a few seconds"], ["scroll", "After scrolling down"], ["exit", "When the visitor is about to leave"]], rerender: true, half: true },
      { k: "delay", l: "Seconds", t: "number", half: true, show: (o) => o.trigger === "delay" }, { k: "scroll", l: "% scrolled", t: "number", half: true, show: (o) => o.trigger === "scroll" },
      { k: "frequency", l: "How often", t: "select", opts: [["always", "Every page visit"], ["session", "Once per visit"], ["days", "Once every few days"], ["once", "Only once, ever"]], rerender: true, half: true },
      { k: "days", l: "Days", t: "number", half: true, show: (o) => o.frequency === "days" },
      { k: "pages", l: "Pages", help: "Type 'all', or page names separated by commas. Options: " + pageOpts },
      { k: "startDate", l: "Start showing on", t: "date", half: true }, { k: "endDate", l: "Stop showing after", t: "date", half: true }], p, () => setDirty());
    el.append(h("div", { class: "split" },
      h("div", {}, h("div", { class: "card" }, h("h3", {}, "Content"), content), h("div", { class: "card", style: { marginTop: "14px" } }, h("h3", {}, "Design"), design), h("div", { class: "card", style: { marginTop: "14px" } }, h("h3", {}, "Rules"), rules)),
      h("div", { class: "sticky" }, h("div", { class: "btns dev" }, h("b", { style: { marginRight: "auto" } }, "Live preview"), h("button", { class: "btn sm", onclick: push }, "↻ Replay"), h("button", { class: "btn sm", onclick: () => (frame.style.width = "100%") }, "🖥"), h("button", { class: "btn sm", onclick: () => (frame.style.width = "390px") }, "📱")), frame)),
      saveBar(async () => { try { const d = await Store.save("popups", p); Object.assign(orig, d); setDirty(false); toast("Popup saved ✓"); } catch (e) { fail(e); } }));
  }

  /* ----- events ----- */
  async function newEvent() {
    const d = await Store.save("events", { title: "New event", subtitle: "Beer. Barbecue. Bossa Nova.", slug: "", startDate: S.today(), endDate: S.today(), startTime: "18:00", endTime: "22:00", location: "", mapsUrl: "", showMap: true, description: "", cover: "", gallery: [], lineup: [], tags: [], cardStyle: "maroon", ticketLabel: "RSVP", published: false });
    DB.events.push(d); location.hash = "#/events/" + d.id;
  }
  VIEWS.events = (el, id) => {
    if (id) return eventEditor(el, id);
    let tab = "up";
    setTitle("Events", h("button", { class: "btn pri", onclick: newEvent }, "+ New event"));
    const box = h("div");
    const render = () => {
      box.innerHTML = "";
      const list = tab === "up" ? S.sortEvents(DB.events.filter(S.isUpcoming)) : S.sortEvents(DB.events.filter((e) => !S.isUpcoming(e)), -1);
      box.append(h("div", { class: "tabs" }, h("button", { class: tab === "up" ? "on" : "", onclick: () => { tab = "up"; render(); } }, "Upcoming"), h("button", { class: tab === "past" ? "on" : "", onclick: () => { tab = "past"; render(); } }, "Past")),
        list.length ? h("table", { class: "list" }, h("tr", {}, h("th", {}, ""), h("th", {}, "Event"), h("th", {}, "When"), h("th", {}, "Where"), h("th", {}, "Status"), h("th", {}, "")),
          list.map((e) => h("tr", {}, h("td", {}, h("img", { class: "thumb", src: S.src(e.cover, "sm") })), h("td", {}, h("a", { href: "#/events/" + e.id }, h("b", {}, e.title))), h("td", {}, S.evDateText(e), h("br"), h("span", { class: "muted" }, S.evTimeText(e))),
            h("td", { class: "muted" }, e.location || "—"), h("td", {}, e.published === false ? pill("Draft", "warn") : pill("Live", "ok")),
            h("td", {}, h("div", { class: "btns" }, h("a", { class: "btn sm", href: "#/events/" + e.id }, "Edit"), h("a", { class: "btn sm", href: S.eventLink(e), target: "_blank" }, "View ↗"),
              h("button", { class: "btn sm", onclick: async () => { const c = clone(e); delete c.id; c.title += " (copy)"; c.slug = ""; c.published = false; const d = await Store.save("events", c); DB.events.push(d); location.hash = "#/events/" + d.id; } }, "Duplicate"),
              h("button", { class: "btn sm bad", onclick: async () => { if (await confirmBox(`Delete “${e.title}”?`)) { await Store.remove("events", e.id); DB.events = DB.events.filter((x) => x.id !== e.id); render(); } } }, "Delete")))))) : h("div", { class: "empty" }, tab === "up" ? "No upcoming events. Create one!" : "No past events yet."));
    };
    render(); el.append(box);
  };
  function eventEditor(el, id) {
    const orig = DB.events.find((e) => e.id === id); if (!orig) return el.append(h("p", {}, "Not found"));
    const e = clone(orig);
    setTitle("Event: " + e.title, h("a", { class: "btn", href: "#/events" }, "← All events"), h("a", { class: "btn", href: S.eventLink(e), target: "_blank" }, "View ↗"));
    const card = { format: "post", style: e.cardStyle || "maroon", image: "" };
    const cv = h("div", { style: { minHeight: "200px" } });
    let timer;
    const drawCard = () => { clearTimeout(timer); timer = setTimeout(async () => { const c = await EventCard.draw(e, DB.settings, card); c.className = "cardpv"; c.style.maxHeight = "560px"; c.style.width = "auto"; cv.innerHTML = ""; cv.append(c); }, 250); };
    const basics = buildForm([{ k: "title", l: "Event name" }, { k: "subtitle", l: "Tagline (shows in script)", half: true }, { k: "slug", l: "Web address name", half: true, help: "solanaexperiences.in/event.html?e=" + (e.slug || "…") },
      { k: "startDate", l: "Start date", t: "date", half: true }, { k: "endDate", l: "End date", t: "date", half: true }, { k: "startTime", l: "Start time", t: "time", half: true }, { k: "endTime", l: "End time", t: "time", half: true },
      { k: "location", l: "Location / venue" }, { k: "mapsUrl", l: "Google Maps link", t: "url", ph: "https://maps.app.goo.gl/…", help: "In Google Maps: Share → Copy link. If empty, the location text is used." },
      { k: "mapQuery", l: "Map pin search (optional)", help: "What to search on the embedded map, e.g. venue name + area. Defaults to the location." },
      { k: "showMap", l: "Show map on event page", t: "bool", half: true }, { k: "published", l: "Draft (hidden from public)", t: "bool", invert: true, half: true }], e, (f) => { if (f.k === "slug") e.slug = slugify(e.slug); setDirty(); drawCard(); });
    const details = buildForm([{ k: "cover", l: "Cover image", t: "image" }, { k: "description", l: "Description", t: "md", rows: 8 },
      { k: "price", l: "Entry / price", half: true, ph: "e.g. ₹1,500 incl. 2 pours" }, { k: "dressCode", l: "Dress code", half: true },
      { k: "ticketUrl", l: "Tickets / RSVP link", t: "url", half: true }, { k: "ticketLabel", l: "Button text", half: true },
      { k: "tags", l: "Tags", t: "tags", ph: "Live music, Churrasco" },
      { k: "lineup", l: "Schedule / line-up", t: "list", itemName: "Slot", newItem: { time: "19:00", item: "" }, itemLabel: (l) => `${l.time} · ${l.item}`, fields: [{ k: "time", l: "Time", t: "time", half: true }, { k: "item", l: "What's happening", half: true }] }], e, () => { setDirty(); drawCard(); });
    const creative = buildForm([{ k: "gallery", l: "Photos & creatives", t: "images", help: "Posters, teasers, photos — shown as a gallery on the event page." }, { k: "videoUrl", l: "Video (YouTube, Vimeo or Instagram reel link)", t: "url" }], e, () => setDirty());
    const cardForm = buildForm([{ k: "format", l: "Format", t: "select", opts: [["post", "Instagram post 4:5"], ["story", "Story / WhatsApp status 9:16"], ["square", "Square 1:1"], ["wide", "Link preview / Facebook 1.91:1"]], half: true },
      { k: "style", l: "Colour style", t: "select", opts: [["maroon", "Maroon"], ["plum", "Praia plum"], ["fire", "Fogo fire"], ["green", "Floresta green"], ["gold", "Sun gold"], ["cream", "Cream"]], half: true },
      { k: "image", l: "Card image (defaults to cover)", t: "image" }], card, () => { e.cardStyle = card.style; setDirty(); drawCard(); });
    const dl = async () => S.download(await EventCard.blob(e, DB.settings, card), `${e.slug || "event"}-${card.format}.png`);
    const share = async () => {
      const b = await EventCard.blob(e, DB.settings, card); const file = new File([b], `${e.slug || "event"}.png`, { type: "image/png" });
      const url = (window.SOLANA_CONFIG.SITE_URL || location.origin) + "/event.html?e=" + (e.slug || e.id);
      if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: e.title, text: `${e.title} — ${url}` }); } catch (_) {} }
      else { await navigator.clipboard.writeText(url); toast("Sharing not supported here — event link copied instead"); }
    };
    drawCard();
    el.append(h("div", { class: "split" },
      h("div", {}, h("div", { class: "card" }, h("h3", {}, "When & where"), basics), h("div", { class: "card", style: { marginTop: "14px" } }, h("h3", {}, "Details"), details), h("div", { class: "card", style: { marginTop: "14px" } }, h("h3", {}, "Creative content"), creative)),
      h("div", { class: "card sticky" }, h("h3", {}, "Shareable event card"), cardForm, h("div", { style: { margin: "14px 0" } }, cv),
        h("div", { class: "btns" }, h("button", { class: "btn pri", onclick: dl }, "⬇ Download PNG"), h("button", { class: "btn", onclick: share }, "Share…"),
          h("button", { class: "btn", onclick: async () => { await navigator.clipboard.writeText((window.SOLANA_CONFIG.SITE_URL || "") + "/event.html?e=" + (e.slug || e.id)); toast("Event link copied"); } }, "Copy event link"),
          h("a", { class: "btn", href: S.gcalLink(e), target: "_blank" }, "Google Calendar")))),
      saveBar(async () => {
        if (!e.slug) e.slug = slugify(e.title);
        if (DB.events.some((x) => x.id !== e.id && x.slug === e.slug)) e.slug += "-" + (e.startDate || "").replace(/-/g, "");
        if (e.endDate && e.startDate && e.endDate < e.startDate) e.endDate = e.startDate;
        try { const d = await Store.save("events", e); Object.assign(orig, d); setDirty(false); toast("Event saved ✓"); } catch (err) { fail(err); }
      }));
  }

  /* ----- products ----- */
  async function newProduct() {
    const t = (DB.settings.productTypes || [])[0] || { name: "Beer", subtypes: [] };
    const d = await Store.save("products", { name: "New product", type: t.name, subtype: t.subtypes[0] || "", status: "upcoming", tagline: "", description: "", notes: [], images: [], accent: "#6E1F33", sort: DB.products.length + 1, published: false });
    DB.products.push(d); location.hash = "#/products/" + d.id;
  }
  function typesModal() {
    const s = clone(DB.settings);
    modal("Product types & sub-types", buildForm([{ k: "productTypes", l: "Types", t: "list", open: false, itemName: "Type", newItem: { name: "New type", subtypes: [] }, itemLabel: (t) => `${t.name} (${(t.subtypes || []).length} sub-types)`, fields: [{ k: "name", l: "Type name" }, { k: "subtypes", l: "Sub-types", t: "tags", ph: "Lager, IPA, Tripel" }] }], s), {
      footer: (close) => [h("button", { class: "btn", onclick: close }, "Cancel"), h("button", { class: "btn pri", onclick: async () => { await Store.saveSettings(s); DB.settings = s; toast("Types saved ✓"); close(); route(); } }, "Save")] });
  }
  VIEWS.products = (el, id) => {
    if (id) return productEditor(el, id);
    let tab = "all";
    setTitle("Products", h("button", { class: "btn", onclick: typesModal }, "Types & sub-types"), h("button", { class: "btn pri", onclick: newProduct }, "+ New product"));
    const box = h("div");
    const render = () => {
      box.innerHTML = "";
      const list = DB.products.filter((p) => tab === "all" || p.status === tab).sort((a, b) => (a.sort || 0) - (b.sort || 0));
      const move = async (i, d) => { const a = list[i], b = list[i + d]; if (!b) return; const t = a.sort || i; a.sort = b.sort || i + d; b.sort = t; if (a.sort === b.sort) b.sort++; await Store.saveMany("products", [a, b]); render(); };
      box.append(h("div", { class: "tabs" }, [["all", "All"], ["current", "Current"], ["upcoming", "Upcoming"], ["limited", "Limited"], ["retired", "Retired"]].map(([k, l]) => h("button", { class: tab === k ? "on" : "", onclick: () => { tab = k; render(); } }, l))),
        list.length ? h("table", { class: "list" }, h("tr", {}, h("th", {}, "Order"), h("th", {}, ""), h("th", {}, "Product"), h("th", {}, "Type"), h("th", {}, "Status"), h("th", {}, "")),
          list.map((p, i) => h("tr", {}, h("td", {}, h("div", { class: "btns" }, h("button", { class: "btn sm ic", disabled: !i, onclick: () => move(i, -1) }, "↑"), h("button", { class: "btn sm ic", disabled: i === list.length - 1, onclick: () => move(i, 1) }, "↓"))),
            h("td", {}, h("img", { class: "thumb", src: S.src((p.images || [])[0], "sm"), style: { background: p.accent } })),
            h("td", {}, h("a", { href: "#/products/" + p.id }, h("b", {}, p.name)), h("div", { class: "muted", style: { fontSize: "12px" } }, p.tagline)),
            h("td", {}, p.type, p.subtype ? " › " + p.subtype : ""),
            h("td", {}, pill(p.status, { current: "ok", upcoming: "warn", limited: "m", retired: "off" }[p.status]), " ", p.published === false ? pill("Hidden", "off") : "", p.featured ? pill("★ Featured", "m") : ""),
            h("td", {}, h("div", { class: "btns" }, h("a", { class: "btn sm", href: "#/products/" + p.id }, "Edit"), h("button", { class: "btn sm bad", onclick: async () => { if (await confirmBox(`Delete “${p.name}”?`)) { await Store.remove("products", p.id); DB.products = DB.products.filter((x) => x.id !== p.id); render(); } } }, "Delete")))))) : h("div", { class: "empty" }, "Nothing here yet."));
    };
    render(); el.append(box);
  };
  function productEditor(el, id) {
    const orig = DB.products.find((p) => p.id === id); if (!orig) return el.append(h("p", {}, "Not found"));
    const p = clone(orig);
    setTitle("Product: " + p.name, h("a", { class: "btn", href: "#/products" }, "← All products"), h("button", { class: "btn", onclick: typesModal }, "Types & sub-types"));
    const pv = h("div");
    const renderPv = () => {
      pv.innerHTML = "";
      pv.append(h("div", { style: { background: p.accent || "#6E1F33", borderRadius: "14px 14px 0 0", padding: "20px 20px 0", textAlign: "center", position: "relative" } },
        p.meaning ? h("span", { style: { position: "absolute", left: "14px", top: "8px", font: "28px Yellowtail, cursive", color: "#fff" } }, p.meaning) : null,
        (p.images || [])[0] ? h("img", { src: S.src(p.images[0], "md"), style: { width: "70%", margin: "0 auto", borderRadius: "10px 10px 0 0" } }) : h("div", { style: { padding: "60px", color: "#fff", font: "40px Yellowtail, cursive" } }, "Coming soon")),
        h("div", { style: { background: "#fff", padding: "16px", borderRadius: "0 0 14px 14px", border: "1px solid var(--line)" } }, pill((p.subtype || p.type || "").toUpperCase(), "m"), h("h2", { style: { color: p.accent, margin: "8px 0 4px" } }, p.name), h("p", {}, p.tagline)));
    };
    const form = buildForm([{ k: "name", l: "Product name", half: true }, { k: "meaning", l: "Meaning / nickname (script)", half: true, ph: "e.g. Beach" },
      { k: "type", l: "Product type", t: "select", opts: () => (DB.settings.productTypes || []).map((t) => t.name), rerender: true, half: true },
      { k: "subtype", l: "Sub-type", t: "select", opts: (o) => [""].concat(((DB.settings.productTypes || []).find((t) => t.name === o.type) || { subtypes: [] }).subtypes), half: true },
      { k: "status", l: "Status", t: "select", opts: [["current", "Current line-up"], ["upcoming", "Upcoming / coming soon"], ["limited", "Limited edition"], ["retired", "Retired"]], rerender: true, half: true },
      { k: "launchDate", l: "Launch date", t: "date", half: true, show: (o) => o.status === "upcoming" },
      { k: "tagline", l: "Short tagline" }, { k: "description", l: "Description / story", t: "md", rows: 8 },
      { k: "notes", l: "Tasting notes / highlights", t: "tags", ph: "Light & golden, Ginseng, Gentle bitterness" }, { k: "pairing", l: "Pairs with", ph: "Picanha, grilled pineapple…" },
      { k: "volume", l: "Size", half: true, ph: "1L" }, { k: "abv", l: "ABV", half: true, ph: "5%" },
      { k: "images", l: "Pictures (first one is the main picture)", t: "images" }, { k: "accent", l: "Card colour", t: "color", half: true },
      { k: "featured", l: "Featured", t: "bool", half: true }, { k: "published", l: "Hidden from the public", t: "bool", invert: true, half: true }], p, () => { setDirty(); renderPv(); });
    renderPv();
    el.append(h("div", { class: "split" }, h("div", { class: "card" }, form), h("div", { class: "sticky" }, h("h3", {}, "Card preview"), pv)),
      saveBar(async () => { if (!p.slug) p.slug = slugify(p.name); try { const d = await Store.save("products", p); Object.assign(orig, d); setDirty(false); toast("Product saved ✓"); } catch (e) { fail(e); } }));
  }

  /* ----- messages ----- */
  VIEWS.messages = (el) => {
    let tab = "contact";
    setTitle("Messages", h("button", { class: "btn", onclick: () => {
      const rows = [["Date", "Type", "Name", "Email", "Phone", "Subject", "Message"]].concat(DB.messages.map((m) => [m.created_at, m.kind, m.name, m.email, m.phone, m.subject, m.message]));
      S.download(new Blob([rows.map((r) => r.map((c) => `"${String(c || "").replace(/"/g, '""')}"`).join(",")).join("\n")], { type: "text/csv" }), "solana-messages.csv");
    } }, "⬇ Export CSV"));
    const box = h("div");
    const render = () => {
      box.innerHTML = "";
      const list = DB.messages.filter((m) => (m.kind || "contact") === tab).sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""));
      box.append(h("div", { class: "tabs" }, h("button", { class: tab === "contact" ? "on" : "", onclick: () => { tab = "contact"; render(); } }, "Write-to-us messages"), h("button", { class: tab === "signup" ? "on" : "", onclick: () => { tab = "signup"; render(); } }, "Email sign-ups")),
        ...(list.length ? list : [null]).map((m) => !m ? h("div", { class: "empty" }, "Nothing here yet.") : h("div", { class: "card msg" + (m.read ? " read" : ""), style: { marginBottom: "10px" } },
          h("div", { class: "btns" }, h("b", {}, m.name || m.email), m.subject ? pill(m.subject, "m") : null, h("span", { class: "muted", style: { marginLeft: "auto", fontSize: "12px" } }, new Date(m.created_at).toLocaleString())),
          h("div", { class: "muted", style: { fontSize: "13px" } }, [m.email && h("a", { href: "mailto:" + m.email }, m.email), m.phone && " · " + m.phone]),
          m.message ? h("p", { style: { whiteSpace: "pre-wrap", margin: "10px 0" } }, m.message) : null,
          h("div", { class: "btns" }, m.email ? h("a", { class: "btn sm", href: `mailto:${m.email}?subject=${encodeURIComponent("Re: " + (m.subject || "Solana"))}` }, "Reply") : null,
            h("button", { class: "btn sm", onclick: async () => { m.read = !m.read; await Store.save("messages", m); render(); } }, m.read ? "Mark unread" : "Mark read"),
            h("button", { class: "btn sm bad", onclick: async () => { if (await confirmBox("Delete this message?")) { await Store.remove("messages", m.id); DB.messages = DB.messages.filter((x) => x.id !== m.id); render(); } } }, "Delete")))));
    };
    render(); el.append(box);
  };

  /* ----- settings ----- */
  VIEWS.settings = (el) => {
    const s = clone(DB.settings);
    setTitle("Site settings");
    const general = buildForm([{ k: "siteName", l: "Site name", half: true }, { k: "tagline", l: "Tagline", half: true }, { k: "seoDescription", l: "Description for Google & link previews", t: "textarea", rows: 2 }], s, () => setDirty());
    const contact = buildForm([{ k: "contact.email", l: "Email", t: "email", half: true }, { k: "contact.phone", l: "Phone", half: true }, { k: "contact.whatsapp", l: "WhatsApp number (with country code)", half: true, ph: "+91 98…" },
      { k: "contact.instagram", l: "Instagram link", t: "url", half: true }, { k: "contact.facebook", l: "Facebook link", t: "url", half: true }, { k: "contact.address", l: "Address / city", half: true }, { k: "contact.hours", l: "Hours / availability" }], s, () => setDirty());
    const footer = buildForm([{ k: "footer.blurb", l: "Footer text", t: "textarea", rows: 2 }, { k: "footer.legal", l: "Legal line" }, { k: "footer.warning", l: "Statutory warning", t: "textarea", rows: 2 }], s, () => setDirty());
    const age = buildForm([{ k: "ageGate.enabled", l: "Ask visitors to confirm their age", t: "bool" }, { k: "ageGate.minAge", l: "Minimum age", t: "number", half: true }, { k: "ageGate.title", l: "Heading", half: true }, { k: "ageGate.text", l: "Text" }, { k: "ageGate.yes", l: "Yes button", half: true }, { k: "ageGate.no", l: "No button", half: true }], s, () => setDirty());
    const imp = h("input", { type: "file", accept: "application/json", style: { display: "none" } });
    imp.addEventListener("change", async () => {
      try { const data = JSON.parse(await imp.files[0].text()); if (!(await confirmBox("Import this backup? It will replace the current content.", "Import"))) return; await Store.importAll(data); toast("Backup imported ✓"); await loadAll(); shell(); route(); } catch (e) { fail(e); }
    });
    el.append(h("div", { class: "grid2" },
      h("div", {}, h("div", { class: "card" }, h("h3", {}, "General"), general), h("div", { class: "card", style: { marginTop: "14px" } }, h("h3", {}, "Contact details"), contact)),
      h("div", {}, h("div", { class: "card" }, h("h3", {}, "Age check (21+)"), age), h("div", { class: "card", style: { marginTop: "14px" } }, h("h3", {}, "Footer"), footer),
        h("div", { class: "card", style: { marginTop: "14px" } }, h("h3", {}, "Backup"), h("p", { class: "muted" }, "Download everything (pages, events, products, settings) as one file, or restore from a backup. In preview mode, this is how you carry your work over to the live site."),
          h("div", { class: "btns" }, h("button", { class: "btn pri", onclick: async () => S.download(new Blob([JSON.stringify(await Store.exportAll(), null, 1)], { type: "application/json" }), `solana-backup-${S.today()}.json`) }, "⬇ Download backup"),
            h("button", { class: "btn", onclick: () => imp.click() }, "⬆ Restore backup"), imp,
            Store.mode === "local" ? h("button", { class: "btn bad", onclick: async () => { if (await confirmBox("Reset this browser's preview to the original starter content? Your preview edits will be lost.", "Reset")) { await Store.resetLocal(); location.reload(); } } }, "Reset preview") : null)))),
      saveBar(async () => { try { await Store.saveSettings(s); DB.settings = s; setDirty(false); toast("Settings saved ✓"); } catch (e) { fail(e); } }));
  };

  /* ---------- login + boot ---------- */
  function loginScreen() {
    const o = { email: "", password: "" };
    const err = h("p", { style: { color: "var(--bad)" } });
    $("#root").innerHTML = "";
    $("#root").append(h("div", { class: "login" }, h("div", { class: "card" }, h("img", { src: "../assets/img/brand/logo.png" }), h("h2", { style: { textAlign: "center" } }, "Admin sign in"),
      h("form", { onsubmit: async (e) => { e.preventDefault(); try { await Store.signIn(o.email, o.password); boot(); } catch (x) { err.textContent = x.message; } } },
        buildForm([{ k: "email", l: "Email", t: "email" }, { k: "password", l: "Password", t: "password" }], o), err,
        h("button", { class: "btn pri", style: { width: "100%", justifyContent: "center", marginTop: "10px" } }, "Sign in"),
        h("p", { style: { textAlign: "center", fontSize: "13px" } }, h("a", { href: "#", onclick: async (e) => { e.preventDefault(); if (!o.email) return (err.textContent = "Type your email first."); try { await Store.resetPassword(o.email); err.style.color = "var(--ok)"; err.textContent = "Check your inbox for a reset link."; } catch (x) { err.textContent = x.message; } } }, "Forgot password?"))))));
  }
  function newPasswordScreen() {
    const o = { password: "", again: "" };
    const err = h("p", { style: { color: "var(--bad)" } });
    $("#root").innerHTML = "";
    $("#root").append(h("div", { class: "login" }, h("div", { class: "card" }, h("img", { src: "../assets/img/brand/logo.png" }), h("h2", { style: { textAlign: "center" } }, "Choose a new password"),
      h("form", { onsubmit: async (e) => { e.preventDefault();
        if (o.password.length < 8) return (err.textContent = "Use at least 8 characters.");
        if (o.password !== o.again) return (err.textContent = "The two passwords don't match.");
        try { await Store.updatePassword(o.password); boot.pwDone = true; history.replaceState(null, "", location.pathname + "#/dashboard"); boot(); } catch (x) { err.textContent = x.message; } } },
        buildForm([{ k: "password", l: "New password", t: "password" }, { k: "again", l: "Type it again", t: "password" }], o), err,
        h("button", { class: "btn pri", style: { width: "100%", justifyContent: "center", marginTop: "10px" } }, "Save password")))));
  }
  async function boot() {
    try {
      const sess = await Store.session();
      if (!sess) return loginScreen();
      if (RECOVERY && Store.mode === "supabase" && !boot.pwDone) return newPasswordScreen();
      await loadAll();
      shell();
      addEventListener("hashchange", route);
      route();
    } catch (e) { fail(e); $("#root").innerHTML = `<div style="padding:40px"><h2>Couldn't start the admin</h2><p>${esc(e.message || e)}</p></div>`; }
  }
  boot();
})();
