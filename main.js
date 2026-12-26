const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const root = document.documentElement, motion = root.classList.contains('motion');

const toggle = $('#motion');
toggle.textContent = motion ? 'Pause motion' : 'Play motion';
toggle.onclick = () => { try { localStorage.setItem('motion', motion ? 'off' : 'on') } catch {} location.reload() };

/* One train, used in the journey and the footer. Origin: centre of a car on the rail. */
const car = front => `<rect x="-42" y="-42" width="84" height="38" rx="9" fill="#fff" stroke="#111" stroke-width="4"/>
  <path d="M-40-16H40" stroke="#0a5cff" stroke-width="8"/>
  <path d="M-32-34H-14V-23H-32ZM-8-34H10V-23H-8Z" fill="#111"/><path d="M17-34H${front ? 38 : 33}V-23H17Z" fill="${front ? '#ffb400' : '#111'}"/>
  <circle cx="-24" cy="-2" r="6" fill="#111"/><circle cx="24" cy="-2" r="6" fill="#111"/>`;
const lastTrain = $('.last svg');
lastTrain.innerHTML = [50, 140, 230].map((x, i) => `<g transform="translate(${x} 46)">${car(i == 2)}</g>`).join('');

/* Monolith that splits into services */
const split = $('.split'), cubes = [];
for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) cubes.push([c - 1, r - 1]);
split.innerHTML = cubes.map(([c, r], i) => `<g data-c="${c}" data-r="${r}"><rect x="-38" y="-38" width="76" height="76" rx="8" fill="${i % 4 == 0 ? '#ffb400' : '#fff'}"/><path d="M-20-14H20M-20 2H6" stroke="#111" stroke-width="7" stroke-linecap="round"/><circle cx="20" cy="18" r="6" fill="#00a05a"/></g>`).join('');
const setSplit = t => { for (const g of split.children) { const s = 74 + 56 * t; g.setAttribute('transform', `translate(${240 + g.dataset.c * s} ${200 + g.dataset.r * s}) rotate(${(1 - t) * t * 60 * (g.dataset.c - g.dataset.r)})`) } };
setSplit(1);

if (!motion) $$('svg').forEach(s => s.pauseAnimations?.());
else start();

function start() {
  /* Headline, word by word */
  const h1 = $('h1'); h1.setAttribute('aria-label', h1.textContent);
  h1.innerHTML = h1.textContent.split(' ').map((w, i) => `<span class="m" aria-hidden="true" style="--i:${i}"><i>${w}</i></span>`).join(' ');

  /* Hero map: lines draw in, stops pop, trains run */
  for (const m of $$('.map')) {
    const paths = $$('path', m), dots = $$('circle', m);
    dots.forEach((d, i) => { d.style.setProperty('--i', i); let t = d.nextElementSibling; while (t && t.tagName == 'text') { t.style.setProperty('--i', i); t = t.nextElementSibling } });
    paths.at(-1).addEventListener('animationend', () => $$('set,animateMotion', m).forEach(a => a.beginElement()), { once: true });
    paths.forEach((p, i) => {
      p.setAttribute('pathLength', 1);
      const k = m.classList.contains('tall') ? .7 : 1;
      dots[0].insertAdjacentHTML('beforebegin', `<g opacity="0"><rect class="car" x="${-24 * k}" y="${-9 * k}" width="${48 * k}" height="${18 * k}" rx="${7 * k}"/><set attributeName="opacity" to="1" begin="indefinite"/><animateMotion dur="${6 + i * 1.5}s" begin="indefinite" repeatCount="indefinite" rotate="auto" calcMode="spline" keyTimes="0;1" keyPoints="0;1" keySplines=".4 0 .5 1" path="${p.getAttribute('d').replace('M-600', 'M-200')}"/></g>`);
    });
  }

  /* Reveals, counters, flap board */
  $$('.why li').forEach((e, i) => { e.classList.add('rv'); e.style.setProperty('--i', i) });
  $$('.senior .rv').forEach((e, i) => e.style.setProperty('--i', i));
  $$('.certs .rv').forEach((e, i) => e.style.setProperty('--i', i));
  const seen = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    seen.unobserve(e.target); e.target.classList.add('in-view');
    if (e.target.dataset.n) count(e.target);
    if (e.target.matches('dd')) flap(e.target);
    if (e.target.matches('.certs li')) setTimeout(() => e.target.classList.add('live'), 1500);
  }), { threshold: .2 });
  $$('.rv,[data-n]').forEach(e => seen.observe(e));

  function count(el) {
    const n = +el.dataset.n, t0 = performance.now();
    (function step(t) { const k = clamp((t - t0) / 1400, 0, 1); el.textContent = Math.round(n * (1 - (1 - k) ** 4)); if (k < 1) requestAnimationFrame(step) })(t0);
  }
  for (const dd of $$('.board dd')) {
    const text = dd.textContent;
    dd.innerHTML = `<span class="sr">${text}</span><span class="t" aria-hidden="true">${text.split(', ').map(w => `<span class="wd">${[...w].map(c => c == ' ' ? '<i style="background:none;width:6px"></i>' : `<i>${c}</i>`).join('')}</span>`).join('')}</span>`;
    seen.observe(dd);
  }
  function flap(dd) {
    const abc = 'abcdefghijklmnopqrstuvwxyz0123456789';
    $$('i', dd).forEach((c, i) => {
      const end = c.textContent; if (!end) return;
      let left = 5 + i * .7; c.classList.add('f');
      const id = setInterval(() => { if (--left > 0) c.textContent = abc[Math.random() * 36 | 0]; else { c.textContent = end; c.classList.remove('f'); clearInterval(id) } }, 55);
    });
  }
  $('.certs').addEventListener('pointermove', e => {
    const li = e.target.closest('li'); if (!li || e.pointerType == 'touch') return;
    const b = li.getBoundingClientRect();
    li.style.setProperty('--ry', ((e.clientX - b.left) / b.width - .5) * 16 + 'deg'); li.style.setProperty('--rx', ((e.clientY - b.top) / b.height - .5) * -22 + 'deg');
  });
  $('.certs').addEventListener('pointerout', e => { const li = e.target.closest('li'); if (li && !li.contains(e.relatedTarget)) { li.style.removeProperty('--rx'); li.style.removeProperty('--ry') } });

  const ride = journey();
  const cases = $$('.case'), bar = $('.progress i'), layers = $$('.ghost g'), foot = $('footer');
  let mx = 0, my = 0, px = 0, py = 0, W, H, tops = [], raf = 0, sy = scrollY;

  function measure() {
    W = innerWidth; H = innerHeight;
    cases.forEach(c => { c.style.setProperty('--top', Math.min(0, H - c.offsetHeight) + 'px') });
    let y = $('#work').getBoundingClientRect().top + scrollY;
    tops = cases.map(c => { const t = y; y += c.offsetHeight; return t });
    ride.measure(); wake();
  }
  function frame() {
    raf = 0;
    const d = scrollY - sy; sy = Math.abs(d) > H * 3 ? scrollY : sy + d * .14;
    px += (mx - px) * .07; py += (my - py) * .07;
    bar.style.transform = `scaleX(${scrollY / Math.max(1, root.scrollHeight - H)})`;
    if (sy < H * 1.6) layers.forEach(g => { const k = +g.dataset.depth; g.setAttribute('transform', `translate(${px * 70 * k} ${sy * k + py * 50 * k})`) });
    cases.forEach((c, i) => {
      const enter = clamp((sy - tops[i] + H) / H, 0, 2); if (enter <= 0 || sy > tops.at(-1) + H * 2) return;
      c.style.setProperty('--q', (1 - Math.min(enter, 1)).toFixed(3));
      const under = i < cases.length - 1 ? clamp((sy - tops[i + 1] + H) / H, 0, 1) : 0;
      c.firstElementChild.style.transform = under ? `scale(${1 - under * .14}) translateY(${-under * 50}px)` : '';
      if (c.contains(split)) setSplit(clamp((enter - .55) / .45, 0, 1));
    });
    const moving = ride.draw(sy);
    const f = clamp((H - foot.getBoundingClientRect().top) / foot.offsetHeight, 0, 1);
    lastTrain.style.transform = `translateX(${mix(-340, Math.min(W * .62, W - 350), f)}px)`;
    if (moving || Math.abs(scrollY - sy) > .3 || Math.abs(mx - px) + Math.abs(my - py) > .004) wake();
  }
  const wake = () => { raf ||= requestAnimationFrame(frame) };
  addEventListener('scroll', wake, { passive: true });
  addEventListener('pointermove', e => { if (e.pointerType != 'touch') { mx = e.clientX / W - .5; my = e.clientY / H - .5; wake() } }, { passive: true });
  let lastW = innerWidth, lastH = innerHeight, tid;
  addEventListener('resize', () => { // ignore the small height changes of mobile toolbars
    if (innerWidth == lastW && Math.abs(innerHeight - lastH) < 120) return;
    clearTimeout(tid); tid = setTimeout(() => { lastW = innerWidth; lastH = innerHeight; measure() }, 120);
  });
  measure(); document.fonts?.ready.then(measure);
  /* the page grows once the journey is built, so go to the linked section again */
  if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
}

/* ---------- The career journey ---------- */
function journey() {
  const box = $('.journey'), stage = $('.stage'), cards = $$('.line>li').reverse(), n = cards.length;
  const names = ['PES University', 'Wikimedia', 'Crio.Do', 'Cisco intern', 'Engineer', 'Engineer II', 'Engineer II', 'Engineer III', 'Senior'];
  stage.insertAdjacentHTML('afterbegin', '<div class="orb"></div><div class="year" aria-hidden="true">2016</div><svg class="scene" aria-hidden="true"></svg>');
  stage.insertAdjacentHTML('beforeend', `<div class="stops">${cards.map((c, i) => `<button type="button" aria-label="Go to ${names[i]}, ${c.dataset.y}"></button>`).join('')}</div>`);
  const svg = $('.scene'), year = $('.year'), orb = $('.orb'), stops = $$('.stops button');
  let on = false, W, H, k, gap, G, per, top, main, lens, L = {}, active = -1, shownYear = 2016;

  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const blend = (list, t) => { t *= list.length - 1; const i = Math.min(list.length - 2, t | 0), a = hex(list[i]), b = hex(list[i + 1]); return `rgb(${a.map((v, j) => Math.round(mix(v, b[j], t - i)))})` };
  const pal = { // dawn, morning, day, dusk, night
    s1: ['#ff9e80', '#7cc8ff', '#38a3ff', '#7a4fc9', '#0c1445'], s2: ['#ffe3b0', '#dff4ff', '#bfe8ff', '#ffa06b', '#3a3f9e'],
    far: ['#f0a98e', '#a5d3ee', '#86c3ee', '#b0609c', '#262c74'], mid: ['#c9788a', '#6fa9d2', '#4f93cf', '#7b3f8f', '#1a1f5c'],
    ground: ['#7a4a63', '#2f6f8f', '#1d5f94', '#4a2a6b', '#0a0f33'], orb: ['#fff3c4', '#fff6d0', '#ffffff', '#ffd98a', '#f3f1ff'] };

  /* Landmarks stand on y=0, light comes from the left */
  const R = (x, y, w, h, f, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
  const P = (d, f) => `<path d="${d}" fill="${f}"/>`;
  const grid = (x, y, c, r, dx, dy, w, h, f) => { let d = ''; for (let i = 0; i < c; i++) for (let j = 0; j < r; j++) d += `M${x + i * dx} ${y + j * dy}h${w}v${h}h${-w}Z`; return P(d, f) };
  const puff = (x, y) => [0, -1, -2].map(d => `<circle class="smoke" cx="${x}" cy="${y}" r="17" fill="#fff" style="animation-delay:${d}s"/>`).join('');
  const marks = [
    // campus
    R(-150, -110, 300, 110, '#fff1dc') + P('M20-110H150V0H20Z', '#ecd3b4') + grid(-135, -86, 3, 2, 30, 40, 16, 24, '#00794a') + grid(62, -86, 3, 2, 30, 40, 16, 24, '#00794a') +
    R(-42, -215, 84, 215, '#fff8ec') + P('M12-215H42V0H12Z', '#ecd3b4') + P('M-54-215L0-265L54-215Z', '#00a05a') + P('M0-265L54-215H12Z', '#007a45') + '<circle cx="0" cy="-172" r="22" fill="#fff" stroke="#111" stroke-width="5"/><path d="M0-172V-186M0-172H10" stroke="#111" stroke-width="4" stroke-linecap="round"/>' + P('M-18 0V-48a18 18 0 0 1 36 0V0Z', '#111'),
    // open book library
    R(-120, -30, 240, 30, '#d9dee8') + P('M0-60C-40-96-100-100-150-84V-214C-100-230-40-226 0-190Z', '#fff') + P('M0-60C40-96 100-100 150-84V-214C100-230 40-226 0-190Z', '#dfe7f5') + '<path d="M-126-186Q-70-198-24-172M-126-156Q-70-168-24-142M-126-126Q-70-138-24-112M24-172Q70-198 126-186M24-142Q70-168 126-156M24-112Q70-138 126-126" fill="none" stroke="#111" stroke-width="7" stroke-linecap="round"/>' + P('M60-216V-150L74-164L88-152V-219Z', '#ffb400') + R(-14, -62, 28, 34, '#111'),
    // laptop classroom
    R(-20, -46, 40, 46, '#b8c0cf') + P('M-150-46H150L170-28H-170Z', '#dfe5ef') + R(-130, -226, 260, 182, '#111', 14) + R(-116, -212, 232, 154, '#0b2a5e', 4) + '<g stroke-width="10" stroke-linecap="round"><path d="M-94-184H-40" stroke="#ffb400"/><path d="M-70-160H30M-70-136H-10" stroke="#fff"/><path d="M-94-112H-54" stroke="#ffb400"/><path d="M-94-86H10" stroke="#3ddc97"/></g>' + `<g class="led">${R(20, -94, 14, 16, '#fff')}</g>`,
    // office with dashboard
    R(-130, -190, 260, 190, '#eaf3ff') + P('M40-190H130V0H40Z', '#bcd3f2') + R(-108, -168, 216, 104, '#111', 8) + [['-88', 40, '#0a5cff'], ['-50', 62, '#ffb400'], ['-12', 50, '#0a5cff'], ['26', 76, '#3ddc97'], ['64', 84, '#0a5cff']].map(([x, h, f], i) => `<rect class="grow" style="animation-delay:-${i * .5}s" x="${x}" y="${-74 - h}" width="24" height="${h}" fill="${f}"/>`).join('') + R(-24, -44, 48, 44, '#0a5cff') + grid(-108, -44, 2, 1, 34, 1, 22, 22, '#0a5cff') + grid(52, -44, 2, 1, 34, 1, 22, 22, '#0a5cff'),
    // factory
    puff(-100, -230) + puff(-46, -210) + P('M-118 0L-112-222H-88L-82 0Z', '#e6261f') + P('M-64 0L-58-200H-34L-28 0Z', '#e6261f') + P('M-116-180H-84L-83-150H-117ZM-62-160H-30L-29-130H-63Z', '#fff') + P('M-150 0V-96L-90-136V-96L-30-136V-96L30-136V-96L90-136V-96L150-136V0Z', '#f4f7fb') + P('M90-96L150-136V0H90Z', '#c4cfdd') + grid(-130, -76, 5, 1, 44, 1, 28, 24, '#0a5cff') + R(-20, -38, 56, 38, '#111') + R(88, -38, 44, 38, '#ffb400'),
    // server racks
    [-130, -40, 50].map((x, i) => R(x, -200 - (i == 1 ? 34 : 0), 80, 200 + (i == 1 ? 34 : 0), '#1b2230', 6) + P(`M${x + 62}-194H${x + 80}V0H${x + 62}Z`, '#0c1018') + [0, 1, 2, 3, 4, 5].map(j => R(x + 9, -186 + j * 30, 48, 20, '#39455c', 3) + `<g class="led" style="animation-delay:-${(i * 3 + j * 5) % 7 * .16}s"><circle cx="${x + 19}" cy="${-176 + j * 30}" r="4.5" fill="#3ddc97"/></g>` + R(x + 30, -178 + j * 30, 20, 4, '#8fa1c2')).join('')).join(''),
    // search tower
    `<g class="beam">${P('M0-205L-330-330V-170Z', '#fff5')}</g>` + P('M-40 0L-24-170H24L40 0Z', '#fff') + P('M4-170H24L40 0H8Z', '#cbd8ea') + P('M-34-60H34L38-24H-37ZM-29-124H29L32-92H-32Z', '#0a5cff') + R(-46, -182, 92, 14, '#111', 4) + R(-30, -226, 60, 44, '#ffb400') + R(8, -226, 22, 44, '#e09a00') + P('M-42-226L0-262L42-226Z', '#111'),
    // warehouse and crane
    '<path d="M-150 0V-240M-172-226H40M-150-240L20-226" stroke="#ffb400" stroke-width="13" fill="none"/>' + `<g class="hook"><path d="M0-226V-176" stroke="#111" stroke-width="5"/>${R(-34, -176, 68, 38, '#e6261f')}</g>` + R(-110, -44, 84, 44, '#0a5cff') + R(-22, -44, 84, 44, '#00a05a') + R(-66, -88, 84, 44, '#ffb400') + grid(-100, -36, 5, 1, 15, 1, 5, 28, '#0004') + grid(-12, -36, 5, 1, 15, 1, 5, 28, '#0004') + grid(-56, -80, 5, 1, 15, 1, 5, 28, '#0004') + P('M74 0V-110L120-132L170-110V0Z', '#f4f7fb') + P('M120-132L170-110V0H120Z', '#c4cfdd') + R(92, -56, 58, 56, '#111'),
    // terminus tower
    R(-150, -130, 90, 130, '#3558c9') + R(66, -164, 84, 164, '#2d4bb0') + grid(-138, -116, 3, 4, 26, 30, 14, 16, '#ffd873') + grid(78, -150, 3, 5, 24, 30, 13, 16, '#ffd873') + R(-54, -272, 108, 272, '#f2f5ff') + R(16, -272, 38, 272, '#c3cdec') + grid(-42, -254, 4, 8, 24, 30, 14, 18, '#0a5cff') + '<path d="M0-272V-336" stroke="#fff" stroke-width="6"/>' + `<g class="wave">${P('M3-334H66L52-316L66-298H3Z', '#ffb400')}</g>` + P('M-16 0V-30H16V0Z', '#111')
  ];

  function skyline(len, base, lo, hi, seed) {
    let s = seed, x = 0, d = `M0 ${base + 400}V${base}`; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647; let win = '';
    while (x < len) {
      const w = 46 + rnd() * 90, h = lo + rnd() * (hi - lo), y = base - h, t = rnd();
      d += `L${x} ${y}` + (t < .2 ? `L${x + w / 2} ${y - 34}` : t < .32 ? `H${x + w / 2 - 3}v-44h6v44` : '') + `L${x + w} ${y}`;
      for (let a = x + 12; a < x + w - 14; a += 20) for (let b = y + 16; b < base - 14; b += 26) if (rnd() < .3) win += `M${a | 0} ${b | 0}h8v11h-8Z`;
      x += w; if (rnd() < .25) { d += `V${base}h${24 + rnd() * 50 | 0}`; x += 0; x = +d.match(/h(\d+)$/)[1] + x }
    }
    return [d + `L${x} ${base + 400}Z`, win];
  }

  function build() {
    const small = W <= 820;
    k = clamp(H / (small ? 950 : 860), .55, 1.2); gap = clamp(W * .8, 560, 1150); G = Math.round(H * (small ? .83 : .8)); per = H * .85;
    const up = 50 * k, T = G - 6, sx = i => i * gap, br = gap * .4, mg = gap * 2.55, up2 = gap * 4.5, end = sx(n - 1) + 170 * k;
    const lv = i => i == 1 || i == 2 || i > 4 ? T - up : T;
    const amber = `M${br} ${T}L${br + up} ${T - up}H${mg}L${mg + up} ${T}`, blue = `M${mg + up} ${T}H${up2}L${up2 + up} ${T - up}H${end}`;
    let pillars = ''; for (let x = br + up + 40; x < mg; x += 120) pillars += `M${x} ${T - up}V${G + 4}`; for (let x = up2 + up + 40; x < end; x += 120) pillars += `M${x} ${T - up}V${G + 4}`;
    const len = sp => (n - 1) * gap * sp + W * 1.6 + 200;
    const [fd] = skyline(len(.12), G, 90 * k, 330 * k, 7), [md, mw] = skyline(len(.35), G, 40 * k, 200 * k, 42);
    let poles = ''; for (let i = -1, x; i <= n; i++) x = i * gap * 1.6 + W * (small ? 1.05 : .9), poles += `<g transform="translate(${x} 0)"><path d="M0 ${H}V${G - 150 * k}q0-22 22-22h26" stroke="#0a0d14" stroke-width="${11 * k}" fill="none"/><circle cx="${50}" cy="${G - 168 * k}" r="${13 * k}" fill="#ffe08a"/></g>`;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = `<g class="far"><path d="${fd}"/></g><g class="mid"><path d="${md}"/><path class="win" d="${mw}" fill="#ffd873"/></g>
      <g class="world">${marks.map((m, i) => `<g class="mark" transform="translate(${sx(i)} ${G + 2}) scale(${k})">${m}</g>`).join('')}</g>
      <rect class="ground" y="${G}" width="${W}" height="${H - G + 2}"/>
      <g class="world"><path d="${pillars}" stroke="#111" stroke-width="${9 * k}"/><g fill="none" stroke-linejoin="round" stroke-width="${15 * k}"><path d="M${-2 * W} ${T}H${mg + up}" stroke="#00a05a"/><path d="${amber}" stroke="#ffb400"/><path d="${blue}" stroke="#0a5cff" stroke-linecap="round"/><path class="run" d="M${-2 * W} ${T}H${br}L${amber.slice(1)}L${blue.slice(1)}" stroke="none"/></g>
        ${names.map((t, i) => `<circle cx="${sx(i)}" cy="${lv(i)}" r="${12 * k}" fill="${i == n - 1 ? '#ffb400' : '#fff'}" stroke="#111" stroke-width="${5 * k}"/><text x="${sx(i)}" y="${G + 42 * Math.max(k, .8)}" font-size="${clamp(24 * k, 18, 28)}">${t}</text>`).join('')}
        ${[-1, 0, 1].map(i => `<g class="car" data-o="${i}">${car(i == 1)}</g>`).join('')}</g><g class="near">${poles}</g>`;
    L = { far: $('.far', svg), mid: $('.mid', svg), win: $('.win', svg), world: $$('.world', svg), near: $('.near', svg), ground: $('.ground', svg), marks: $$('.mark', svg), cars: $$('.car', svg) };
    main = $('.run', svg);
    const total = main.getTotalLength();
    lens = names.map((_, i) => { let a = 0, b = total; for (let j = 0; j < 26; j++) { const m = (a + b) / 2; main.getPointAtLength(m).x < sx(i) ? a = m : b = m } return a });
    L.anchor = W * (small ? .5 : .7);
  }
  stops.forEach((b, i) => b.onclick = () => scrollTo({ top: top + i * per, behavior: 'smooth' }));

  return {
    measure() {
      W = innerWidth; H = innerHeight; on = H >= 540;
      root.classList.toggle('ride', on);
      box.style.height = '';
      if (!on) { for (const e of [svg, year, orb, $('.stops')]) e.style.display = 'none'; return }
      for (const e of [svg, year, orb, $('.stops')]) e.style.display = '';
      W = stage.clientWidth; H = stage.clientHeight; build();
      box.style.height = H + (n - 1) * per + H * .25 + 'px';
      top = box.getBoundingClientRect().top + scrollY; active = -1;
    },
    draw(y) {
      if (!on || y < top - H * 1.2 || y > top + box.offsetHeight + H * .3) return false;
      const p = clamp((y - top) / per, 0, n - 1), i = Math.min(n - 2, p | 0), f = clamp((p - i - .2) / .6, 0, 1), e = f * f * (3 - 2 * f), t = p / (n - 1);
      const early = Math.min(0, y - top) * .5; // the train pulls in while the scene scrolls into view
      const at = mix(lens[i], lens[i + 1], e) + early, x = main.getPointAtLength(at).x;
      const go = (g, sp) => g.setAttribute('transform', `translate(${(-x * sp).toFixed(1)} 0)`);
      go(L.far, .12); go(L.mid, .35); go(L.near, 1.6);
      L.world.forEach(g => g.setAttribute('transform', `translate(${(L.anchor - x).toFixed(1)} 0)`));
      L.marks.forEach((m, j) => m.style.display = Math.abs(j * gap - x) < W + 200 ? '' : 'none');
      L.cars.forEach(c => {
        const l = at + c.dataset.o * 90 * k, a = main.getPointAtLength(l - 24 * k), b = main.getPointAtLength(l + 24 * k);
        c.setAttribute('transform', `translate(${(a.x + b.x) / 2} ${(a.y + b.y) / 2 - 7 * k}) rotate(${Math.atan2(b.y - a.y, b.x - a.x) * 57.3}) scale(${k})`);
      });
      for (const v of ['s1', 's2', 'orb']) stage.style.setProperty('--' + v, blend(pal[v], t));
      L.far.firstChild.setAttribute('fill', blend(pal.far, t)); L.mid.firstChild.setAttribute('fill', blend(pal.mid, t)); L.ground.setAttribute('fill', blend(pal.ground, t));
      L.win.style.opacity = clamp((t - .5) * 2.4, .12, 1);
      orb.style.transform = `translate(${mix(W * .25, W * .86, t)}px,${H * (.5 - .42 * Math.sin(Math.PI * (.12 + t * .7)))}px)`;
      year.style.transform = `translateX(${(e - .5) * -60 * (f > 0 && f < 1 ? 1 : 0)}px)`;
      const now = Math.round(mix(+cards[i].dataset.y, +cards[i + 1].dataset.y, e));
      if (now != shownYear) year.textContent = shownYear = now;
      const a = e < .5 ? i : i + 1;
      if (a != active) { active = a; cards.forEach((c, j) => { c.classList.toggle('on', j == a); c.classList.toggle('past', j < a) }); stops.forEach((s, j) => { s.classList.toggle('on', j == a); j == a ? s.setAttribute('aria-current', 'step') : s.removeAttribute('aria-current') }) }
      return false;
    }
  };
}
