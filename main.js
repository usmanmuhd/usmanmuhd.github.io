const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
const motion = document.documentElement.classList.contains('motion');

/* ---------- Page: reveals, counters, scroll-lit paragraph ---------- */
if (motion) {
  const seen = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    seen.unobserve(e.target); e.target.classList.add('in');
    for (const b of $$('[data-n]', e.target)) {
      const t0 = performance.now(), n = +b.dataset.n;
      (function f(t) { const k = clamp((t - t0) / 1500); b.textContent = Math.round(n * (1 - (1 - k) ** 4)) + (b.dataset.s || ''); if (k < 1) requestAnimationFrame(f) })(t0);
    }
  }), { threshold: .15 });
  $$('main>section h2,article,.jobs li,dl>div,footer>*').forEach(e => { e.classList.add('rv'); if (e.matches('.jobs li,dl>div')) e.style.setProperty('--d', [...e.parentNode.children].indexOf(e) % 4); seen.observe(e) });
  const say = $('.words'); say.innerHTML = say.textContent.split(' ').map(w => `<span>${w}</span>`).join(' ');
}
const words = $$('.words span');

/* ---------- Light and dark ---------- */
const root = document.documentElement, themeBtn = $('#theme'), sysDark = matchMedia('(prefers-color-scheme:dark)');
const isDark = () => (root.dataset.theme || (sysDark.matches ? 'dark' : 'light')) === 'dark';
let night = isDark() ? 1 : 0;
function paintTheme() {
  const d = isDark();
  themeBtn.innerHTML = `<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">${d ? '<circle cx="10" cy="10" r="3.6" fill="currentColor"/><path d="M10 1.8v1.6M10 16.6v1.6M1.8 10h1.6M16.6 10h1.6M4.2 4.2l1.1 1.1M14.7 14.7l1.1 1.1M4.2 15.8l1.1-1.1M14.7 5.3l1.1-1.1"/>' : '<path fill="currentColor" stroke="none" d="M16.9 12.4A7.4 7.4 0 0 1 7.6 3.1a7.4 7.4 0 1 0 9.3 9.3z"/>'}</svg>`;
  themeBtn.title = d ? 'Switch to light mode' : 'Switch to dark mode';
  themeBtn.setAttribute('aria-label', themeBtn.title);
  if (!motion) night = d ? 1 : 0;
}
paintTheme();
themeBtn.onclick = () => { root.dataset.theme = isDark() ? 'light' : 'dark'; try { localStorage.setItem('theme', root.dataset.theme) } catch {} paintTheme(); wake() };
sysDark.addEventListener('change', () => { paintTheme(); wake() });

/* ---------- Phone menu ---------- */
const bar = $('header'), menu = $('#menu');
const openMenu = on => { bar.classList.toggle('open', on); menu.setAttribute('aria-expanded', on) };
menu.onclick = () => openMenu(!bar.classList.contains('open'));
addEventListener('click', e => { if (!bar.contains(e.target) || e.target.closest('header a')) openMenu(false) });
// Jump to sections without adding #section to the address. The links still work without JavaScript.
addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'), to = a && document.getElementById(a.hash.slice(1));
  if (!to || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  to.tabIndex = -1;
  to.focus({ preventScroll: true });
  to.scrollIntoView();
});
addEventListener('load', async () => {
  if (!location.hash) return;
  await document.fonts.ready;
  document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
  history.replaceState(null, '', location.pathname + location.search);
});
addEventListener('keydown', e => { if (e.key == 'Escape' && bar.classList.contains('open')) { openMenu(false); menu.focus() } });

/* ---------- Scene: one set of blocks that rearranges into a different system for each project ---------- */
const stage = $('.stage'), canvas = $('canvas'), steps = $$('.step'), scene = $('.scene');
const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'high-performance' });
let draw = () => {};

if (gl) {
  let seed = 23; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const N = 118, rand = Array.from({ length: N }, () => [rnd(), rnd(), rnd(), rnd()]);
  const white = [.98, .98, .97], stone = [.79, .82, .8], signal = [.94, .3, .14], deep = [.1, .2, .165], green = [.27, .47, .39], slab = [.93, .94, .925];
  const blend = (a, b, t) => a.map((v, i) => mix(v, b[i], t));

  /* Each layout lists blocks as [x, bottom, z, width, height, depth, turn, colour, light]. The first six are the ground slabs. */
  const build = fill => (p, t) => { const o = []; fill((x, y, z, w, h, d, c, g = 0, r = 0) => o.push([x, y, z, w, h, d, r, c, g]), p, t); while (o.length < N) o.push([0, -.6, 0, 0, 0, 0, 0, slab, 0]); return o };
  const ground = (b, w, d) => { b(0, -1.1, 0, w, 1.1, d, slab); for (let i = 0; i < 5; i++) b(0, -.8, 0, w * .5, .5, d * .5, slab) };

  const tower = []; // the assembled system in the opening scene
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
    const n = Math.max(1, Math.round(4.6 - (i + j) * .55 + rnd() * 1.3)); let y = 0;
    for (let k = 0; k < n; k++) {
      const v = rnd(), h = [.55, 1.05, 1.6, 2.1][rnd() * 4 | 0], c = v < .4 ? white : v < .58 ? stone : v < .74 ? deep : v < .9 ? signal : green, s = k && rnd() < .3 ? 1.7 : 2.65;
      if (tower.length < 100) tower.push([i * 3 - 6, y, j * 3 - 6, s, h, s, c, c === signal ? 1 : 0]); y += h + .05;
    }
  }
  const path = [[-9, -3.6], [-6, -3.6], [-3, -.6], [0, 2.4], [3, 2.4], [6, -.6], [9, -.6]].map(([x, z], i) => [x, z, .5 + i * .42]);
  const isles = [[-10.5, -6.5], [1.5, -11], [11.5, -3.5], [7.5, 8.5], [-7, 8.5]];

  const layouts = [
    build((b, p, t) => { // opening: a finished system, with room for one more part
      ground(b, 17.4, 17.4);
      tower.forEach(q => b(...q));
      b(6, 3.6 + Math.sin(t * .9) * .55, 3, 2.65, 1.3, 2.65, green, .25);
    }),
    build((b, p, t) => { // guided workflow: the unit moves through the steps, each one adds a page to the record
      ground(b, 24, 16.5);
      const k = clamp(p * 1.12) * 6, i = Math.min(5, k | 0), f = ease(clamp((k - i) * 1.5 - .25));
      path.forEach(([x, z, h], j) => { const on = ease(clamp(k - j + .6)); b(x, 0, z, 2.5, h, 2.5, blend(white, signal, on), on * .9) });
      path.forEach(([x, z], j) => { for (const s of [-1, 1]) b(x, 0, z + s * 3, 2.1, .3 + rand[j][s > 0 ? 1 : 0] * .3, 2.1, stone) });
      const a = path[i], c = path[i + 1]; b(mix(a[0], c[0], f), mix(a[2], c[2], f) + Math.sin(f * Math.PI) * 1.1 + .06, mix(a[1], c[1], f), 1.35, 1.1, 1.35, green, .3, f * Math.PI / 2);
      for (let j = 0; j < 7; j++) { const q = ease(clamp(k - j + .4)); b(-8.4, .05 + j * .27 + (1 - q) * 4, 5.6, 3.3 * q, .2, 2.7 * q, j % 2 ? white : stone, 0, (rand[j][0] - .5) * .16) }
    }),
    build((b, p) => { // Quality Portal: each team's part drops onto a shared foundation
      ground(b, 21.5, 17); b(0, 0, 0, 19.4, .8, 14.8, deep);
      for (let m = 0; m < 12; m++) {
        const q = clamp((p * 1.15 - (m * 5 % 12) / 12 * .82) / .16), e = 1 - (1 - q) ** 3, y = .85 + (1 - e) * 9, s = clamp(q * 5), x = (m % 4) * 4.7 - 7.05, z = (m / 4 | 0) * 4.7 - 4.7, c = [white, signal, green, stone][(m * 3 + (m / 4 | 0)) % 4], g = c === signal ? .9 : 0;
        b(x, y, z, 4.1 * s, .55, 4.1 * s, c, g);
        if (m % 3 == 0) for (let j = 0; j < 3; j++) b(x - 1.1 + j * 1.1, y + .6, z, .75 * s, 1 + j * .85, 2.4 * s, j == 1 ? deep : white);
        else if (m % 3 == 1) { b(x, y + .6, z - .9, 3 * s, 2.1, .7 * s, white); b(x - .8, y + .6, z + .9, 1.3 * s, .7, 1.3 * s, green); b(x + .9, y + .6, z + .9, 1.2 * s, .4, 1.2 * s, signal, .8) }
        else for (let j = 0; j < 3; j++) b(x, y + .6 + j * .5, z, (3 - j * .55) * s, .42, (3 - j * .55) * s, j == 2 ? signal : white, j == 2 ? .8 : 0);
      }
    }),
    build((b, p, t) => { // search: records from three sources (one per row, each its own colour) that don't line up, until they are captured the same way
      ground(b, 23, 16);
      const mess = 1 - ease(clamp((p - .55) / .35));
      for (let s = 0; s < 15; s++) for (let j = 0; j < 6; j++) {
        const r = rand[(s * 6 + j) % N], hit = r[3] > .72 ? Math.pow(.5 + .5 * Math.sin(t * (1 + r[0]) + r[1] * 40), 3) : 0, row = Math.pow(.5 + .5 * Math.sin(t * 1.3 - (s % 5) * .8 - j * .5), 6), g = mix(row * .9, hit, mess);
        b((s % 5) * 4.3 - 8.6 + (r[0] - .5) * 1.7 * mess, .1 + j * (.5 + .16 * mess), (s / 5 | 0) * 4.7 - 4.7 + (r[1] - .5) * 1.5 * mess, mix(3, 1.7 + r[2] * 1.8, mess), .42, mix(2.6, 1.4 + r[0] * 1.6, mess), blend(blend(r[1] > .55 ? white : stone, [white, green, stone][s / 5 | 0], mess), signal, clamp(g * 1.4)), g, (r[2] - .5) * 1.7 * mess);
      }
    }),
    build((b, p, t) => { // deployment: packages cross to isolated factories, each with its own local cache
      b(0, -1.1, 0, 6.6, 1.1, 6.6, slab); isles.forEach(([x, z]) => b(x, -1.1, z, 7, 1.1, 5.8, slab));
      b(0, 0, 0, 4.4, 1.3, 4.4, deep); b(0, 1.35, 0, 3.4, 1.2, 3.4, white); b(0, 2.6, 0, 2.4, 1.1, 2.4, signal, .9);
      isles.forEach(([x, z], i) => {
        const on = ease(clamp(p * 1.3 * 5 - i + .2));
        b(x - 1, 0, z - .9, 4, 1.7, 2.6, white); for (let j = 0; j < 3; j++) b(x - 2.3 + j * 1.3, 1.72, z - .9, .85, .7, 2.3, stone);
        b(x + 2.2, 0, z - 1.5, .85, 3.4, .85, deep); b(x + 2.1, 0, z + 1.2, 1.5, 1.3, 1.5, blend(stone, signal, on), on);
        for (let j = 0; j < 3; j++) b(x - 2.3 + j * 1.35, 0, z + 1.6, .9, .6, .9, blend(stone, green, on));
        for (let j = 0; j < 2; j++) { const f = (t * .2 + j * .5 + i * .23) % 1, s = on * Math.min(1, f * 8, (1 - f) * 8); b((x + 2.1) * f, mix(3.7, 1.3, f) + Math.sin(f * Math.PI) * 4.2, (z + 1.2) * f, .8 * s, .8 * s, .8 * s, green, .5, f * 3) }
      });
    })];
  const pins = [[], [['Unit to diagnose', o => [o[27][0], o[27][1] + 2.1, o[27][2]]], ['One record, many reports', () => [-8.4, 3.2, 5.6]]],
    [['Shared foundation', () => [1, -.3, 8.6]], ['One team’s part', () => [7, 4.4, -4.7]]],
    [['3 data sources', () => [-8.6, 5, -4.7]]],
    [['Isolated factory', () => [-10.5, 4.6, -6.5]], ['Local cache', () => [9.6, 2.7, 9.7]]]]
    .map(l => l.map(([text, at], n) => { const el = document.createElement('span'); el.className = n ? 'pin extra' : 'pin'; el.textContent = text; stage.append(el); return { el, at } }));

  /* A box whose edges stay evenly rounded at any size: each vertex keeps its corner and its normal */
  const mesh = [], g = [[-1, -1], [-1, -.45], [-1, 0], [1, 0], [1, .45], [1, 1]];
  for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++)
    for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
      const U = g[i + a], V = g[j + b], c = [], n = []; c[ax] = s; n[ax] = s; c[(ax + 1) % 3] = U[0]; n[(ax + 1) % 3] = U[1]; c[(ax + 2) % 3] = V[0]; n[(ax + 2) % 3] = V[1];
      const l = Math.hypot(...n); mesh.push(...c, ...n.map(v => v / l));
    }
  const place = `layout(location=0) in vec3 c; layout(location=1) in vec3 n; layout(location=2) in vec4 a; layout(location=3) in vec4 b; layout(location=4) in vec4 k;
  mat2 turn(float r){ float s=sin(r), q=cos(r); return mat2(q,-s,s,q); }
  vec3 world(){ vec3 h=b.xyz*.5; float r=min(.075,min(h.x,min(h.y,h.z))*.9); vec3 q=c*(h-r)+n*r; q.y+=h.y; q.xz=turn(a.w)*q.xz; return q+a.xyz; }`;
  const make = (v, f) => { const pr = gl.createProgram(); for (const [t, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(t); gl.shaderSource(s, '#version 300 es\nprecision highp float;precision highp sampler2DShadow;\n' + src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(pr, s) } gl.linkProgram(pr); const at = {}; return [pr, n => n in at ? at[n] : at[n] = gl.getUniformLocation(pr, n)] };
  const shade = `uniform sampler2DShadow map; uniform mat4 S;
  float sun(vec3 w, float wide){ vec3 q=(S*vec4(w,1.)).xyz*.5+.5; float s=0.; for(int i=-2;i<=2;i++) for(int j=-2;j<=2;j++) s+=texture(map,vec3(q.xy+vec2(i,j)*wide/2048.,q.z-.0016)); return s/25.; }`;
  const [depth, dU] = make(`${place} uniform mat4 S; void main(){ gl_Position=S*vec4(world(),1.); }`, `void main(){}`);
  const [main, mU] = make(`${place} uniform mat4 M; uniform vec2 shift; out vec3 W,X,C; out float G,Y; void main(){ W=world(); X=n; X.xz=turn(a.w)*n.xz; C=k.rgb; G=b.w; Y=c.y*.5+.5; gl_Position=M*vec4(W,1.); gl_Position.xy+=shift*gl_Position.w; }`,
    `${shade} in vec3 W,X,C; in float G,Y; uniform vec3 L,eye; uniform float night; uniform vec4 lamp[8]; out vec4 o;
    void main(){ vec3 n=normalize(X), h=normalize(L+normalize(eye-W)); float d=max(dot(n,L),0.), s=d>0.?sun(W+n*.06,1.3):0.;
      vec3 sky=mix(vec3(.62,.64,.64),vec3(.15,.19,.18),night), up=mix(vec3(.12,.12,.11),vec3(.05,.045,.05),night), key=mix(vec3(.36,.35,.33),vec3(.19,.22,.21),night);
      vec3 light=sky+up*n.y+key*d*s*1.25; light*=mix(.86,1.,smoothstep(0.,1.,Y));
      for(int i=0;i<8;i++){ vec3 v=lamp[i].xyz-W; float r=dot(v,v); light+=vec3(1.,.72,.32)*lamp[i].w*(.35+.65*max(dot(n,normalize(v)),0.))/(1.+r*.32)*mix(.05,.95,night); }
      vec3 c=C*light+pow(max(dot(n,h),0.),40.)*s*.06; c=mix(c,mix(C*1.06,vec3(1.,.83,.45),night*.75),G*mix(.18,.92,night)); c/=max(1.,max(c.r,max(c.g,c.b))*.985); o=vec4(c,1.); }`);
  const [floor, fU] = make(`uniform mat4 M; uniform vec2 shift; out vec3 W; void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; W=vec3(q.x*34.,-1.9,q.y*34.); gl_Position=M*vec4(W,1.); gl_Position.xy+=shift*gl_Position.w; }`,
    `${shade} in vec3 W; uniform float night; out vec4 o; void main(){ float a=(1.-sun(W,3.5))*mix(.2,.42,night)*(1.-smoothstep(22.,32.,length(W.xz))); o=vec4(vec3(.03,.1,.075)*(1.-night)*a,a); }`);

  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const attr = (list, stride, div) => { for (const [i, n, o] of list) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride * 4, o * 4); gl.vertexAttribDivisor(i, div) } };
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mesh), gl.STATIC_DRAW); attr([[0, 3, 0], [1, 3, 3]], 6, 0);
  const data = new Float32Array(N * 12); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW); attr([[2, 4, 0], [3, 4, 4], [4, 4, 8]], 12, 1);
  const bare = gl.createVertexArray(), tex = gl.createTexture(), fb = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 2048, 2048);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
  gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), unit = a => { const l = Math.hypot(...a); return a.map(v => v / l) }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const mul = (a, b) => { const o = []; for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o.push(a[r] * b[c * 4] + a[r + 4] * b[c * 4 + 1] + a[r + 8] * b[c * 4 + 2] + a[r + 12] * b[c * 4 + 3]); return o };
  const look = (eye, tgt) => { const z = unit(sub(eye, tgt)), x = unit(cross([0, 1, 0], z)), y = cross(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1] };
  const L = unit([-.55, 1, .42]), S = mul([1 / 25, 0, 0, 0, 0, 1 / 25, 0, 0, 0, 0, -1 / 50, 0, 0, 0, 0, 1], look(L.map(v => v * 5), [0, 0, 0]));
  /* Camera for each layout: turn, tilt, distance, height of the target */
  const cams = [[.72, .5, 70, 3.4], [.42, .74, 101, .4], [.68, .72, 97, 1], [.5, .7, 100, 1], [.3, .8, 110, 0]];

  /* On phones the model is sized and centred to fit between the top bar and the text, whatever the screen height */
  const BAR = 72, eyeAt = (yaw, tilt, dist, ty) => [Math.sin(yaw) * Math.cos(tilt) * dist, ty + Math.sin(tilt) * dist, Math.cos(yaw) * Math.cos(tilt) * dist];
  const zoom = 1 / Math.tan(.17), bounds = cams.map(([yaw, tilt, dist, ty], i) => {
    const V = look(eyeAt(yaw, tilt, dist, ty), [0, ty, 0]), r = [9, -9, 9, -9];
    for (const [x, y, z, w, h, d] of layouts[i](1, 2)) if (w) for (const a of [-.5, .5]) for (const b of [0, 1]) for (const c of [-.5, .5]) {
      const q = [x + a * w, y + b * h, z + c * d], [X, Y, Z] = [0, 1, 2].map(n => V[n] * q[0] + V[n + 4] * q[1] + V[n + 8] * q[2] + V[n + 12]), u = zoom * X / -Z, v = zoom * Y / -Z;
      r[0] = Math.min(r[0], u); r[1] = Math.max(r[1], u); r[2] = Math.min(r[2], v); r[3] = Math.max(r[3], v);
    }
    return r;
  });
  let fits = [], fitKey = '';
  const measure = (W, H) => {
    const heads = steps.map(s => s.firstElementChild.firstElementChild.offsetTop), key = [W, H, ...heads].join();
    if (key == fitKey) return; fitKey = key;
    fits = bounds.map(([x0, x1, y0, y1], i) => {
      const top = BAR + (i ? 40 : 14), end = Math.max(top + 90, heads[i] - 16), k = Math.max((x1 - x0) * H / W / 1.88, (y1 - y0) * H / (end - top) / 2);
      steps[i].style.setProperty('--cut', heads[i] + 'px');
      return [k, -(x0 + x1) * H / W / 2 / k, 1 - (top + end) / H - (y0 + y1) / 2 / k];
    });
  };

  draw = (at, p, intro, time, mx, my) => {
    const w0 = isDark() ? 1 : 0; night = motion ? night + (w0 - night) * .06 : w0;
    const small = innerWidth <= 820, dpr = Math.min(devicePixelRatio || 1, 1.75), w = canvas.clientWidth * dpr | 0, h = canvas.clientHeight * dpr | 0;
    if (canvas.width != w || canvas.height != h) { canvas.width = w; canvas.height = h }
    const i = Math.min(3, at | 0), f = at - i, A = layouts[i](p[i], time), B = f > 0 ? layouts[i + 1](p[i + 1], time) : A, lamps = [];
    for (let j = 0; j < N; j++) {
      const a = A[j], b = B[j], r = rand[j][0], e = ease(clamp(f * 1.7 - r * .7)), air = Math.sin(e * Math.PI) * (j < 6 ? 0 : 2 + r * 3), q = 1 - (1 - clamp(intro * 1.9 - r * .5 - a[1] * .05)) ** 4, o = j * 12;
      for (let n = 0; n < 7; n++) data[o + (n < 3 ? n : n < 6 ? n + 1 : 3)] = mix(a[n], b[n], e);
      data[o + 1] += air + (j < 6 ? (q - 1) * 5 : (1 - q) * 14); data[o + 7] = mix(a[8], b[8], e);
      if (q <= .001) data[o + 4] = data[o + 5] = data[o + 6] = 0;
      for (let n = 0; n < 3; n++) data[o + 8 + n] = mix(a[7][n], b[7][n], e);
      const pow = data[o + 7] * Math.min(1, data[o + 4] * data[o + 6] * .3); if (pow > .15) lamps.push([data[o], data[o + 1] + data[o + 5] + .5, data[o + 2], pow]);
    }
    lamps.sort((a, b) => b[3] - a[3]); while (lamps.length < 8) lamps.push([0, 0, 0, 0]);
    // The turn is stored in the fourth slot of the position, so the shader reads size from the next three
    gl.bindVertexArray(vao); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, 2048, 2048); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(depth); gl.uniformMatrix4fv(dU('S'), false, S); gl.drawArraysInstanced(gl.TRIANGLES, 0, mesh.length / 6, N);

    const e = ease(clamp(f)), c = cams[i].map((v, j) => mix(v, cams[Math.min(4, i + 1)][j], e)), asp = w / h;
    if (small) measure(canvas.clientWidth, canvas.clientHeight);
    const fit = small ? fits[i].map((v, j) => mix(v, fits[Math.min(4, i + 1)][j], e)) : [Math.max(1, 1.58 / asp), mix(.5, .46, ease(clamp(at))), -.03];
    const yaw = c[0] + Math.sin(time * .17) * .06 + mx * .22, tilt = c[1] - my * .1, dist = c[2] * fit[0];
    const tgt = [0, c[3], 0], eye = eyeAt(yaw, tilt, dist, c[3]), z = zoom, n = 10, far = 700, sx = fit[1], sy = fit[2];
    const M = mul([z / asp, 0, 0, 0, 0, z, 0, 0, 0, 0, (far + n) / (n - far), -1, 0, 0, 2 * far * n / (n - far), 0], look(eye, tgt));
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(main); gl.uniformMatrix4fv(mU('M'), false, M); gl.uniformMatrix4fv(mU('S'), false, S); gl.uniform2f(mU('shift'), sx, sy); gl.uniform3f(mU('L'), ...L); gl.uniform3f(mU('eye'), ...eye); gl.uniform1f(mU('night'), night); gl.uniform4fv(mU('lamp'), lamps.slice(0, 8).flat());
    gl.drawArraysInstanced(gl.TRIANGLES, 0, mesh.length / 6, N);
    gl.useProgram(floor); gl.bindVertexArray(bare); gl.enable(gl.BLEND); gl.depthMask(false);
    gl.uniformMatrix4fv(fU('M'), false, M); gl.uniformMatrix4fv(fU('S'), false, S); gl.uniform2f(fU('shift'), sx, sy); gl.uniform1f(fU('night'), night); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.depthMask(true); gl.disable(gl.BLEND);

    pins.forEach((l, k) => l.forEach(({ el, at: where }) => {
      const show = clamp(1 - Math.abs(at - k) * 5); el.style.opacity = show; if (!show) return;
      const q = where(k == i ? A : B), v = [0, 1, 3].map(r => M[r] * q[0] + M[r + 4] * q[1] + M[r + 8] * q[2] + M[r + 12]), W = canvas.clientWidth, H = canvas.clientHeight, half = el.offsetWidth / 2 + 10;
      const X = Math.min(W - half, Math.max(half, ((v[0] / v[2] + sx) * .5 + .5) * W)) + canvas.offsetLeft, Y = Math.max(BAR + el.offsetHeight + 22, (.5 - (v[1] / v[2] + sy) * .5) * H + canvas.offsetTop); // never under the top bar
      el.style.transform = `translate(${X}px,${Y}px) translate(-50%,-100%) translateY(-14px)`;
    }));
  };
}

/* ---------- One loop drives everything from the scroll position ---------- */
let mx = 0, my = 0, px = 0, py = 0, sy = scrollY, t0 = 0, raf = 0;
addEventListener('pointermove', e => { if (e.pointerType != 'touch') { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5 } }, { passive: true });
function frame(now) {
  raf = 0; t0 ||= now;
  const H = innerHeight, y = scrollY, time = motion ? (now - t0) / 1000 : 2;
  sy = !motion || Math.abs(y - sy) > H * 2 ? y : sy + (y - sy) * .13;
  px += (mx - px) * .05; py += (my - py) * .05;
  if (sy < scene.offsetHeight) {
    let at = 0;
    steps.forEach((s, i) => {
      const top = s.offsetTop, end = top + s.offsetHeight, box = s.firstElementChild;
      if (i < steps.length - 1 && sy >= top) at = i + clamp((sy - (end - H)) / H);
      if (motion) { box.classList.toggle('on', sy > top - H * .35 && sy < end - H * .72); box.classList.toggle('gone', sy >= end - H * .72) }
    });
    // How far through each step we are, from 0 to 1
    const p = steps.map(s => clamp((sy - s.offsetTop + H * .15) / (s.offsetHeight - H * 1.1)));
    stage.dataset.k = Math.round(at);
    draw(at, p, motion ? clamp(time / 2.6) : 1, time, motion ? px : 0, motion ? py : 0);
  }
  if (motion) {
    const b = $('.words').getBoundingClientRect(), k = (H * .85 - b.top) / (b.height + H * .08) * (words.length + 6);
    if (b.top < H * 1.2 && b.bottom > -H) words.forEach((w, i) => w.style.setProperty('--o', mix(.16, 1, clamp((k - i) / 6)).toFixed(2)));
    wake();
  }
}
const wake = () => { raf ||= requestAnimationFrame(frame) };
if (!motion) { addEventListener('scroll', wake, { passive: true }) }
addEventListener('resize', wake);
wake();
