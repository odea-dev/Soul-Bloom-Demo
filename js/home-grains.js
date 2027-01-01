/* "Grains of light": as you scroll, the banner's flower turns into thousands of small lights that gather into one big
   heart; its two halves become two people facing each other, with a small red heart beating between them. One WebGL canvas, one draw call. The movement glides after the scroll, so wheel steps are never felt.
   Styles: css/home-second.css. Flower measurements are in picture units, as in home-new.js. */
(async () => {
  const me = document.currentScript.src;
  const hero = document.querySelector("[data-calla]"), stage = document.querySelector("[data-grains]"), sec = document.querySelector("[data-grains-words]"); if (!hero || !stage || !sec) return;
  const cv = stage.querySelector("canvas"), dusk = stage.querySelector(".gr-dusk"), pic = hero.querySelector(".lk__pic"), calm = matchMedia("(prefers-reduced-motion:reduce)").matches, root = document.body.classList;
  const say = sec.querySelector(".gr__say"), out = [...hero.querySelectorAll(".lk__copy,.lk__facts")];
  const gl = cv.getContext("webgl", { alpha: true, antialias: false, powerPreference: "low-power" }); if (!gl) return;
  if (calm) sec.prepend(cv); else root.add("gr-on");

  const small = Math.min(innerWidth, innerHeight) < 600, EACH = small ? 4300 : 12500, FLOW = small ? 230 : 1200, RED = small ? 380 : 900, F = 14, N = EACH * 2 + FLOW + 1 + RED;
  let opened; window.SBGrains = new Promise((r) => { opened = r; });                          // the opening screen waits (a moment) for this
  const FROM = { wide: [-640, -420], tall: [0, -760], phone: [560, -760] }, kind = () => (pic.currentSrc.match(/-(wide|tall|phone)[.]/) || [])[1] || "wide";

  /* a: place in the flower, place at the end. r: four random numbers. o: kind (0 him, 1 her, 2 line, 3 grain of the red heart, 4 the red heart) and strength */
  const VS = `attribute vec4 a,r;attribute vec2 o;attribute vec4 c;uniform vec3 S,A,B,M;uniform vec4 C;uniform vec2 R;uniform float p,t,d;varying vec4 v;varying float kind;
float ease(float x){x=clamp(x,0.,1.);return x*x*x*(x*(x*6.-15.)+10.);}
void main(){
  kind=0.;
  float side=o.x<.5?-1.:o.x<1.5?1.:sign(r.y-.5), e1=ease((p-.05-r.x*.16)/.36), e2=ease((p-.47-r.w*.12)/.36), far=smoothstep(.1,.3,p);
  vec2 s=a.xy*S.x+S.yz, mid=vec2(.5*(A.y+B.y),A.z+A.x*(C.y+C.z*sin(3.14159-t*.5)));
  float b=fract(t*.85), b1=(b-.12)*13., b2=(b-.36)*13., beat=exp(-b1*b1)+.55*exp(-b2*b2);
  // the big heart, half for each person
  float h=r.y<.5?1.5708*sqrt(2.*r.y):3.14159-1.5708*sqrt(2.-2.*r.y), q1=mix(.35,1.,sqrt(fract(r.w*7.31+r.z))), H=min(R.x*.026,R.y*.0195)*(1.+.035*beat), sh=sin(h);
  vec2 big=vec2(side*16.*sh*sh*sh,-(13.*cos(h)-5.*cos(2.*h)-2.*cos(3.*h)-cos(4.*h)))*H*q1+vec2(R.x*.5,R.y*(R.y>R.x?.4:.47));
  vec2 g; float al=o.y;
  if(o.x<.5) g=vec2(A.y+a.z*A.x,A.z+a.w*A.x); else if(o.x<1.5) g=vec2(B.y-a.z*B.x,B.z+a.w*B.x);
  else if(o.x<2.5){ float k=fract(a.z+t*.045), n=sin(k*3.14159); g=vec2(mix(A.y+C.x*A.x,B.y-C.x*B.x,k),A.z+A.x*(C.y+C.z*sin(k*6.28318-t*.5)+a.w*(.006+.034*n*n))); al*=smoothstep(.72,.96,p)*smoothstep(0.,.06,k)*(1.-smoothstep(.94,1.,k)); }
  else g=mid+vec2(a.z,-a.w)*C.w*A.x*(1.+.09*beat);
  if(o.x<1.5){ g.y+=sin(t*.9+o.x*1.4)*A.x*.0035; g+=vec2(sin(t*.7+r.y*40.),cos(t*.6+r.z*40.))*A.x*.0028; if(R.y>R.x) al*=1.-smoothstep(.92,1.32,a.w); al*=mix(1.,1.-smoothstep(.84,1.,g.y/R.y),smoothstep(.7,.95,p)); }
  // flower -> heart -> people, on soft curved paths
  float u1=e1*(1.-e1)*4., u2=e2*(1.-e2)*4., w=r.y*6.28318+e1*1.8;
  vec2 q=mix(mix(s,big,e1),g,e2), dir=big-s, turn=vec2(-dir.y,dir.x);
  q+=turn*u1*(.10+.13*r.z)+vec2(cos(w),sin(w))*u1*(.02+.07*r.w)*max(R.x,R.y)*.6+vec2(side*-.02,-.05-.05*r.z)*u2*R.y;
  vec2 m=q-M.xy; float l=length(m)+.01; q+=m/l*M.z*34.*exp(-l*l/9000.);
  float tw=.74+.26*sin(t*(1.+r.w*2.)+r.x*50.);
  gl_PointSize=(2.1+r.z*r.z*3.+step(.975,r.w)*2.4)*d*(R.x<700.?1.:max(1.,R.y/820.));
  // coloured dust on white: purples for both, blue-violet for him, rose for her, a little gold
  float pick=fract(r.w*13.7+r.x*3.1); vec3 own=side<0.?vec3(.29,.31,.84):vec3(.88,.24,.55);
  vec3 L=pick<.34?vec3(.40,.13,.62):pick<.62?vec3(.56,.26,.84):pick<.92?own:vec3(.90,.60,.20);
  if(o.x>1.5) L=mix(vec3(.45,.25,.80),vec3(.84,.27,.55),fract(a.z+t*.045));       // the line: his colour flows into hers
  float f=min(1.,al*1.08)*mix(tw,1.,.35)*smoothstep(.01,.09,p), cover=1.; vec3 col=mix(mix(c.rgb,L,.55)+.06,L,far);
  if(o.x>2.5){ float lit=.5+.38*a.w-.3*a.z; col=mix(col,mix(vec3(.78,.02,.12),vec3(1.,.42,.46),lit),e2); f=al*mix(tw,1.,.5)*smoothstep(.01,.09,p); cover=max(cover,e2); }
  if(o.x>3.5){ kind=1.; f=smoothstep(.76,.97,p); q=mid; gl_PointSize=min(C.w*A.x*4.4*d*(1.+.09*beat)*mix(.4,1.,f),500.); col=vec3(1.); cover=.5+.5*beat; }
  gl_Position=vec4(q.x/R.x*2.-1.,1.-q.y/R.y*2.,0.,1.);
  v=vec4(col*f,f*cover);
}`, FS = `precision mediump float;varying vec4 v;varying float kind;
void main(){ vec2 u=gl_PointCoord-.5;
  if(kind<.5){ gl_FragColor=v*(1.-smoothstep(.26,.5,length(u))); return; }
  vec2 z=vec2(u.x,-u.y)*4.4; float r2=dot(z,z), f; vec2 h=vec2(abs(z.x),z.y+1.1)*.5;
  if(h.x+h.y>1.) f=length(h-vec2(.25,.75))-.3536; else f=min(length(h-vec2(0.,1.)),length(h-.5*max(h.x+h.y,0.)))*sign(h.x-h.y);
  float body=1.-smoothstep(.0,.035,f), pulse=v.a/max(v.r,.01);
  vec3 n=normalize(vec3(z*.75,.95)); float lit=max(dot(n,normalize(vec3(-.45,.6,.75))),0.), shine=pow(lit,22.);
  vec3 red=mix(vec3(.5,0.,.08),vec3(.96,.09,.17),lit)+vec3(1.,.75,.75)*shine*.55; float glow=exp(-r2*.95)*(1.-smoothstep(2.4,4.8,r2))*(.42+.25*pulse);
  gl_FragColor=vec4(mix(vec3(1.,.12,.2)*glow,red,body),mix(glow*.9,1.,body))*v.r; }`;
  const sh = (k, s) => { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); return x; }, pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); ["a", "r", "o", "c"].forEach((n, i) => gl.bindAttribLocation(pr, i, n)); gl.linkProgram(pr);
  // the graphics chip prepares its program in the background; asking for the result too early would freeze the page
  const par = gl.getExtension("KHR_parallel_shader_compile"); if (par) while (!gl.isContextLost() && !gl.getProgramParameter(pr, par.COMPLETION_STATUS_KHR)) await new Promise((r) => setTimeout(r, 30)); else await new Promise((r) => setTimeout(r, 400));
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { root.remove("gr-on"); opened(); return; }
  gl.useProgram(pr); const U = {}; ["S", "A", "B", "C", "M", "R", "p", "t", "d"].forEach((n) => (U[n] = gl.getUniformLocation(pr, n)));
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); [[4, 0], [4, 4], [2, 8], [4, 10]].forEach(([n, at], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, F * 4, at * 4); });
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const scrollY0 = () => (window.SBY ? SBY.y : scrollY);
  let ready = false, W = 1, H = 1, run = 1, sharp = Math.min(devicePixelRatio || 1, small ? 2.25 : 1.75);
  /* the lights are worked out on another processor thread (home-grains-prep.js), so the page never stops for them */
  const prep = new URL("home-grains-prep.js?v=1", me).href, wait = new Map(); let job = 0, crew = null;
  try { if (window.Worker && window.OffscreenCanvas && window.createImageBitmap) { crew = new Worker(prep, { type: "module" }); crew.onmessage = (e) => { const f = wait.get(e.data.id); wait.delete(e.data.id); if (f) f(e.data.d); }; crew.onerror = () => { crew = null; wait.forEach((f) => f()); wait.clear(); }; } } catch (e) { crew = null; }
  async function load() { const id = ++job; if (pic.decode) await pic.decode().catch(() => {}); if (id !== job) return;                                                 // take the flower's own colours
    const [x0, y0] = FROM[kind()], k = pic.naturalHeight / (965 - y0), box = [(735 - x0) * k, (40 - y0) * k, 560 * k, 460 * k];
    const flower = () => createImageBitmap(pic, ...box.map(Math.round), { resizeWidth: 560, resizeHeight: 460 }); let data = null;
    if (crew) { const cut = await flower().catch(() => null); if (cut && crew) data = await new Promise((r) => { wait.set(id, r); crew.postMessage({ cut, n: [EACH, FLOW, RED], id }, [cut]); setTimeout(r, 9000); }); }
    if (id !== job) return;
    if (!data) { const c = document.createElement("canvas"); c.width = 560; c.height = 460; c.getContext("2d").drawImage(pic, ...box, 0, 0, 560, 460); const m = await import(prep); if (id !== job) return; data = m.build(c, EACH, FLOW, RED); }
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); ready = true; fit();
    // a rehearsal nobody sees: every stage is drawn once now, so the graphics chip has nothing left to prepare at the first scroll
    if (!calm && p === 0) { for (const q of [.3, .6, 1]) { p = q; draw(); } p = 0; draw(); }
    performance.mark("grains-ready"); opened();
  }
  function fit() {
    if (!ready) return;
    const b = (calm ? cv : stage).getBoundingClientRect(), q = pic.getBoundingClientRect(), [x0, y0] = FROM[kind()], s = q.height / (965 - y0); W = b.width; H = b.height; const was = run; run = Math.max(1, hero.offsetHeight - H); if (run !== was || !films.length) hand();
    cv.width = Math.round(W * sharp); cv.height = Math.round(H * sharp); gl.viewport(0, 0, cv.width, cv.height);
    gl.uniform3f(U.S, s, q.left - b.left - x0 * s, q.top - b.top - y0 * s); gl.uniform2f(U.R, W, H); gl.uniform1f(U.d, sharp);
    const tall = H > W * .834, z = tall ? Math.min(W * .5, H * .3) : Math.min(H * .62, W * .284), nose = tall ? W * .5 - z * .13 : W * .278, y = tall ? H * .085 : H - z * 1.33;
    gl.uniform3f(U.A, z, nose - z * .925, y); gl.uniform3f(U.B, z * .975, W - nose + z * .975 * .925, y + z * .035);
    gl.uniform4f(U.C, ...(tall ? [.7, .87, .035, .125] : H < 480 ? [.96, 1.2, .02, .07] : [.95, 1.1, .05, .1]));
    draw();
  }
  let p = 0, vel = 0, share = 1, t = 0, mx = -999, my = -999, tx = -999, ty = -999, ms = 0, shown = -1;
  const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  function draw() { gl.uniform1f(U.p, calm ? 1 : p); gl.uniform1f(U.t, t); gl.uniform3f(U.M, mx, my, ms); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, (EACH * 2 * share) | 0); gl.drawArrays(gl.POINTS, EACH * 2, N - EACH * 2); }
  /* phones: the fades are handed to the graphics chip, tied to the scroll itself, so they stay smooth even while the phone is busy */
  let chip = false, films = [], refused = false, checked = false;
  const check = () => {                                                                     // does this browser really follow the scroll? if not, the page does the fades itself
    if (!chip || checked || p !== goal() || p < .2 || p > .9) return; checked = true;
    const f = films[0].effect.getComputedTiming().progress; if (f === null || Math.abs(f - p) > .12) { refused = true; chip = false; films.forEach((x) => x.cancel()); films = []; shown = -1; paint(); }
  };
  function hand() {
    if (!small || calm || refused || !window.ScrollTimeline) return;
    films.forEach((f) => f.cancel()); films = [];
    const line = new ScrollTimeline({ source: document.documentElement, axis: "block" }), when = { timeline: line, rangeStart: "0px", rangeEnd: run + "px", fill: "both", easing: "linear" }, at = Array.from({ length: 41 }, (_, i) => i / 40);
    try {
      films.push(dusk.animate({ opacity: at.map((q) => ss(.05, .56, q)) }, when)); out.forEach((e) => films.push(e.animate({ opacity: at.map((q) => 1 - ss(.02, .26, q)) }, when)));
      films.push(say.animate({ opacity: at.map((q) => ss(.7, .97, q)), transform: at.map((q) => `translate3d(0,${((1 - ss(.7, .97, q)) * 26).toFixed(2)}px,0)`) }, when)); chip = true;
    } catch (e) { films.forEach((f) => f.cancel()); films = []; chip = false; }
  }
  let gone = null, here = null;
  function paint() {
    if (p === shown) return; shown = p;
    if (chip) {
      const g = p > .3, h = ss(.7, .97, p) > .5; if (g !== gone) { gone = g; out.forEach((e) => { e.style.visibility = g ? "hidden" : ""; }); }
      if (h !== here) { here = h; sec.classList.toggle("is-here", h); } return;
    }
    dusk.style.opacity = ss(.05, .56, p).toFixed(4); const a = 1 - ss(.02, .26, p), w = ss(.7, .97, p);
    out.forEach((e) => { e.style.opacity = a.toFixed(4); e.style.visibility = a ? "" : "hidden"; });
    say.style.opacity = w.toFixed(4); say.style.transform = `translate3d(0,${((1 - w) * 26).toFixed(2)}px,0)`; sec.classList.toggle("is-here", w > .5);
  }
  if (calm) { if (pic.complete && pic.naturalWidth) load(); else pic.addEventListener("load", load, { once: true }); new ResizeObserver(fit).observe(cv); return; }

  let on = false, seen = true, last = 0, slow = 0, n = 0, soft = false;
  const goal = () => Math.min(1, Math.max(0, scrollY0() / run));
  function frame(now) {
    const to = goal(); if (!seen || document.hidden || (to === 0 && p === 0)) { on = false; if (window.SB) SB.flying = false; return; }
    requestAnimationFrame(frame); const dt = Math.min((now - last) / 1000, .05); last = now; t += dt;
    const w = small ? 24 : 12, off = p - to, go = (vel + w * off) * dt, ex = Math.exp(-w * dt); vel = (vel - w * go) * ex; p = Math.min(1, Math.max(0, to + (off + go) * ex)); if (window.SB) SB.flying = p > 0 && p < 1;   // a soft spring: starts and stops gently
    if (Math.abs(to - p) < .0003 && Math.abs(vel) < .002) { p = to; vel = 0; check(); if (soft) { soft = false; fit(); } }
    const k = 1 - Math.exp(-dt * 7); mx += (tx - mx) * k; my += (ty - my) * k;
    paint(); if (ready) draw();
    if (dt < .045 && ++n > 40 && share > .6) { slow = slow ? slow * .95 + dt * .05 : dt; if (slow > .024) { share -= .2; if (share < .7 && sharp > 1.6) { sharp = 1.6; soft = true; } slow = 0; n = 0; } }                  // weak phone: fewer lights; single hiccups do not count, and it never gets blurry
  }
  const wake = () => { if (!on && seen && !document.hidden && (scrollY0() > 0 || p > 0)) { on = true; last = performance.now(); requestAnimationFrame(frame); } };
  addEventListener("scroll", wake, { passive: true }); document.addEventListener("visibilitychange", wake);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (!seen) { p = goal(); paint(); } wake(); }).observe(hero);
  if (matchMedia("(hover:hover) and (pointer:fine)").matches) addEventListener("pointermove", (e) => { const top = stage.getBoundingClientRect().top; tx = e.clientX; ty = e.clientY - top; if (!ms) { mx = tx; my = ty; ms = 1; } }, { passive: true });
  cv.addEventListener("webglcontextlost", () => { ready = false; cv.style.display = "none"; });
  const begin = () => { run = Math.max(1, hero.offsetHeight - stage.offsetHeight); hand(); p = goal(); paint(); const go = () => { load(); pic.addEventListener("load", load); new ResizeObserver(fit).observe(stage); hero.addEventListener("sb:fit", fit); wake(); }; go(); };
  if (pic.complete && pic.naturalWidth) begin(); else pic.addEventListener("load", begin, { once: true });
})();
