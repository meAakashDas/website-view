// ============================================================================
// risePaisa: Flagship Courses Page (/courses) — Authentic Liquid Glass v4.0
// Direct vanilla-JS integration of bilalgursen/liquid-glass v4.0 (MIT License)
// Source: https://github.com/bilalgursen/liquid-glass
//
// Zero new buttons or features — real WebGL2 Liquid Glass across every button,
// card, video bezel, badge, icon droplet, payment pill, accordion, and corner.
// 1 single centralized WebGL2 context via getGlassEngine().
// Adaptive light & dark modes with live environment rim reflections, squircle
// corner smoothing (0.8125), cursor/pointer specular light, and COHESION pull.
// ============================================================================
import {
  COHESION,
  DESIGN_HEIGHT,
  SPRINGS,
  TEMPO_CSS,
  clamp,
  getGlassEngine,
  lerp,
  mixRgb,
  stepSpring
} from '../../assets/vendor/liquidglass-v4/engine.js';
import { drawAround, drawDom } from '../../assets/vendor/liquidglass-v4/dom-snapshot.js';
import { createAdapting, readLevels } from '../../assets/vendor/liquidglass-v4/glass-adapt.js';
import { FROSTED, faceOf } from '../../assets/vendor/liquidglass-v4/glass-surface.js';

let _state = null;

// Native gooey-melt cohesion between adjacent pulled Liquid Glass buttons
COHESION.on = true;

function isDark() {
  return document.documentElement.getAttribute('data-theme') === 'dark';
}

function canUseWebGL2() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-transparency: reduce)').matches) return false;
  if (window.matchMedia && window.matchMedia('(prefers-contrast: more)').matches) return false;
  try {
    if (typeof window.__rpGl2Ok === 'boolean') return window.__rpGl2Ok;
    window.__rpGl2Ok = Boolean(getGlassEngine());
    return window.__rpGl2Ok;
  } catch {
    window.__rpGl2Ok = false;
    return false;
  }
}

function isCoarseTouch() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches);
}

function ensureStyles() {
  const existingCss = document.querySelector('link[href*="courses-v4.css"]');
  if (!existingCss && !document.getElementById('rp-cd-v4-css-link')) {
    const link = document.createElement('link');
    link.id = 'rp-cd-v4-css-link';
    link.rel = 'stylesheet';
    link.href = 'css/pages/courses-v4.css';
    document.head.appendChild(link);
  }
  if (!document.getElementById('rp-cd-v4-runtime-styles')) {
    const s = document.createElement('style');
    s.id = 'rp-cd-v4-runtime-styles';
    s.textContent = TEMPO_CSS;
    document.head.appendChild(s);
  }
}

function parseRadius(cs, w, h) {
  const raw = [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius]
    .map((v) => parseFloat(v) || 0);
  const maxR = Math.min(w, h) / 2;
  const clamped = raw.map((v) => Math.min(v, maxR));
  const isPill = clamped.every((v) => v >= maxR - 1);
  if (isPill) return { corner: null, corners: null };
  const same = clamped.every((v) => Math.abs(v - clamped[0]) < 0.5);
  return { corner: same ? clamped[0] : clamped[0], corners: same ? null : clamped };
}

// Exact viewport-pinned ambient optical light field (matches CSS .cd-page::before pixel-for-pixel)
function paintOpticalBackdrop(ctx, lx, ly, w, h, padX, padTop, padBottom, dark, opts = {}) {
  const vw = Math.max(1, window.innerWidth || 1440);
  const vh = Math.max(1, window.innerHeight || 900);
  const rw = w + 2 * padX;
  const rh = h + padTop + padBottom;
  const scrollY = window.scrollY || 0;
  const pageH = Math.max(vh, document.documentElement.scrollHeight || vh);
  const sy = ly + scrollY;

  if (!dark) {
    // Pure #FFFFFF studio refraction backdrop (zero color wash on page)
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-padX, -padTop, rw, rh);

    const diag = ctx.createLinearGradient(-padX, -padTop, rw, rh);
    diag.addColorStop(0, 'rgba(255, 255, 255, 1)');
    diag.addColorStop(0.55, 'rgba(252, 253, 255, 1)');
    diag.addColorStop(1, 'rgba(242, 245, 250, 1)');
    ctx.fillStyle = diag;
    ctx.fillRect(-padX, -padTop, rw, rh);

    const edgeV = ctx.createLinearGradient(0, -padTop, 0, h + padBottom);
    edgeV.addColorStop(0, 'rgba(15, 23, 42, 0.064)');
    edgeV.addColorStop(0.18, 'rgba(255, 255, 255, 0)');
    edgeV.addColorStop(0.82, 'rgba(255, 255, 255, 0)');
    edgeV.addColorStop(1, 'rgba(15, 23, 42, 0.098)');
    ctx.fillStyle = edgeV;
    ctx.fillRect(-padX, -padTop, rw, rh);

    const edgeH = ctx.createLinearGradient(-padX, 0, w + padX, 0);
    edgeH.addColorStop(0, 'rgba(15, 23, 42, 0.042)');
    edgeH.addColorStop(0.16, 'rgba(255, 255, 255, 0)');
    edgeH.addColorStop(0.84, 'rgba(255, 255, 255, 0)');
    edgeH.addColorStop(1, 'rgba(15, 23, 42, 0.042)');
    ctx.fillStyle = edgeH;
    ctx.fillRect(-padX, -padTop, rw, rh);
    return;
  }

  ctx.fillStyle = '#000000';
  ctx.fillRect(-padX, -padTop, rw, rh);

  const baseGrad = ctx.createLinearGradient(0 - lx, 0 - sy, vw - lx, pageH - sy);
  baseGrad.addColorStop(0, '#000000');
  baseGrad.addColorStop(0.42, '#000000');
  baseGrad.addColorStop(0.76, '#000000');
  baseGrad.addColorStop(1, '#000000');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(-padX, -padTop, rw, rh);

  const blobs = [
    [0.10 * vw, 0.08 * vh, 0.58 * vw, 'rgba(37, 99, 235, 0.28)'],
    [0.88 * vw, 0.14 * vh, 0.50 * vw, 'rgba(99, 102, 241, 0.22)'],
    [0.52 * vw, 0.50 * vh, 0.54 * vw, 'rgba(14, 165, 233, 0.14)'],
    [0.18 * vw, 0.86 * vh, 0.48 * vw, 'rgba(16, 185, 129, 0.15)'],
    [0.86 * vw, 0.82 * vh, 0.46 * vw, 'rgba(0, 0, 0, 0)']
  ];

  for (const [bx, by, rad, col] of blobs) {
    const gx = bx - lx;
    const gy = by - ly;
    const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, rad);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(5,7,12,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-padX, -padTop, rw, rh);
  }

  if (opts.nested) {
    ctx.fillStyle = 'rgba(22, 28, 42, 0.38)';
    ctx.fillRect(-padX, -padTop, rw, rh);
    const band = ctx.createLinearGradient(-padX, -padTop, rw, rh);
    band.addColorStop(0, 'rgba(148, 197, 255, 0.14)');
    band.addColorStop(0.5, 'rgba(255, 255, 255, 0.02)');
    band.addColorStop(1, 'rgba(125, 211, 252, 0.10)');
    ctx.fillStyle = band;
    ctx.fillRect(-padX, -padTop, rw, rh);
  }
}

// Upstream faceOf() optical builder with squircle smoothing and balanced light/dark hairlines
function buildLiquidFace(surface, width, height, dark, floating, amount, role = 'control') {
  const face = faceOf(surface, width, height, dark, floating, amount);
  face.squircle = true;

  if (role === 'card') {
    face.bezel = Math.min(24, Math.max(14, Math.min(width, height) * 0.20));
    face.shadow = dark
      ? { y: 12, sigma: 24, alpha: 0.48 }
      : { y: 12, sigma: 24, alpha: 0.095 };
    face.follow = 0;
    face.kitLight = undefined;
    if (!dark) {
      face.lift = Math.max(face.lift, 0.58);
      face.shine = 0.075;
      face.sheen = 0.03;
      face.hairline = 0.36;
      face.hairlineCap = 0.26;
      face.split = 0.025;
    } else {
      face.lift = 0.095;
      face.gain = 0.68;
      face.curve = 0.32;
      face.shine = 0.075;
      face.sheen = 0.03;
      face.hairline = 0.035;
      face.hairlineCap = 0.012;
      face.split = 0.025;
    }
    if (dark) { face.follow = 0; face.kitLight = undefined; face.hairline = 0; face.hairlineCap = 0; face.split = 0; face.shine = role === 'accent' ? 0.09 : 0.04; face.sheen = role === 'accent' ? 0.03 : 0.015; if (role !== 'accent') { face.lift = role === 'card' ? 0.09 : 0.14; face.gain = role === 'card' ? 0.42 : 0.34; face.curve = role === 'card' ? 0.14 : 0.10; } }
    return face;
  }

  if (role === 'bezel') {
    face.bezel = Math.min(22, Math.max(12, Math.min(width, height) * 0.16));
    face.shadow = dark
      ? { y: 18, sigma: 32, alpha: 0.48 }
      : { y: 16, sigma: 30, alpha: 0.13 };
    face.follow = 0;
    face.kitLight = undefined;
    if (!dark) {
      face.shine = 0.30;
      face.sheen = 0.15;
      face.hairline = 0.40;
      face.hairlineCap = 0.28;
      face.split = 0.025;
    } else {
      face.shine = 0.075;
      face.sheen = 0.03;
      face.hairline = 0.035;
      face.hairlineCap = 0.012;
      face.split = 0.025;
    }
    if (dark) { face.follow = 0; face.kitLight = undefined; face.hairline = 0; face.hairlineCap = 0; face.split = 0; face.shine = role === 'accent' ? 0.09 : 0.04; face.sheen = role === 'accent' ? 0.03 : 0.015; if (role !== 'accent') { face.lift = role === 'card' ? 0.09 : 0.14; face.gain = role === 'card' ? 0.42 : 0.34; face.curve = role === 'card' ? 0.14 : 0.10; } }
    return face;
  }

  if (role === 'accent') {
    face.frost = 0;
    face.lift = 0;
    face.gain = 1;
    face.curve = 0;
    face.saturation = 1.26;
    face.shine = dark ? 0.26 : 0.28;
    face.sheen = dark ? 0.13 : 0.15;
    face.hairline = dark ? 0.20 : 0.32;
    face.hairlineCap = dark ? 0.02 : 0.22;
    face.split = 0.025;
    face.follow = 0;
    face.kitLight = undefined;
    face.shadow = dark
      ? { y: 8, sigma: 18, alpha: 0.34 }
      : { y: 8, sigma: 18, alpha: 0.15 };
    if (dark) { face.follow = 0; face.kitLight = undefined; face.hairline = 0; face.hairlineCap = 0; face.split = 0; face.shine = role === 'accent' ? 0.09 : 0.04; face.sheen = role === 'accent' ? 0.03 : 0.015; if (role !== 'accent') { face.lift = role === 'card' ? 0.09 : 0.14; face.gain = role === 'card' ? 0.42 : 0.34; face.curve = role === 'card' ? 0.14 : 0.10; } }
    return face;
  }

  if (role === 'nested') {
    face.kitLight = undefined;
    face.follow = 0;
    face.shadow = dark
      ? { y: 5, sigma: 12, alpha: 0.26 }
      : { y: 5, sigma: 12, alpha: 0.08 };
    if (!dark) {
      face.shine = 0.075;
      face.sheen = 0.03;
      face.hairline = 0.36;
      face.hairlineCap = 0.24;
      face.split = 0.025;
    } else {
      face.lift = 0.12;
      face.shine = 0.075;
      face.sheen = 0.03;
      face.hairline = 0.035;
      face.hairlineCap = 0.012;
      face.split = 0.025;
    }
    if (dark) { face.follow = 0; face.kitLight = undefined; face.hairline = 0; face.hairlineCap = 0; face.split = 0; face.shine = role === 'accent' ? 0.09 : 0.04; face.sheen = role === 'accent' ? 0.03 : 0.015; if (role !== 'accent') { face.lift = role === 'card' ? 0.09 : 0.14; face.gain = role === 'card' ? 0.42 : 0.34; face.curve = role === 'card' ? 0.14 : 0.10; } }
    return face;
  }

  face.kitLight = undefined;
  face.follow = 0;
  face.shadow = dark
    ? { y: floating ? 10 : 6, sigma: floating ? 20 : 12, alpha: floating ? 0.34 : 0.24 }
    : { y: floating ? 10 : 6, sigma: floating ? 20 : 12, alpha: floating ? 0.11 : 0.08 };
  if (!dark) {
    face.shine = 0.30;
    face.sheen = 0.03;
    face.hairline = 0.38;
    face.hairlineCap = 0.26;
    face.split = 0.025;
  } else {
    face.shine = 0.075;
    face.sheen = 0.03;
    face.hairline = 0.035;
    face.hairlineCap = 0.012;
    face.split = 0.025;
  }
  if (dark) {
    // Unified velvety Apple dark-mode glass rule (zero chalky white wireframe rings)
    face.follow = 0;
    face.kitLight = undefined;
    if (role === 'accent') {
      face.shine = 0.09;
      face.sheen = 0.03;
      face.hairline = 0.0;
      face.hairlineCap = 0.0;
      face.split = 0.0;
    } else if (role === 'card') {
      face.lift = 0.09;
      face.gain = 0.42;
      face.curve = 0.14;
      face.shine = 0.04;
      face.sheen = 0.015;
      face.hairline = 0.0;
      face.hairlineCap = 0.0;
      face.split = 0.0;
      face.shadow = { y: 12, sigma: 28, alpha: 0.45 };
    } else {
      face.lift = 0.14;
      face.gain = 0.34;
      face.curve = 0.10;
      face.shine = 0.045;
      face.sheen = 0.018;
      face.hairline = 0.0;
      face.hairlineCap = 0.0;
      face.split = 0.0;
      face.shadow = { y: floating ? 8 : 5, sigma: floating ? 18 : 12, alpha: 0.38 };
    }
    return face;
  }
  return face;
}

function attachGlassView(engine, host, opts = {}) {
  const {
    material = 'clear',
    getSurface = () => opts.surface || 'hybrid',
    tintAmount = 0.5,
    tintColor = null,
    floating = false,
    swell = false,
    pull = false,
    adaptive = false,
    role = 'control',
    nested = false,
    refractBase = 56,
    refractPress = 36,
    dispersion = 0.28,
    magnify = 0,
    reflectionEnabled = true,
    cursorLight = false,
    pointerLight = false,
    skipBackdropDom = true,
    backdropRoot = document.getElementById('course-page') || document.body
  } = opts;

  const clear = material === 'clear';
  const canvas = document.createElement('canvas');
  canvas.setAttribute('data-lg-v4-canvas', '');
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  host.setAttribute('data-glass-host', '');
  host.insertBefore(canvas, host.firstChild);

  let w = 0;
  let h = 0;
  let corner = null;
  let corners = null;
  let darkGlass = isDark();
  let baseSurface = darkGlass ? [0.043, 0.047, 0.063] : [0.94, 0.96, 0.99];
  let sampled = false;
  let hovered = false;
  let pressed = false;
  let ready = false;
  let unstretched = '';
  let unstretchedAt = '';
  let readAt = 0;
  let tintRgb = null;

  const press = { x: 0, v: 0 };
  const growX = { x: 0, v: 0 };
  const growY = { x: 0, v: 0 };
  const scale = { x: 1, v: 0 };
  const page = { canvas: document.createElement('canvas'), ctx: null, key: '', at: 0, stale: true, fill: '', read: '' };
  let adapting = adaptive && clear ? createAdapting(getSurface() === 'clear', darkGlass) : null;
  let adaptingKey = `${darkGlass}:${getSurface()}`;

  const resolveTint = () => {
    const raw = typeof tintColor === 'function' ? tintColor(host) : tintColor;
    if (clear && typeof raw === 'string' && raw.trim()) {
      const tc = engine.resolveColor(raw.trim());
      tintRgb = tc[3] > 0.005 ? { color: [tc[0], tc[1], tc[2]], alpha: tc[3] } : null;
    } else {
      tintRgb = null;
    }
  };
  resolveTint();

  const maxScale = () => Math.max(1.012, Math.min(1.046, 1 + 9 / Math.max(w, h, 24)));

  const onEnter = () => { if (!swell) return; hovered = true; view.dirty = true; engine.wake(); };
  const onLeave = () => { if (!swell) return; hovered = false; pressed = false; view.dirty = true; engine.wake(); };
  const onDown = () => { if (!swell) return; pressed = true; view.dirty = true; engine.wake(); };
  const onUp = () => { if (!swell) return; pressed = false; view.dirty = true; engine.wake(); };

  if (swell) {
    host.addEventListener('pointerenter', onEnter);
    host.addEventListener('pointerleave', onLeave);
    host.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  }

  const readStyle = () => {
    if (!host.isConnected) return;
    const cs = getComputedStyle(host);
    w = host.offsetWidth;
    h = host.offsetHeight;
    const rad = parseRadius(cs, w, h);
    corner = rad.corner;
    corners = rad.corners;

    const dark = isDark();
    const surf = getSurface();
    baseSurface = dark ? [0, 0, 0] : [0.94, 0.96, 0.99];

    const nextKey = `${dark}:${surf}`;
    if (dark !== darkGlass || nextKey !== adaptingKey) {
      darkGlass = dark;
      adaptingKey = nextKey;
      adapting = adaptive && clear ? createAdapting(surf === 'clear', dark) : null;
      page.stale = true;
      page.key = '';
      page.fill = '';
    }
    resolveTint();
    sampled = true;

  };

  const view = {
    canvas,
    ctx,
    dirty: true,
    visible: typeof IntersectionObserver === 'undefined',
    button: swell,
    pull: pull && swell,
    grow: 1,
    step(dt, still) {
      const ans = adapting ? adapting.step(dt, still) : false;
      if (ans) view.dirty = true;
      if (still) {
        press.x = growX.x = growY.x = press.v = growX.v = growY.v = 0;
        scale.x = 1;
        scale.v = 0;
        view.grow = 1;
        return false;
      }
      const down = pressed || view.held === true;
      const hov = hovered ? 1 : 0;
      const targetScale = !swell ? 1 : down ? Math.min(1.040, maxScale()) : hov ? Math.min(1.022, maxScale()) : 1;
      const a = stepSpring(press, down ? 1 : 0, SPRINGS.press, dt);
      const b = stepSpring(growX, hov, SPRINGS.hoverX, dt);
      const c = stepSpring(growY, hov, SPRINGS.hoverY, dt);
      const d = stepSpring(scale, targetScale, SPRINGS.press, dt);
      if (swell) view.grow = clamp(scale.x, 0.94, 1.12);
      const moving = a || b || c || d || ans;
      if (moving) view.dirty = true;
      return moving;
    },
    lens(refresh) {
      if (!host.isConnected) return null;
      if (!sampled || isDark() !== darkGlass) readStyle();
      if (w < 2 || h < 2) return null;

      const p = clamp(press.x, -0.08, 1.08);
      const s = Math.max(0.6, scale.x);
      const k = !swell ? 1 : lerp(1, Math.min(1.040, maxScale()), p) / s;
      const grow = !swell ? 0 : (h * 0.022) / s;
      const hy = (h / 2) * k + grow * growY.x;
      const hx = (w / 2) * k + grow * growX.x;
      const px = view.pulled?.sx ?? 1;
      const py = view.pulled?.sy ?? 1;

      const curSurface = getSurface();
      const face = clear && curSurface !== 'liquid'
        ? buildLiquidFace(curSurface, w, h, darkGlass, floating, tintAmount, role)
        : undefined;
      if (face) {
        if (tintRgb) face.tint = tintRgb;
        if (adapting) adapting.apply(face);
      }

      const faceRoom = face ? Math.ceil(1.65 * Math.max(FROSTED.frost, face.frost ?? 0, face.shadow.sigma)) + 4 : 0;
      const maxPad = role === 'card' || role === 'bezel' ? 40 : 28;
      const padX = Math.max(10, Math.min(maxPad, faceRoom));
      const padTop = Math.max(8, Math.min(maxPad - 4, faceRoom));
      const padBottom = Math.max(12, Math.min(maxPad + 8, faceRoom + (face ? Math.ceil(face.shadow.y) : 10)));

      const origin = `${padX + w / 2}px ${padTop + h / 2}px`;
      const undo = px === 1 && py === 1 ? '' : `${(1 / px).toFixed(6)} ${(1 / py).toFixed(6)}`;
      if (undo !== unstretched || (undo && origin !== unstretchedAt)) {
        canvas.style.transformOrigin = unstretchedAt = origin;
        canvas.style.scale = unstretched = undo;
      }

      const sh = Math.max(1, h);
      const unit = sh / DESIGN_HEIGHT;
      const radius = corner === null ? 999 : corner * (hy / Math.max(h / 2, 1));
      const each = corners ? corners.map((r) => r * (hy / Math.max(h / 2, 1))) : undefined;
      const bevel = lerp(DESIGN_HEIGHT * 0.44, 60, clamp(press.x));
      const canMirror = Boolean(reflectionEnabled && clear && (curSurface === 'clear' || curSurface === 'hybrid' || curSurface === 'frosted'));

      return {
        left: -padX - host.clientLeft,
        top: -padTop - host.clientTop,
        width: w + 2 * padX,
        height: h + padTop + padBottom,
        room: { x: padX, top: padTop },
        unit,
        cx: padX + w / 2,
        cy: padTop + h / 2,
        hx: hx * px,
        hy: hy * py,
        radius,
        corners: each,
        bodyX: 0,
        bezel: corner === null ? bevel : Math.min(bevel, (radius / Math.max(unit, 0.01)) * 1.18),
        band: corner === null ? undefined : bevel * 0.36,
        face,
        shadow: face ? 0 : 0.16 * lerp(0.65, 1, clamp(press.x)),
        shadowSoftness: 30,
        shadowOffset: 15,
        strength: 1,
        color: mixRgb(baseSurface, [1, 1, 1], 0.18),
        surface: baseSurface,
        edgeClear: curSurface === 'clear' ? 0.46 : 0.30,
        ...(darkGlass ? { rim: 0, fresnel: 0, bezelShine: 0, borderAlpha: 0 } : {}),
        cursorLight,
        pointerLight,
        reflection: !canMirror
          ? undefined
          : {
              height: sh,
              live: false,
              paint: (around, reach) => {
                const r = host.getBoundingClientRect();
                const box = {
                  left: r.left + (r.width - w) / 2 - padX,
                  top: r.top + (r.height - h) / 2 - padTop,
                  width: w + 2 * padX,
                  height: h + padTop + padBottom
                };
                drawAround(around, backdropRoot, box, reach, {
                  skip: (el) =>
                    el === host ||
                    el.hasAttribute('data-glass-skip') ||
                    el.hasAttribute('data-lg-v4-canvas') ||
                    el.tagName === 'VIDEO-PLAYER',
                  onStale: () => { view.dirty = true; engine.wake(); }
                });
              }
            },
        refraction: {
          paint: (back) => {
            back.translate(padX, padTop);
            const r = host.getBoundingClientRect();
            const lx = r.left + (r.width - w) / 2;
            const ly = r.top + (r.height - h) / 2;
            const darkNow = isDark();
            const fill = darkNow ? 'rgb(5 7 12)' : 'rgb(241 245 251)';
            const recoloured = fill !== page.fill || darkNow !== darkGlass;
            page.fill = fill;

            paintOpticalBackdrop(back, lx, ly, w, h, padX, padTop, padBottom, darkNow, { nested });

            if (skipBackdropDom) {
              return recoloured;
            }

            const target = back.canvas;
            const key = `${target.width}:${target.height}:${Math.round(lx / 4)}:${Math.round(ly / 4)}:${Math.round(window.scrollY / 4)}:${darkNow ? 1 : 0}`;
            const now = performance.now();
            if (!page.ctx) page.ctx = page.canvas.getContext('2d');
            const shouldRedraw = page.stale || recoloured || (key !== page.key && now - page.at > 180);

            if (page.ctx && shouldRedraw) {
              page.stale = false;
              page.key = key;
              page.at = now;
              if (page.canvas.width !== target.width || page.canvas.height !== target.height) {
                page.canvas.width = target.width;
                page.canvas.height = target.height;
              }
              const at = back.getTransform();
              const pc2 = page.ctx;
              pc2.setTransform(1, 0, 0, 1, 0, 0);
              pc2.clearRect(0, 0, page.canvas.width, page.canvas.height);
              pc2.setTransform(at.a, at.b, at.c, at.d, at.e, at.f);

              const region = { left: lx - padX, top: ly - padTop, right: lx + w + padX, bottom: ly + h + padBottom };
              drawDom(pc2, backdropRoot, {
                origin: { left: lx, top: ly },
                region,
                pinnedIn: region,
                skip: (el) =>
                  el === host ||
                  el.hasAttribute('data-glass-skip') ||
                  el.hasAttribute('data-lg-v4-canvas') ||
                  el.tagName === 'VIDEO-PLAYER' ||
                  (host.contains(el) && el !== host),
                onStale: () => { page.stale = true; view.dirty = true; engine.wake(); },
                found: { pinned: [], touched: false, loose: false, text: false, within: { left: lx, top: ly, right: lx + w, bottom: ly + h } }
              });

              if (adapting && now - readAt > 360) {
                readAt = now;
                const levels = readLevels(page.canvas, { x: at.e, y: at.f, w: w * at.a, h: h * at.d }, at.a, fill);
                if (levels) adapting.read(levels);
              }
            }

            back.save();
            back.setTransform(1, 0, 0, 1, 0, 0);
            back.drawImage(page.canvas, 0, 0);
            back.restore();

            const readKey = `${target.width}:${target.height}:${page.at}`;
            const shifted = readKey !== page.read;
            page.read = readKey;
            return shouldRedraw || recoloured || shifted;
          },
          refract: lerp(refractBase, refractPress, clamp(press.x)),
          magnify,
          dispersion
        }
      };
    },
    drawn() {
      if (!ready) {
        ready = true;
        host.setAttribute('data-glass-ready', '');
      }
    }
  };

  engine.add(view);
  return {
    host,
    view,
    invalidate(repaintSnapshot = true) {
      if (repaintSnapshot) {
        page.stale = true;
        page.key = '';
      }
      sampled = false;
      view.dirty = true;
      engine.wake();
    },
    destroy() {
      if (swell) {
        host.removeEventListener('pointerenter', onEnter);
        host.removeEventListener('pointerleave', onLeave);
        host.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
      }
      engine.remove(view);
      canvas.remove();
      host.removeAttribute('data-glass-ready');
      host.removeAttribute('data-glass-host');
    }
  };
}

export function initCoursesLiquidGlassV4() {
  destroyCoursesLiquidGlassV4();
  ensureStyles();
  document.body.classList.add('is-courses-v4');

  const engine = canUseWebGL2() ? getGlassEngine() : null;
  if (!engine) {
    _state = { entries: [], cleanups: [], refresh() {} };
    return _state;
  }

  const touch = isCoarseTouch();
  const allowHoverFx = !touch;

  const frostedSurface = () => 'frosted';
  const hybridSurface = () => ((document.documentElement.getAttribute('data-theme') === 'dark') ? 'frosted' : 'hybrid');
  const clearSurface = () => ((document.documentElement.getAttribute('data-theme') === 'dark') ? 'frosted' : 'clear');

  // Adaptive translucent glass tints (crystal optics + high legibility)
  const cardTintFor = () => (isDark() ? 'rgba(24, 27, 35, 0.90)' : 'rgba(255, 255, 255, 0.42)');
  const pillTintFor = () => (isDark() ? 'rgba(32, 36, 46, 0.92)' : 'rgba(255, 255, 255, 0.50)');
  const nestedPillTintFor = () => (isDark() ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.66)');
  const iconTintFor = () => (isDark() ? 'rgba(59, 130, 246, 0.18)' : 'rgba(255, 255, 255, 0.68)');
  const demoRowTintFor = () => (isDark() ? 'rgba(96, 165, 250, 0.16)' : 'rgba(255, 255, 255, 0.72)');
  const demoPillTintFor = () => (isDark() ? 'rgba(21, 121, 235, 0.90)' : 'rgba(10, 132, 255, 0.96)');
  const blueCtaTintFor = () => 'rgba(0, 102, 204, 0.88)';
  const whatsappTintFor = () => 'rgba(12, 138, 62, 0.88)';

  const specs = [
    // ── Shared Navbar Glass Controls (desktop & mobile) ──
    {
      sel: '#navbar .nav-link',
      opts: {
        getSurface: hybridSurface,
        role: 'control',
        tintAmount: 0.34,
        tintColor: (el) => (el && el.classList && el.classList.contains('active') ? (isDark() ? 'rgba(10, 132, 255, 0.24)' : 'rgba(0, 102, 204, 0.12)') : pillTintFor(el)),
        floating: true,
        swell: allowHoverFx,
        pull: allowHoverFx,
        cursorLight: false,
        pointerLight: false,
        reflectionEnabled: false,
        refractBase: 54,
        dispersion: 0.28,
        skipBackdropDom: true
      }
    },
    {
      sel: '.footer .footer-brand, .footer .footer-section',
      opts: {
        getSurface: frostedSurface,
        role: 'card',
        tintAmount: 0.34,
        tintColor: cardTintFor,
        floating: true,
        swell: false,
        pull: false,
        cursorLight: false,
        pointerLight: false,
        reflectionEnabled: false,
        refractBase: 50,
        dispersion: 0.22
      }
    },
    {
      sel: '#theme-toggle-btn-desktop, #nav-signin-btn, #theme-toggle-btn-mobile, #tablet-account-btn, #nav-toggle',
      opts: {
        getSurface: hybridSurface,
        role: 'control',
        tintAmount: 0.32,
        tintColor: pillTintFor,
        floating: true,
        swell: allowHoverFx,
        pull: allowHoverFx,
        cursorLight: false,
        pointerLight: false,
        reflectionEnabled: false,
        refractBase: 62,
        refractPress: 40,
        dispersion: 0.32,
        skipBackdropDom: true
      }
    },
    {
      sel: '#navbar .nav-cta',
      opts: {
        getSurface: clearSurface,
        role: 'accent',
        tintAmount: 0.22,
        tintColor: blueCtaTintFor,
        floating: true,
        swell: allowHoverFx,
        pull: allowHoverFx,
        cursorLight: false,
        pointerLight: false,
        reflectionEnabled: false,
        refractBase: 36,
        refractPress: 24,
        dispersion: 0.16,
        skipBackdropDom: true
      }
    },

    // ── Concentric Liquid Glass Video Bezel (behind untouched 16:9 <video-player>) ──
    {
      sel: '.cd-demo-glass-bezel',
      opts: {
        getSurface: hybridSurface,
        role: 'bezel',
        tintAmount: 0.36,
        tintColor: cardTintFor,
        floating: true,
        swell: false,
        pull: false,
        cursorLight: false,
        pointerLight: false,
        reflectionEnabled: false,
        refractBase: 54,
        dispersion: 0.26,
        skipBackdropDom: true
      }
    },

    // ── Primary Single-Sheet Liquid Glass Cards & Accordions ──
    {
      sel: '#purchase-card, .cd-compact-highlights, .cd-outcome-card, #curriculum-accordion, #course-faq-accordion, .cd-disclaimer-box',
      opts: {
        getSurface: frostedSurface,
        role: 'card',
        tintAmount: 0.38,
        tintColor: cardTintFor,
        floating: true,
        swell: false,
        pull: false,
        cursorLight: false,
        pointerLight: false,
        reflectionEnabled: false,
        refractBase: 48,
        dispersion: 0.22,
        skipBackdropDom: true
      }
    },

    // ── Nested Liquid Glass Icon Droplets & Payment Pills ──
    {
      sel: '.cd-highlight-icon, .cd-outcome-icon-circle',
      opts: {
        getSurface: hybridSurface,
        role: 'nested',
        nested: true,
        tintAmount: 0.30,
        tintColor: iconTintFor,
        swell: false,
        pull: false,
        cursorLight: false,
        pointerLight: false,
        reflectionEnabled: false,
        refractBase: 52,
        dispersion: 0.24,
        skipBackdropDom: true
      }
    },
    {
      sel: '.cd-pay-tag',
      opts: {
        getSurface: hybridSurface,
        role: 'nested',
        nested: true,
        tintAmount: 0.30,
        tintColor: nestedPillTintFor,
        swell: false,
        pull: false,
        cursorLight: false,
        pointerLight: false,
        reflectionEnabled: false,
        refractBase: 48,
        dispersion: 0.22,
        skipBackdropDom: true
      }
    },

    // ── Purchase & Question CTAs (clean independent pull without distortion) ──
    {
      sel: '#buy-course-whatsapp-btn',
      opts: {
        getSurface: clearSurface,
        role: 'accent',
        nested: true,
        tintAmount: 0.24,
        tintColor: whatsappTintFor,
        swell: allowHoverFx,
        pull: false,
        cursorLight: false,
        pointerLight: false,
        reflectionEnabled: false,
        refractBase: 38,
        refractPress: 26,
        dispersion: 0.16,
        skipBackdropDom: true
      }
    },
    {
      sel: '#ask-question-btn',
      opts: {
        getSurface: hybridSurface,
        role: 'nested',
        nested: true,
        tintAmount: 0.28,
        tintColor: nestedPillTintFor,
        swell: allowHoverFx,
        pull: false,
        cursorLight: false,
        pointerLight: false,
        reflectionEnabled: false,
        refractBase: 54,
        refractPress: 36,
        dispersion: 0.28,
        skipBackdropDom: true
      }
    },
    {
      sel: '#mobile-bar-whatsapp-btn',
      opts: {
        getSurface: clearSurface,
        role: 'accent',
        floating: true,
        tintAmount: 0.24,
        tintColor: whatsappTintFor,
        swell: allowHoverFx,
        pull: false,
        cursorLight: false,
        pointerLight: false,
        reflectionEnabled: false,
        refractBase: 38,
        refractPress: 26,
        dispersion: 0.16,
        skipBackdropDom: true
      }
    },

    // ── Expand All, Free Demo Row & Free Demo Jewel Pill ──
    {
      sel: '#cd-expand-all-btn',
      opts: {
        getSurface: hybridSurface,
        role: 'control',
        tintAmount: 0.30,
        tintColor: pillTintFor,
        floating: true,
        swell: allowHoverFx,
        pull: allowHoverFx,
        cursorLight: false,
        pointerLight: false,
        reflectionEnabled: false,
        refractBase: 56,
        refractPress: 36,
        dispersion: 0.28,
        skipBackdropDom: true
      }
    },
    {
      sel: '.cd-lesson-free-demo',
      opts: {
        getSurface: hybridSurface,
        role: 'nested',
        nested: true,
        tintAmount: 0.28,
        tintColor: demoRowTintFor,
        swell: false,
        pull: false,
        cursorLight: false,
        pointerLight: false,
        reflectionEnabled: false,
        refractBase: 46,
        dispersion: 0.20,
        skipBackdropDom: true
      }
    },
    {
      sel: '.cd-free-demo-pill',
      opts: {
        getSurface: clearSurface,
        role: 'accent',
        nested: true,
        tintAmount: 0.22,
        tintColor: demoPillTintFor,
        swell: allowHoverFx,
        pull: false,
        cursorLight: false,
        pointerLight: false,
        reflectionEnabled: false,
        refractBase: 32,
        refractPress: 24,
        dispersion: 0.14,
        skipBackdropDom: true
      }
    },

    // ── Footer Social Glass Droplets ──
    {
      sel: '.footer .footer-social a, .footer .footer-bottom .nepali-tag',
      opts: {
        getSurface: hybridSurface,
        role: 'control',
        tintAmount: 0.32,
        tintColor: pillTintFor,
        floating: true,
        swell: allowHoverFx,
        pull: allowHoverFx,
        cursorLight: false,
        pointerLight: false,
        reflectionEnabled: false,
        refractBase: 56,
        dispersion: 0.28,
        skipBackdropDom: true
      }
    }
  ];

  const entries = [];
  const entryByHost = new Map();
  const cleanups = [];
  const pendingEntries = new Set();
  let resizeRaf = 0;
  let syncRaf = 0;

  const io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver((ioEntries) => {
    const darkNow = isDark();
    let shouldWake = false;
    for (const ie of ioEntries) {
      const match = entryByHost.get(ie.target);
      if (!match) continue;
      const wasVis = match.view.visible;
      match.view.visible = ie.isIntersecting;
      if (ie.isIntersecting) {
        if (match.lastDark !== darkNow || match.needsRefresh) {
          match.lastDark = darkNow;
          match.needsRefresh = false;
          match.invalidate(true);
        }
        if (!wasVis && !match.host.hasAttribute('data-glass-ready')) shouldWake = true;
      }
    }
    if (shouldWake) engine.wake();
  }, { rootMargin: '1600px 0px' }) : null;

  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver((roEntries) => {
    for (const re of roEntries) {
      const match = entryByHost.get(re.target);
      if (match && match.host.isConnected) {
        if (match.view.visible) {
          pendingEntries.add(match);
        } else {
          match.needsRefresh = true;
        }
      }
    }
    if (pendingEntries.size === 0 || resizeRaf) return;
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = 0;
      pendingEntries.forEach((e) => e.invalidate(false));
      pendingEntries.clear();
      engine.wake();
    });
  }) : null;

  const syncHosts = (forceInvalidate = false) => {
    const matched = new Set();
    for (const spec of specs) {
      document.querySelectorAll(spec.sel).forEach((el) => {
        matched.add(el);
        const existing = entryByHost.get(el);
        if (existing) {
          const cv = existing.view?.canvas;
          if (cv && cv.isConnected && cv.parentElement === el) return;
          ro?.unobserve(el);
          io?.unobserve(el);
          entryByHost.delete(el);
          pendingEntries.delete(existing);
          const idx = entries.indexOf(existing);
          if (idx !== -1) entries.splice(idx, 1);
          try { existing.destroy(); } catch {}
        }
        if (el.offsetWidth < 8 || el.offsetHeight < 8) return;
        const entry = attachGlassView(engine, el, spec.opts);
        if (entry) {
          entry.lastDark = isDark();
          entries.push(entry);
          entryByHost.set(el, entry);
          ro?.observe(el);
          const _lgR = el.getBoundingClientRect();
          if (_lgR.bottom > -80 && _lgR.top < (window.innerHeight || 900) + 80) entry.view.visible = true;
          io?.observe(el);
        }
      });
    }

    for (let i = entries.length - 1; i >= 0; i -= 1) {
      const e = entries[i];
      if (!e.host.isConnected || !matched.has(e.host)) {
        ro?.unobserve(e.host);
        io?.unobserve(e.host);
        entryByHost.delete(e.host);
        pendingEntries.delete(e);
        try { e.destroy(); } catch {}
        entries.splice(i, 1);
      }
    }

    if (forceInvalidate) {
      const darkNow = isDark();
      for (const e of entries) {
        if (e.host.isConnected && e.host.offsetWidth > 0 && e.host.offsetHeight > 0) {
          e.lastDark = darkNow;
          if (e.view.visible) {
            e.needsRefresh = false;
            e.invalidate(true);
          } else {
            e.needsRefresh = true;
          }
        }
      }
    }
    engine.wake();
  };

  const scheduleSync = () => {
    if (syncRaf) return;
    syncRaf = requestAnimationFrame(() => {
      syncRaf = 0;
      syncHosts(false);
    });
  };

  let initRaf = 0;
  syncHosts(false);
  engine.wake();
  const _prewarmGlass = () => {
    let woke = false;
    for (let i = 0; i < entries.length; i += 1) {
      const e = entries[i];
      if (!e.view.visible && e.host && e.host.isConnected && !e.host.hasAttribute('data-glass-ready')) {
        e.view.visible = true;
        woke = true;
      }
    }
    if (woke) engine.wake();
  };
  let _prewarmTimer = 0;
  let _prewarmIdle = 0;
  if (typeof window.requestIdleCallback === 'function') {
    _prewarmIdle = window.requestIdleCallback(_prewarmGlass, { timeout: 600 });
  } else {
    _prewarmTimer = setTimeout(_prewarmGlass, 220);
  }


  let refreshRaf = 0;
  const refreshAll = () => {
    if (refreshRaf) return;
    refreshRaf = requestAnimationFrame(() => {
      refreshRaf = 0;
      syncHosts(true);
    });
  };

  let scrollTimer = 0;
  const onScroll = () => {};
  window.addEventListener('rp-theme-changed', refreshAll);

  const themeObs = new MutationObserver(refreshAll);
  themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  const accEl = document.getElementById('curriculum-accordion');
  const faqEl = document.getElementById('course-faq-accordion');
  const purchaseEl = document.getElementById('purchase-card');
  const stickyBar = document.getElementById('mobile-sticky-bar');
  const domObs = new MutationObserver(scheduleSync);
  if (accEl) domObs.observe(accEl, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  if (faqEl) domObs.observe(faqEl, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  if (purchaseEl) domObs.observe(purchaseEl, { childList: true, subtree: true });
  if (stickyBar) domObs.observe(stickyBar, { attributes: true, attributeFilter: ['class'] });

  let lastVpW = window.innerWidth || 0;
  let lastVpH = window.innerHeight || 0;
  let vpResizeTimer = 0;
  const onViewportResize = () => {
    const nw = window.innerWidth || 0;
    const nh = window.innerHeight || 0;
    const dw = Math.abs(nw - lastVpW);
    const dh = Math.abs(nh - lastVpH);
    if (dw < 2 && (dh < 2 || (nw <= 767 && dh < 120))) return;
    lastVpW = nw;
    lastVpH = nh;
    if (vpResizeTimer) clearTimeout(vpResizeTimer);
    vpResizeTimer = setTimeout(() => {
      vpResizeTimer = 0;
      syncHosts(false);
    }, 150);
  };
  window.addEventListener('resize', onViewportResize, { passive: true });

  cleanups.push(() => {
    if (initRaf) cancelAnimationFrame(initRaf);
    if (_prewarmTimer) clearTimeout(_prewarmTimer);
    if (_prewarmIdle && typeof window.cancelIdleCallback === 'function') window.cancelIdleCallback(_prewarmIdle);
    if (refreshRaf) cancelAnimationFrame(refreshRaf);
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    if (syncRaf) cancelAnimationFrame(syncRaf);
    if (scrollTimer) clearTimeout(scrollTimer);
    if (vpResizeTimer) clearTimeout(vpResizeTimer);
    ro?.disconnect();
    io?.disconnect();
    themeObs.disconnect();
    domObs.disconnect();
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onViewportResize);
    window.removeEventListener('rp-theme-changed', refreshAll);
  });

  _state = {
    entries,
    cleanups,
    refresh() {
      syncHosts(true);
    }
  };
  return _state;
}

export function refreshCoursesLiquidGlassV4() {
  _state?.refresh?.();
}

export function destroyCoursesLiquidGlassV4() {
  if (!_state) return;
  const s = _state;
  _state = null;
  s.cleanups.forEach((fn) => { try { fn(); } catch {} });
  s.entries.forEach((e) => { try { e.destroy(); } catch {} });
  document.body.classList.remove('is-courses-v4');
}
