/* New home banner, "one drop": a drop falls from the petal and rings spread over the water in true perspective.
   Only the water strip is drawn (a small shader), and only while the banner is on screen.
   Measurements are in picture units: the flower photo is 1360 wide and ends at 965 (200 units of extra water wait below the screen), the drop lands at 738,560. */
(async () => {
  const hero = document.querySelector("[data-calla]"); if (!hero) return;
  const pic = hero.querySelector(".lk__pic"), cv = hero.querySelector(".lk__water"), drop = hero.querySelector("[data-drop]"), body = document.body;
  let seen = true;
  const at = window.SBY = { y: scrollY }; addEventListener("scroll", () => { at.y = scrollY; }, { passive: true, capture: true });   // the scroll position, read once a frame for everyone
  new IntersectionObserver(([e]) => { body.classList.toggle("at-hero", e.intersectionRatio > .35); seen = e.isIntersecting; wake(); }, { threshold: [0, .35, .36] }).observe(hero);
  let wake = () => {};
  if (!cv || matchMedia("(prefers-reduced-motion:reduce)").matches) return;                       // calm: the still picture with its drop
  const gl = cv.getContext("webgl", { alpha: true, antialias: false, powerPreference: "low-power" }); if (!gl) return;

  const N = 7, TOP = 520, END = 965;
  const VS = "attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}";
  const FS = `precision highp float;varying vec2 v;uniform sampler2D s;uniform vec4 box,tex;uniform float t;uniform vec4 w[${N}];
void main(){
  vec2 u=box.xy+v*box.zw;                       // where we are in the photo
  float q=60./max(u.y-500.,8.);                 // distance: small = near us
  vec2 P=vec2((u.x-738.)*q,(1.-q)*375.);        // the same point on the flat water
  vec2 g=vec2(0.);
  for(int i=0;i<${N};i++){ float a=t-w[i].z; if(w[i].w<=0.||a<0.||a>7.)continue;
    vec2 d=P-w[i].xy; float r=length(d)+.01, R=96.*a, e=(r-R*.62)/(R*.40+9.);
    float m=w[i].w*1.7*exp(-e*e-a*.34)/(1.+r*.0022)*(1.-smoothstep(R-6.,R+16.,r));
    g+=d/r*m*cos(.19*(r-R)); }
  float far=1.-smoothstep(1.15,2.1,q);
  g*=far;
  vec2 a=vec2(sin(P.x*.021+P.y*.05+t*.55),sin(P.y*.085-t*.8+sin(P.x*.013+t*.3)*1.6))*.07+vec2(0.,sin(P.y*.19+P.x*.03-t*1.25))*.035;
  g+=a*far;
  vec2 o=vec2(g.x*9.,g.y*13.)/max(q,.5);
  vec3 c=texture2D(s,(u+o-tex.xy)/tex.zw).rgb;
  float l=g.y*.8-g.x*.35;
  c*=1.+clamp(l,-1.,1.)*.42; c+=vec3(1.,.92,.95)*pow(max(l,0.),2.)*.4;
  float f=smoothstep(530.,552.,u.y); gl_FragColor=vec4(c,1.)*f;
}`;
  const sh = (k, src) => { const x = gl.createShader(k); gl.shaderSource(x, src); gl.compileShader(x); return x; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.bindAttribLocation(pr, 0, "p"); gl.linkProgram(pr);
  let called = false; document.addEventListener("sb:hero", () => { called = true; }, { once: true });
  // the graphics chip prepares its program in the background; asking for the result too early would freeze the page
  const par = gl.getExtension("KHR_parallel_shader_compile"); if (par) while (!gl.isContextLost() && !gl.getProgramParameter(pr, par.COMPLETION_STATUS_KHR)) await new Promise((r) => setTimeout(r, 30)); else await new Promise((r) => setTimeout(r, 400));
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr); const U = (n) => gl.getUniformLocation(pr, n), uB = U("box"), uT = U("tex"), ut = U("t"), uW = U("w");
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([k, x]) => gl.texParameteri(gl.TEXTURE_2D, k, x));

  let ready = false, loaded = "", box = [0, 0, 1, 1], sharp = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 2.25 : 1.5);
  const FROM = { wide: [-640, -420], tall: [0, -760], phone: [560, -760] };
  /* iPhones sometimes hand over a photo that is not unpacked yet, and it then arrives as plain black. So: wait for the photo, take it through an ordinary
     picture sheet, look at it, and look at the finished water too. It is shown only when both are right; otherwise the photo's own still water stays. */
  const bright = (d) => { let sum = 0, n = 0; for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 200) return 0; sum += d[i] + d[i + 1] + d[i + 2]; n += 3; } return n ? sum / n : 0; };
  let busy = false, tries = 0, proof = false;
  async function take() {
    if (busy) return; busy = true;
    try {
      if (pic.decode) await pic.decode().catch(() => {}); if (!pic.complete || !pic.naturalWidth || gl.isContextLost()) return;
      const src = pic.currentSrc, [x0, y0] = FROM[(src.match(/-(wide|tall|phone)[.]/) || [])[1]] || FROM.wide; if (src === loaded) return;
      const k = pic.naturalHeight / (END - y0), c = document.createElement("canvas"), h0 = Math.round((END - TOP) * k), f = Math.min(1, 2048 / pic.naturalWidth, gl.getParameter(gl.MAX_TEXTURE_SIZE) / pic.naturalWidth);
      const w = Math.round(pic.naturalWidth * f), h = Math.round(h0 * f); c.width = w; c.height = h;
      const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(pic, 0, pic.naturalHeight - h0, pic.naturalWidth, h0, 0, 0, w, h);
      const px = g.getImageData(0, 0, w, h); if (bright(px.data.subarray(0, w * 4)) < 90 || bright(px.data.subarray(-w * 4)) < 90) throw 0;
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(px.data.buffer)); gl.uniform4f(uT, x0, TOP, 1360 - x0, END - TOP); loaded = src; ready = true; proof = true; tries = 0;
    } catch (e) { if (++tries < 6) setTimeout(take, 400 * tries); } finally { busy = false; }
    fit(); wake();
  }
  function check() {                                                                        // is the water on the glass really the water?
    proof = false; const w = Math.min(64, cv.width), y = Math.round(cv.height * .3), d = new Uint8Array(w * 4); gl.readPixels((cv.width - w) >> 1, y, w, 1, gl.RGBA, gl.UNSIGNED_BYTE, d);
    const good = !gl.isContextLost() && bright(d) > 60; cv.classList.toggle("is-on", good);
    if (!good) { loaded = ""; ready = false; if (++tries < 6) setTimeout(take, 400 * tries); }
  }
  function fit() {                                                                          // which photo is showing, and where
    if (!pic.complete || !pic.naturalWidth) return;
    const src = pic.currentSrc, [x0, y0] = FROM[(src.match(/-(wide|tall|phone)[.]/) || [])[1]] || FROM.wide;
    if (src !== loaded) { cv.classList.remove("is-on"); ready = false; take(); return; }
    const p = pic.getBoundingClientRect(), r = cv.getBoundingClientRect(), s = p.height / (END - y0);
    box = [x0 + (r.left - p.left) / s, y0 + (r.top - p.top) / s, r.width / s, r.height / s];
    const w = Math.round(r.width * sharp), h = Math.round(r.height * sharp); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } gl.viewport(0, 0, w, h); gl.uniform4f(uB, ...box);
    if (ready) paint();                                                                     // a new size empties the sheet: fill it again at once
  }
  const paint = () => { gl.uniform1f(ut, now); gl.uniform4fv(uW, waves); gl.drawArrays(gl.TRIANGLES, 0, 3); if (proof) check(); };
  const waves = new Float32Array(N * 4); let slot = 0, now = 0;
  const ring = (ux, uy, amp, wait = 0) => { const q = 60 / Math.max(uy - 500, 30); waves.set([(ux - 738) * q, (1 - q) * 375, now + wait, amp], slot * 4); slot = (slot + 1) % N; };

  /* the drop: grows on the petal tip, lets go, lands */
  let phase = "wait", mark = 0;
  const size = () => pic.getBoundingClientRect().height / (END - (FROM[(pic.currentSrc.match(/-(wide|tall|phone)[.]/) || [])[1]] || FROM.wide)[1]);
  function drip() {
    const a = now - mark;
    if (phase === "hang" && a > 1) {
      phase = "fall"; mark = now;
      const f = drop.animate([{ transform: "none", opacity: 1 }, { transform: `translateY(${44 * size()}px) scale(.8,.94)`, opacity: 1, offset: .92 }, { transform: `translateY(${50 * size()}px) scale(.8,.3)`, opacity: 0 }], { duration: 330, easing: "cubic-bezier(.55,.04,.9,.5)", fill: "forwards" });
      f.onfinish = () => { ring(738, 560, 1); ring(738, 560, .5, .24); phase = "grow"; mark = now;
        f.cancel(); drop.animate([{ transform: "scale(.34)" }, { transform: "scale(.5)", offset: .45 }, { transform: "none" }], { duration: 3600, easing: "ease-in-out" }); };
    } else if (phase === "grow" && a > 3.6) { phase = "hang"; mark = now; }
  }

  const rest = hero.offsetHeight * (innerWidth < 700 ? .06 : .24), deep = () => at.y > rest;                                           // evening has fallen over the water by then: rest
  let on = false, last = 0, slow = 0, frames = 0;
  function frame(ms) {
    if (!seen || document.hidden || deep()) { on = false; return; }
    requestAnimationFrame(frame); const dt = Math.min((ms - last) / 1000, .05); last = ms; now += dt;
    if (!ready) return;
    drip(); paint();
    if (++frames > 40 && sharp > 1.2) { slow = slow * .95 + dt * .05; if (slow > .026) { sharp *= .8; slow = 0; frames = 0; fit(); } }   // weak phone: draw softer, stay smooth
  }
  wake = () => { if (!on && seen && !document.hidden && !deep()) { on = true; last = performance.now(); requestAnimationFrame(frame); } };
  const back = () => { if (!document.hidden) { proof = ready; wake(); } };                     // coming back to the page: a phone may have thrown the drawing away meanwhile
  document.addEventListener("visibilitychange", back); addEventListener("pageshow", back); hero.addEventListener("sb:fit", fit); addEventListener("scroll", () => on || wake(), { passive: true });
  pic.addEventListener("load", fit); new ResizeObserver(fit).observe(cv); if (pic.complete) fit(); wake();
  cv.addEventListener("webglcontextlost", () => { cv.classList.remove("is-on"); cv.style.display = "none"; ready = false; });

  const start = () => { if (phase === "wait") { phase = "hang"; mark = now; } };
  if (called) start(); else document.addEventListener("sb:hero", start, { once: true }); setTimeout(start, 7000);

  /* touching the water makes rings too */
  let px = 0, py = 0;
  const touch = (e, amp) => { const r = cv.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; if (y < .08 || y > 1 || x < 0 || x > 1 || !ready || !seen) return; px = e.clientX; py = e.clientY; ring(box[0] + x * box[2], box[1] + y * box[3], amp); };
  document.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" && Math.hypot(e.clientX - px, e.clientY - py) > 90) touch(e, .32); }, { passive: true });
  document.addEventListener("pointerdown", (e) => touch(e, .75), { passive: true });
})();
