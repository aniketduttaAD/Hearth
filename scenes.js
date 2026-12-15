// Live wallpapers drawn on a canvas. Shared by the content script and the popup preview.
const SCENES = {
  none: 'None',
  waves: 'Waves',
  shapes: 'Shapes',
  constellation: 'Stars',
  aurora: 'Aurora',
  rain: 'Rain',
  sparks: 'Sparks',
  petals: 'Petals',
  fog: 'Fog',
  orbit: 'Orbit',
  jellyfish: 'Jellyfish',
  koi: 'Koi pond',
  planes: 'Planes',
  lanterns: 'Lanterns',
};

// Swaps removed themes or wallpapers, saved by an older version, for the defaults.
function normalize(settings, themes, defaults) {
  if (!themes[settings.theme]) settings.theme = defaults.theme;
  if (!SCENES[settings.wallpaper]) settings.wallpaper = defaults.wallpaper;
  if (!['off', 'gentle', 'full'].includes(settings.artifacts)) settings.artifacts = defaults.artifacts; // was a boolean
  if (typeof settings.motion !== 'boolean') settings.motion = defaults.motion;
  const intensity = Number(settings.intensity);
  settings.intensity = Number.isFinite(intensity) ? Math.min(100, Math.max(20, intensity)) : defaults.intensity;
  const strength = Number(settings.strength);
  settings.strength = Number.isFinite(strength) ? Math.min(100, Math.max(10, strength)) : defaults.strength;
  return settings;
}

const TAU = Math.PI * 2;
const wrap = (v, size, pad) => ((((v + pad) % (size + pad * 2)) + size + pad * 2) % (size + pad * 2)) - pad;
const pace = (intensity) => 0.45 + (intensity / 100) * 0.9;

// Waves: five layers, far to near. Each mixes two swells so the motion never visibly repeats.
function drawWaves(ctx, w, h, t, colors, px, py, speed) {
  for (let i = 0; i < 5; i++) {
    const depth = (i + 1) / 5;
    const base = h * (0.56 + i * 0.095) + py * depth * 14;
    const amp = Math.min(46, h * 0.07) * (1.15 - depth * 0.4) * (0.7 + speed * 0.35);
    const y = (x) => {
      const u = x + px * depth * 40;
      return base
        + amp * Math.sin(u / (230 - i * 18) + t * speed * (0.28 + i * 0.07) + i * 1.7)
        + amp * 0.45 * Math.sin(u / (97 + i * 11) - t * speed * (0.41 + i * 0.05) + i);
    };
    const crest = () => {
      ctx.beginPath();
      ctx.moveTo(0, y(0));
      for (let x = 12; x <= w + 12; x += 12) ctx.lineTo(x, y(x));
    };
    const fill = ctx.createLinearGradient(0, base - amp, w, h);
    fill.addColorStop(0, colors[i % 2]);
    fill.addColorStop(1, colors[(i + 1) % 2]);
    crest();
    ctx.lineTo(w + 12, h);
    ctx.lineTo(0, h);
    ctx.globalAlpha = 0.07 + depth * 0.09;
    ctx.fillStyle = fill;
    ctx.fill();
    crest(); // a fine bright edge separates the layers
    ctx.globalAlpha = 0.18 + depth * 0.3;
    ctx.strokeStyle = colors[i % 2];
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
}

const KINDS = ['circle', 'ring', 'square', 'triangle', 'plus'];

function outline(ctx, kind, r) {
  ctx.beginPath();
  if (kind === 'circle' || kind === 'ring') ctx.arc(0, 0, r, 0, TAU);
  else if (kind === 'square') ctx.roundRect(-r * 0.85, -r * 0.85, r * 1.7, r * 1.7, r * 0.45);
  else if (kind === 'plus') {
    ctx.moveTo(-r, 0);
    ctx.lineTo(r, 0);
    ctx.moveTo(0, -r);
    ctx.lineTo(0, r);
  } else {
    for (let i = 0; i < 3; i++) ctx.lineTo(Math.cos((i / 3) * TAU) * r, Math.sin((i / 3) * TAU) * r);
    ctx.closePath();
  }
}

// Shapes: near ones are larger, brighter, faster and follow the pointer more.
function makeShapes(w, h, random) {
  const n = Math.max(9, Math.round((26 * w * h) / 1e6));
  // One shape per grid cell, so they spread out instead of clumping.
  const cols = Math.max(1, Math.round(Math.sqrt((n * w) / h)));
  const rows = Math.ceil(n / cols);
  return Array.from({ length: n }, (_, i) => {
    const z = (i % 3) / 2; // 0 far, 1 near
    return {
      x: (((i % cols) + 0.15 + random() * 0.7) * w) / cols,
      y: ((Math.floor(i / cols) + 0.15 + random() * 0.7) * h) / rows,
      z,
      r: 9 + z * 24 + random() * 8,
      kind: KINDS[i % KINDS.length],
      p: random() * TAU,
      c: i % 2,
    };
  }).sort((a, b) => a.z - b.z);
}

function drawShapes(ctx, shapes, w, h, t, colors, px, py, speed) {
  for (const s of shapes) {
    const rate = (5 + s.z * 11) * speed;
    const pad = s.r * 2;
    const x = wrap(s.x + t * rate * 0.55 + Math.sin(t * 0.25 * speed + s.p) * 22 - px * (8 + s.z * 34), w, pad);
    const y = wrap(s.y - t * rate + Math.cos(t * 0.2 * speed + s.p) * 12 - py * (6 + s.z * 24), h, pad);
    const color = colors[s.c];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(s.p + Math.sin(t * 0.12 * speed + s.p) * 1.4);
    const fill = ctx.createLinearGradient(-s.r, -s.r, s.r, s.r);
    fill.addColorStop(0, color);
    fill.addColorStop(1, 'transparent');
    outline(ctx, s.kind, s.r);
    if (s.kind !== 'ring' && s.kind !== 'plus') {
      ctx.globalAlpha = 0.08 + s.z * 0.16;
      ctx.fillStyle = fill;
      ctx.fill();
    }
    ctx.globalAlpha = 0.18 + s.z * 0.36;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1 + s.z * 1.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
  }
}

// Constellation: drifting points that link to their neighbours and to the pointer.
function makeStars(w, h, random) {
  const n = Math.min(110, Math.max(24, Math.round((70 * w * h) / 1e6)));
  return Array.from({ length: n }, () => ({
    x: random() * w, y: random() * h, vx: (random() - 0.5) * 16, vy: (random() - 0.5) * 16, r: 1 + random() * 1.8,
  }));
}

function drawConstellation(ctx, stars, w, h, t, colors, px, py, speed) {
  const reach = 130;
  const points = stars.map((s) => ({ x: wrap(s.x + s.vx * t * speed, w, 20), y: wrap(s.y + s.vy * t * speed, h, 20), r: s.r }));
  const pointer = px || py ? [{ x: (px + 0.5) * w, y: (py + 0.5) * h, r: 0 }] : [];
  const all = points.concat(pointer);
  ctx.lineWidth = 1;
  ctx.strokeStyle = colors[1];
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const d = Math.hypot(all[i].x - all[j].x, all[i].y - all[j].y);
      if (d >= reach) continue;
      ctx.globalAlpha = (1 - d / reach) * 0.45;
      ctx.beginPath();
      ctx.moveTo(all[i].x, all[i].y);
      ctx.lineTo(all[j].x, all[j].y);
      ctx.stroke();
    }
  }
  ctx.fillStyle = colors[0];
  ctx.globalAlpha = 0.8;
  for (const p of points) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, TAU);
    ctx.fill();
  }
}

// Aurora: soft ribbons of light sweeping across the sky.
function drawAurora(ctx, w, h, t, colors, px, py, speed) {
  for (let band = 0; band < 4; band++) {
    const color = colors[band % 2];
    const base = h * (0.18 + band * 0.12) + py * 18;
    const amp = h * (0.08 + band * 0.02) * (0.8 + speed * 0.25);
    ctx.beginPath();
    ctx.moveTo(0, base);
    for (let x = 0; x <= w; x += 10) {
      const y = base
        + Math.sin(x / (180 - band * 20) + t * speed * (0.35 + band * 0.08) + band) * amp
        + Math.sin(x / 70 - t * speed * 0.2 + band * 2) * amp * 0.35
        - px * 20;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    const fill = ctx.createLinearGradient(0, base - amp, 0, base + amp * 3);
    fill.addColorStop(0, color);
    fill.addColorStop(1, 'transparent');
    ctx.globalAlpha = 0.12 + band * 0.05;
    ctx.fillStyle = fill;
    ctx.fill();
  }
}

// Rain: soft falling streaks with a gentle wind drift.
function makeRain(w, h, random) {
  const n = Math.min(90, Math.max(28, Math.round((55 * w * h) / 1e6)));
  return Array.from({ length: n }, () => ({
    x: random() * w,
    y: random() * h,
    len: 10 + random() * 22,
    thick: 0.8 + random() * 1.2,
    speed: 90 + random() * 140,
    c: random() > 0.5 ? 0 : 1,
  }));
}

function drawRain(ctx, drops, w, h, t, colors, px, py, speed) {
  const wind = px * 40;
  for (const d of drops) {
    const x = wrap(d.x + t * wind * 0.4 + wind, w, 20);
    const y = wrap(d.y + t * d.speed * speed, h, 40);
    ctx.strokeStyle = colors[d.c];
    ctx.globalAlpha = 0.22 + (d.len / 40) * 0.35;
    ctx.lineWidth = d.thick;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + wind * 0.08, y + d.len);
    ctx.stroke();
  }
}

// Sparks: rising embers that flicker and drift.
function makeSparks(w, h, random) {
  const n = Math.min(70, Math.max(20, Math.round((40 * w * h) / 1e6)));
  return Array.from({ length: n }, () => ({
    x: random() * w,
    y: random() * h,
    r: 1.2 + random() * 2.4,
    rise: 18 + random() * 36,
    sway: 12 + random() * 24,
    p: random() * TAU,
    c: random() > 0.45 ? 0 : 1,
  }));
}

function drawSparks(ctx, sparks, w, h, t, colors, px, py, speed) {
  for (const s of sparks) {
    const x = wrap(s.x + Math.sin(t * speed * 0.7 + s.p) * s.sway - px * 28, w, 10);
    const y = wrap(s.y - t * s.rise * speed, h, 10);
    const flicker = 0.55 + 0.45 * Math.abs(Math.sin(t * 5 + s.p));
    glow(ctx, x, y, s.r * 5, colors[s.c], 0.22 * flicker);
    ctx.globalAlpha = 0.55 * flicker;
    ctx.fillStyle = colors[s.c];
    dot(ctx, x, y, s.r);
  }
}

// Petals: soft falling ovals that tumble.
function makePetals(w, h, random) {
  const n = Math.min(40, Math.max(12, Math.round((22 * w * h) / 1e6)));
  return Array.from({ length: n }, () => ({
    x: random() * w,
    y: random() * h,
    size: 5 + random() * 8,
    fall: 16 + random() * 28,
    sway: 20 + random() * 40,
    p: random() * TAU,
    c: random() > 0.5 ? 0 : 1,
  }));
}

function drawPetals(ctx, petals, w, h, t, colors, px, py, speed) {
  for (const p of petals) {
    const x = wrap(p.x + Math.sin(t * speed * 0.45 + p.p) * p.sway - px * 24, w, 20);
    const y = wrap(p.y + t * p.fall * speed, h, 20);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(p.p + t * speed * 0.6);
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = colors[p.c];
    ctx.beginPath();
    ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}

// Fog: slow drifting translucent blobs.
function makeFog(w, h, random) {
  const n = Math.max(5, Math.round(w / 220));
  return Array.from({ length: n }, (_, i) => ({
    x: ((i + 0.3 + random() * 0.4) * w) / n,
    y: h * (0.25 + random() * 0.5),
    r: 80 + random() * 120,
    drift: 8 + random() * 14,
    p: random() * TAU,
    c: i % 2,
  }));
}

function drawFog(ctx, clouds, w, h, t, colors, px, py, speed) {
  for (const c of clouds) {
    const x = wrap(c.x + t * c.drift * speed + Math.sin(t * 0.15 * speed + c.p) * 30 - px * 40, w, c.r);
    const y = c.y + Math.sin(t * 0.2 * speed + c.p) * 18 - py * 20;
    glow(ctx, x, y, c.r, colors[c.c], 0.16);
    glow(ctx, x + c.r * 0.3, y - c.r * 0.15, c.r * 0.7, colors[(c.c + 1) % 2], 0.1);
  }
}

// Orbit: nested rings with travelling beads.
function drawOrbit(ctx, w, h, t, colors, px, py, speed) {
  const cx = w * 0.5 - px * 40;
  const cy = h * 0.48 - py * 30;
  const rings = Math.min(6, Math.max(3, Math.round(Math.min(w, h) / 140)));
  for (let i = 0; i < rings; i++) {
    const r = 40 + i * Math.min(56, Math.min(w, h) * 0.08);
    ctx.strokeStyle = colors[i % 2];
    ctx.globalAlpha = 0.12 + i * 0.04;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.stroke();
    const beads = 3 + (i % 3);
    for (let b = 0; b < beads; b++) {
      const a = t * speed * (0.25 + i * 0.05) * (i % 2 ? -1 : 1) + (b / beads) * TAU + i;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = colors[i % 2];
      dot(ctx, x, y, 2.2 + (i % 2));
    }
  }
}

// Items spread one per column, so a handful never bunches up.
const spread = (n, w, h, random) => Array.from({ length: n }, (_, i) => ({
  x: ((i + 0.2 + random() * 0.6) * w) / n, y: random() * h, size: 0.6 + random() * 0.7, p: random() * TAU, c: i % 2,
}));

function dot(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

function glow(ctx, x, y, r, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'transparent');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  dot(ctx, x, y, r);
}

// Jellyfish: pulsing bells that rise, trailing soft tentacles, over drifting plankton.
function drawJellyfish(ctx, items, w, h, t, colors, px, py, speed) {
  for (const j of items) {
    const r = 34 * j.size;
    const pulse = Math.sin(t * 1.5 * speed * (1.4 - j.size / 2) + j.p);
    const x = j.x + Math.sin(t * 0.2 * speed + j.p) * 40 - px * 30 * j.size;
    const y = wrap(j.y - t * 13 * j.size * speed - pulse * 7, h, r * 5) - py * 20;
    const color = colors[j.c];
    glow(ctx, x, y, r * 2.6, color, 0.2);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1.3;
    const wide = r * (1 + pulse * 0.12);
    ctx.globalAlpha = 0.3;
    ctx.beginPath();
    ctx.ellipse(x, y, wide, r * (0.85 - pulse * 0.1), 0, Math.PI, TAU);
    ctx.quadraticCurveTo(x, y + r * 0.28, x - wide, y);
    ctx.fill();
    ctx.globalAlpha = 0.7;
    ctx.stroke();
    for (let k = 0; k < 6; k++) {
      const start = x - wide * 0.75 + (k * wide * 1.5) / 5;
      ctx.globalAlpha = 0.38;
      ctx.beginPath();
      ctx.moveTo(start, y);
      for (let i = 1; i <= 10; i++) ctx.lineTo(start + Math.sin(t * 2 * speed - i * 0.55 + k + j.p) * i * 0.9, y + i * r * (0.2 + (k % 2) * 0.07));
      ctx.stroke();
    }
  }
  ctx.fillStyle = colors[1];
  for (let i = 0; i < 46; i++) {
    ctx.globalAlpha = 0.18 + 0.3 * Math.abs(Math.sin(t * 0.7 * speed + i));
    dot(ctx, wrap(i * 173.3 + Math.sin(t * 0.1 * speed + i) * 30, w, 5), wrap(i * 91.7 - t * (3 + (i % 5)) * speed, h, 5), 1 + (i % 3) * 0.5);
  }
}

// Koi pond: fish swimming wide loops, with slow ripples on the water.
function drawKoi(ctx, items, w, h, t, colors, px, py, speed) {
  ctx.lineWidth = 1;
  for (let i = 0; i < 5; i++) {
    const age = (t * 0.16 * speed + i * 0.2) % 1;
    const turn = Math.floor(t * 0.16 * speed + i * 0.2) * 7 + i * 3;
    ctx.strokeStyle = colors[1];
    for (const lag of [0, 0.16]) {
      ctx.globalAlpha = Math.max(0, (1 - age) * 0.35 - lag);
      ctx.beginPath();
      ctx.arc((turn * 211.7) % w, (turn * 137.3) % h, Math.max(0, age - lag) * 90, 0, TAU);
      ctx.stroke();
    }
  }
  items.forEach((f, n) => {
    const dir = n % 2 ? -1 : 1;
    const rate = (0.07 + f.size * 0.03) * dir * speed;
    const at = (time) => [
      w * (0.5 + 0.4 * Math.cos(time * rate + f.p)) - px * 30,
      h * (0.5 + 0.36 * Math.sin(time * rate * (1.3 + (n % 3) * 0.2) + f.p * 2)) - py * 20,
    ];
    ctx.fillStyle = colors[f.c];
    // The body is a chain of circles along the path the head just swam.
    for (let i = 15; i >= 0; i--) {
      const [x, y] = at(t - i * 0.12 / f.size);
      const wiggle = Math.sin(t * 5 * speed - i * 0.55 + f.p) * i * 0.32;
      const radius = f.size * (i < 4 ? 8 + i : 13 - i * 0.78);
      ctx.globalAlpha = 0.5 - i * 0.012;
      dot(ctx, x + wiggle, y + wiggle * 0.5, Math.max(1.2, radius));
      if (i === 15) {
        ctx.globalAlpha = 0.26; // tail fin
        dot(ctx, x + wiggle * 1.7, y + wiggle, f.size * 7);
      }
    }
  });
}

// Paper planes: folded planes gliding on curved routes with dashed trails.
function drawPlanes(ctx, items, w, h, t, colors, px, py, speed) {
  items.forEach((plane, n) => {
    const rate = 38 * plane.size * speed;
    const route = (time) => {
      const x = wrap(plane.x + time * rate, w, 160);
      return [x, plane.y + Math.sin(x / 190 + plane.p) * 60 + Math.sin(x / 70 + n) * 9 - py * 30 * plane.size];
    };
    const color = colors[plane.c];
    const [x, y] = route(t);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.3;
    for (let i = 1; i < 26; i += 2) {
      const [ax, ay] = route(t - (i * 5) / rate - 14 / rate);
      const [bx, by] = route(t - ((i + 1) * 5) / rate - 14 / rate);
      if (Math.abs(ax - bx) > 100) continue; // wrapped around the edge
      ctx.globalAlpha = 0.5 * (1 - i / 26);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
    }
    const [nx, ny] = route(t + 0.1);
    ctx.save();
    ctx.translate(x - px * 20, y);
    ctx.rotate(Math.abs(nx - x) > 100 ? 0 : Math.atan2(ny - y, nx - x));
    ctx.fillStyle = color;
    for (const [wing, alpha] of [[-11, 0.75], [9, 0.45]]) {
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.moveTo(18 * plane.size, 0);
      ctx.lineTo(-14 * plane.size, wing * plane.size);
      ctx.lineTo(-7 * plane.size, 0);
      ctx.fill();
    }
    ctx.restore();
  });
}

// Lanterns: paper lanterns floating upward, swaying and flickering.
function drawLanterns(ctx, items, w, h, t, colors, px, py, speed) {
  for (const l of items) {
    const s = 15 * l.size;
    const x = l.x + Math.sin(t * 0.35 * speed + l.p) * 26 - px * 36 * l.size;
    const y = wrap(l.y - t * 17 * l.size * speed, h, s * 5) - py * 20 * l.size;
    const color = colors[l.c];
    const flicker = 0.85 + 0.15 * Math.sin(t * 6 * speed + l.p) * Math.sin(t * 3.7 + l.p);
    glow(ctx, x, y, s * 4, color, 0.3 * flicker);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(t * 0.7 * speed + l.p) * 0.12);
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.6 * flicker;
    ctx.beginPath();
    ctx.roundRect(-s * 0.8, -s, s * 1.6, s * 2, s * 0.65);
    ctx.fill();
    ctx.globalAlpha = 0.85;
    ctx.fillRect(-s * 0.4, -s * 1.18, s * 0.8, s * 0.2);
    ctx.fillRect(-s * 0.4, s * 0.98, s * 0.8, s * 0.2);
    ctx.fillRect(-0.7, s * 1.18, 1.4, s * 0.7);
    ctx.restore();
  }
}

// Returns draw(seconds, colors, px, py). px/py are the pointer offset from centre, -0.5 to 0.5.
function createScene(name, ctx, width, height, random = Math.random) {
  const shapes = name === 'shapes' ? makeShapes(width, height, random) : [];
  const stars = name === 'constellation' ? makeStars(width, height, random) : [];
  const rain = name === 'rain' ? makeRain(width, height, random) : [];
  const sparks = name === 'sparks' ? makeSparks(width, height, random) : [];
  const petals = name === 'petals' ? makePetals(width, height, random) : [];
  const fog = name === 'fog' ? makeFog(width, height, random) : [];
  const perWidth = { jellyfish: 260, koi: 240, planes: 230, lanterns: 130 }[name];
  const items = perWidth ? spread(Math.max(3, Math.round(width / perWidth)), width, height, random) : [];
  return (t, colors, px = 0, py = 0, intensity = 70) => {
    const speed = pace(intensity);
    ctx.clearRect(0, 0, width, height);
    if (name === 'waves') drawWaves(ctx, width, height, t, colors, px, py, speed);
    else if (name === 'shapes') drawShapes(ctx, shapes, width, height, t, colors, px, py, speed);
    else if (name === 'constellation') drawConstellation(ctx, stars, width, height, t, colors, px, py, speed);
    else if (name === 'aurora') drawAurora(ctx, width, height, t, colors, px, py, speed);
    else if (name === 'rain') drawRain(ctx, rain, width, height, t, colors, px, py, speed);
    else if (name === 'sparks') drawSparks(ctx, sparks, width, height, t, colors, px, py, speed);
    else if (name === 'petals') drawPetals(ctx, petals, width, height, t, colors, px, py, speed);
    else if (name === 'fog') drawFog(ctx, fog, width, height, t, colors, px, py, speed);
    else if (name === 'orbit') drawOrbit(ctx, width, height, t, colors, px, py, speed);
    else if (name === 'jellyfish') drawJellyfish(ctx, items, width, height, t, colors, px, py, speed);
    else if (name === 'koi') drawKoi(ctx, items, width, height, t, colors, px, py, speed);
    else if (name === 'planes') drawPlanes(ctx, items, width, height, t, colors, px, py, speed);
    else if (name === 'lanterns') drawLanterns(ctx, items, width, height, t, colors, px, py, speed);
    ctx.globalAlpha = 1;
  };
}

// Runs a scene on a canvas. Call the returned function to stop it.
function runScene(canvas, name, colors, animate, intensity = 70) {
  const ctx = canvas.getContext('2d');
  const still = !animate || matchMedia('(prefers-reduced-motion: reduce)').matches;
  let draw;
  let frame = 0;
  let last = 0;
  const pointer = { x: 0, y: 0 };
  const eased = { x: 0, y: 0 };
  const move = (e) => {
    pointer.x = e.clientX / innerWidth - 0.5;
    pointer.y = e.clientY / innerHeight - 0.5;
  };
  const resize = () => {
    const scale = Math.min(devicePixelRatio || 1, 1.5);
    const w = canvas.clientWidth || innerWidth;
    const h = canvas.clientHeight || innerHeight;
    canvas.width = w * scale;
    canvas.height = h * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    draw = createScene(name, ctx, w, h);
    draw(performance.now() / 1000, colors, 0, 0, intensity);
  };
  const tick = (now) => {
    frame = requestAnimationFrame(tick); // browsers pause this in hidden tabs
    if (now - last < 33) return; // 30 fps is enough for a backdrop
    last = now;
    eased.x += (pointer.x - eased.x) * 0.05;
    eased.y += (pointer.y - eased.y) * 0.05;
    draw(now / 1000, colors, eased.x, eased.y, intensity);
  };
  resize();
  addEventListener('resize', resize);
  if (!still && name !== 'none') {
    addEventListener('pointermove', move, { passive: true });
    frame = requestAnimationFrame(tick);
  }
  return () => {
    cancelAnimationFrame(frame);
    removeEventListener('resize', resize);
    removeEventListener('pointermove', move);
  };
}

if (typeof module !== 'undefined') module.exports = { SCENES, createScene, wrap, normalize, pace };
