/* ArrowStudy Cosmic Universe 2.0 — living outer-space background (Canvas 2D).
   One reusable controller for the whole app shell: starfield/twinkle, drifting
   nebula sprites, distant planets, rotating asteroids, occasional meteors and
   a black-hole event every 300 ACTIVE seconds (visible tab + Cosmic theme),
   shown for 60s — while active it spirals asteroids in and swallows them
   (fresh rocks keep streaming past and get caught too). Pointer-reactive (Cosmic only): hover parallax, asteroids
   scatter from the pointer, star brightening + stardust trail; taps on empty
   background burst asteroids, pulse planets, boost the black hole or streak
   a meteor — presses starting on interactive UI never trigger effects.
   Everything is drawn behind the UI (fixed canvas, z-index 0,
   pointer-events:none) and generated locally — no images, no libraries, $0.

   Performance: pre-rendered sprites (rocks/planets/nebula/black-hole disk),
   a single requestAnimationFrame loop, DPR capped at 2, particle counts by
   viewport tier, adaptive quality reduction on slow frames, dt clamped so
   returning from an inactive tab never fast-forwards timers, and a fully
   static frame under prefers-reduced-motion. Theme-gated: does nothing
   unless the Cosmic theme is active.

   Android (Capacitor WebView): MainActivity calls setNativeSuspended(true/false)
   from onPause/onResume — the loop (and the 300s countdown) fully pause in the
   background and resume with a fresh timestamp, and a singleton guard keeps
   exactly one controller per page load across back/deep-link navigation.

   UMD: in Node (tests) only the pure black-hole scheduler is exported;
   in the browser it auto-initialises against #cosmicCanvas. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory(null);
  else root.SB_Cosmic = factory(root);
})(typeof self !== 'undefined' ? self : this, function (root) {
  'use strict';

  var HOLE_INTERVAL = 300;   // seconds of ACTIVE Cosmic Mode between events (5 min)
  var HOLE_DURATION = 60;    // seconds on screen per event (1 min)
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

  /* Pure pointer-interaction helpers (unit-tested in Node). */
  function hitCircle(px, py, cx, cy, r) {
    var dx = px - cx, dy = py - cy;
    return dx * dx + dy * dy <= r * r;
  }
  /* Repulsion impulse away from the pointer: dx/dy = asteroid - pointer.
     Magnitude peaks at the pointer and falls to 0 at `radius`. */
  function repelVec(dx, dy, radius, strength) {
    var d = Math.sqrt(dx * dx + dy * dy);
    if (!(d > 0.001) || d >= radius) return null;
    var f = (1 - d / radius) * strength;
    return { x: (dx / d) * f, y: (dy / d) * f };
  }
  function clampKick(v, cap) { return Math.max(-cap, Math.min(cap, v)); }
  /* Spiral velocity toward the black hole: dx/dy = hole - asteroid.
     Inward pull + tangential orbit, both accelerating toward the centre
     (f goes 0 at `radius` → 1 at the hole). Returns null outside radius. */
  function spiralVelocity(dx, dy, radius, boost) {
    var d = Math.sqrt(dx * dx + dy * dy);
    if (!(d > 1) || d >= radius) return null;
    var f = 1 - d / radius;
    var m = 1 + (boost || 0) * 0.7;
    var inward = (30 + f * f * 460) * m;
    var tang = (50 + f * 400) * m;
    var ux = dx / d, uy = dy / d;
    return { x: ux * inward + (-uy) * tang, y: uy * inward + ux * tang, f: f, d: d };
  }
  /* A tap = quick press with little movement (so scrolling/dragging never
     triggers click effects). */
  function isTap(dtMs, movedPx) { return dtMs <= 450 && movedPx <= 14; }

  var pure = { createHoleScheduler: createHoleScheduler, HOLE_INTERVAL: HOLE_INTERVAL, HOLE_DURATION: HOLE_DURATION, MAX_DT: MAX_DT, hitCircle: hitCircle, repelVec: repelVec, clampKick: clampKick, isTap: isTap, spiralVelocity: spiralVelocity };
  if (!root || !root.document) return pure;
  /* Singleton guard: a second inclusion (or a WebView reload race) must never
     create a duplicate controller/loop — return the live instance instead. */
  if (root.__SB_COSMIC_INSTANCE__) return root.__SB_COSMIC_INSTANCE__;

  /* ---------------- browser controller ---------------- */
  var doc = root.document;
  var canvas = null, ctx = null;
  var holeCanvas = null, holeCtx = null; // foreground layer for the hole (always visible)
  var W = 0, H = 0, DPR = 1;
  var enabled = false, reduced = false, raf = null, lastTs = 0, destroyed = false;
  var nativeSuspended = false; // Android app backgrounded (MainActivity onPause)
  var quality = 1; // adaptive: 1 → .7 → .45 under sustained slow frames
  var frameEMA = 16, frameCount = 0;
  var scheduler = createHoleScheduler({});
  var hole = null; // {x,y,r,t,alpha,rot} while an event is running (mirrors scheduler)
  var stars = [], asteroids = [], planets = [], nebulae = [], meteors = [];
  /* Pointer interaction state (Cosmic only; see handlers near init). */
  var pointer = { x: -9999, y: -9999, sx: -9999, sy: -9999, active: false, down: false, uiDown: true, downX: 0, downY: 0, downT: 0, moved: 0, pvx: 0, pvy: 0, lastT: 0, lastTrailX: -9999, lastTrailY: -9999 };
  var bursts = [];   // debris/sparkle particles {x,y,vx,vy,life,max,size,color}
  var ripples = [];  // shockwave rings {x,y,maxR,life,max,color}
  var holeBoost = 0; // 0..1 click-boosted black-hole swirl, decays over ~2s
  var asteroidTarget = 8; // full asteroid population for this viewport (respawn goal)
  var pendingRespawns = []; // {at: loopClock} — fresh asteroids stream in after a swallow
  var swallowedTotal = 0;   // lifetime swallow counter (state/QA)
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
      kx: 0, ky: 0, spinKick: 0, // pointer impulses (repel / drag-wind), decay in the loop
      captured: false, capScale: 1, swallowed: false, // black-hole capture state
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
    asteroidTarget = tc.asteroids;
    for (var j = 0; j < tc.asteroids; j++) asteroids.push(newAsteroid(true));
    planets = [];
    var planetSlots = [[0.16, 0.18], [0.58, 0.4], [0.86, 0.58]];
    for (var p = 0; p < tc.planets; p++) {
      var slot = planetSlots[p % planetSlots.length];
      planets.push({
        sprite: p % sprites.planets.length,
        x: (slot[0] + rand(-0.05, 0.05)) * W, y: (slot[1] + rand(-0.05, 0.05)) * H,
        size: rand(54, 110) * (p === 0 ? 1.2 : 0.8),
        vx: rand(-2.2, 2.2), alpha: rand(0.5, 0.8), pulse: 0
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
    bursts = []; ripples = []; holeBoost = 0; pendingRespawns = [];
    nextMeteorAt = loopClock + rand(5, 11);
  }

  /* ---- gravitational swirl illusion (lightweight, draw-time only) ---- */
  function swirl(x, y) {
    if (!hole || hole.alpha <= 0.01) return [x, y];
    var dx = x - hole.x, dy = y - hole.y;
    var d = Math.sqrt(dx * dx + dy * dy);
    var R = hole.r * 2.6 * (1 + holeBoost * 0.35);
    if (d >= R || d < 1) return [x, y];
    var f = (1 - d / R) * Math.min(1, hole.alpha + holeBoost * 0.4) * (1 + holeBoost * 1.6);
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

  /* Free every captured asteroid at full size (hole ended / theme changed /
     reduced-motion): rocks resume their normal drift from where they are. */
  function releaseCaptured() {
    asteroids.forEach(function (a) { a.captured = false; a.capScale = 1; });
  }

  function spawnHole() {
    var r = clamp(Math.min(W, H) * 0.19, 84, 170);
    // Keep clear of the sidebar/header chrome; the hole renders on the
    // foreground layer, so it is visible over content anywhere else.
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

  /* Click-spawned meteor streaking away from the tap point (down-left or
     down-right at random). */
  function spawnMeteorAt(x, y) {
    var ang = rand(0.35, 1.15) * (Math.random() < 0.5 ? 1 : -1);
    var sp = rand(420, 640);
    meteors.push({ x: x, y: y, vx: Math.sin(ang) * sp, vy: Math.cos(ang) * sp * 0.8 + 140, life: 0, max: rand(0.7, 1.1) });
    if (meteors.length > 6) meteors.splice(0, meteors.length - 6);
  }

  /* ---- pointer click effects ---- */
  function spawnBurst(x, y, colors, n, speed, size) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, sp = speed * (0.25 + Math.random() * 0.75);
      bursts.push({
        x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 0, max: rand(0.45, 1.05), size: size * (0.6 + Math.random() * 0.9),
        color: colors[Math.floor(Math.random() * colors.length)]
      });
    }
    if (bursts.length > 280) bursts.splice(0, bursts.length - 280);
  }
  function spawnRipple(x, y, maxR, color) {
    ripples.push({ x: x, y: y, maxR: maxR, life: 0, max: 0.55, color: color });
    if (ripples.length > 8) ripples.splice(0, ripples.length - 8);
  }
  function asteroidAt(x, y) {
    var best = -1, bestD = Infinity;
    for (var i = 0; i < asteroids.length; i++) {
      var a = asteroids[i];
      if (hitCircle(x, y, a.x, a.y, a.size + 30)) {
        var d = (x - a.x) * (x - a.x) + (y - a.y) * (y - a.y);
        if (d < bestD) { bestD = d; best = i; }
      }
    }
    return best;
  }
  function planetAt(x, y) {
    for (var i = 0; i < planets.length; i++) {
      if (hitCircle(x, y, planets[i].x, planets[i].y, planets[i].size / 2 + 26)) return i;
    }
    return -1;
  }
  /* A tap on empty background only (interactive UI targets are filtered by
     the pointer handlers before this is called). Returns what was hit:
     'hole' | 'asteroid' | 'planet' | 'space'. */
  function handleTap(x, y) {
    if (!enabled || reduced) return 'none';
    if (hole && hole.alpha > 0.05 && hitCircle(x, y, hole.x, hole.y, hole.r * 1.7)) {
      holeBoost = 1;
      spawnRipple(hole.x, hole.y, hole.r * 2.4, '155,124,255');
      spawnBurst(hole.x, hole.y, ['#9b7cff', '#35c6e8', '#EAF4FF'], 18, 260, 2.2);
      return 'hole';
    }
    var ai = asteroidAt(x, y);
    if (ai >= 0) {
      var ast = asteroids[ai];
      spawnBurst(ast.x, ast.y, ['#9b8d7d', '#6f6355', '#c9bda9', '#35c6e8'], 22, 150 + ast.depth * 160, 2.6);
      spawnRipple(ast.x, ast.y, ast.size * 2.2 + 30, '234,244,255');
      asteroids[ai] = newAsteroid(false); // debris flies; a fresh rock enters from an edge
      return 'asteroid';
    }
    var pi = planetAt(x, y);
    if (pi >= 0) {
      planets[pi].pulse = 1;
      spawnRipple(planets[pi].x, planets[pi].y, planets[pi].size * 0.9, '53,198,232');
      spawnBurst(planets[pi].x, planets[pi].y, ['#8fd8ef', '#EAF4FF', '#b7a6e8'], 12, 120, 2);
      return 'planet';
    }
    spawnMeteorAt(x, y);
    spawnRipple(x, y, 90, '53,198,232');
    spawnBurst(x, y, ['#EAF4FF', '#35c6e8', '#9b7cff'], 10, 130, 2);
    return 'space';
  }

  /* ---- frame rendering ---- */
  function draw(now, dt, animate) {
    var tSec = now / 1000;
    ctx.clearRect(0, 0, W, H);
    if (holeCtx) holeCtx.clearRect(0, 0, W, H);

    // pointer parallax (max ~14px at layer factor 1; eased by smoothed pointer)
    var parX = 0, parY = 0;
    if (pointer.active && !reduced && W > 0 && H > 0) {
      parX = ((pointer.sx / W) - 0.5) * 2 * 14;
      parY = ((pointer.sy / H) - 0.5) * 2 * 14;
    }

    // nebulae (slow drift, wrap)
    nebulae.forEach(function (n) {
      if (animate) { n.x += n.vx * dt; n.y += n.vy * dt; wrapDrift(n, n.size); }
      ctx.globalAlpha = 0.6;
      ctx.drawImage(sprites.nebulae[n.sprite], n.x - parX * 0.35 - n.size / 2, n.y - parY * 0.35 - n.size / 2, n.size, n.size);
    });
    ctx.globalAlpha = 1;

    // stars (twinkle + hole swirl + brighten near the pointer)
    var starLimit = Math.floor(stars.length * quality);
    for (var i = 0; i < starLimit; i++) {
      var s = stars[i];
      var tw = animate ? (0.55 + 0.45 * Math.sin(tSec * s.sp + s.ph)) : 0.85;
      var pos = swirl(s.x, s.y);
      var sr = s.r;
      if (pointer.active && !reduced) {
        var sdx = s.x - pointer.sx, sdy = s.y - pointer.sy;
        if (sdx * sdx + sdy * sdy < 14400) { tw = Math.min(1.5, tw + 0.55); sr = s.r + 0.7; }
      }
      ctx.globalAlpha = clamp(s.base * tw, 0.05, 1);
      ctx.fillStyle = s.r > 1.5 ? '#EAF4FF' : '#A8BCD4';
      ctx.beginPath(); ctx.arc(pos[0] - parX * 0.7, pos[1] - parY * 0.7, sr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // planets (distant, gentle drift; pulse on click)
    planets.forEach(function (p) {
      if (animate) {
        p.x += p.vx * dt; if (p.x < -p.size) p.x = W + p.size; if (p.x > W + p.size) p.x = -p.size;
        if (p.pulse > 0) p.pulse = Math.max(0, p.pulse - dt * 1.3);
      }
      var psz = p.size * (1 + 0.14 * (p.pulse || 0));
      ctx.globalAlpha = clamp(p.alpha + 0.25 * (p.pulse || 0), 0, 1);
      ctx.drawImage(sprites.planets[p.sprite], p.x - parX - psz / 2, p.y - parY - psz / 2, psz, psz);
    });
    ctx.globalAlpha = 1;

    // (the hole itself is drawn LAST, on the foreground hole layer — see end
    // of draw() — so panels can never hide it; asteroids spiral in behind it
    // and vanish under its disk, which reads as being swallowed.)

    // asteroids (far → near, rotate + drift + swirl near the hole)
    // NB: never loop past the live array — after mass swallows it can hold
    // fewer than 3 rocks while replacements are pending.
    var rockLimit = Math.min(asteroids.length, Math.max(3, Math.floor(asteroids.length * quality)));
    for (var a = 0; a < rockLimit; a++) {
      var ast = asteroids[a];
      if (!ast) continue;
      if (animate) {
        // ---- black-hole capture: spiral in, shrink, get swallowed ----
        var beingCaptured = false;
        if (hole && hole.alpha > 0.05) {
          var hdx = hole.x - ast.x, hdy = hole.y - ast.y;
          var hd = Math.sqrt(hdx * hdx + hdy * hdy);
          var hprog = clamp(hole.t / HOLE_DURATION, 0, 1);
          var influence = hole.r * (2.4 + hprog * 2.0) * (1 + holeBoost * 0.25);
          var capR = hole.r * 0.75;
          if (hd < influence) ast.captured = true;
          if (ast.captured && hd > 1) {
            beingCaptured = true;
            if (hd < capR) {
              // swallowed: debris spirals into the horizon, fresh rock queued
              ast.swallowed = true; swallowedTotal++;
              var scols = ['#9b7cff', '#35c6e8', '#EAF4FF', '#c9bda9'];
              for (var pi2 = 0; pi2 < 10; pi2++) {
                var sang = Math.random() * Math.PI * 2, ssp = rand(90, 260);
                bursts.push({
                  x: ast.x, y: ast.y,
                  vx: Math.cos(sang) * ssp + (hdx / hd) * 130,
                  vy: Math.sin(sang) * ssp + (hdy / hd) * 130,
                  life: 0, max: rand(0.4, 0.9), size: rand(1, 2.6), color: scols[pi2 % scols.length]
                });
              }
              if (bursts.length > 280) bursts.splice(0, bursts.length - 280);
              spawnRipple(hole.x, hole.y, hole.r * 1.5, '155,124,255');
            } else {
              var sv = spiralVelocity(hdx, hdy, Math.max(influence, hd + 1), holeBoost);
              if (sv) {
                ast.x += sv.x * dt; ast.y += sv.y * dt;
                ast.rot += dt * (ast.vr + 2 + sv.f * 7);
                ast.capScale = Math.max(0.18, 1 - sv.f * 0.78);
              }
            }
          } else if (!ast.captured && hd > 1) {
            // far rocks: gentle convergence that strengthens as the event ages
            var gp = Math.max(0, hprog - 0.1) * 38;
            if (gp > 0) { ast.x += (hdx / hd) * gp * dt; ast.y += (hdy / hd) * gp * dt; }
          }
        } else if (ast.captured) { ast.captured = false; ast.capScale = 1; }

        if (!beingCaptured && !ast.swallowed) {
          // pointer proximity: scatter away; background-drag: wind fling
          if (pointer.active && !reduced) {
            var pdx = ast.x - pointer.sx, pdy = ast.y - pointer.sy;
            var imp = repelVec(pdx, pdy, ast.size + 95, 980);
            if (imp) {
              ast.kx = clampKick(ast.kx + imp.x * dt, 460);
              ast.ky = clampKick(ast.ky + imp.y * dt, 460);
              ast.spinKick += (pdx >= 0 ? 1 : -1) * dt * 1.6;
            }
            if (pointer.down && !pointer.uiDown) {
              var wd2 = pdx * pdx + pdy * pdy, wr = 300;
              if (wd2 < wr * wr) {
                var wf = 1 - Math.sqrt(wd2) / wr;
                ast.kx = clampKick(ast.kx + pointer.pvx * wf * dt * 1.9, 460);
                ast.ky = clampKick(ast.ky + pointer.pvy * wf * dt * 1.9, 460);
                ast.spinKick += wf * dt * pointer.pvx * 0.004;
              }
            }
          }
          var kdec = Math.exp(-dt * 2.1);
          ast.kx *= kdec; ast.ky *= kdec; ast.spinKick *= Math.exp(-dt * 1.7);
          ast.x += (ast.vx + ast.kx) * dt; ast.y += (ast.vy + ast.ky) * dt;
          ast.rot += (ast.vr + ast.spinKick) * dt;
          if (ast.x < -ast.size * 1.4 || ast.x > W + ast.size * 1.4 || ast.y < -ast.size * 1.4 || ast.y > H + ast.size * 1.4) {
            asteroids[a] = newAsteroid(false);
            ast = asteroids[a];
          }
        }
      }
      if (ast.swallowed) continue;
      var pos2 = swirl(ast.x, ast.y);
      ctx.save();
      ctx.globalAlpha = 0.55 + ast.depth * 0.45;
      ctx.translate(pos2[0] - parX * 1.4, pos2[1] - parY * 1.4);
      ctx.rotate(ast.rot);
      var sz = ast.size * 2 * (ast.capScale || 1);
      ctx.drawImage(sprites.rocks[ast.sprite], -sz / 2, -sz / 2, sz, sz);
      ctx.restore();
    }
    // remove swallowed rocks; queue fresh passers-by to stream in from edges
    for (var sa = asteroids.length - 1; sa >= 0; sa--) {
      if (asteroids[sa].swallowed) {
        asteroids.splice(sa, 1);
        pendingRespawns.push({ at: loopClock + rand(0.8, 2.6) });
      }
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

    // click bursts (debris / sparkles / pointer trail)
    bursts = bursts.filter(function (b) { return b.life < b.max; });
    bursts.forEach(function (b) {
      if (animate) {
        b.life += dt; b.x += b.vx * dt; b.y += b.vy * dt;
        var bd = Math.exp(-dt * 1.6); b.vx *= bd; b.vy *= bd;
      }
      var bk = 1 - b.life / b.max;
      if (bk <= 0) return;
      ctx.globalAlpha = clamp(bk, 0, 1);
      ctx.fillStyle = b.color;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.size, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;

    // shockwave ripples
    ripples = ripples.filter(function (r) { return r.life < r.max; });
    ripples.forEach(function (r) {
      if (animate) r.life += dt;
      var rk = r.life / r.max;
      if (rk >= 1) return;
      var rr2 = r.maxR * (1 - (1 - rk) * (1 - rk));
      ctx.globalAlpha = (1 - rk) * 0.85;
      ctx.strokeStyle = 'rgb(' + r.color + ')';
      ctx.lineWidth = 0.6 + 1.8 * (1 - rk);
      ctx.beginPath(); ctx.arc(r.x, r.y, rr2, 0, Math.PI * 2); ctx.stroke();
    });
    ctx.globalAlpha = 1;

    // black hole on the FOREGROUND layer (above content, below overlays):
    // always visible during its event, on every viewport — previously it
    // spawned behind opaque panels and users never saw it. Falls back to the
    // background ctx if the foreground canvas is absent (other pages).
    if (hole && hole.alpha > 0.01) {
      var hc = holeCtx || ctx;
      var hsize = hole.r * 3.1 * (1 + holeBoost * 0.12);
      hc.save();
      hc.globalAlpha = hole.alpha;
      hc.translate(hole.x, hole.y);
      hc.rotate(hole.rot);
      hc.drawImage(sprites.hole, -hsize / 2, -hsize / 2, hsize, hsize);
      hc.restore();
      hc.globalAlpha = 1;
    }
  }

  function wrapDrift(n, size) {
    if (n.x < -size) n.x = W + size / 2; if (n.x > W + size) n.x = -size / 2;
    if (n.y < -size) n.y = H + size / 2; if (n.y > H + size) n.y = -size / 2;
  }

  function frame(ts) {
    if (!enabled || destroyed || nativeSuspended) { raf = null; return; }
    var dtMs = ts - lastTs; lastTs = ts;
    var dt = clamp(dtMs / 1000, 0, MAX_DT);
    // smoothed pointer follows the raw pointer; velocity/boost decay
    if (pointer.active && pointer.sx < -999) { pointer.sx = pointer.x; pointer.sy = pointer.y; }
    if (pointer.active) {
      var pk = Math.min(1, dt * 14);
      pointer.sx += (pointer.x - pointer.sx) * pk;
      pointer.sy += (pointer.y - pointer.sy) * pk;
    }
    pointer.pvx *= Math.exp(-dt * 5); pointer.pvy *= Math.exp(-dt * 5);
    if (holeBoost > 0) holeBoost = Math.max(0, holeBoost - dt * 0.45);
    // adaptive quality (simple EMA, adjusts rarely)
    frameEMA = frameEMA * 0.96 + Math.min(dtMs, 100) * 0.04;
    if ((frameCount++ % 90) === 0 && frameCount > 90) {
      if (frameEMA > 27 && quality > 0.45) quality = Math.max(0.45, quality - 0.25);
      else if (frameEMA < 13 && quality < 1) quality = Math.min(1, quality + 0.15);
    }
    if (!reduced) {
      loopClock += dt;
      // fresh asteroids stream in after swallows (pass by, then may be caught)
      for (var ri = pendingRespawns.length - 1; ri >= 0; ri--) {
        if (loopClock >= pendingRespawns[ri].at && asteroids.length < asteroidTarget) {
          asteroids.push(newAsteroid(false));
          pendingRespawns.splice(ri, 1);
        }
      }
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
        if (hole.t >= HOLE_DURATION) { hole = null; scheduler.end(); releaseCaptured(); }
      }
    }
    try { draw(ts, dt, !reduced); } catch (e) { /* a draw hiccup must never kill the loop */ }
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
    if (holeCanvas && holeCtx) {
      holeCanvas.width = Math.round(W * DPR); holeCanvas.height = Math.round(H * DPR);
      holeCanvas.style.width = W + 'px'; holeCanvas.style.height = H + 'px';
      holeCtx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }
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
    if (reduced) { stopLoop(); hole = null; scheduler.end(); releaseCaptured(); draw(performance.now(), 0, false); }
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
      hole = null; bursts = []; ripples = []; holeBoost = 0; releaseCaptured();
      ctx && ctx.clearRect(0, 0, W, H);
      holeCtx && holeCtx.clearRect(0, 0, W, H);
    }
  }

  /* ---- pointer interaction handlers ----
     The canvas is pointer-events:none behind the UI, so these listen on the
     window. Presses that start on interactive UI (buttons, cards, inputs…)
     are marked uiDown and never trigger taps/drag-wind — the app behaves
     exactly as before; only empty-background presses interact with space. */
  var UI_SELECTOR = 'button,a,input,select,textarea,label,summary,[data-action],[data-nav],nav,.panel,.hub-card,.card,.pop-panel,.more-sheet,.subject-panel,.toast,.sidebar,.mobile-nav,.topbar,.mobile-head';
  function isUiTarget(el) {
    try { return !!(el && el.closest && el.closest(UI_SELECTOR)); } catch (e) { return false; }
  }
  function onPointerMove(e) {
    if (!enabled || reduced || destroyed) return;
    var x = e.clientX, y = e.clientY, now = performance.now();
    if (pointer.lastT > 0 && now > pointer.lastT) {
      var idt = (now - pointer.lastT) / 1000;
      if (idt > 0) {
        pointer.pvx = pointer.pvx * 0.6 + ((x - pointer.x) / idt) * 0.4;
        pointer.pvy = pointer.pvy * 0.6 + ((y - pointer.y) / idt) * 0.4;
      }
    }
    pointer.x = x; pointer.y = y; pointer.lastT = now;
    if (!pointer.active) { pointer.sx = x; pointer.sy = y; }
    pointer.active = true;
    if (pointer.down && !pointer.uiDown) {
      var mdx = x - pointer.downX, mdy = y - pointer.downY;
      pointer.moved = Math.sqrt(mdx * mdx + mdy * mdy);
    }
    // faint stardust trail (not while pressing UI)
    if (!pointer.down) {
      var tdx = x - pointer.lastTrailX, tdy = y - pointer.lastTrailY;
      if (tdx * tdx + tdy * tdy > 324 && bursts.length < 260) {
        pointer.lastTrailX = x; pointer.lastTrailY = y;
        bursts.push({ x: x, y: y, vx: rand(-14, 14), vy: rand(-14, 14), life: 0, max: rand(0.35, 0.6), size: rand(0.8, 1.7), color: Math.random() < 0.5 ? '#EAF4FF' : '#35c6e8' });
      }
    }
  }
  function onPointerDown(e) {
    if (!enabled || reduced || destroyed) return;
    pointer.down = true;
    pointer.uiDown = isUiTarget(e.target);
    pointer.downX = e.clientX; pointer.downY = e.clientY;
    pointer.downT = performance.now(); pointer.moved = 0;
    onPointerMove(e);
  }
  function onPointerUp(e) {
    if (!enabled || reduced || destroyed) { pointer.down = false; return; }
    var wasUi = pointer.uiDown, wasDown = pointer.down;
    pointer.down = false;
    if (!wasDown || wasUi) return;
    var dtMs = performance.now() - pointer.downT;
    var mdx = e.clientX - pointer.downX, mdy = e.clientY - pointer.downY;
    var moved = Math.max(pointer.moved, Math.sqrt(mdx * mdx + mdy * mdy));
    if (isTap(dtMs, moved)) handleTap(e.clientX, e.clientY);
    pointer.moved = 0;
  }
  function onPointerCancel() { pointer.down = false; pointer.moved = 0; }
  function onPointerOut(e) { if (!e.relatedTarget) { pointer.active = false; pointer.down = false; } }

  function init() {
    canvas = doc.getElementById('cosmicCanvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;
    holeCanvas = doc.getElementById('cosmicHoleCanvas');
    holeCtx = holeCanvas ? holeCanvas.getContext('2d', { alpha: true }) : null;
    mq = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : null;
    reduced = !!(mq && mq.matches);
    buildSprites();
    resize();
    root.addEventListener('resize', onResize);
    root.addEventListener('pointermove', onPointerMove, { passive: true });
    root.addEventListener('pointerdown', onPointerDown, { passive: true });
    root.addEventListener('pointerup', onPointerUp, { passive: true });
    root.addEventListener('pointercancel', onPointerCancel, { passive: true });
    root.addEventListener('pointerout', onPointerOut, { passive: true });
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
    holeCtx && holeCtx.clearRect(0, 0, W, H);
    clearTimeout(resizeTimer);
    root.removeEventListener('resize', onResize);
    root.removeEventListener('pointermove', onPointerMove);
    root.removeEventListener('pointerdown', onPointerDown);
    root.removeEventListener('pointerup', onPointerUp);
    root.removeEventListener('pointercancel', onPointerCancel);
    root.removeEventListener('pointerout', onPointerOut);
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
        stars: stars.length, asteroids: asteroids.length, meteors: meteors.length, loopClock: loopClock,
        pointerActive: pointer.active, bursts: bursts.length, ripples: ripples.length, holeBoost: holeBoost,
        swallowedTotal: swallowedTotal, pendingRespawns: pendingRespawns.length,
        capturedCount: asteroids.filter(function (a) { return a.captured; }).length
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
      endBlackHole: function () { var was = !!hole; hole = null; scheduler.end(); releaseCaptured(); return was; },
      setHoleProgress: function (sec) {
        if (!hole) return false;
        hole.t = Math.max(0, Math.min(HOLE_DURATION, +sec || 0));
        hole.alpha = holeAlpha(hole.t);
        return true;
      },
      spawnMeteor: function () { spawnMeteor(); return meteors.length; },
      simulateTap: function (x, y) { return handleTap(+x || 0, +y || 0); },
      simulatePointer: function (x, y) {
        pointer.x = +x || 0; pointer.y = +y || 0;
        if (!pointer.active) { pointer.sx = pointer.x; pointer.sy = pointer.y; }
        pointer.active = true; pointer.lastT = performance.now();
        return { x: pointer.x, y: pointer.y };
      },
      asteroidAt: function (x, y) { return asteroidAt(+x || 0, +y || 0); },
      asteroidPositions: function () { return asteroids.map(function (a) { return { x: a.x, y: a.y, size: a.size, kx: a.kx, ky: a.ky }; }); },
      pointerState: function () { return { active: pointer.active, x: pointer.sx, y: pointer.sy, down: pointer.down, uiDown: pointer.uiDown }; },
      setActiveSeconds: function (s) { scheduler.setActiveSeconds(s); },
      schedulerState: function () { return scheduler.state(); }
    }
  };

  root.__SB_COSMIC_INSTANCE__ = api;
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
  else init();
  return api;
});
