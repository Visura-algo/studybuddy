/* StudyBuddy Cosmic Universe 2.0 — living outer-space background (Canvas 2D).
   One reusable controller for the whole app shell: starfield/twinkle, drifting
   nebula sprites, distant planets, rotating asteroids, occasional meteors and
   a black-hole event every 600 ACTIVE seconds (visible tab + Cosmic theme),
   shown ~20s. Everything is drawn behind the UI (fixed canvas, z-index 0,
   pointer-events:none) and generated locally — no images, no libraries, $0.

   Performance: pre-rendered sprites (rocks/planets/nebula/black-hole disk),
   a single requestAnimationFrame loop, DPR capped at 2, particle counts by
   viewport tier, adaptive quality reduction on slow frames, dt clamped so
   returning from an inactive tab never fast-forwards timers, and a fully
   static frame under prefers-reduced-motion. Theme-gated: does nothing
   unless the Cosmic theme is active.

   Android (Capacitor WebView): MainActivity calls setNativeSuspended(true/false)
   from onPause/onResume — the loop (and the 600s countdown) fully pause in the
   background and resume with a fresh timestamp, and a singleton guard keeps
   exactly one controller per page load across back/deep-link navigation.

   UMD: in Node (tests) only the pure black-hole scheduler is exported;
   in the browser it auto-initialises against #cosmicCanvas. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory(null);
  else root.SB_Cosmic = factory(root);
})(typeof self !== 'undefined' ? self : this, function (root) {
  'use strict';

  var HOLE_INTERVAL = 600;   // seconds of ACTIVE Cosmic Mode between events
  var HOLE_DURATION = 20;    // seconds on screen per event
  var MAX_DT = 0.1;          // clamp per-frame dt (inactive-tab safety)

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* Pure black-hole scheduler (unit-tested in Node).
     tick(dtSeconds, enabled): advance only counts while enabled (Cosmic on,
     tab active — the caller passes clamped dt and only ticks when visible).
     Returns {started} / {ended} flags; at most one event at a time. */
  function createHoleScheduler(opts) {
    opts = opts || {};
    var interval = opts.interval || HOLE_INTERVAL;
    var duration = opts.duration || HOLE_DURATION;
    var active = 0, hole = null; // hole: {t}
    return {
      tick: function (dt, enabled) {
        dt = Math.max(0, Math.min(MAX_DT, +dt || 0));
        if (!enabled) return {};
        if (hole) {
          hole.t += dt;
          if (hole.t >= duration) { hole = null; active = 0; return { ended: true }; }
          return {};
        }
        active += dt;
        if (active >= interval) { hole = { t: 0 }; return { started: true }; }
        return {};
      },
      trigger: function () { if (hole) return false; hole = { t: 0 }; return true; },
      end: function () { var was = !!hole; hole = null; active = 0; return was; },
      setActiveSeconds: function (s) { active = Math.max(0, +s || 0); },
      state: function () {
        return { activeSeconds: active, interval: interval, duration: duration, holeActive: !!hole, holeT: hole ? hole.t : 0 };
      }
    };
  }

  var pure = { createHoleScheduler: createHoleScheduler, HOLE_INTERVAL: HOLE_INTERVAL, HOLE_DURATION: HOLE_DURATION, MAX_DT: MAX_DT };
  if (!root || !root.document) return pure;
  /* Singleton guard: a second inclusion (or a WebView reload race) must never
     create a duplicate controller/loop — return the live instance instead. */
  if (root.__SB_COSMIC_INSTANCE__) return root.__SB_COSMIC_INSTANCE__;

  /* ---------------- browser controller ---------------- */
  var doc = root.document;
  var canvas = null, ctx = null;
  var W = 0, H = 0, DPR = 1;
  var enabled = false, reduced = false, raf = null, lastTs = 0, destroyed = false;
  var nativeSuspended = false; // Android app backgrounded (MainActivity onPause)
  var quality = 1; // adaptive: 1 → .7 → .45 under sustained slow frames
  var frameEMA = 16, frameCount = 0;
  var scheduler = createHoleScheduler({});
  var hole = null; // {x,y,r,t,alpha,rot} while an event is running (mirrors scheduler)
  var stars = [], asteroids = [], planets = [], nebulae = [], meteors = [];
  var nextMeteorAt = 6; // active-seconds clock for meteor spawns (loop time)
  var loopClock = 0;
  var sprites = {};
  var resizeTimer = null;
  var mq = null, themeObserver = null;

  function rand(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ---- sprite factories (locally generated, zero assets) ---- */
  function makeCanvas(w, h) { var c = doc.createElement('canvas'); c.width = w; c.height = h; return c; }

  function rockSprite(seed, base) {
    var S = 160, c = makeCanvas(S, S), g = c.getContext('2d');
    var r = mulberry32(seed), cx = S / 2, cy = S / 2;
    var verts = 10 + Math.floor(r() * 4), pts = [];
    for (var i = 0; i < verts; i++) {
      var a = (i / verts) * Math.PI * 2;
      var rad = base * (0.55 + r() * 0.72);
      pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
    }
    var grad = g.createLinearGradient(cx - base, cy - base, cx + base, cy + base);
    grad.addColorStop(0, '#9b8d7d'); grad.addColorStop(0.45, '#6f6355');
    grad.addColorStop(0.8, '#453c33'); grad.addColorStop(1, '#2e2822');
    g.beginPath();
    pts.forEach(function (p, i) { if (i === 0) g.moveTo(p[0], p[1]); else g.lineTo(p[0], p[1]); });
    g.closePath(); g.fillStyle = grad; g.fill();
    g.clip();
    // facets + craters for rocky texture
    var r2 = mulberry32(seed + 7);
    for (var j = 0; j < 9; j++) {
      var x = cx + (r2() - 0.5) * base * 1.3, y = cy + (r2() - 0.5) * base * 1.3, rr = 3 + r2() * base * 0.16;
      g.beginPath(); g.arc(x, y, rr, 0, Math.PI * 2);
      g.fillStyle = 'rgba(0,0,0,' + (0.10 + r2() * 0.16).toFixed(2) + ')'; g.fill();
      g.beginPath(); g.arc(x - rr * 0.25, y - rr * 0.25, rr * 0.7, 0, Math.PI * 2);
      g.fillStyle = 'rgba(255,244,230,' + (0.05 + r2() * 0.07).toFixed(2) + ')'; g.fill();
    }
    // atmospheric rim light: cyan top-left, violet bottom-right (very subtle)
    var rim = g.createLinearGradient(cx - base, cy - base, cx + base, cy + base);
    rim.addColorStop(0, 'rgba(53,198,232,0.20)'); rim.addColorStop(0.5, 'rgba(53,198,232,0)');
    rim.addColorStop(1, 'rgba(101,69,184,0.22)');
    g.fillStyle = rim; g.fillRect(0, 0, S, S);
    return c;
  }

  function planetSprite(kind) {
    var S = 256, c = makeCanvas(S, S), g = c.getContext('2d');
    var cx = S / 2, cy = S / 2;
    if (kind === 'ringed') {
      // back half of ring
      g.save(); g.translate(cx, cy); g.rotate(-0.32); g.scale(1, 0.34);
      g.beginPath(); g.arc(0, 0, 108, Math.PI, Math.PI * 2);
      g.strokeStyle = 'rgba(155,124,255,0.55)'; g.lineWidth = 9; g.stroke();
      g.beginPath(); g.arc(0, 0, 122, Math.PI, Math.PI * 2);
      g.strokeStyle = 'rgba(53,198,232,0.35)'; g.lineWidth = 4; g.stroke(); g.restore();
    }
    var grad = g.createRadialGradient(cx - 26, cy - 26, 10, cx, cy, 74);
    if (kind === 'ringed') { grad.addColorStop(0, '#b7a6e8'); grad.addColorStop(0.55, '#6545B8'); grad.addColorStop(1, '#241543'); }
    else { grad.addColorStop(0, '#8fd8ef'); grad.addColorStop(0.5, '#2a7fa8'); grad.addColorStop(1, '#0d2f47'); }
    g.beginPath(); g.arc(cx, cy, 72, 0, Math.PI * 2); g.fillStyle = grad; g.fill();
    if (kind === 'ringed') {
      // soft bands
      g.save(); g.beginPath(); g.arc(cx, cy, 72, 0, Math.PI * 2); g.clip();
      [0.82, 0.95, 1.08].forEach(function (k, i) {
        g.fillStyle = i % 2 ? 'rgba(234,244,255,0.10)' : 'rgba(20,10,50,0.14)';
        g.fillRect(cx - 74, cy - 72 + 40 * k, 148, 7);
      });
      [[-28, -18, 10], [18, 12, 7], [-6, 26, 12]].forEach(function (s) {
        g.beginPath(); g.arc(cx + s[0], cy + s[1], s[2], 0, Math.PI * 2); g.fillStyle = 'rgba(10,6,26,0.16)'; g.fill();
      });
      g.restore();
      // front half of ring
      g.save(); g.translate(cx, cy); g.rotate(-0.32); g.scale(1, 0.34);
      g.beginPath(); g.arc(0, 0, 108, 0, Math.PI);
      g.strokeStyle = 'rgba(155,124,255,0.8)'; g.lineWidth = 9; g.stroke();
      g.beginPath(); g.arc(0, 0, 122, 0, Math.PI);
      g.strokeStyle = 'rgba(53,198,232,0.5)'; g.lineWidth = 4; g.stroke(); g.restore();
    } else {
      g.save(); g.beginPath(); g.arc(cx, cy, 72, 0, Math.PI * 2); g.clip();
      [[-24, -10, 13], [22, 18, 9], [4, -30, 7], [-12, 30, 10]].forEach(function (s) {
        g.beginPath(); g.arc(cx + s[0], cy + s[1], s[2], 0, Math.PI * 2); g.fillStyle = 'rgba(5,20,32,0.20)'; g.fill();
      });
      g.restore();
    }
    // terminator shadow (right/bottom) for depth
    var sh = g.createLinearGradient(cx - 40, cy - 40, cx + 80, cy + 80);
    sh.addColorStop(0.55, 'rgba(2,6,18,0)'); sh.addColorStop(1, 'rgba(2,6,18,0.55)');
    g.beginPath(); g.arc(cx, cy, 72, 0, Math.PI * 2); g.fillStyle = sh; g.fill();
    return c;
  }

  function nebulaSprite(rgb) {
    var S = 420, c = makeCanvas(S, S), g = c.getContext('2d');
    var r = mulberry32(rgb.length * 977 + rgb[0] * 31);
    for (var i = 0; i < 7; i++) {
      var x = S / 2 + (r() - 0.5) * 130, y = S / 2 + (r() - 0.5) * 130, rad = 90 + r() * 130;
      var grad = g.createRadialGradient(x, y, 0, x, y, rad);
      grad.addColorStop(0, 'rgba(' + rgb + ',0.16)');
      grad.addColorStop(0.6, 'rgba(' + rgb + ',0.07)');
      grad.addColorStop(1, 'rgba(' + rgb + ',0)');
      g.fillStyle = grad; g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
    }
    return c;
  }

  function blackHoleSprite() {
    var S = 520, c = makeCanvas(S, S), g = c.getContext('2d');
    var cx = S / 2, cy = S / 2;
    g.save(); g.translate(cx, cy); g.scale(1, 0.38);
    // outer glow + accretion disk bands (purple → cyan, white-hot inner edge)
    var bands = [
      [238, 'rgba(101,69,184,0.20)', 26], [222, 'rgba(101,69,184,0.30)', 14],
      [206, 'rgba(155,124,255,0.45)', 10], [194, 'rgba(53,198,232,0.55)', 8],
      [182, 'rgba(234,244,255,0.75)', 4], [172, 'rgba(53,198,232,0.4)', 6],
      [160, 'rgba(101,69,184,0.35)', 10], [146, 'rgba(155,124,255,0.22)', 14]
    ];
    bands.forEach(function (b) {
      g.beginPath(); g.arc(0, 0, b[0], 0, Math.PI * 2);
      g.strokeStyle = b[1]; g.lineWidth = b[2]; g.stroke();
    });
    g.restore();
    // photon ring highlight just outside the horizon
    g.save(); g.translate(cx, cy); g.scale(1, 0.38);
    g.beginPath(); g.arc(0, 0, 96, 0, Math.PI * 2);
    g.strokeStyle = 'rgba(234,244,255,0.85)'; g.lineWidth = 3; g.stroke();
    g.restore();
    // event horizon: pure dark core
    g.save(); g.translate(cx, cy); g.scale(1, 0.82);
    g.beginPath(); g.arc(0, 0, 88, 0, Math.PI * 2); g.fillStyle = '#000'; g.fill();
    g.restore();
    // vertical light-bending smear above/below (classic lensing illusion)
    var smear = g.createLinearGradient(cx, cy - 190, cx, cy + 190);
    smear.addColorStop(0, 'rgba(155,124,255,0)');
    smear.addColorStop(0.3, 'rgba(155,124,255,0.16)');
    smear.addColorStop(0.5, 'rgba(53,198,232,0.05)');
    smear.addColorStop(0.72, 'rgba(155,124,255,0.10)');
    smear.addColorStop(1, 'rgba(155,124,255,0)');
    g.fillStyle = smear; g.fillRect(cx - 64, cy - 190, 128, 380);
    return c;
  }

  function buildSprites() {
    sprites.rocks = [rockSprite(11, 52), rockSprite(47, 58), rockSprite(83, 46), rockSprite(129, 62), rockSprite(187, 50), rockSprite(231, 56), rockSprite(307, 44)];
    sprites.planets = [planetSprite('ringed'), planetSprite('rocky')];
    sprites.nebulae = [nebulaSprite('101,69,184'), nebulaSprite('53,198,232'), nebulaSprite('155,124,255')];
    sprites.hole = blackHoleSprite();
  }

  /* ---- scene population (viewport tiers keep low-end devices smooth) ---- */
  function tierCounts() {
    var area = W * H;
    var mobile = W < 640;
    return {
      stars: Math.round(clamp(area / 9000, mobile ? 50 : 70, mobile ? 100 : 190)),
      asteroids: Math.round(clamp(area / 170000, mobile ? 5 : 8, mobile ? 8 : 14)),
      planets: W > 900 ? 3 : 2,
      nebulae: mobile ? 3 : 5
    };
  }

  function newAsteroid(anywhere) {
    var depth = Math.random(); // 0 far → 1 near
    var size = 14 + depth * depth * 54 + rand(0, 10);
    var speed = (7 + depth * 22) * (Math.random() < 0.5 ? 1 : -1);
    var vy = rand(-1, 1) * (3 + depth * 7);
    var edge = Math.random() < 0.5 ? -1 : 1;
    return {
      sprite: Math.floor(Math.random() * sprites.rocks.length),
      x: anywhere ? rand(0, W) : (edge < 0 ? -size - 10 : W + size + 10),
      y: anywhere ? rand(0, H) : rand(size, Math.max(size + 1, H - size)),
      vx: anywhere ? speed : (edge < 0 ? Math.abs(speed) : -Math.abs(speed)), // always enters the viewport
      vy: vy, size: size, depth: depth,
      rot: rand(0, Math.PI * 2), vr: rand(-0.35, 0.35) * (0.4 + depth)
    };
  }

  function seedScene() {
    var tc = tierCounts();
    stars = [];
    for (var i = 0; i < tc.stars; i++) {
      stars.push({ x: Math.random() * W, y: Math.random() * H, r: rand(0.5, 1.9), ph: rand(0, Math.PI * 2), sp: rand(0.4, 1.6), base: rand(0.35, 0.9) });
    }
    asteroids = [];
    for (var j = 0; j < tc.asteroids; j++) asteroids.push(newAsteroid(true));
    planets = [];
    var planetSlots = [[0.16, 0.18], [0.58, 0.4], [0.86, 0.58]];
    for (var p = 0; p < tc.planets; p++) {
      var slot = planetSlots[p % planetSlots.length];
      planets.push({
        sprite: p % sprites.planets.length,
        x: (slot[0] + rand(-0.05, 0.05)) * W, y: (slot[1] + rand(-0.05, 0.05)) * H,
        size: rand(54, 110) * (p === 0 ? 1.2 : 0.8),
        vx: rand(-2.2, 2.2), alpha: rand(0.5, 0.8)
      });
    }
    nebulae = [];
    for (var n = 0; n < tc.nebulae; n++) {
      nebulae.push({
        sprite: Math.floor(Math.random() * sprites.nebulae.length),
        x: rand(-0.1, 1.05) * W, y: rand(-0.05, 0.85) * H,
        size: rand(420, 760), vx: rand(-3, 3), vy: rand(-1.2, 1.2)
      });
    }
    meteors = [];
    nextMeteorAt = loopClock + rand(5, 11);
  }

  /* ---- gravitational swirl illusion (lightweight, draw-time only) ---- */
  function swirl(x, y) {
    if (!hole || hole.alpha <= 0.01) return [x, y];
    var dx = x - hole.x, dy = y - hole.y;
    var d = Math.sqrt(dx * dx + dy * dy);
    var R = hole.r * 2.6;
    if (d >= R || d < 1) return [x, y];
    var f = (1 - d / R) * hole.alpha;
    var tx = (-dy / d) * f * 16, ty = (dx / d) * f * 16;       // tangential bend
    var px = (-dx / d) * f * 7, py = (-dy / d) * f * 7;        // slight inward pull
    return [x + tx + px, y + ty + py];
  }

  function holeAlpha(t) {
    var fade = 2.5;
    if (t < fade) { var k = t / fade; return k * k * (3 - 2 * k); }
    var remain = HOLE_DURATION - t;
    if (remain < fade) { var k2 = Math.max(0, remain / fade); return k2 * k2 * (3 - 2 * k2); }
    return 1;
  }

  function spawnHole() {
    var r = clamp(Math.min(W, H) * 0.19, 84, 170);
    // Safe zone: inside the main content area (never behind the opaque
    // sidebar), so the glow reads through the translucent glass panels.
    var xMin = W > 900 ? 330 : W * 0.14;
    var xMax = Math.max(xMin + 40, W - 90);
    hole = {
      x: rand(xMin, xMax), y: rand(0.2, 0.66) * H,
      r: r, t: 0, alpha: 0, rot: rand(0, Math.PI * 2)
    };
  }

  function spawnMeteor() {
    var fromLeft = Math.random() < 0.5;
    var sx = fromLeft ? rand(W * 0.3, W * 0.55) : rand(W * 0.55, W * 0.9);
    var sy = rand(H * 0.04, H * 0.32);
    var ang = fromLeft ? rand(0.5, 0.9) : Math.PI - rand(0.5, 0.9);
    var sp = rand(420, 680);
    meteors.push({ x: sx, y: sy, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, life: 0, max: rand(0.9, 1.5) });
  }

  /* ---- frame rendering ---- */
  function draw(now, dt, animate) {
    var tSec = now / 1000;
    ctx.clearRect(0, 0, W, H);

    // nebulae (slow drift, wrap)
    nebulae.forEach(function (n) {
      if (animate) { n.x += n.vx * dt; n.y += n.vy * dt; wrapDrift(n, n.size); }
      ctx.globalAlpha = 0.6;
      ctx.drawImage(sprites.nebulae[n.sprite], n.x - n.size / 2, n.y - n.size / 2, n.size, n.size);
    });
    ctx.globalAlpha = 1;

    // stars (twinkle + hole swirl)
    var starLimit = Math.floor(stars.length * quality);
    for (var i = 0; i < starLimit; i++) {
      var s = stars[i];
      var tw = animate ? (0.55 + 0.45 * Math.sin(tSec * s.sp + s.ph)) : 0.85;
      var pos = swirl(s.x, s.y);
      ctx.globalAlpha = clamp(s.base * tw, 0.05, 1);
      ctx.fillStyle = s.r > 1.5 ? '#EAF4FF' : '#A8BCD4';
      ctx.beginPath(); ctx.arc(pos[0], pos[1], s.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // planets (distant, gentle drift)
    planets.forEach(function (p) {
      if (animate) { p.x += p.vx * dt; if (p.x < -p.size) p.x = W + p.size; if (p.x > W + p.size) p.x = -p.size; }
      ctx.globalAlpha = p.alpha;
      ctx.drawImage(sprites.planets[p.sprite], p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    });
    ctx.globalAlpha = 1;

    // black hole (behind asteroids, above stars/planets)
    if (hole && hole.alpha > 0.01) {
      var size = hole.r * 3.1;
      ctx.save();
      ctx.globalAlpha = hole.alpha;
      ctx.translate(hole.x, hole.y);
      ctx.rotate(hole.rot);
      ctx.drawImage(sprites.hole, -size / 2, -size / 2, size, size);
      ctx.restore();
      ctx.globalAlpha = 1;
    }

    // asteroids (far → near, rotate + drift + swirl near the hole)
    var rockLimit = Math.max(3, Math.floor(asteroids.length * quality));
    for (var a = 0; a < rockLimit; a++) {
      var ast = asteroids[a];
      if (animate) {
        ast.x += ast.vx * dt; ast.y += ast.vy * dt; ast.rot += ast.vr * dt;
        if (ast.x < -ast.size * 1.4 || ast.x > W + ast.size * 1.4 || ast.y < -ast.size * 1.4 || ast.y > H + ast.size * 1.4) {
          asteroids[a] = newAsteroid(false);
          ast = asteroids[a];
        }
      }
      var pos2 = swirl(ast.x, ast.y);
      ctx.save();
      ctx.globalAlpha = 0.55 + ast.depth * 0.45;
      ctx.translate(pos2[0], pos2[1]);
      ctx.rotate(ast.rot);
      var sz = ast.size * 2;
      ctx.drawImage(sprites.rocks[ast.sprite], -sz / 2, -sz / 2, sz, sz);
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    // meteors (gradient trail, fading)
    meteors = meteors.filter(function (m) { return m.life < m.max; });
    meteors.forEach(function (m) {
      if (animate) { m.x += m.vx * dt; m.y += m.vy * dt; m.life += dt; }
      var k = 1 - m.life / m.max;
      var tail = 90;
      var grad = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * 0.001 * tail * 10, m.y - m.vy * 0.001 * tail * 10);
      grad.addColorStop(0, 'rgba(234,244,255,' + (0.9 * k).toFixed(2) + ')');
      grad.addColorStop(0.4, 'rgba(53,198,232,' + (0.45 * k).toFixed(2) + ')');
      grad.addColorStop(1, 'rgba(101,69,184,0)');
      ctx.strokeStyle = grad; ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(m.x, m.y);
      ctx.lineTo(m.x - m.vx * 0.14, m.y - m.vy * 0.14); ctx.stroke();
    });
  }

  function wrapDrift(n, size) {
    if (n.x < -size) n.x = W + size / 2; if (n.x > W + size) n.x = -size / 2;
    if (n.y < -size) n.y = H + size / 2; if (n.y > H + size) n.y = -size / 2;
  }

  function frame(ts) {
    if (!enabled || destroyed || nativeSuspended) { raf = null; return; }
    var dtMs = ts - lastTs; lastTs = ts;
    var dt = clamp(dtMs / 1000, 0, MAX_DT);
    // adaptive quality (simple EMA, adjusts rarely)
    frameEMA = frameEMA * 0.96 + Math.min(dtMs, 100) * 0.04;
    if ((frameCount++ % 90) === 0 && frameCount > 90) {
      if (frameEMA > 27 && quality > 0.45) quality = Math.max(0.45, quality - 0.25);
      else if (frameEMA < 13 && quality < 1) quality = Math.min(1, quality + 0.15);
    }
    if (!reduced) {
      loopClock += dt;
      // meteors on the active clock
      if (loopClock >= nextMeteorAt && meteors.length < 2) {
        spawnMeteor();
        nextMeteorAt = loopClock + rand(9, 20);
      }
      // black-hole scheduling on ACTIVE seconds (this branch runs only when
      // enabled + visible + animating; rAF also pauses on hidden tabs)
      var res = scheduler.tick(dt, true);
      if (res.started && !hole) spawnHole();
      if (hole) {
        hole.t += dt;
        hole.alpha = holeAlpha(hole.t);
        hole.rot += dt * 0.12;
        if (hole.t >= HOLE_DURATION) { hole = null; scheduler.end(); }
      }
    }
    draw(ts, dt, !reduced);
    raf = reduced ? null : root.requestAnimationFrame(frame);
  }

  function startLoop() {
    if (raf !== null || reduced || !enabled || destroyed || nativeSuspended) return;
    lastTs = performance.now();
    raf = root.requestAnimationFrame(frame);
  }
  function stopLoop() {
    if (raf !== null) { root.cancelAnimationFrame(raf); raf = null; }
  }

  function resize() {
    W = root.innerWidth; H = root.innerHeight;
    DPR = clamp(root.devicePixelRatio || 1, 1, 2);
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    seedScene();
    if (enabled && reduced) draw(performance.now(), 0, false);
  }

  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 180);
  }
  function onVisibility() {
    if (doc.hidden) stopLoop();
    else { lastTs = performance.now(); startLoop(); if (enabled && reduced) draw(performance.now(), 0, false); }
  }
  function onMqChange(e) {
    reduced = !!(e && e.matches);
    if (reduced) { stopLoop(); hole = null; scheduler.end(); draw(performance.now(), 0, false); }
    else startLoop();
  }

  function setEnabled(on) {
    if (destroyed) return;
    on = !!on;
    if (on === enabled && canvas) { canvas.dataset.active = on ? '1' : ''; return; }
    enabled = on;
    if (canvas) canvas.dataset.active = on ? '1' : '';
    if (!canvas) return;
    if (enabled) {
      if (reduced) draw(performance.now(), 0, false);
      else startLoop();
    } else {
      stopLoop();
      // Countdown PAUSES (scheduler state retained); a running event fades fast.
      hole = null;
      ctx && ctx.clearRect(0, 0, W, H);
    }
  }

  function init() {
    canvas = doc.getElementById('cosmicCanvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;
    mq = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : null;
    reduced = !!(mq && mq.matches);
    buildSprites();
    resize();
    root.addEventListener('resize', onResize);
    doc.addEventListener('visibilitychange', onVisibility);
    if (mq && mq.addEventListener) mq.addEventListener('change', onMqChange);
    if (typeof MutationObserver !== 'undefined') {
      themeObserver = new MutationObserver(function () {
        setEnabled(doc.documentElement.dataset.theme === 'cosmic');
      });
      themeObserver.observe(doc.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    }
    setEnabled(doc.documentElement.dataset.theme === 'cosmic');
  }

  /* Android lifecycle (called by MainActivity onPause/onResume via evaluateJavascript).
     Suspend: cancel the loop — no rendering, no scheduler ticks, no timers keep
     running. Resume: fresh timestamp (no catch-up burst; dt clamp also applies). */
  function setNativeSuspended(suspended) {
    if (destroyed) return;
    suspended = !!suspended;
    if (suspended === nativeSuspended) {
      if (!suspended) startLoop();
      return;
    }
    nativeSuspended = suspended;
    if (suspended) {
      stopLoop();
    } else {
      lastTs = performance.now();
      if (enabled && reduced) draw(performance.now(), 0, false);
      else startLoop();
    }
  }

  function destroy() {
    destroyed = true;
    stopLoop();
    clearTimeout(resizeTimer);
    root.removeEventListener('resize', onResize);
    doc.removeEventListener('visibilitychange', onVisibility);
    if (mq && mq.removeEventListener) mq.removeEventListener('change', onMqChange);
    if (themeObserver) themeObserver.disconnect();
  }

  var api = {
    createHoleScheduler: createHoleScheduler,
    HOLE_INTERVAL: HOLE_INTERVAL, HOLE_DURATION: HOLE_DURATION,
    setEnabled: setEnabled,
    setNativeSuspended: setNativeSuspended,
    isEnabled: function () { return enabled; },
    destroy: destroy,
    state: function () {
      var s = scheduler.state();
      return {
        enabled: enabled, reducedMotion: reduced, quality: quality, nativeSuspended: nativeSuspended,
        activeSeconds: s.activeSeconds, holeActive: !!hole, holeT: hole ? hole.t : 0, holeAlpha: hole ? hole.alpha : 0,
        stars: stars.length, asteroids: asteroids.length, meteors: meteors.length, loopClock: loopClock
      };
    },
    /* Test hooks (used by live QA; harmless in production). */
    forTest: {
      triggerBlackHole: function () {
        if (hole) return false;
        scheduler.trigger();
        spawnHole();
        hole.alpha = 0;
        if (reduced) { hole.alpha = 1; draw(performance.now(), 0, false); }
        return true;
      },
      endBlackHole: function () { var was = !!hole; hole = null; scheduler.end(); return was; },
      setHoleProgress: function (sec) {
        if (!hole) return false;
        hole.t = Math.max(0, Math.min(HOLE_DURATION, +sec || 0));
        hole.alpha = holeAlpha(hole.t);
        return true;
      },
      spawnMeteor: function () { spawnMeteor(); return meteors.length; },
      setActiveSeconds: function (s) { scheduler.setActiveSeconds(s); },
      schedulerState: function () { return scheduler.state(); }
    }
  };

  root.__SB_COSMIC_INSTANCE__ = api;
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
  else init();
  return api;
});
