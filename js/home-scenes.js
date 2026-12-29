/* Home page scenes: small jobs only. Things come alive when they are seen and rest when they are not. */
(() => {
  const $$ = (q, r = document) => [...r.querySelectorAll(q)], calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  document.body.classList.add("xs");
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) e.target.classList.add("is-seen"); e.target.classList.toggle("is-live", e.isIntersecting); }), { threshold: 0.22 });
  $$("[data-seen]").forEach((e) => io.observe(e));

  // the arched windows
  $$("[data-arc]").forEach((box) => {
    const row = box.querySelector("[data-arc-row]"), items = $$("li", row), info = $$(".arc__info article", box); let now = 0, wait = 0;
    const slides = () => row.scrollWidth > row.clientWidth + 4;
    const show = (i, move) => {
      now = i; items.forEach((li, k) => { li.classList.toggle("is-on", k === i); li.firstElementChild.setAttribute("aria-pressed", k === i); });
      info.forEach((a, k) => { a.classList.toggle("is-on", k === i); a.inert = k !== i; });
      if (move && slides()) { const li = items[i]; row.scrollTo({ left: li.offsetLeft - (row.clientWidth - li.offsetWidth) / 2, behavior: calm ? "auto" : "smooth" }); }
    };
    items.forEach((li, i) => {
      li.addEventListener("click", () => { clearTimeout(wait); show(i, true); });
      li.addEventListener("pointerenter", (e) => { if (e.pointerType !== "mouse" || slides()) return; clearTimeout(wait); wait = setTimeout(() => i !== now && show(i), 260); });
      li.addEventListener("pointerleave", () => clearTimeout(wait));
    });
    // on a phone, the window that stops in the middle is the chosen one
    let t = 0; row.addEventListener("scroll", () => { clearTimeout(t); t = setTimeout(() => { if (!slides()) return; const m = row.scrollLeft + row.clientWidth / 2; let b = 0, d = 1e9; items.forEach((li, i) => { const x = Math.abs(li.offsetLeft + li.offsetWidth / 2 - m); if (x < d) { d = x; b = i; } }); if (b !== now) show(b); }, 90); }, { passive: true });
    show(0);
  });
})();
