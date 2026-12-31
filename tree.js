// A tree made of circles, like the creatures in Ballistic. The camera moves between branches.
(() => {
  const cv = document.getElementById('tree'), c = cv.getContext('2d'), root = document.documentElement, dig = document.body.classList.contains('dig');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const INK = '#2b1233', shades = { tof: ['#2849e0', '#4f7bff', '#8fb4ff'], games: ['#ff6250', '#e23a35', '#ff9a80'], content: ['#ffbf1f', '#ff9d0a', '#ffdc73'] };
  let seed = 11; const rnd = () => ((seed = seed * 16807 % 2147483647) - 1) / 2147483646;
  const segs = [], roots = [], leaves = [];

  function grow(list, x, y, a, len, w, depth, max, g, t) {
    const bend = (rnd() - .5) * .35, mx = x + Math.cos(a + bend) * len * .5, my = y + Math.sin(a + bend) * len * .5;
    const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
    list.push({ x, y, mx, my, ex, ey, w, w2: w * .68, t });
    if (g && depth >= 2) for (let i = 0; i < 6; i++) {
      const q = rnd() * 6.283, d = Math.sqrt(rnd()) * 46, k = rnd();
      const hx = ex + Math.cos(q) * d, hy = ey + Math.sin(q) * d;
      leaves.push({ hx, hy, x: hx, y: hy, vx: 0, vy: 0, r: 6 + rnd() * 11, col: shades[g][k < .5 ? 0 : k < .8 ? 1 : 2], g, t: t + .25 + rnd() * .3, ph: rnd() * 6.28, fall: 0 });
    }
    if (depth >= max) return;
    const n = depth === 1 ? 3 : 2, spread = depth === 1 ? .5 : .42;
    for (let i = 0; i < n; i++) {
      let b = a + (i - (n - 1) / 2) * spread * 2 / Math.max(1, n - 1) + (rnd() - .5) * .3;
      if (g) b += (-Math.PI / 2 - b) * .06;
      grow(list, ex, ey, b, len * (.72 + rnd() * .14), w * .64, depth + 1, max, g, t + .22);
    }
  }
  segs.push({ x: 0, y: 14, mx: 14, my: -90, ex: 0, ey: -200, w: 72, w2: 46, t: 0 });
  grow(segs, 0, -165, -2.62, 165, 34, 1, 5, 'tof', .35);
  grow(segs, 0, -195, -1.57, 150, 45, 1, 5, 'games', .45);
  grow(segs, 0, -150, -.52, 165, 34, 1, 5, 'content', .4);
  const WORK = { stack: [-290, 130], experience: [-125, 265], projects: [135, 330], education: [300, 145] };
  if (dig) { for (const a of [.35, .95, 2.2, 2.8]) grow(roots, 0, 0, a, 90, 34, 1, 4, null, 0); roots.push({ x: 0, y: 0, mx: 10, my: 250, ex: 0, ey: 1500, w: 40, w2: 26, t: 0 }); }
  else for (const g in WORK) {
    const [x, y] = WORK[g], a = Math.atan2(y, x);
    roots.push({ x: 0, y: 0, mx: x * .35, my: y * .75, ex: x, ey: y, w: 46, w2: 22, t: 0 });
    for (const d of [-.6, 0, .6]) grow(roots, x, y, a + d, 62, 20, 1, 3, null, 0);
    for (const u of [.35, .65]) grow(roots, x * u, y * (u + .12), a + (u < .5 ? .7 : -.8), 60, 16, 1, 3, null, 0);
  }
  const mid = {}; for (const g in shades) { const L = leaves.filter(l => l.g === g); mid[g] = [L.reduce((s, l) => s + l.hx, 0) / L.length, L.reduce((s, l) => s + l.hy, 0) / L.length]; }
  mid.contact = [0, 60]; mid.base = [0, 14];
  if (!dig) { Object.assign(mid, WORK); mid.work = [0, 0]; }
  const VIEWS = ['tof', 'games', 'content', 'contact', ...(dig ? [] : ['work', ...Object.keys(WORK)])];

  let W, H, D, cam, goal, view = '';
  const phone = () => W < 896;
  function frameFor(v) {
    if (!v) { const soil = H * (phone() ? .43 : .29), top = phone() ? 110 : 70; const s = Math.min((W - 16) / 1080, (H - soil - top) / 750); return { s, x: W / 2, y: H - soil }; }
    if (v === 'work') return phone() ? { s: W / 760, x: W / 2, y: 118 } : { s: Math.min(W * .62 / 800, H * .8 / 440), x: W * .665, y: H * .15 };
    const pw = WORK[v] ? Math.min(W * .58, 832) : Math.min(W * .46, 608), s = phone() ? W / 520 : Math.min((W - pw) / 560, H / 640), m = mid[v];
    return phone() ? { s, x: W / 2 - m[0] * s, y: H * .17 - m[1] * s } : { s, x: (W - pw) / 2 - m[0] * s, y: H * .5 - m[1] * s };
  }
  function size() { W = cv.clientWidth; H = cv.clientHeight; D = Math.min(devicePixelRatio || 1, 2); cv.width = W * D; cv.height = H * D; goal = frameFor(view); cam = { ...goal }; if (dig) taproot(); }

  const labels = [...document.querySelectorAll('.label')], ptr = { x: 1e5, y: 1e5 };
  const strip = (s, k) => {
    // tapered stroke along a curve, drawn up to fraction k
    const n = 16; for (let i = 0; i < n && i / n < k; i++) {
      const at = u => { const v = 1 - u; return [v * v * s.x + 2 * v * u * s.mx + u * u * s.ex, v * v * s.y + 2 * v * u * s.my + u * u * s.ey]; };
      const [ax, ay] = at(i / n), [bx, by] = at(Math.min(k, (i + 1) / n));
      c.lineWidth = s.w + (s.w2 - s.w) * (i / n); c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
    }
  };
  let T0 = performance.now(), last = T0;
  function frame(now) {
    const dt = Math.min(.033, (now - last) / 1000), T = calm ? 9 : (now - T0) / 1000; last = now;
    const e = calm ? 1 : 1 - Math.exp(-dt * 5.5);
    for (const k of ['s', 'x', 'y']) cam[k] += (goal[k] - cam[k]) * e;
    c.setTransform(D, 0, 0, D, 0, 0); c.fillStyle = '#e6e0ff'; c.fillRect(0, 0, W, H);
    c.fillStyle = INK; c.fillRect(0, cam.y, W, H + 9999);
    if (scrollY > H) { requestAnimationFrame(frame); return; }
    c.setTransform(D * cam.s, 0, 0, D * cam.s, D * cam.x, D * cam.y); c.lineCap = 'round';
    c.strokeStyle = '#532a61'; c.save(); c.beginPath(); c.rect(-9999, 0, 19998, 9999); c.clip(); for (const s of roots) strip(s, 1); c.restore();
    c.strokeStyle = INK; for (const s of segs) { const k = Math.min(1, (T - s.t) / .4); if (k > 0) strip(s, k); }
    const px = (ptr.x - cam.x) / cam.s, py = (ptr.y - cam.y) / cam.s;
    for (const l of leaves) {
      let sc = Math.max(0, Math.min(1, (T - l.t) / .35));
      if (l.fall > 0) {
        l.fall -= dt; l.vy += 1100 * dt; l.x += l.vx * dt; l.y += l.vy * dt;
        if (l.y > -l.r) { l.y = -l.r; l.vy *= -.45; l.vx *= .8; }
        sc = Math.min(1, l.fall * 2);
        if (l.fall <= 0) { l.fall = 0; l.x = l.hx; l.y = l.hy; l.vx = l.vy = 0; l.t = T + rnd() * .8; sc = 0; }
      } else if (!calm) {
        const dx = l.x - px, dy = l.y - py, d2 = dx * dx + dy * dy;
        if (d2 < 4900) { const d = Math.sqrt(d2) || 1, f = (70 - d) * 45 * dt; l.vx += dx / d * f; l.vy += dy / d * f; }
        l.vx += (l.hx + Math.sin(T * 1.1 + l.hx * .012 + l.ph * .3) * 4 - l.x) * 60 * dt; l.vy += (l.hy - l.y) * 60 * dt;
        const damp = Math.exp(-dt * 5); l.vx *= damp; l.vy *= damp; l.x += l.vx * dt; l.y += l.vy * dt;
      }
      if (sc > 0) { c.fillStyle = l.col; c.beginPath(); c.arc(l.x, l.y, l.r * sc, 0, 6.283); c.fill(); }
    }
    for (const el of labels) { const m = mid[el.dataset.g]; if (!m) continue; const hw = el.offsetWidth / 2 + 8; el.style.transform = `translate(${WORK[el.dataset.g] ? Math.max(hw, Math.min(W - hw, cam.x + m[0] * cam.s)) : cam.x + m[0] * cam.s}px,${cam.y + m[1] * cam.s}px) translate(-50%,-50%)`; }
    if (T > 1.7) root.classList.add('ready');
    requestAnimationFrame(frame);
  }

  const up = () => { location.hash = WORK[view] ? 'work' : ''; };
  // One long root runs down beside the work, with a rootlet to every heading.
  function taproot() {
    const svg = document.getElementById('taproot'), soil = svg.parentNode, box = soil.getBoundingClientRect(), hs = [...soil.querySelectorAll('h2')];
    const w = 26 * frameFor('').s, small = W < 896, gx = small ? 20 : Math.max(34, (W - 1184) / 2 + 26), end = box.height - 60, y1 = small ? 190 : 330;
    let s = `<path d="M${W / 2 - w / 2} -2C${W / 2 - w / 2} ${y1 * .5} ${gx - 9} ${y1 * .25} ${gx - 9} ${y1}L${gx - 1} ${end}L${gx + 1} ${end}L${gx + 9} ${y1}C${gx + 9} ${y1 * .25 + w * .8} ${W / 2 + w / 2} ${y1 * .5 + w * .6} ${W / 2 + w / 2} -2Z"/>`;
    hs.slice(1).forEach(h => { const r = h.getBoundingClientRect(), y = r.top - box.top + r.height / 2, x = r.left - box.left - (small ? 8 : 16), n = small ? 3 : 6; s += `<path d="M${gx} ${y - 46}Q${gx + 6} ${y} ${x} ${y}Q${gx + 4} ${y + n} ${gx} ${y - 46 + n * 5}Z"/>`; });
    svg.setAttribute('width', W); svg.setAttribute('height', box.height); svg.innerHTML = s;
  }

  function go() {
    const v = location.hash.slice(1), from = view; view = VIEWS.includes(v) ? v : '';
    if (view && dig) scrollTo({ top: 0, behavior: 'instant' }); goal = frameFor(view);
    root.classList.toggle('away', !!view); root.dataset.view = view;
    document.querySelectorAll('.panel,.under').forEach(p => p.hidden = p.id !== 'p-' + view);
    if (view) document.getElementById('h-' + view).focus({ preventScroll: true });
    else if (from && !v) (document.querySelector(`.top a[href="#${from}"]`) || document.querySelector('.top .hire')).focus({ preventScroll: true });
  }
  const nearest = (x, y) => { const wx = (x - cam.x) / cam.s, wy = (y - cam.y) / cam.s; let b, bd = 1600; for (const l of leaves) { const d = (l.hx - wx) ** 2 + (l.hy - wy) ** 2; if (d < bd) { bd = d; b = l.g; } } return b; };
  const rootAt = (x, y) => { const wx = (x - cam.x) / cam.s, wy = (y - cam.y) / cam.s; let b, bd = 130; if (view === 'work' && wy > 0) for (const g in WORK) for (const u of [.6, 1, 1.25]) { const d = Math.hypot(WORK[g][0] * u - wx, WORK[g][1] * u - wy); if (d < bd) { bd = d; b = g; } } return b; };
  cv.addEventListener('pointermove', e => { ptr.x = e.offsetX; ptr.y = e.offsetY; cv.style.cursor = !view && (nearest(ptr.x, ptr.y) || ptr.y > cam.y) || rootAt(ptr.x, ptr.y) ? 'pointer' : ''; });
  cv.addEventListener('pointerleave', () => ptr.x = ptr.y = 1e5);
  cv.addEventListener('click', e => { if (view === 'work' && e.offsetY > cam.y) { const r = rootAt(e.offsetX, e.offsetY); if (r) location.hash = r; return; } const g = nearest(e.offsetX, e.offsetY); if (g && g !== view) location.hash = g; else if (!g && !view && e.offsetY > cam.y) location.hash = 'work'; else if (!g && view) up(); });
  document.getElementById('shake').addEventListener('click', () => { for (const l of leaves) if (!l.fall && rnd() < .6) { l.fall = 1.6 + rnd() * 1.6; l.vx = (rnd() - .5) * 260; l.vy = -rnd() * 220; } });
  addEventListener('keydown', e => { if (e.key === 'Escape' && view) up(); });
  addEventListener('hashchange', go); addEventListener('resize', size);
  if (dig) { document.fonts.ready.then(taproot); addEventListener('load', taproot); }
  size(); go(); cam = { ...goal }; requestAnimationFrame(frame);
})();
