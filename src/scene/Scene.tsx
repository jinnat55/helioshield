import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { assumptions } from '../../simulation';
import { expRGB, smooth, IMPACT_START } from '../colors';

export interface SceneProps {
  progress: number;
  exposure: Record<string, number>;
  hazardG: number;
  selected: string | null;
  onSelect: (id: string) => void;
  reducedMotion: boolean;
}

const SUN = new THREE.Vector3(-70, 0, 0);
const R_EARTH = 3;
const dir = (x: number, y: number, z: number, r = R_EARTH + 0.12) => new THREE.Vector3(x, y, z).normalize().multiplyScalar(r);
const NODE_POS: Record<string, THREE.Vector3> = {
  sat: new THREE.Vector3(4.4, 2.2, 1.6), gnss: new THREE.Vector3(-3.2, 5.6, 2.8),
  hf: dir(-0.95, 0.15, 0.3), grid: dir(0.55, 0.5, 0.66),
  aviation: dir(-0.15, 0.85, 0.5), agri: dir(-0.55, -0.3, 0.78),
  comms: dir(0.3, -0.5, 0.8), telecom: dir(0.8, -0.05, 0.6),
};


/** True when the straight line from the camera to a point passes through the Earth sphere first. */
function hiddenByEarth(cam: THREE.Vector3, p: THREE.Vector3): boolean {
  const d = p.clone().sub(cam); const len = d.length(); d.divideScalar(len);
  const oc = cam.clone().multiplyScalar(-1); // origin minus camera
  const tca = oc.dot(d); if (tca < 0) return false;
  const d2 = oc.lengthSq() - tca * tca; const r2 = (R_EARTH - 0.02) * (R_EARTH - 0.02);
  if (d2 > r2) return false;
  const thc = Math.sqrt(r2 - d2); return tca - thc < len - 0.001;
}

function glowTexture(): THREE.Texture {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.25, 'rgba(255,255,255,0.45)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}


function skyTexture(): THREE.Texture {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d')!;
  const base = g.createRadialGradient(256, 230, 20, 256, 256, 420);
  base.addColorStop(0, '#2f56d6'); base.addColorStop(0.55, '#1b2f94'); base.addColorStop(1, '#0d1650');
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (const [x, y, r, col] of [[120, 130, 190, 'rgba(236,72,153,0.30)'], [420, 380, 210, 'rgba(34,211,238,0.26)'], [400, 90, 150, 'rgba(167,139,250,0.28)']] as const) {
    const n = g.createRadialGradient(x, y, 0, x, y, r); n.addColorStop(0, col); n.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = n; g.fillRect(0, 0, 512, 512);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

const earthVert = `varying vec3 vN; varying vec3 vP;
void main(){ vN = normalize(mat3(modelMatrix) * normal); vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const earthFrag = `varying vec3 vN; varying vec3 vP; uniform vec3 uLight;
float h(vec3 p){ p = fract(p*0.3183099+.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n(vec3 x){ vec3 i=floor(x); vec3 f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n(p); p*=2.03; a*=.5; } return s; }
void main(){
  float land = smoothstep(0.50,0.54,fbm(vP*2.6+3.1));
  float ice = smoothstep(0.82,0.95,abs(vP.y));
  vec3 ocean = mix(vec3(0.03,0.30,0.72), vec3(0.08,0.52,0.90), fbm(vP*6.0));
  vec3 ground = mix(vec3(0.10,0.55,0.26), vec3(0.42,0.66,0.28), fbm(vP*9.0));
  vec3 col = mix(ocean, ground, land); col = mix(col, vec3(0.8,0.88,0.95), ice);
  float d = dot(normalize(vN), normalize(uLight));
  float day = smoothstep(-0.1, 0.35, d);
  vec3 lit = col * (0.42 + 1.05*max(d,0.0));
  float city = land * step(0.64, fbm(vP*22.0)) * (1.0 - day);
  vec3 night = col*0.30 + vec3(1.0,0.78,0.4)*city*1.0;
  vec3 c = mix(night, lit, day);
  float rim = pow(1.0 - max(dot(normalize(vN), vec3(0.0,0.0,1.0)), 0.0), 3.0);
  c += vec3(0.25,0.6,1.0) * rim * (0.45 + 0.5*day);
  gl_FragColor = vec4(c, 1.0);
}`;

const noiseGLSL = `
float h(vec3 p){ p = fract(p*0.3183099+.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n(vec3 x){ vec3 i=floor(x); vec3 f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*n(p); p*=2.03; a*=.5; } return s; }`;

// Procedural solar surface: granulation, sunspots, limb darkening (decorative texture).
const sunVert = `varying vec3 vN; varying vec3 vP;
void main(){ vN = normalize(normalMatrix * normal); vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const sunFrag = `varying vec3 vN; varying vec3 vP; uniform float uT;
${noiseGLSL}
void main(){
  float g = fbm(vP*6.0 + vec3(uT*0.03)) * 0.7 + fbm(vP*16.0 - vec3(uT*0.05)) * 0.5;
  float mu = clamp(vN.z, 0.0, 1.0);
  vec3 c = mix(vec3(1.35,0.4,0.06), vec3(1.95,1.2,0.5), smoothstep(0.30, 0.85, g));
  float spot = smoothstep(0.64, 0.72, fbm(vP*3.2 + 7.0));
  c *= (1.0 - 0.55*spot) * (0.40 + 0.80*pow(mu, 0.55));
  gl_FragColor = vec4(c, 1.0);
}`;

// Fresnel glow shell used for the CME shock front and the schematic magnetosphere.
const shellVert = `varying vec3 vN;
void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const shellFrag = `varying vec3 vN; uniform vec3 uColor; uniform float uOp;
void main(){ float f = pow(1.0 - abs(vN.z), 4.5); gl_FragColor = vec4(uColor * (0.5 + 1.6*f), uOp * (0.03 + 0.97*f)); }`;
const shellMat = (color: THREE.Color) => new THREE.ShaderMaterial({ vertexShader: shellVert, fragmentShader: shellFrag,
  uniforms: { uColor: { value: color }, uOp: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });

// Aurora curtains: ribbons around each geomagnetic pole. Latitude is driven by the observed G level (decorative, schematic).
const auroraVert = `attribute float ang; attribute float v; uniform float uLat; uniform float uSign; uniform float uR; varying float vV; varying float vA;
void main(){
  vec3 d = vec3(cos(uLat)*cos(ang), uSign*sin(uLat), cos(uLat)*sin(ang));
  vec3 pos = d * (uR + v*1.1); vV = v; vA = ang;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos,1.0); }`;
const auroraFrag = `varying float vV; varying float vA; uniform float uT; uniform float uOp;
${noiseGLSL}
void main(){
  float cur = 0.35 + 0.65*n(vec3(vA*9.0, uT*0.6, vV*2.0));
  float a = pow(1.0 - vV, 1.4) * cur * uOp;
  vec3 col = mix(vec3(0.1,2.0,0.8), vec3(1.1,0.3,1.6), smoothstep(0.35, 1.0, vV));
  gl_FragColor = vec4(col, a); }`;
function auroraGeometry(): THREE.BufferGeometry {
  const S = 160, ang = new Float32Array((S + 1) * 2), v = new Float32Array((S + 1) * 2), pos = new Float32Array((S + 1) * 6), idx: number[] = [];
  for (let i = 0; i <= S; i++) {
    const a = (i / S) * Math.PI * 2;
    ang[i * 2] = a; ang[i * 2 + 1] = a; v[i * 2] = 0; v[i * 2 + 1] = 1;
    if (i < S) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('ang', new THREE.BufferAttribute(ang, 1)); g.setAttribute('v', new THREE.BufferAttribute(v, 1));
  g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 10); return g;
}

export default function Scene(props: SceneProps) {
  const mount = useRef<HTMLDivElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const propsRef = useRef(props);
  propsRef.current = props;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = mount.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch { setFailed(true); return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    el.appendChild(renderer.domElement);
    renderer.domElement.setAttribute('aria-hidden', 'true');

    const scene = new THREE.Scene();
    scene.background = skyTexture();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 1000);
    const glow = glowTexture();

    // stars
    const sp = new Float32Array(2600 * 3);
    for (let i = 0; i < 2600; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(300 + Math.random() * 60);
      sp.set([v.x, v.y, v.z], i * 3);
    }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 1.4, sizeAttenuation: false, transparent: true, opacity: 0.9 })));

    // sun
    const sunMat = new THREE.ShaderMaterial({ vertexShader: sunVert, fragmentShader: sunFrag, uniforms: { uT: { value: 0 } } });
    const sun = new THREE.Mesh(new THREE.SphereGeometry(9, 64, 64), sunMat);
    sun.position.copy(SUN); scene.add(sun);
    for (const [s, o, c] of [[34, 0.4, 0xffa13a], [62, 0.14, 0xff7a1a]] as const) {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false }));
      sprite.scale.set(s, s, 1); sprite.position.copy(SUN); scene.add(sprite);
    }
    const sunLight = new THREE.PointLight(0xfff0d8, 2.2, 0, 0); sunLight.position.copy(SUN); scene.add(sunLight);
    scene.add(new THREE.AmbientLight(0x5f7fe0, 1.1));

    // earth
    const earth = new THREE.Mesh(new THREE.SphereGeometry(R_EARTH, 96, 96),
      new THREE.ShaderMaterial({ vertexShader: earthVert, fragmentShader: earthFrag, uniforms: { uLight: { value: new THREE.Vector3(-1, 0.1, 0.2) } } }));
    scene.add(earth);
    const atmo = new THREE.Mesh(new THREE.SphereGeometry(R_EARTH * 1.045, 64, 64), new THREE.MeshBasicMaterial({
      color: 0x6cc4ff, transparent: true, opacity: 0.28, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    scene.add(atmo);

    // orbit rings
    const ring = (r: number, tiltX: number, tiltZ: number, c: number) => {
      const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.012, 6, 160), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.55 }));
      m.rotation.set(tiltX, 0, tiltZ); scene.add(m);
    };
    ring(4.9, 1.1, 0.35, 0x9cc4ff); ring(6.9, 0.7, -0.6, 0xc4b5fd);

    // aurora curtains (north + south) and a schematic magnetosphere shell
    const auroraGeo = auroraGeometry();
    const auroraMats = [1, -1].map((sign) => {
      const m = new THREE.ShaderMaterial({ vertexShader: auroraVert, fragmentShader: auroraFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        uniforms: { uLat: { value: 1.17 }, uSign: { value: sign }, uR: { value: R_EARTH * 1.012 }, uT: { value: 0 }, uOp: { value: 0 } } });
      const mesh = new THREE.Mesh(auroraGeo, m); mesh.frustumCulled = false; scene.add(mesh); return m;
    });
    const magMat = shellMat(new THREE.Color(0.35, 0.8, 1.2));
    const magneto = new THREE.Mesh(new THREE.SphereGeometry(4.7, 48, 32), magMat);
    magneto.scale.set(0.82, 1, 1); magneto.position.x = 0.5; scene.add(magneto);

    // nodes
    const nodeMeshes: Record<string, THREE.Mesh> = {};
    const nodeHalos: Record<string, THREE.Sprite> = {};
    const shown: Record<string, number> = {};
    const pickables: THREE.Object3D[] = [];
    const labelEls: Record<string, HTMLDivElement> = {};
    for (const n of assumptions.nodes) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(n.domain === 'service' ? 0.13 : 0.2, 20, 20), new THREE.MeshBasicMaterial({ color: 0x3dd6f5 }));
      m.position.copy(NODE_POS[n.id]); m.userData.id = n.id; scene.add(m);
      const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0x3dd6f5, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
      h.scale.set(0.9, 0.9, 1); h.position.copy(m.position); scene.add(h);
      nodeMeshes[n.id] = m; nodeHalos[n.id] = h; shown[n.id] = 0; pickables.push(m);
      const d = document.createElement('div'); d.className = 'node-label'; d.textContent = n.label;
      labelsRef.current?.appendChild(d); labelEls[n.id] = d;
    }
    // dependency lines
    const lines: { e: (typeof assumptions.edges)[number]; line: THREE.Line }[] = [];
    for (const e of assumptions.edges) {
      const g = new THREE.BufferGeometry().setFromPoints([NODE_POS[e.from], NODE_POS[e.to]]);
      const line = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0x3dd6f5, transparent: true, opacity: 0.3 }));
      scene.add(line); lines.push({ e, line });
    }
    // CME particles
    const N = 2600;
    const seeds = new Float32Array(N * 4);
    for (let i = 0; i < N * 4; i++) seeds[i] = Math.random();
    const pos = new Float32Array(N * 3);
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const cme = new THREE.Points(pg, new THREE.PointsMaterial({ color: new THREE.Color(2.0, 0.95, 0.3), size: 0.22, map: glow, transparent: true, opacity: 0.85,
      blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true }));
    cme.frustumCulled = false; scene.add(cme);
    // CME shock front (dome facing Earth) and the eruption flare at launch
    const frontMat = shellMat(new THREE.Color(1.5, 0.75, 0.25));
    const front = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), frontMat);
    front.rotation.z = -Math.PI / 2; scene.add(front);
    const flare = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0xfff1c0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    flare.position.set(SUN.x + 9.4, 0, 0); scene.add(flare);

    // post
    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.6, 0.92);
    composer.addPass(bloom); composer.addPass(new OutputPass());

    const resize = () => {
      const w = el.clientWidth || 800, h = el.clientHeight || 600;
      renderer.setSize(w, h, false); composer.setSize(w, h);
      renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
      camera.aspect = w / h; camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize); ro.observe(el); resize();

    const ray = new THREE.Raycaster(); const mouse = new THREE.Vector2(); let px = 0, py = 0;
    const onMove = (ev: PointerEvent) => {
      const r = renderer.domElement.getBoundingClientRect();
      px = ((ev.clientX - r.left) / r.width - 0.5); py = ((ev.clientY - r.top) / r.height - 0.5);
    };
    const onClick = (ev: MouseEvent) => {
      const r = renderer.domElement.getBoundingClientRect();
      mouse.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(mouse, camera);
      const hit = ray.intersectObjects(pickables, false)[0];
      if (hit) propsRef.current.onSelect(hit.object.userData.id as string);
    };
    renderer.domElement.addEventListener('pointermove', onMove);
    renderer.domElement.addEventListener('click', onClick);

    const camFar = new THREE.Vector3(-24, 16, 92), tgtFar = new THREE.Vector3(-24, 0, 0);
    const camNear = new THREE.Vector3(-6.5, 4.2, 17), tgtNear = new THREE.Vector3(0, 0.2, 0);
    const tmp = new THREE.Vector3(); const tgt = new THREE.Vector3();
    const sunSurface = SUN.clone().add(new THREE.Vector3(9, 0, 0));
    let raf = 0; const clock = new THREE.Clock();

    const frame = () => {
      raf = requestAnimationFrame(frame);
      const p = propsRef.current; const t = clock.getElapsedTime();
      const head = Math.min(1, p.progress / IMPACT_START);
      const shell = smooth(IMPACT_START, 0.82, p.progress);
      const arr = pg.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < N; i++) {
        const r1 = seeds[i * 4], r2 = seeds[i * 4 + 1] - 0.5, r3 = seeds[i * 4 + 2] - 0.5, r4 = seeds[i * 4 + 3];
        const u = head * (0.1 + 0.9 * r1);
        const spread = 1 + u * 9;
        let x = sunSurface.x + (0 - sunSurface.x) * u;
        let y = Math.sin(Math.PI * u) * 5 + r2 * spread * (0.4 + u);
        let z = r3 * spread * (0.4 + u);
        if (shell > 0) {
          const th = r4 * Math.PI * 2, ph = Math.acos(2 * r1 - 1), rad = 4.6 + r2 * 3 + r3 * 2 + Math.sin(t * 0.8 + r4 * 6) * 0.15;
          x += (rad * Math.sin(ph) * Math.cos(th) * 0.9 - x) * shell;
          y += (rad * Math.cos(ph) - y) * shell;
          z += (rad * Math.sin(ph) * Math.sin(th) - z) * shell;
        }
        arr.setXYZ(i, x, y, z);
      }
      arr.needsUpdate = true;
      (cme.material as THREE.PointsMaterial).opacity = p.progress <= 0.001 ? 0 : 0.8 - 0.5 * shell;

      // aurora, shock front, magnetosphere, flare (all schematic; intensity driven by the observed G level)
      const tt = p.reducedMotion ? 0 : t;
      const impact = smooth(IMPACT_START, 0.85, p.progress);
      const lat = (68 - 18 * p.hazardG) * Math.PI / 180;
      for (const m of auroraMats) { m.uniforms.uT.value = tt; m.uniforms.uLat.value = lat; m.uniforms.uOp.value = Math.min(1, p.hazardG * 1.7) * impact * (p.reducedMotion ? 0.9 : 0.75 + 0.25 * Math.sin(tt * 1.7)); }
      sunMat.uniforms.uT.value = tt;
      const fx = sunSurface.x + (0 - sunSurface.x) * head, fr = 1.6 + head * 7.4;
      front.position.set(fx, Math.sin(Math.PI * head) * 5, 0); front.scale.set(fr, fr * 0.62, fr);
      frontMat.uniforms.uOp.value = p.progress <= 0.001 ? 0 : 0.85 * (1 - shell);
      const mg = smooth(IMPACT_START - 0.03, IMPACT_START + 0.07, p.progress);
      magMat.uniforms.uOp.value = mg * (0.10 + 0.22 * p.hazardG) * (p.reducedMotion ? 1 : 0.9 + 0.1 * Math.sin(tt * 2.2));
      (flare.material as THREE.SpriteMaterial).opacity = 0.95 * (1 - smooth(0.0, 0.1, p.progress));
      flare.scale.setScalar(13 + (p.reducedMotion ? 0 : Math.sin(tt * 3) * 1.2));
      // nodes
      for (const n of assumptions.nodes) {
        const target = p.exposure[n.id] ?? 0;
        shown[n.id] += (target - shown[n.id]) * 0.12;
        const [r, g, b] = expRGB(shown[n.id]);
        const col = new THREE.Color(r / 255 * 1.7, g / 255 * 1.7, b / 255 * 1.7);
        (nodeMeshes[n.id].material as THREE.MeshBasicMaterial).color.copy(col);
        (nodeHalos[n.id].material as THREE.SpriteMaterial).color.setRGB(r / 255, g / 255, b / 255);
        const sel = p.selected === n.id;
        const pulse = sel ? 1.5 + 0.25 * Math.sin(t * 5) : 1.0 + shown[n.id] * 0.5;
        nodeHalos[n.id].scale.setScalar(0.9 * pulse);
        nodeMeshes[n.id].scale.setScalar(sel ? 1.35 : 1);
      }
      for (const { e, line } of lines) {
        const v = shown[e.from] ?? 0; const [r, g, b] = expRGB(v);
        const m = line.material as THREE.LineBasicMaterial; m.color.setRGB(r / 255, g / 255, b / 255); m.opacity = 0.22 + 0.7 * v * e.weight;
      }
      // camera
      const k = smooth(IMPACT_START - 0.2, IMPACT_START + 0.12, p.progress);
      tmp.lerpVectors(camFar, camNear, k); tgt.lerpVectors(tgtFar, tgtNear, k);
      if (!p.reducedMotion) { tmp.x += px * 3; tmp.y += -py * 2; }
      camera.position.copy(tmp); camera.lookAt(tgt);
      sun.scale.setScalar(1 + (p.reducedMotion ? 0 : Math.sin(t * 1.3) * 0.012));
      composer.render();

      // labels
      const w = el.clientWidth, h = el.clientHeight;
      for (const n of assumptions.nodes) {
        const v = NODE_POS[n.id].clone().project(camera);
        const lab = labelEls[n.id]; if (!lab) continue;
        const vis = v.z < 1 && k > 0.5 && !hiddenByEarth(camera.position, NODE_POS[n.id]);
        lab.style.opacity = vis ? (p.selected === n.id ? '1' : '0.85') : '0';
        const nx = (v.x * 0.5 + 0.5) * w; const lw = lab.offsetWidth || 90;
        const lx = nx + 12 + lw > w - 6 ? nx - 12 - lw : nx + 12; // flip to the left side near the right edge
        lab.style.transform = `translate(${lx}px, ${(-v.y * 0.5 + 0.5) * h - 8}px)`;
      }
    };
    frame();
    const labelsNode = labelsRef.current;
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      renderer.domElement.removeEventListener('pointermove', onMove);
      renderer.domElement.removeEventListener('click', onClick);
      composer.dispose(); renderer.dispose();
      if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement);
      if (labelsNode) labelsNode.innerHTML = '';
    };
  }, []);

  return (
    <div className="scene" ref={mount}>
      <div className="labels" ref={labelsRef} aria-hidden="true" />
      {failed && <div className="scene-fallback" role="status">3D view unavailable on this device (WebGL off). All panels still work.</div>}
    </div>
  );
}
