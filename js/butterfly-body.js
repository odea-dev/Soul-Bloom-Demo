/* SoulBloom — how the 3D butterfly looks: the model, its wings and its lighting.
   It normally runs in a background worker, so drawing it can never hold up the page. Browsers that cannot do
   that run the very same code on the page. butterfly.js decides where it flies and sends the poses here. */

const NAMES = [["fore", "top"], ["fore", "under"], ["hind", "top"], ["hind", "under"]];

export async function loadPictures(base, bitmaps) {
  const PIC = { fore: {}, hind: {}, flipped: bitmaps };
  const get = async ([wing, side], again = "") => {
    const url = new URL(`${wing}-${side}.webp${again}`, base);
    if (bitmaps) { const r = await fetch(url); if (!r.ok) throw new Error(r.status); PIC[wing][side] = await createImageBitmap(await r.blob(), { imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" }); }
    else { const im = new Image(); im.src = url; await im.decode(); PIC[wing][side] = im; }
  };
  await Promise.all(NAMES.map((n) => get(n).catch(() => new Promise((r) => setTimeout(r, 900)).then(() => get(n, "?again")))));
  return PIC;
}

export function openCanvas(canvas) {
  return canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "low-power" });
}

export async function createBody(THREE, canvas, gl, PIC, SIZE) {
  /* ---------------------------------------------------------------- renderer */
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
  renderer.setPixelRatio(1);
  renderer.setSize(SIZE, SIZE, false);
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0, 0.02, 4.4);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xcfe6d4, 0.95));
  const key = new THREE.DirectionalLight(0xffffff, 1.7); key.position.set(2, 3, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xd9ccff, 1.3); rim.position.set(-3, 2, -4); scene.add(rim);
  const fill = new THREE.DirectionalLight(0xfff1e0, 0.4); fill.position.set(-3, -1, 3); scene.add(fill);
  const LIGHT = new THREE.Vector3(2, 3, 5).normalize();

  const WING = { fore: { root: [506, 304] }, hind: { root: [506, 68] } };   // where each wing is hinged, in picture units of 512
  const paint = (kind, side) => {
    const tex = new THREE.Texture(PIC[kind][side]); tex.flipY = !PIC.flipped; tex.needsUpdate = true;
    tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    return tex;
  };

  /* -------------------------------- wing shader: bending, two-sided, iridescent */
  const wingMat = (kind, span, rootY) => new THREE.ShaderMaterial({
    uniforms: { mapTop: { value: paint(kind, "top") }, mapUnder: { value: paint(kind, "under") }, uLight: { value: LIGHT },
                uTime: { value: 0 }, uFlex: { value: 0 }, uSpan: { value: span }, uRootY: { value: rootY } },
    side: THREE.DoubleSide, alphaToCoverage: true, transparent: false,
    vertexShader: `uniform float uFlex; uniform float uSpan; uniform float uRootY; varying vec2 vUv; varying vec3 vPos;
      void main(){ vec3 p=position; float s=clamp(abs(p.x)/uSpan,0.,1.);
        p.z+=uFlex*(.34*s*s)+uFlex*.11*s*(p.y-uRootY);
        vUv=uv; vec4 mv=modelViewMatrix*vec4(p,1.); vPos=mv.xyz; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform sampler2D mapTop; uniform sampler2D mapUnder; uniform vec3 uLight; uniform float uTime; varying vec2 vUv; varying vec3 vPos;
      void main(){
        bool top=gl_FrontFacing;
        vec4 t= top ? texture2D(mapTop,vUv) : texture2D(mapUnder,vUv);
        if(t.a<0.03) discard;
        vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos))); vec3 v=normalize(-vPos); if(dot(n,v)<0.) n=-n;
        float ndl=dot(n,uLight), diff=max(ndl,0.), back=max(-ndl,0.), vdn=clamp(dot(n,v),0.,1.);
        vec3 col=t.rgb*(.4+.8*diff) + t.rgb*back*.6;
        if(top){
          float m=smoothstep(.04,.3,t.b-t.r);
          vec3 iri=.5+.5*cos(6.2832*(vec3(0.,.33,.67)+vdn*.85+.6+.03*sin(uTime*.6)));
          col=mix(col, col*.55+iri*vec3(.7,.68,1.)*(.5+.65*diff), m*.5*(1.-vdn*.3));
          col+=m*pow(max(dot(reflect(-uLight,n),v),0.),34.)*.6;
        } else col+=pow(max(dot(reflect(-uLight,n),v),0.),18.)*.1;
        col+=pow(1.-vdn,3.)*.14*vec3(.86,.8,1.);
        gl_FragColor=vec4(col,t.a);
      }`,
  });

  function wingGeo(W, H, root, yOff, mirror) {
    const geo = new THREE.PlaneGeometry(W, H, 24, 24);
    const pos = geo.attributes.position, uv = geo.attributes.uv;
    const uR = root[0] / 512, vR = 1 - root[1] / 512;
    for (let i = 0; i < pos.count; i++) {
      const x = (uv.getX(i) - uR) * W, y = (uv.getY(i) - vR) * H + yOff;
      const d = Math.min(1, Math.hypot(x, y - yOff) / W);
      pos.setXYZ(i, mirror ? -x : x, y, 0.08 * Math.sin(d * Math.PI) - 0.04 * d);
    }
    if (mirror) { const ix = geo.index.array; for (let i = 0; i < ix.length; i += 3) { const s = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = s; } }
    geo.computeVertexNormals();
    return geo;
  }

  /* ------------------------------------------------------------- the model */
  const foreMat = wingMat("fore", 1.15, 0.07), hindMat = wingMat("hind", 0.95, -0.02);
  const bf = new THREE.Group(); bf.rotation.order = "ZXY"; scene.add(bf);
  const pivots = {};
  [["fore", 1.15, WING.fore.root, 0.07, foreMat], ["hind", 0.95, WING.hind.root, -0.02, hindMat]].forEach(([k, W, root, yo, mat]) => {
    ["L", "R"].forEach((side) => {
      const p = new THREE.Group();
      p.position.set(side === "L" ? -0.03 : 0.03, k === "fore" ? 0.03 : -0.02, 0.01);
      p.add(new THREE.Mesh(wingGeo(W, W, root, yo, side === "R"), mat));
      bf.add(p); pivots[k + side] = p;
    });
  });
  const furMat = new THREE.MeshStandardMaterial({ color: 0x4e3f66, roughness: 1 });
  const chitin = new THREE.MeshStandardMaterial({ color: 0x241834, roughness: 0.42 });
  const ringMat = new THREE.MeshStandardMaterial({ color: 0x45355f, roughness: 0.5 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x150a28, roughness: 0.12 });
  const sph = (r, mat, sx, sy, sz, x, y, z, parent = bf) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); parent.add(m); return m; };
  const tube = (pts, r, mat, parent = bf) => parent.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 20, r, 6), mat));
  sph(0.078, furMat, 1, 1.5, 1.05, 0, 0.05, 0.02);                          // thorax
  for (let i = 0; i < 8; i++) sph(0.05 * (1 - i * 0.075), i % 2 ? ringMat : chitin, 1, 1.3, 1, 0, -0.075 - i * 0.052, 0.012 - i * 0.003); // abdomen segments
  sph(0.058, furMat, 1, 0.95, 1, 0, 0.2, 0.03);                             // head
  sph(0.035, eyeMat, 1, 1.1, 1, -0.043, 0.212, 0.056); sph(0.035, eyeMat, 1, 1.1, 1, 0.043, 0.212, 0.056);
  sph(0.013, furMat, 1, 2.6, 1, -0.013, 0.252, 0.072); sph(0.013, furMat, 1, 2.6, 1, 0.013, 0.252, 0.072); // palps
  // fur: hundreds of tiny hairs on thorax, head and the first abdomen segments
  {
    const N = 200, hair = new THREE.InstancedMesh(new THREE.ConeGeometry(0.0065, 0.06, 4, 1), new THREE.MeshStandardMaterial({ roughness: 1 }), N);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(), pos = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
    for (let i = 0; i < N; i++) {
      const zone = i < N * 0.7 ? 0 : i < N * 0.87 ? 1 : 2;
      d.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
      if (zone === 0) pos.set(d.x * 0.078, 0.05 + d.y * 0.115, 0.02 + d.z * 0.082);
      else if (zone === 1) pos.set(d.x * 0.058, 0.2 + d.y * 0.055, 0.03 + d.z * 0.058);
      else { d.y *= 0.3; d.normalize(); pos.set(d.x * 0.05, -0.08 - Math.random() * 0.12, 0.012 + d.z * 0.05); }
      d.y += zone === 0 ? 0.25 : 0; d.normalize();
      q.setFromUnitVectors(up, d); sc.set(1, 0.55 + Math.random() * (zone === 2 ? 0.4 : 0.9), 1);
      m.compose(pos.clone().addScaledVector(d, 0.022), q, sc); hair.setMatrixAt(i, m);
      hair.setColorAt(i, col.setHSL(0.72 + Math.random() * 0.05, 0.18 + Math.random() * 0.12, 0.28 + Math.random() * 0.3));
    }
    bf.add(hair);
  }
  [-1, 1].forEach((s) => {                                                    // clubbed antennae
    tube([[0.02 * s, 0.245, 0.06], [0.07 * s, 0.42, 0.1], [0.13 * s, 0.6, 0.11], [0.2 * s, 0.77, 0.09]], 0.0045, chitin);
    const club = sph(0.017, chitin, 1, 2.6, 1, 0.205 * s, 0.79, 0.088); club.rotation.z = -0.35 * s;
    sph(0.008, new THREE.MeshStandardMaterial({ color: 0xf2ead8 }), 1, 1, 1, 0.214 * s, 0.833, 0.086);
  });
  const legs = new THREE.Group(); bf.add(legs);
  [-1, 1].forEach((s) => [0.1, 0.045, -0.01].forEach((y, i) => {               // jointed legs
    tube([[0.03 * s, y, -0.01], [(0.11 + i * 0.02) * s, y + 0.035 - i * 0.02, -0.08], [(0.15 + i * 0.03) * s, y - 0.05 - i * 0.05, -0.19], [(0.17 + i * 0.035) * s, y - 0.09 - i * 0.06, -0.23]], 0.0058, chitin, legs);
  }));
  { const pts = [];                                                           // coiled proboscis
    for (let a = 0; a <= 1; a += 0.04) { const ang = a * Math.PI * 4.2, r = 0.028 * (1 - a * 0.75); pts.push([0, 0.235 + Math.cos(ang) * r, 0.02 - 0.03 - Math.sin(ang) * r]); }
    tube(pts, 0.0035, chitin, legs); }

  if (renderer.compileAsync) await renderer.compileAsync(scene, camera);   // shaders are prepared in the background

  /* pose: pitch, roll, heading, wing angle, wing bend, wingbeat, time, sitting (0/1) */
  return (o) => {
    const [pitch, roll, heading, theta, flex, phase, t, sit] = o;
    bf.rotation.set(pitch, roll, heading);
    pivots.foreL.rotation.y = theta; pivots.foreR.rotation.y = -theta;
    const th = theta * 0.94 - 0.05 - flex * 0.08;
    pivots.hindL.rotation.y = th; pivots.hindR.rotation.y = -th;
    // slight sweep: forewings swing forward on the down-stroke
    pivots.foreL.rotation.z = -0.06 - 0.1 * flex; pivots.foreR.rotation.z = 0.06 + 0.1 * flex;
    foreMat.uniforms.uTime.value = hindMat.uniforms.uTime.value = t;
    foreMat.uniforms.uFlex.value = flex; hindMat.uniforms.uFlex.value = flex * 0.8;
    // a real butterfly's body bobs opposite to the wingbeat
    bf.position.y = sit > 0.5 ? 0 : -0.05 * Math.sin(phase);
    legs.visible = sit > 0.5;
    renderer.render(scene, camera);
  };
}

/* Plays a list of poses against the clock. Sitting: every second frame. Out of view, or list finished: nothing at all. */
export const POSE = 8;
export function player(render) {
  let plan = null, on = false, odd = false; const o = new Float32Array(POSE);
  const frame = () => {
    if (!plan || plan.hidden) return (on = false);
    const f = Math.max(0, (performance.timeOrigin + performance.now() - plan.at) / plan.step), n = plan.poses.length / POSE - 1, i = Math.min(n, Math.floor(f)), j = Math.min(n, i + 1), k = f - Math.floor(f);
    for (let q = 0; q < POSE; q++) { const a = plan.poses[i * POSE + q], b = plan.poses[j * POSE + q]; o[q] = a + (b - a) * k; }
    if (!(o[7] > 0.5 && (odd = !odd))) render(o);
    if (f > n) return (on = false);
    requestAnimationFrame(frame);
  };
  return (p) => { plan = p; if (!on && !p.hidden) { on = true; requestAnimationFrame(frame); } };
}

/* the worker itself */
if (typeof WorkerGlobalScope !== "undefined" && self instanceof WorkerGlobalScope) {
  let play = null, early = null;
  self.onmessage = async ({ data: d }) => {
    if (d.poses) { if (play) play(d); else early = d; return; }
    try {
      const gl = openCanvas(d.canvas); if (!gl) throw new Error("no webgl");
      const [THREE, PIC] = await Promise.all([import(d.three), loadPictures(d.base, true)]);
      const render = await createBody(THREE, d.canvas, gl, PIC, d.size);
      render(d.first); play = player(render); if (early) play(early);
      requestAnimationFrame(() => self.postMessage("ready"));
    } catch (e) { self.postMessage("failed"); }
  };
}
