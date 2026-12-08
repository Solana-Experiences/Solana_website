/* SOLANA public site renderer: builds every page from content managed in /admin. */
(async function () {
  const { esc, md, img, src, url } = S;
  const body = document.body;
  const qs = new URLSearchParams(location.search);
  let slug = body.dataset.slug || qs.get("p") || "home";
  const isEventPage = body.dataset.slug === "event";

  let settings, pages, products, events, carousels, popups, media;
  try {
    [settings, pages, products, events, carousels, popups, media] = await Promise.all([
      Store.getSettings(), Store.list("pages"), Store.list("products"), Store.list("events"), Store.list("carousels"), Store.list("popups"), Store.list("media")
    ]);
  } catch (err) {
    console.error(err);
    document.getElementById("app").innerHTML = `<div class="wrap" style="padding:140px 20px;text-align:center"><h1>We'll be right back</h1><p>The site couldn't load its content. Please refresh in a moment.</p></div>`;
    return;
  }
  S.setMedia(media);
  S.applyTheme(settings);
  const live = (d) => d.published !== false;
  products = products.filter(live).sort((a, b) => (a.sort || 0) - (b.sort || 0));
  events = events.filter(live);

  /* ---------- header / footer ---------- */
  const navPages = pages.filter((p) => p.showInNav && live(p)).sort((a, b) => (a.navOrder || 0) - (b.navOrder || 0));
  const curSlug = isEventPage ? "events" : slug;
  function header() {
    const links = navPages.map((p) => `<a href="${S.pageLink(p.slug)}" class="${p.slug === curSlug ? "active" : ""}">${esc(p.navLabel || p.title)}</a>`).join("");
    return `<header class="site-header" id="hdr"><div class="wrap">
      <a class="brand" href="${S.pageLink("home")}"><img src="${esc(src(settings.logoLight || settings.logo, "sm"))}" alt="${esc(settings.siteName)}"></a>
      <button class="burger" aria-label="Menu" id="burger"><span></span><span></span><span></span></button>
      <nav class="nav" id="nav">${links}</nav></div></header>`;
  }
  const ART = (n) => S.ROOT + "assets/img/art/" + n + ".png";
  function parade(ground) {
    return `<div class="parade" style="--parade-ground:${ground || "var(--c-plum)"}" aria-hidden="true">
      <img class="sway" src="${ART("toucan")}" style="left:1%">
      <img class="bob" src="${ART("dancer-red")}" style="left:9%;animation-delay:.3s">
      <img class="bob hide-m" src="${ART("maracas-man")}" style="left:19%;animation-delay:1s">
      <img class="hide-m" src="${ART("coconut")}" style="left:27%;height:46px">
      <img class="fly hide-m" src="${ART("parrot")}" style="left:31%">
      <img class="fly" src="${ART("black-bird")}" style="left:66%;animation-delay:2s">
      <img class="sway hide-m" src="${ART("palm")}" style="left:58%;height:130px">
      <img class="hide-m" src="${ART("drum")}" style="left:70%;height:70px">
      <img class="bob" src="${ART("dancer-hat")}" style="left:76%;animation-delay:.6s">
      <img class="bob hide-m" src="${ART("drummer")}" style="left:83%;animation-delay:1.4s">
      <img class="bob" src="${ART("guitarist")}" style="right:1%;animation-delay:.9s"></div>`;
  }
  function footer() {
    const c = settings.contact || {}, f = settings.footer || {};
    const soc = [["Instagram", c.instagram], ["Facebook", c.facebook], ["WhatsApp", c.whatsapp && "https://wa.me/" + c.whatsapp.replace(/\D/g, "")]].filter((x) => x[1]);
    return `<footer class="site-footer">${parade("var(--c-primary)")}<div class="wrap">
      <div class="foot-grid">
        <div><img class="flogo" src="${esc(src(settings.logoLight || settings.logo, "sm"))}" alt=""><p>${esc(f.blurb || "")}</p><div class="foot-tag">${esc(settings.tagline || "")}</div></div>
        <div><h4>Explore</h4><ul>${navPages.map((p) => `<li><a href="${S.pageLink(p.slug)}">${esc(p.navLabel || p.title)}</a></li>`).join("")}</ul></div>
        <div><h4>Say olá</h4><ul>
          ${c.email ? `<li><a href="mailto:${esc(c.email)}">${esc(c.email)}</a></li>` : ""}
          ${c.phone ? `<li><a href="tel:${esc(c.phone)}">${esc(c.phone)}</a></li>` : ""}
          ${c.address ? `<li>${esc(c.address)}</li>` : ""}
          ${soc.map(([n, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${n}</a></li>`).join("")}
        </ul></div>
      </div>
      <div class="foot-legal"><span>${esc(f.warning || "")}</span><span>${esc(f.legal || "")}</span><span>© ${new Date().getFullYear()} ${esc(settings.siteName)}. All rights reserved.</span></div>
    </div></footer>`;
  }

  /* ---------- section renderers ---------- */
  const head = (d, left) => (d.eyebrow || d.title || d.subtitle) ? `<div class="sec-head${left ? " left" : ""} reveal">${d.eyebrow ? `<span class="eyebrow">${esc(d.eyebrow)}</span>` : ""}${d.title ? `<h2 class="sec-title">${esc(d.title)}</h2>` : ""}${d.subtitle ? `<p class="sec-sub">${esc(d.subtitle)}</p>` : ""}</div>` : "";
  const btn = (b, cls = "btn-dark") => b && b.label ? `<a class="btn ${cls}" href="${esc(b.href || "#")}">${esc(b.label)}</a>` : "";
  const wrapSec = (s, inner, extra = "") => `<section class="sec bg-${s.data.bg || "cream"} ${extra}" id="${esc(s.data.anchor || s.id)}">${inner}</section>`;

  const R = {
    hero(s) {
      const d = s.data;
      const bg = d.bgImage ? `<div class="bgimg" style="background-image:url('${esc(src(d.bgImage, "xl"))}');--ov:${d.overlay != null ? d.overlay : 0.72}"></div>` : "";
      return `<section class="hero h-${d.height || "lg"} ${d.align === "left" ? "align-left" : ""}" id="${esc(d.anchor || s.id)}">
        ${bg}${d.bgImage ? "" : `<div class="rays"></div><div class="sun"></div>`}
        <div class="wrap hero-inner">
          ${d.eyebrow ? `<span class="eyebrow">${esc(d.eyebrow)}</span>` : ""}
          ${d.script ? `<span class="script">${esc(d.script)}</span>` : ""}
          ${d.title ? `<h1>${esc(d.title)}</h1>` : ""}
          ${d.subtitle ? `<p>${esc(d.subtitle)}</p>` : ""}
          ${(d.buttons || []).length ? `<div class="btn-row">${d.buttons.map((b) => btn(b, b.style === "ghost" ? "btn-ghost" : "btn-primary")).join("")}</div>` : ""}
        </div>${d.showArt !== false ? parade() : ""}</section>`;
    },
    marquee(s) {
      const t = esc(s.data.text || "");
      return `<div class="marquee bg-${s.data.bg || "gold"}"><div class="track"><span>${t.repeat(3)}</span><span>${t.repeat(3)}</span></div></div>`;
    },
    text(s) {
      const d = s.data;
      const has = !!d.image;
      return wrapSec(s, `<div class="wrap"><div class="split ${has ? "" : "no-img"} ${d.imageSide === "left" ? "img-left" : ""} size-${d.imageSize || "md"}">
        <div class="split-body reveal">${d.eyebrow ? `<span class="eyebrow">${esc(d.eyebrow)}</span>` : ""}${d.title ? `<h2>${esc(d.title)}</h2>` : ""}${md(d.body)}${btn(d.button, /maroon|plum|green|fire/.test(d.bg) ? "btn-primary" : "btn-dark")}</div>
        ${has ? `<div class="split-media reveal">${img(d.image, { size: d.imageSize === "lg" ? "lg" : "md", alt: d.imageAlt || d.title })}</div>` : ""}
      </div></div>`);
    },
    image(s) {
      const d = s.data;
      return wrapSec(s, `<div class="${d.size === "full" ? "" : "wrap"} img-sec"><figure class="s-${d.size || "lg"} reveal">${img(d.image, { size: d.size === "sm" ? "md" : d.size === "full" ? "xl" : "lg", sizes: d.size === "full" ? "100vw" : "(max-width:1200px) 100vw, 1200px", alt: d.alt || d.caption })}${d.caption ? `<figcaption>${esc(d.caption)}</figcaption>` : ""}</figure></div>`, d.size === "full" ? "tight" : "");
    },
    products(s) {
      const d = s.data;
      let list = products.filter((p) => d.filter === "all" || !d.filter ? p.status !== "retired" : d.filter === "featured" ? p.featured : p.status === d.filter);
      if (d.type) list = list.filter((p) => p.type === d.type);
      if (d.subtype) list = list.filter((p) => p.subtype === d.subtype);
      list = list.slice(0, d.limit || 12);
      if (!list.length && d.hideIfEmpty !== false) return "";
      const detailed = d.layout === "detailed";
      const cards = list.map((p) => {
        const up = p.status === "upcoming";
        const im = (p.images || [])[0];
        const desc = detailed ? md(p.description) : `<p>${esc(p.tagline || "")}</p>`;
        return `<article class="prod ${up ? "upcoming" : ""} reveal" style="--acc:${esc(p.accent || "var(--c-primary)")}" id="${esc(p.slug || p.id)}">
          <div class="prod-media">${p.meaning ? `<span class="meaning">${esc(p.meaning)}</span>` : ""}${im ? img(im, { size: "md", alt: p.name, sizes: "(max-width:800px) 80vw, 400px" }) : `<span class="soon">${up ? "Coming soon" : esc(p.name)}</span>`}</div>
          <div class="prod-body"><div class="chips">${p.type ? `<span class="chip solid">${esc(p.subtype || p.type)}</span>` : ""}${p.volume ? `<span class="chip">${esc(p.volume)}</span>` : ""}${p.abv ? `<span class="chip">${esc(p.abv)} ABV</span>` : ""}${up && p.launchDate ? `<span class="chip">Launching ${esc(S.fmtDate(p.launchDate, true))}</span>` : ""}</div>
            <h3>${esc(p.name)}</h3>${detailed && p.tagline ? `<p><em>${esc(p.tagline)}</em></p>` : ""}${desc}
            ${detailed && (p.notes || []).length ? `<div class="chips">${p.notes.map((n) => `<span class="chip">${esc(n)}</span>`).join("")}</div>` : ""}
            ${detailed && p.pairing ? `<p><strong>Pairs with:</strong> ${esc(p.pairing)}</p>` : ""}
            ${!detailed ? `<button class="prod-more" data-prod="${esc(p.id)}">${up ? "Tell me more" : "Read the story"}</button>` : ""}
          </div></article>`;
      }).join("");
      return wrapSec(s, `<div class="wrap">${head(d)}${list.length ? `<div class="prod-grid ${detailed ? "prod-detailed" : ""}">${cards}</div>` : `<p class="empty">New products coming soon.</p>`}</div>`);
    },
    events(s) {
      const d = s.data;
      let list = d.filter === "past" ? S.sortEvents(events.filter((e) => !S.isUpcoming(e)), -1) : d.filter === "all" ? S.sortEvents(events) : S.sortEvents(events.filter(S.isUpcoming));
      if (d.tag) list = list.filter((e) => (e.tags || []).includes(d.tag));
      list = list.slice(0, d.limit || 6);
      if (!list.length && d.filter === "past") return "";
      const items = list.map((e) => {
        const dt = e.startDate ? S.parseD(e.startDate) : null;
        const past = !S.isUpcoming(e);
        return `<a class="ev ${past ? "past" : ""} reveal" href="${S.eventLink(e)}">
          <div class="ev-date">${dt ? `<span class="m">${S.MONTHS[dt.getMonth()]}</span><span class="d">${dt.getDate()}</span><span class="w">${S.DAYS[dt.getDay()]}</span>` : `<span class="m">TBA</span>`}</div>
          <div class="ev-img" style="background-image:url('${esc(src(e.cover, "md"))}')"></div>
          <div class="ev-info"><h3>${esc(e.title)}</h3>${e.subtitle ? `<p style="margin:0 0 8px">${esc(e.subtitle)}</p>` : ""}
            <div class="ev-meta"><span>📅 ${esc(S.evDateText(e))}</span>${e.startTime ? `<span>🕖 ${esc(S.evTimeText(e))}</span>` : ""}${e.location ? `<span>📍 ${esc(e.location)}</span>` : ""}${e.price ? `<span>🎟️ ${esc(e.price)}</span>` : ""}</div></div>
          <div class="ev-cta"><span class="btn btn-sm ${past ? "btn-ghost" : "btn-dark"}">${past ? "Look back" : "Details"}</span></div></a>`;
      }).join("");
      const all = d.showAllLink && slug !== "events" ? `<div class="ev-all"><a class="btn ${/maroon|plum|green|fire/.test(d.bg) ? "btn-primary" : "btn-dark"}" href="${S.pageLink("events")}">All events</a></div>` : "";
      return wrapSec(s, `<div class="wrap">${head(d)}${list.length ? `<div class="ev-list">${items}</div>` : `<p class="empty">New gatherings are being planned — check back soon, or write to us to hear first.</p>`}${all}</div>`);
    },
    pillars(s) {
      const d = s.data;
      const items = (d.items || []).map((it) => `<div class="pillar reveal">${it.image ? img(it.image, { size: "md", sizes: "300px", alt: it.title }) : it.icon ? `<div class="ic">${esc(it.icon)}</div>` : ""}<div class="pb"><h3>${esc(it.title)}</h3><p>${esc(it.text)}</p>${it.link ? `<a href="${esc(it.link)}">Learn more →</a>` : ""}</div></div>`).join("");
      return wrapSec(s, `<div class="wrap">${head(d)}<div class="pillars">${items}</div>${d.button && d.button.label ? `<div class="pillars-foot">${btn(d.button)}</div>` : ""}</div>`);
    },
    carousel(s) {
      const d = s.data;
      const c = carousels.find((x) => x.id === d.carouselId);
      if (!c || !(c.slides || []).length) return "";
      const slides = c.slides.map((sl) => `<div class="car-slide">${sl.link ? `<a href="${esc(sl.link)}">` : ""}${img(sl.image, { size: "xl", sizes: "(max-width:1200px) 100vw, 1200px", alt: sl.title, eager: true })}${sl.title || sl.caption ? `<div class="car-cap">${sl.title ? `<h3>${esc(sl.title)}</h3>` : ""}${sl.caption ? `<p>${esc(sl.caption)}</p>` : ""}</div>` : ""}${sl.link ? "</a>" : ""}</div>`).join("");
      return wrapSec(s, `<div class="${d.fullWidth ? "" : "wrap"}">${head(d)}<div class="car reveal" data-car="${esc(c.id)}" data-auto="${c.autoplay ? c.interval || 5 : 0}" style="--aspect:${esc(c.aspect || "16/9")}">
        <div class="car-track">${slides}</div>
        ${c.showArrows !== false && c.slides.length > 1 ? `<button class="car-btn prev" aria-label="Previous">‹</button><button class="car-btn next" aria-label="Next">›</button>` : ""}
        ${c.showDots !== false && c.slides.length > 1 ? `<div class="car-dots">${c.slides.map((_, i) => `<button aria-label="Slide ${i + 1}"></button>`).join("")}</div>` : ""}
      </div></div>`);
    },
    gallery(s) {
      const d = s.data;
      return wrapSec(s, `<div class="wrap">${head(d)}<div class="gal" style="--cols:${d.columns || 4}">${(d.images || []).map((i) => `<span class="reveal">${img(i, { size: "md", sizes: "(max-width:700px) 50vw, 300px" }).replace("<img", `<img data-full="${esc(src(i, "xl"))}"`)}</span>`).join("")}</div></div>`);
    },
    cta(s) {
      const d = s.data;
      const light = /gold|cream|white/.test(d.bg);
      return wrapSec(s, `<div class="wrap reveal"><h2>${esc(d.title)}</h2>${d.text ? `<p>${esc(d.text)}</p>` : ""}${btn(d.button, light ? "btn-dark" : "btn-primary")}</div>`, "cta wave");
    },
    contact(s) {
      const d = s.data, c = settings.contact || {};
      const subjects = (d.subjects || ["General"]).map((x) => `<option>${esc(x)}</option>`).join("");
      const info = d.showInfo !== false ? `<aside class="info-card reveal"><h3>Find us</h3><ul>
          ${c.email ? `<li>✉️ <a href="mailto:${esc(c.email)}">${esc(c.email)}</a></li>` : ""}
          ${c.phone ? `<li>📞 <a href="tel:${esc(c.phone)}">${esc(c.phone)}</a></li>` : ""}
          ${c.whatsapp ? `<li>💬 <a href="https://wa.me/${esc(c.whatsapp.replace(/\D/g, ""))}" target="_blank" rel="noopener">WhatsApp us</a></li>` : ""}
          ${c.instagram ? `<li>📸 <a href="${esc(c.instagram)}" target="_blank" rel="noopener">Instagram</a></li>` : ""}
          ${c.address ? `<li>📍 ${esc(c.address)}</li>` : ""}${c.hours ? `<li>🕖 ${esc(c.hours)}</li>` : ""}</ul>
          <img class="deco" src="${ART("toucan")}" alt=""></aside>` : "";
      return wrapSec(s, `<div class="wrap">${head(d, true)}<div class="contact-grid">
        <form class="form reveal" id="contact-form">
          <div class="row"><label>Your name<input name="name" required autocomplete="name"></label><label>Email<input name="email" type="email" required autocomplete="email"></label></div>
          <div class="row"><label>Phone (optional)<input name="phone" type="tel" autocomplete="tel"></label><label>What's it about?<select name="subject">${subjects}</select></label></div>
          <label>Message<textarea name="message" required></textarea></label>
          <input name="website" class="sr" tabindex="-1" autocomplete="off">
          <button class="btn btn-dark" type="submit">Send message</button>
        </form>${info}</div>
        ${d.showMap && c.address ? `<iframe class="map" loading="lazy" src="${S.mapsEmbed({ location: c.address })}"></iframe>` : ""}</div>`);
    },
    html(s) { return wrapSec(s, `<div class="wrap html-sec">${head(s.data)}${s.data.html || ""}</div>`); },
    spacer(s) { return `<div style="height:${parseInt(s.data.height) || 60}px" class="bg-${s.data.bg || "cream"}"></div>`; }
  };

  /* ---------- event detail page ---------- */
  function eventPage() {
    const key = qs.get("e");
    const e = events.find((x) => x.slug === key || x.id === key);
    if (!e) return `<section class="hero h-sm"><div class="wrap hero-inner"><span class="script">Oops</span><h1>We couldn't find that event.</h1><div class="btn-row"><a class="btn btn-primary" href="${S.pageLink("events")}">See all events</a></div></div></section>`;
    document.title = `${e.title} · ${settings.siteName}`;
    const vid = S.videoEmbed(e.videoUrl);
    const upcoming = S.isUpcoming(e);
    return `<section class="evd-hero" style="background-image:url('${esc(src(e.cover, "xl"))}')"><div class="wrap">
        ${e.subtitle ? `<div class="sub">${esc(e.subtitle)}</div>` : ""}<h1>${esc(e.title)}</h1>
        <div class="ev-meta" style="opacity:1;font-size:18px"><span>📅 ${esc(S.evDateText(e))}</span>${e.startTime ? `<span>🕖 ${esc(S.evTimeText(e))}</span>` : ""}${e.location ? `<span>📍 ${esc(e.location)}</span>` : ""}</div>
      </div></section>
      <section class="sec bg-cream"><div class="wrap evd-grid">
        <div>
          ${(e.tags || []).length ? `<div class="chips">${e.tags.map((t) => `<span class="chip solid" style="--acc:var(--c-accent)">${esc(t)}</span>`).join("")}</div>` : ""}
          <div class="split-body">${md(e.description)}</div>
          ${(e.lineup || []).length ? `<h3 style="font-size:32px;margin-top:30px">The evening</h3><ul class="lineup">${e.lineup.map((l) => `<li><b>${esc(S.t12(l.time) || l.time)}</b>${esc(l.item)}</li>`).join("")}</ul>` : ""}
          ${vid ? `<iframe class="video" src="${esc(vid)}" allowfullscreen loading="lazy"></iframe>` : ""}
          ${(e.gallery || []).length ? `<div class="gal" style="--cols:3;margin-top:26px">${e.gallery.map((i) => img(i, { size: "md", sizes: "33vw" }).replace("<img", `<img data-full="${esc(src(i, "xl"))}"`)).join("")}</div>` : ""}
          ${e.showMap !== false && e.location ? `<iframe class="map" loading="lazy" src="${esc(S.mapsEmbed(e))}"></iframe>` : ""}
        </div>
        <aside class="evd-card">
          <dl><div><dt>When</dt><dd>${esc(S.evDateText(e))}${e.startTime ? `<br>${esc(S.evTimeText(e))}` : ""}</dd></div>
          ${e.location ? `<div><dt>Where</dt><dd>${esc(e.location)}</dd></div>` : ""}
          ${e.price ? `<div><dt>Entry</dt><dd>${esc(e.price)}</dd></div>` : ""}
          ${e.dressCode ? `<div><dt>Dress code</dt><dd>${esc(e.dressCode)}</dd></div>` : ""}</dl>
          ${upcoming && e.ticketUrl ? `<a class="btn btn-dark" href="${esc(e.ticketUrl)}" target="_blank" rel="noopener">${esc(e.ticketLabel || "Get tickets")}</a>` : ""}
          ${e.location ? `<a class="btn btn-ghost" href="${esc(S.mapsLink(e))}" target="_blank" rel="noopener">Open in Google Maps</a>` : ""}
          ${upcoming ? `<a class="btn btn-ghost" href="${esc(S.gcalLink(e))}" target="_blank" rel="noopener">Add to Google Calendar</a><button class="btn btn-ghost" id="ics">Download .ics</button>` : ""}
          <dt style="margin-top:14px">Share</dt>
          <div class="share-row">
            <button class="btn btn-sm btn-primary" id="share">Share</button>
            <a class="btn btn-sm btn-ghost" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(e.title + " — " + location.href)}">WhatsApp</a>
            <button class="btn btn-sm btn-ghost" id="copy">Copy link</button>
            <button class="btn btn-sm btn-ghost" id="card">Event card</button>
          </div>
        </aside>
      </div></section>`;
  }

  /* ---------- render ---------- */
  let main = "";
  if (isEventPage) main = eventPage();
  else {
    const page = pages.find((p) => p.slug === slug && live(p)) || (slug !== "home" ? null : pages[0]);
    if (!page) main = `<section class="hero h-sm"><div class="wrap hero-inner"><span class="script">Ops!</span><h1>This page has wandered off to the beach.</h1><div class="btn-row"><a class="btn btn-primary" href="${S.pageLink("home")}">Back home</a></div></div></section>`;
    else {
      if (page.slug !== "home") document.title = `${page.title} · ${settings.siteName}`;
      if (page.seoDescription) document.querySelector('meta[name="description"]')?.setAttribute("content", page.seoDescription);
      main = (page.sections || []).filter((s) => !s.hidden && R[s.type]).map((s) => { try { return R[s.type](s); } catch (err) { console.error(s, err); return ""; } }).join("");
    }
  }
  document.getElementById("app").innerHTML = header() + `<main id="main">${main}</main>` + footer();
  if (Store.mode === "local") body.insertAdjacentHTML("beforeend", `<a class="preview-flag" href="admin/">Preview mode · open admin</a>`);
  const fav = document.querySelector('link[rel="icon"]'); if (fav && settings.favicon) fav.href = src(settings.favicon, "sm");

  /* ---------- behaviours ---------- */
  const hdr = document.getElementById("hdr");
  const onScroll = () => hdr.classList.toggle("solid", scrollY > 40 || !document.querySelector("#main > .hero, #main > .evd-hero"));
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
  const burger = document.getElementById("burger"), nav = document.getElementById("nav");
  burger.onclick = () => { nav.classList.toggle("open"); burger.classList.toggle("open"); };

  const io = new IntersectionObserver((es) => es.forEach((x) => { if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); } }), { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

  document.querySelectorAll(".car").forEach((car) => {
    const track = car.querySelector(".car-track"), n = track.children.length, dots = [...car.querySelectorAll(".car-dots button")];
    let i = 0, timer;
    const go = (k) => { i = (k + n) % n; track.style.transform = `translateX(-${i * 100}%)`; dots.forEach((d, j) => d.classList.toggle("on", j === i)); };
    const auto = parseFloat(car.dataset.auto);
    const restart = () => { clearInterval(timer); if (auto) timer = setInterval(() => go(i + 1), auto * 1000); };
    car.querySelector(".prev")?.addEventListener("click", () => { go(i - 1); restart(); });
    car.querySelector(".next")?.addEventListener("click", () => { go(i + 1); restart(); });
    dots.forEach((d, j) => d.addEventListener("click", () => { go(j); restart(); }));
    let x0 = null; car.addEventListener("touchstart", (e) => (x0 = e.touches[0].clientX), { passive: true });
    car.addEventListener("touchend", (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) { go(i + (dx < 0 ? 1 : -1)); restart(); } x0 = null; });
    go(0); restart();
  });

  document.addEventListener("click", (e) => {
    const g = e.target.closest("img[data-full]");
    if (g) { const lb = document.createElement("div"); lb.className = "lightbox"; lb.innerHTML = `<img src="${g.dataset.full}" alt="">`; lb.onclick = () => lb.remove(); document.body.appendChild(lb); }
    const pm = e.target.closest(".prod-more");
    if (pm) {
      const p = products.find((x) => x.id === pm.dataset.prod);
      const body = pm.parentElement;
      if (pm.dataset.open) { body.querySelector(".more")?.remove(); pm.textContent = "Read the story"; delete pm.dataset.open; }
      else { pm.insertAdjacentHTML("beforebegin", `<div class="more">${md(p.description)}${(p.notes || []).length ? `<div class="chips">${p.notes.map((n) => `<span class="chip">${esc(n)}</span>`).join("")}</div>` : ""}</div>`); pm.textContent = "Show less"; pm.dataset.open = 1; }
    }
  });

  const cf = document.getElementById("contact-form");
  if (cf) cf.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const fd = Object.fromEntries(new FormData(cf));
    if (fd.website) return; // spam trap
    delete fd.website;
    const b = cf.querySelector("button"); b.disabled = true; b.textContent = "Sending…";
    try { await Store.submitMessage(Object.assign({ kind: "contact", page: slug }, fd)); cf.innerHTML = `<div class="ok"><strong>Obrigado!</strong> Your message is on its way. We'll write back soon.</div>`; }
    catch (err) { console.error(err); b.disabled = false; b.textContent = "Send message"; alert("Sorry — that didn't send. Please email us instead."); }
  });

  if (isEventPage) {
    const e = events.find((x) => x.slug === qs.get("e") || x.id === qs.get("e"));
    if (e) {
      document.getElementById("ics")?.addEventListener("click", () => S.download(S.icsFile(e), (e.slug || "event") + ".ics"));
      document.getElementById("copy").onclick = async (ev) => { await navigator.clipboard.writeText(location.href); ev.target.textContent = "Copied!"; };
      document.getElementById("card").onclick = async () => S.download(await EventCard.blob(e, settings, { format: "post" }), (e.slug || "event") + "-card.png");
      document.getElementById("share").onclick = async () => {
        const data = { title: e.title, text: `${e.title} · ${S.evDateText(e)} · ${e.location || ""}`, url: location.href };
        try {
          const b = await EventCard.blob(e, settings, { format: "post" });
          const file = new File([b], (e.slug || "event") + ".png", { type: "image/png" });
          if (navigator.canShare && navigator.canShare({ files: [file] })) return await navigator.share(Object.assign({ files: [file] }, data));
          if (navigator.share) return await navigator.share(data);
        } catch (_) { return; }
        await navigator.clipboard.writeText(location.href); alert("Link copied — paste it anywhere to share.");
      };
    }
  }

  /* ---------- live preview from the admin (theme + popups) ---------- */
  if (qs.has("preview")) {
    addEventListener("message", (ev) => {
      if (ev.origin !== location.origin || !ev.data) return;
      if (ev.data.type === "solana-theme") S.applyTheme(ev.data.settings);
      if (ev.data.type === "solana-popup") { document.querySelectorAll(".pop-wrap").forEach((x) => x.remove()); if (ev.data.popup) { S.setMedia(ev.data.media || media); openPopup(ev.data.popup); } }
    });
    parent.postMessage({ type: "solana-ready" }, location.origin);
    document.querySelector(".preview-flag")?.remove();
    return;
  }

  /* ---------- age gate & popups ---------- */
  const ag = settings.ageGate || {};
  const showPopups = () => runPopups(popups.filter((p) => p.enabled));
  if (ag.enabled && localStorage.getItem("solana-age") !== "ok" && !qs.has("noage")) {
    const g = document.createElement("div"); g.className = "agegate";
    g.innerHTML = `<div class="box"><img src="${esc(src(settings.logoLight || settings.logo, "sm"))}" alt=""><h2>${esc(ag.title)}</h2><p>${esc(ag.text)}</p>
      <div class="btn-row"><button class="btn btn-primary" data-y>${esc(ag.yes || "Yes")}</button><button class="btn btn-ghost" data-n>${esc(ag.no || "No")}</button></div><div class="no-msg" hidden>Come back when you're ${esc(ag.minAge || 21)} — we'll save you a seat.</div></div>`;
    document.body.appendChild(g); document.body.style.overflow = "hidden";
    g.querySelector("[data-y]").onclick = () => { localStorage.setItem("solana-age", "ok"); g.remove(); document.body.style.overflow = ""; showPopups(); };
    g.querySelector("[data-n]").onclick = () => (g.querySelector(".no-msg").hidden = false);
  } else showPopups();

  function runPopups(list) {
    const now = S.today();
    list.forEach((p) => {
      if (p.startDate && now < p.startDate) return;
      if (p.endDate && now > p.endDate) return;
      if (p.pages && p.pages !== "all") { const allowed = String(p.pages).split(",").map((x) => x.trim()); if (!allowed.includes(isEventPage ? "event" : slug)) return; }
      const key = "solana-pop-" + p.id + "-" + (p.updated_at || "");
      if (p.frequency === "session" && sessionStorage.getItem(key)) return;
      if (p.frequency === "once" && localStorage.getItem(key)) return;
      if (p.frequency === "days") { const t = +localStorage.getItem(key); if (t && Date.now() - t < (p.days || 7) * 864e5) return; }
      const show = () => { openPopup(p); sessionStorage.setItem(key, 1); localStorage.setItem(key, Date.now()); };
      if (p.trigger === "scroll") { const h = () => { if ((scrollY + innerHeight) / document.body.scrollHeight * 100 >= (p.scroll || 50)) { removeEventListener("scroll", h); show(); } }; addEventListener("scroll", h, { passive: true }); }
      else if (p.trigger === "exit") { const h = (e) => { if (e.clientY < 10) { document.removeEventListener("mouseout", h); show(); } }; document.addEventListener("mouseout", h); setTimeout(() => { if (matchMedia("(pointer:coarse)").matches) { document.removeEventListener("mouseout", h); show(); } }, 25000); }
      else setTimeout(show, (p.trigger === "load" ? 0.3 : p.delay || 5) * 1000);
    });
  }
})();

