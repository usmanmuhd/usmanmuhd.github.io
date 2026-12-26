const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
const motion = document.documentElement.classList.contains('motion');

const toggle = $('#motion');
toggle.innerHTML = `<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="${motion ? 'M4 3h3v10H4zM9 3h3v10H9z' : 'M5 2.5v11l8-5.5z'}"/></svg>`;
toggle.title = motion ? 'Pause animation' : 'Play animation';
toggle.setAttribute('aria-label', toggle.title);
toggle.onclick = () => { try { localStorage.setItem('motion', motion ? 'off' : 'on') } catch {} location.reload() };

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
  $$('main>section h2,article,.note,.jobs li,dl>div,footer>*').forEach(e => { e.classList.add('rv'); if (e.matches('.jobs li,dl>div')) e.style.setProperty('--d', [...e.parentNode.children].indexOf(e) % 4); seen.observe(e) });
  const say = $('.words'); say.innerHTML = say.textContent.split(' ').map(w => `<span>${w}</span>`).join(' ');
}
const words = $$('.words span');

/* ---------- Scene: one circuit board, behaving differently for each project ---------- */
const canvas = $('canvas'), steps = $$('.step'), scene = $('.scene');
const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
let draw = () => {};

if (gl) {
  const W = 44, D = 30, F = { x: 27, z: 13, w: 3, d: 3 };           // board size and the faulty chip, in cells
  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const used = new Uint8Array(W * D), parts = [];
  /* e: the step (0 to 1) at which a part is ruled out */
  const ruledOut = (x, z) => { const s = x < 13 ? 1 : z > 22 ? 2 : x > 36 ? 3 : z < 6 ? 4 : Math.hypot(x - F.x - 1.5, z - F.z - 1.5) > 6 ? 5 : 6; return (s - rnd() * .5) / 6 };
  function put(x, z, w, d, h, kind) {
    if (x + w > W - 1 || z + d > D - 1) return;
    for (let i = x; i < x + w; i++) for (let j = z; j < z + d; j++) if (used[i + j * W]) return;
    for (let i = x; i < x + w; i++) for (let j = z; j < z + d; j++) used[i + j * W] = 1;
    parts.push(x + w / 2 - W / 2, z + d / 2 - D / 2, w - .3, d - .3, h, ruledOut(x + w / 2, z + d / 2), rnd(), kind);
  }
  parts.push(0, 0, W + 1, D + 1, .5, 9, 0, 2);                       // the board itself
  put(F.x, F.z, F.w, F.d, .9, 1);
  put(8, 9, 6, 6, 1.1, 0); put(17, 17, 5, 5, .9, 0); put(34, 4, 5, 5, 1, 0); put(18, 4, 4, 6, .8, 0); put(35, 18, 4, 7, .9, 0);
  for (let i = 0; i < 6; i++) put(2 + i * 3, 25, 2, 4, 2.2, 0);       // a row of ports
  for (let i = 0; i < 7; i++) put(23 + i * 2, 8, 1, 4, .5, 0);        // memory
  for (let i = 0; i < 70; i++) put(1 + rnd() * (W - 3) | 0, 1 + rnd() * (D - 3) | 0, 1 + rnd() * 2.4 | 0, 1 + rnd() * 2.4 | 0, .35 + rnd() * .9, 0);
  for (let x = 1; x < W - 1; x++) for (let z = 1; z < D - 1; z++) if (rnd() < .5) put(x, z, 1, 1, .2 + rnd() * rnd() * 1.3, 0);

  const cube = []; // position and normal for each face
  for (const [n, u, v] of [[[0, 1, 0], [1, 0, 0], [0, 0, 1]], [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 1, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [1, 0, 0], [0, 1, 0]]])
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) cube.push(...n.map((c, i) => (c + u[i] * a + v[i] * b) / 2), ...n);

  const vs = `#version 300 es
  layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec4 a; layout(location=3) in vec4 b;
  uniform mat4 V, P; uniform vec2 shift; uniform float intro, narrow, lift, glow, build, grow;
  out vec3 N, W; out vec2 uv; out vec4 info; out vec2 size; out float off, fresh;
  void main(){
    N=n; uv=p.xz+.5; size=a.zw;
    off = b.w<.5 ? smoothstep(b.y-.1,b.y,narrow) : 0.;
    float t = clamp(intro*2.1 - (length(a.xy)/26.+b.z*.35),0.,1.), e = 1.-pow(1.-t,4.);
    float h = b.x*mix(1.,.3,off);
    // Quality Portal: twelve modules rise one at a time from a shared base
    vec2 m = clamp(floor((a.xy+vec2(22.,15.))/vec2(11.,10.)),vec2(0.),vec2(3.,2.));
    float turn = mod((m.x+4.*m.y)*5.,12.)/12.*.86, up = smoothstep(turn,turn+.13,grow);
    fresh = b.w>1.5 ? 0. : build*up*(1.-.65*smoothstep(turn+.13,turn+.4,grow));
    if(b.w<1.5) h *= mix(1.,mix(.1,1.5,up),build);
    vec3 q = vec3(p.x*a.z, (p.y+.5)*h, p.z*a.w);
    if(b.w>1.5) q.y -= b.x; else { q *= smoothstep(0.,.12,t); q.y += (1.-e)*13.; }
    if(b.w>.5&&b.w<1.5) q.y += lift*3.2;
    W = q+vec3(a.x,0.,a.y); info=vec4(b.w,b.z,p.y+.5,e);
    gl_Position = P*V*vec4(W,1.); gl_Position.xy += shift*gl_Position.w;
  }`;
  const fs = `#version 300 es
  precision highp float; in vec3 N, W; in vec2 uv; in vec4 info; in vec2 size; in float off, fresh; out vec4 o;
  uniform vec3 eye; uniform vec2 fault; uniform float time, glow, sweep, sweepX, lift, far, search, reach, spread;
  const vec3 deep=vec3(.0235,.133,.18), hot=vec3(1.,.31,.33);
  void main(){
    vec3 L=normalize(vec3(-.55,.9,.35)), E=normalize(eye-W), H=normalize(L+E);
    float d=max(dot(N,L),0.), s=pow(max(dot(N,H),0.),38.);
    float k=info.x; vec3 c;
    float df=length(W.xz-fault);
    if(k>1.5){ // board, with fine traces
      vec2 g=abs(fract(W.xz*vec2(.5,1.))-.5); float aa=fwidth(W.z)*1.2;
      float lane=step(.52,fract(sin(floor(W.z)*12.9)*43758.5)), tr=(1.-smoothstep(.03,.03+aa,g.y))*lane;
      c=vec3(.035,.23,.29)+tr*vec3(.03,.13,.15); if(N.y<.5) c*=.6;
      c+=hot*glow*(1.-lift*.35)*exp(-df*df*.045)*.75;
      s*=.25;
    } else {
      vec3 dark=vec3(.055,.17,.22), light=vec3(.62,.82,.88);
      float big=step(2.,min(size.x,size.y));
      c=mix(dark, light, big>.5?.1+.12*info.y:.12+.8*step(.62,info.y)*info.y);
      if(N.y>.5){ vec2 m=min(uv,1.-uv)*size; float edge=min(m.x,m.y);
        c*=.86+.14*smoothstep(.05,.16,edge);
        if(big>.5){ c+=.09*(1.-smoothstep(.03,.07,abs(edge-.42))); c+=.22*(1.-smoothstep(.16,.2,length(uv*size-vec2(.85)))); } }
      c*=mix(.5,1.,smoothstep(0.,.9,info.z));
      if(k>.5) c=mix(c, hot*(1.+.18*sin(time*2.6)), glow);
      else { c+=hot*glow*exp(-df*df*.05)*.35; c=mix(c, vec3(.03,.15,.195), off*.93); s*=1.-off; }
    }
    vec3 cool=vec3(.5,.88,1.);
    c+=cool*fresh*.3*(N.y>.5?1.:.45);
    if(k<1.5){ // search: a few records match reliably, many only flicker
      float v=info.y, live=v>.92?1.:v>.68?pow(.5+.5*sin(time*(.8+v*2.)+v*80.),4.)*.8:0.;
      c=mix(c,c*.42+cool*live*.85,search);
    }
    if(spread>0.){ // deployment: light spreads out from a point inside each factory
      float q=min(min(min(length(W.xz-vec2(-14.,-8.)),length(W.xz-vec2(13.,-9.))),min(length(W.xz-vec2(-2.,4.)),length(W.xz-vec2(16.,9.)))),length(W.xz-vec2(-17.,10.)));
      float R=reach*19., pulse=fract(time*.22), lit=1.-smoothstep(R-2.,R+.4,q), ring=exp(-pow(q-R,2.)*.6)*(1.-reach)+exp(-pow(q-pulse*15.,2.)*.5)*(1.-pulse)*.5*lit;
      c=mix(c,c*.5+cool*(lit*.17+ring*.7+exp(-q*q*.8)*.6)*(k>1.5?.55:1.),spread);
    }
    float x=W.x-sweepX; c+=vec3(.45,.85,1.)*sweep*(exp(-x*x*.9)*.75+exp(-max(-x,0.)*.22)*step(x,0.)*.16)*(k>1.5?.35:1.);
    vec3 r=c*(.34+.86*d)+s*vec3(.75,.93,1.)*.4;
    if(k>.5&&k<1.5) r=mix(r,c*(.72+.4*d),glow);
    float z=length(eye-W); r=mix(r,deep,smoothstep(far*.95,far*1.75,z));
    o=vec4(r,1.);
  }`;
  const prog = gl.createProgram();
  for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(prog, s) }
  gl.linkProgram(prog); gl.useProgram(prog);
  const U = n => gl.getUniformLocation(prog, n), u = Object.fromEntries(['V', 'P', 'shift', 'intro', 'narrow', 'lift', 'glow', 'eye', 'fault', 'time', 'sweep', 'sweepX', 'far', 'build', 'grow', 'search', 'reach', 'spread'].map(n => [n, U(n)]));
  const attr = (data, list, stride, div) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); for (const [i, n, o] of list) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride * 4, o * 4); gl.vertexAttribDivisor(i, div) } };
  attr(cube, [[0, 3, 0], [1, 3, 3]], 6, 0); attr(parts, [[2, 4, 0], [3, 4, 4]], 8, 1);
  gl.enable(gl.DEPTH_TEST); gl.clearColor(.0235, .133, .18, 1);
  const fx = F.x + F.w / 2 - W / 2, fz = F.z + F.d / 2 - D / 2;
  gl.uniform2f(u.fault, fx, fz);

  /* Camera for each step: yaw, pitch, distance, target x, target z. The workflow ends close to the fault. */
  const cams = [[-.62, .62, 66, 1, 0], [.12, 1.02, 61, 2, 0], [.5, .6, 64, 0, 0], [-.3, .82, 66, 0, 0], [.35, .9, 68, 0, 0]], close = [-.42, .56, 30, fx, fz];
  const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), unit = a => { const l = Math.hypot(...a); return a.map(v => v / l) }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

  draw = (at, p, intro, time, mx, my) => {
    const near = i => ease(clamp(1 - Math.abs(at - i))), leave = 1 - ease(clamp(at - 1));
    const narrow = clamp(p[1] / .7) * leave, held = ease(clamp((p[1] - .74) / .26)), lift = held * leave;
    const small = innerWidth <= 820, dpr = Math.min(devicePixelRatio || 1, 1.75), w = canvas.clientWidth * dpr | 0, h = canvas.clientHeight * dpr | 0;
    if (canvas.width != w || canvas.height != h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h) }
    const cam = i => i == 1 ? cams[1].map((v, j) => mix(v, close[j], held)) : cams[i];
    const i = Math.min(3, at | 0), to = cam(i + 1), c = cam(i).map((v, j) => mix(v, to[j], ease(clamp(at - i))));
    const yaw = c[0] + Math.sin(time * .16) * .07 + mx * .16, pitch = c[1] - my * .1, asp = w / h, dist = c[2] * (small ? 1.12 : Math.max(1.06, 1.6 / asp));
    const tgt = [c[3], lift * 2, c[4]], eye = [tgt[0] + Math.sin(yaw) * Math.cos(pitch) * dist, tgt[1] + Math.sin(pitch) * dist, tgt[2] + Math.cos(yaw) * Math.cos(pitch) * dist];
    const z = unit(sub(eye, tgt)), x = unit(cross([0, 1, 0], z)), y = cross(z, x), f = 1 / Math.tan((small ? .82 : .56) / 2), n = 1, r = 260;
    gl.uniformMatrix4fv(u.V, false, [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
    gl.uniformMatrix4fv(u.P, false, [f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (r + n) / (n - r), -1, 0, 0, 2 * r * n / (n - r), 0]);
    gl.uniform2f(u.shift, small ? 0 : .4, small ? .42 : 0);
    gl.uniform3f(u.eye, ...eye); gl.uniform1f(u.intro, intro); gl.uniform1f(u.narrow, narrow); gl.uniform1f(u.lift, lift);
    gl.uniform1f(u.glow, Math.max(near(0), clamp((narrow - .9) * 10))); gl.uniform1f(u.sweep, near(3) * .6);
    for (const [n, v] of [['build', near(2)], ['grow', p[2]], ['search', near(3)], ['reach', p[4]], ['spread', near(4)]]) gl.uniform1f(u[n], v);
    gl.uniform1f(u.sweepX, (time * 15 % 58) - 25); gl.uniform1f(u.time, time); gl.uniform1f(u.far, dist);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.drawArraysInstanced(gl.TRIANGLES, 0, 30, parts.length / 8);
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
