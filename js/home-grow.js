/* The growing plants: each row starts when it comes into view, once. The browser does the movement (transform and opacity only); the script starts it, counts the numbers up and rests it when the section is off screen. */
(() => {
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  document.querySelectorAll("[data-sprout]").forEach((box) => {
    const show = (n, v) => { n.firstChild.data = v.toLocaleString("en-IN"); };
    const nums = [...box.querySelectorAll("[data-n]")];
    nums.forEach((n) => { n.textContent = "0"; if (n.dataset.s) { const i = document.createElement(n.dataset.s === "+" ? "i" : "span"); i.textContent = n.dataset.s; n.append(i); } show(n, +n.dataset.n || 0); });
    if (calm || !("IntersectionObserver" in window)) return;

    const rows = [...box.querySelectorAll(".sprt__h")], phone = matchMedia("(max-width:767px)");
    box.classList.add("is-live");
    const count = (n, wait) => { const end = +n.dataset.n || 0; if (end < 4) return; show(n, 0); let t0 = 0; const f = (t) => { t0 ||= t + wait; const k = Math.min(1, Math.max(0, (t - t0) / 900)); show(n, Math.round(end * (1 - (1 - k) ** 3))); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); };
    let left = rows.length;
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      const row = e.target.closest(".sprt__h"); io.unobserve(e.target);
      Promise.all([...row.querySelectorAll("img")].filter((i) => i.offsetWidth).map((i) => { i.loading = "eager"; return i.decode().catch(() => {}); })).then(() => {   // never grow a picture that is still loading
        row.classList.add("is-on");
        row.querySelectorAll("[data-n]").forEach((n) => { const i = n.closest(".sprt__i"), k = +i.style.getPropertyValue(phone.matches ? "--m" : "--k"); count(n, k * 160 + 300); });
        if (!--left) setTimeout(() => box.classList.add("is-calm"), 2200);
      });
    }), { rootMargin: "0px 0px -14% 0px" });          // starts when the water in the glasses is properly in view
    rows.forEach((r) => { const w = r.querySelector(".sprt__ring"); if (w) io.observe(w); else left--; });
    new IntersectionObserver((es) => box.classList.toggle("is-near", es[es.length - 1].isIntersecting)).observe(box);
  });
})();
