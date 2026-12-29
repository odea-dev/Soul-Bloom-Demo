/* Demo copy of the home page: there is no server behind it, so this file answers in its place and shows a small window for pages that are not here yet. */
(() => {
  /* ---- the booking window, event sign-up and letter form ---- */
  const real = window.fetch.bind(window), two = (n) => String(n).padStart(2, "0"), iso = (d) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
  const answer = (o) => new Promise((ok) => setTimeout(() => ok(new Response(JSON.stringify(o), { headers: { "Content-Type": "application/json" } })), 350));
  window.fetch = (u, o) => {
    const s = String(u && u.url || u); if (!s.includes("/api/")) return real(u, o);
    if (s.includes("/booking/days/")) return answer({ ok: true, days: Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i + 1); return { date: iso(d), count: d.getDay() ? 6 : 0 }; }) });
    if (s.includes("/booking/slots/")) { const day = new URLSearchParams(s.split("?")[1]).get("date"); return answer({ ok: true, slots: [[9, "Morning"], [11, "Morning"], [14, "Afternoon"], [16, "Afternoon"], [18, "Evening"], [19, "Evening"]].map(([h, period]) => ({ value: `${day}T${two(h)}:00`, label: `${h % 12 || 12}:00 ${h < 12 ? "AM" : "PM"}`, period })) }); }
    if (s.includes("/subscribe/")) return answer({ ok: true, message: "Thank you! This is a demo, so your email was not saved." });
    return answer({ ok: false, error: "This is a demo, so nothing was sent. It will work on the live website." });
  };

  /* ---- "this page is under development" ---- */
  let box, last;
  const make = () => {
    box = document.createElement("div"); box.className = "soon"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-labelledby", "soon-h");
    box.innerHTML = '<div class="soon__card"><button class="soon__x" type="button" aria-label="Close">×</button><img src="img/garden/phlox.webp" alt="" width="330" height="330"><h2 id="soon-h">Still growing</h2><p data-soon></p><button class="soon__ok" type="button">Okay</button></div>';
    document.body.append(box); box.addEventListener("click", (e) => { if (e.target === box || e.target.closest("button")) hide(); });
  };
  const hide = () => { box.classList.remove("is-open"); if (last && last.focus) last.focus({ preventScroll: true }); };
  const show = (name, from) => {
    if (!box) make(); last = from; const p = box.querySelector("[data-soon]"); p.textContent = "";
    if (name) { const b = document.createElement("b"); b.textContent = name; p.append(b, " is under development. It will be ready soon."); } else p.textContent = "This page is under development. It will be ready soon.";
    void box.offsetWidth; box.classList.add("is-open"); box.querySelector(".soon__ok").focus({ preventScroll: true });
  };
  document.addEventListener("keydown", (e) => { if (!box || !box.classList.contains("is-open")) return; if (e.key === "Escape") { e.stopImmediatePropagation(); hide(); } if (e.key === "Tab") { e.preventDefault(); const b = [...box.querySelectorAll("button")]; b[document.activeElement === b[1] ? 0 : 1].focus(); } }, true);
  const click = (e) => {
    const a = e.target.closest && e.target.closest("a[href]"); if (!a) return; const h = a.getAttribute("href");
    if (h === "#top") { e.preventDefault(); e.stopImmediatePropagation(); scrollTo({ top: 0, behavior: "smooth" }); return; }
    if (h.startsWith("#") && h !== "#soon" && h.length > 1) return;
    e.preventDefault(); e.stopImmediatePropagation(); const t = (a.innerText || "").trim().split("\n")[0].trim(); show(a.closest("header,footer") && /^[A-Za-z &-]{3,26}$/.test(t) ? t : "", a);
  };
  addEventListener("click", click, true); addEventListener("auxclick", click, true);
})();
