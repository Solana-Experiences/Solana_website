/* Popup renderer — exported so the admin can preview designs live. */
window.renderPopup = function (p, opts = {}) {
  const { esc, src } = S;
  const pos = p.position || "center";
  const ip = p.image ? p.imagePosition || "top" : "none";
  const wrap = document.createElement("div");
  wrap.className = "pop-wrap " + pos;
  if (opts.inline) { wrap.style.position = "absolute"; }
  wrap.innerHTML = `<div class="pop w-${p.width || "md"} anim-${p.animation || "fade"} ${ip === "left" ? "img-left" : ip === "background" ? "img-bg" : ""}" role="dialog" aria-modal="true"
      style="--pbg:${esc(p.bgColor || "#fff")};--ptx:${esc(p.textColor || "#222")};--pacc:${esc(p.accentColor || "#6E1F33")};--prad:${parseInt(p.radius) || 0}px;${ip === "background" ? `background-image:url('${esc(src(p.image, "lg"))}')` : ""}">
      <button class="x" aria-label="Close">×</button>
      ${ip === "top" || ip === "left" ? `<img class="pop-img" src="${esc(src(p.image, "md"))}" alt="">` : ""}
      <div class="pop-body">${p.title ? `<h3>${esc(p.title)}</h3>` : ""}${p.body ? `<p>${esc(p.body)}</p>` : ""}
        ${p.collectEmail ? `<form><input type="email" name="email" placeholder="you@example.com" required><button class="btn pbtn">${esc(p.buttonText || "Sign up")}</button></form>` : p.buttonText ? `<a class="btn pbtn" href="${esc(p.buttonLink || "#")}">${esc(p.buttonText)}</a>` : ""}
        ${p.dismissText ? `<div><button class="dismiss">${esc(p.dismissText)}</button></div>` : ""}</div></div>`;
  const close = () => wrap.remove();
  wrap.querySelector(".x").onclick = close;
  wrap.querySelector(".dismiss")?.addEventListener("click", close);
  if (pos === "center") wrap.addEventListener("click", (e) => { if (e.target === wrap) close(); });
  const f = wrap.querySelector("form");
  if (f) f.addEventListener("submit", async (e) => {
    e.preventDefault(); if (opts.inline) return;
    try { await Store.submitMessage({ kind: "signup", email: f.email.value, subject: "Popup: " + (p.name || p.title), page: location.pathname }); f.outerHTML = `<p><strong>Obrigado!</strong> You're on the list.</p>`; setTimeout(close, 2200); }
    catch (_) { alert("Sorry, please try again."); }
  });
  return wrap;
};
function openPopup(p) { document.body.appendChild(window.renderPopup(p)); }
