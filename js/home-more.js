/* The lower half of the home page: the drawn path, the pile of stories, slide to book, the letter. Transform and opacity only; nothing runs while it is off screen. */
(() => {
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches, $$ = (q, r = document) => [...r.querySelectorAll(q)], io = "IntersectionObserver" in window;

  /* how it works: each stop lights up when it is reached, and the line runs on to the next */
  $$("[data-path]").forEach((ol) => {
    const li = [...ol.children]; if (calm || !io) { li.forEach((e) => e.classList.add("is-on")); return; }
    ol.classList.add("is-wait");
    const see = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.style.setProperty("--w", matchMedia("(min-width:900px)").matches ? li.indexOf(e.target) * 0.35 + "s" : "0s"); e.target.classList.add("is-on"); see.unobserve(e.target); } }), { rootMargin: "0px 0px -22% 0px", threshold: 0.15 });
    li.forEach((e) => see.observe(e));
    const live = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("is-live", e.isIntersecting)), { threshold: 0.1 }); li.forEach((e) => live.observe(e));
  });

  /* stories: the top card follows the finger, flies off and goes to the back of the pile */
  $$("[data-deck]").forEach((box) => {
    const pile = box.querySelector("[data-deck-pile]"), cards = [...pile.children], n = cards.length, num = box.querySelector("[data-deck-n]"); if (n < 2) return;
    let top = 0, down = null, busy = false;
    const lay = () => { cards.forEach((c, k) => { const p = (k - top + n) % n; c.style.setProperty("--p", Math.min(p, 3)); c.style.zIndex = n - p; c.inert = p !== 0; c.classList.toggle("is-far", p > 2); }); num.textContent = top + 1; };
    const next = (dir) => {
      if (busy) return; const c = cards[top], step = () => { top = (top + 1) % n; lay(); };
      if (calm) { c.style.translate = ""; step(); return; }
      busy = true; const from = c.style.translate || "0px 0px", r = parseFloat(from) / 22 || 0; c.style.translate = c.style.rotate = "";
      const out = c.animate([{ translate: from, rotate: r + "deg", opacity: 1 }, { translate: `${dir * 125}% 20px`, rotate: dir * 14 + "deg", opacity: 0 }], { duration: 340, easing: "cubic-bezier(.4,0,.7,.6)" });
      out.onfinish = () => { c.style.transition = "none"; step(); c.offsetWidth; c.style.transition = ""; busy = false; };
    };
    const back = () => {
      if (busy) return; top = (top - 1 + n) % n; const c = cards[top]; c.style.transition = "none"; lay(); c.offsetWidth; c.style.transition = "";
      if (!calm) { busy = true; c.animate([{ translate: "-120% 20px", rotate: "-13deg", opacity: 0 }, { translate: "0 0", rotate: "0deg", opacity: 1 }], { duration: 460, easing: "cubic-bezier(.2,.8,.3,1)" }).onfinish = () => { busy = false; }; }
    };
    $$("[data-deck-go]", box).forEach((b) => b.addEventListener("click", () => (+b.dataset.deckGo > 0 ? next(-1) : back())));
    pile.addEventListener("pointerdown", (e) => { if (e.button || busy) return; down = { id: e.pointerId, x: e.clientX, t: performance.now(), dx: 0 }; });
    addEventListener("pointermove", (e) => {
      if (!down || e.pointerId !== down.id) return; const dx = e.clientX - down.x; if (Math.abs(dx) < 6 && !down.dx) return;
      if (!down.dx) { try { pile.setPointerCapture(e.pointerId); } catch {} cards[top].style.transition = "none"; } down.dx = dx;
      cards[top].style.translate = dx + "px 0"; cards[top].style.rotate = dx / 22 + "deg";
    }, { passive: true });
    const up = (e) => {
      if (!down || e.pointerId !== down.id) return; const { dx, t } = down; down = null; if (!dx) return; const c = cards[top], fast = Math.abs(dx) / (performance.now() - t) > 0.45; c.style.transition = "";
      if (e.type === "pointerup" && (Math.abs(dx) > 80 || (fast && Math.abs(dx) > 24))) next(Math.sign(dx)); else { c.style.translate = "0px 0px"; c.style.rotate = "0deg"; }
    };
    addEventListener("pointerup", up); addEventListener("pointercancel", up);
    box.classList.add("is-deck"); lay();
  });

  /* slide to book: a tap works too */
  $$("[data-slide]").forEach((b) => {
    const knob = b.querySelector("i"); let s = null, block = false;
    const set = (x) => b.style.setProperty("--x", x.toFixed(1) + "px");
    b.addEventListener("pointerdown", (e) => { if (e.button) return; block = false; s = { id: e.pointerId, x: e.clientX, max: b.clientWidth - knob.offsetWidth - 12, dx: 0 }; });
    b.addEventListener("pointermove", (e) => { if (!s || e.pointerId !== s.id) return; const dx = Math.max(0, Math.min(s.max, e.clientX - s.x)); if (!s.dx && dx < 6) return; if (!s.dx) { try { b.setPointerCapture(e.pointerId); } catch {} b.classList.add("is-held"); } s.dx = dx; set(dx); });
    const end = (e) => { if (!s) return; const full = s.dx > s.max * 0.6, was = s.dx, max = s.max; s = null; b.classList.remove("is-held"); if (!was) return; block = true; setTimeout(() => { block = false; }, 60);
      if (full && e.type === "pointerup") { set(max); setTimeout(() => { block = false; b.click(); }, 180); setTimeout(() => set(0), 900); } else set(0); };
    b.addEventListener("pointerup", end); b.addEventListener("pointercancel", end);
    b.addEventListener("click", (e) => { if (block) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  });

  /* the letter writes itself, word by word */
  $$("[data-letter-text]").forEach((p) => { if (calm) return; const w = p.textContent.trim().split(/\s+/); p.replaceChildren(...w.flatMap((t, i) => { const s = document.createElement("span"); s.textContent = t; s.style.setProperty("--i", i); return [s, " "]; })); p.parentElement.classList.add("is-wait"); });
})();
