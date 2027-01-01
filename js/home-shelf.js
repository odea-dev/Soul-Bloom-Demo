/* The shelf: slide it, tap an object or use the arrows. How far it has slid (0 to 1) also says which object is chosen and where the light rests. */
(() => {
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  document.querySelectorAll("[data-shelf]").forEach((box) => {
    const row = box.querySelector("[data-shelf-row]"), sun = box.querySelector("[data-shelf-sun]"), items = [...box.querySelectorAll("li")], info = [...box.querySelectorAll(".shf__info article")], go = [...box.querySelectorAll("[data-shelf-go]")];
    const bar = box.querySelector("[data-shelf-bar]"), say = box.querySelector("[data-shelf-say]"), track = box.querySelector(".shf__track");
    if (!items.length) return;
    const F = items.map((li) => +li.style.getPropertyValue("--f")), X = items.map((li) => parseFloat(li.style.getPropertyValue("--x")) / 100), last = items.length - 1;
    let now = -1, w = 0, max = 1, raf = 0, aim = -1, rest = 0, edge = "";
    const size = () => { w = row.scrollWidth; max = Math.max(1, w - row.clientWidth); };
    const show = (i) => {
      if (i === now) return;
      const was = items[now]?.querySelector(".shf__ob i"), turn = was && getComputedStyle(was).transform; now = i;
      items.forEach((li, k) => { li.classList.toggle("is-on", k === i); li.querySelector("button").setAttribute("aria-pressed", k === i); });
      info.forEach((a, k) => { a.classList.toggle("is-on", k === i); a.inert = k !== i; });
      if (turn && turn !== "none") was.animate([{ transform: turn }, { transform: "none" }], { duration: 800, easing: "cubic-bezier(.22,1,.36,1)" });   // the one before settles back down gently
      go.forEach((b) => { b.disabled = i === (+b.dataset.shelfGo < 0 ? 0 : last); });
      if (bar) bar.style.setProperty("--p", (i + 1) / (last + 1)); if (say && (i || was)) say.textContent = `${i + 1} of ${last + 1}`;
    };
    const draw = () => {
      raf = 0; const p = Math.min(1, Math.max(0, row.scrollLeft / max));
      const end = p < 0.004 ? "pan-right pan-y" : p > 0.996 ? "pan-left pan-y" : ""; if (end !== edge) row.style.touchAction = edge = end;   // at either end, no swipe into nothing (some browsers would leave the page)
      sun.style.transform = `translate3d(${(w * (X[0] + (X[last] - X[0]) * p)).toFixed(1)}px,0,0)`;
      if (aim < 0) { let b = 0; F.forEach((f, k) => { if (Math.abs(f - p) < Math.abs(F[b] - p)) b = k; }); show(b); }
    };
    const pick = (i) => { i = Math.min(last, Math.max(0, i)); aim = i; show(i); row.scrollTo({ left: F[i] * max, behavior: calm ? "auto" : "smooth" }); clearTimeout(rest); rest = setTimeout(() => { aim = -1; }, 1400); };
    row.addEventListener("scroll", () => { raf ||= requestAnimationFrame(draw); if (aim >= 0) { clearTimeout(rest); rest = setTimeout(() => { aim = -1; }, 160); } }, { passive: true });
    for (const e of ["touchstart", "wheel"]) row.addEventListener(e, () => { aim = -1; }, { passive: true });
    items.forEach((li, i) => li.querySelector("button").addEventListener("click", () => pick(i)));
    go.forEach((b) => b.addEventListener("click", () => pick((aim < 0 ? now : aim) + +b.dataset.shelfGo)));
    new ResizeObserver(() => { const keep = Math.max(0, now); size(); row.scrollLeft = F[keep] * max; draw(); }).observe(row);
    size(); draw();
    /* every picture of the shelf, also those still hidden at the side, is unpacked well before the section comes, and stays ready */
    const pics = [...box.querySelectorAll("[data-shelf-pic]")], warm = () => pics.forEach((i) => { if (i.decode) i.decode().catch(() => {}).then(() => { i.decoding = "sync"; }); });
    if ("IntersectionObserver" in window) { const near = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { near.disconnect(); warm(); } }, { rootMargin: "300% 0px" }); near.observe(box); } else warm();
    // a phone: the first time the shelf is seen it slides a little and comes back, to show that it moves
    if (!calm && matchMedia("(max-width:760px)").matches && "IntersectionObserver" in window) {
      let hint = null; const stop = () => { hint && hint.cancel(); io.disconnect(); };
      const io = new IntersectionObserver((es) => {
        if (!es[0].isIntersecting) return; io.disconnect(); if (row.scrollLeft > 4) return;
        hint = track.animate([{ transform: "none" }, { transform: "translateX(-92px)", offset: 0.42 }, { transform: "translateX(-92px)", offset: 0.52 }, { transform: "none" }], { duration: 2100, delay: 500, easing: "cubic-bezier(.45,.05,.3,1)" });
      }, { threshold: 0.75 });
      io.observe(row); row.addEventListener("touchstart", stop, { passive: true, once: true });
    }
  });
})();
