// ============================================================================
// risePaisa: Guides & ALL Lessons (/learn/<category>/<slug> & /learn/guides/<slug>)
// Pure #FFFFFF Liquid Glass v4.0 Runtime (Vanilla JS)
// Powered directly by bilalgursen/liquid-glass v4.0 (MIT License)
// Source: https://github.com/bilalgursen/liquid-glass
//
// - Removes buggy peeking upper sticky sub-nav strip (.lesson-sticky-subnav / .guide-sticky-bar)
// - 100% completely pure #FFFFFF white background in light mode (zero color wash)
// - Adaptive deep obsidian (#000000) with subtle sapphire/emerald/indigo depth in dark mode
// - Real WebGL2 faceOf() squircle glass on navbar, hero, every section card, step card,
//   formula card, context card, scenario card, pros/cons, mistake comparison, resource card,
//   FAQ accordion, badges, buttons, pills, floating advisor capsule & footer social droplets
// - Zero new buttons, controls, or features. Preserves EN/नेपाली GlassTabs lens & counters.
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
import { drawAround } from '../../assets/vendor/liquidglass-v4/dom-snapshot.js';
import { FROSTED, faceOf } from '../../assets/vendor/liquidglass-v4/glass-surface.js';
import { createTabBarMotion } from '../../assets/vendor/liquidglass-v4/glass-tab-bar-motion.js';
import { COUNTER_CSS, createGlassCounter } from '../../assets/vendor/liquidglass-v4/glass-counter.js';

const STORAGE_SURFACE = 'rp_lr_surface';
const STORAGE_TEXT_SCALE = 'rp_lr_text_scale';
const STORAGE_AMBIENT = 'rp_lr_ambient';
const STORAGE_FOCUS = 'rp_lr_focus';

let _state = null;

COHESION.on = true;

// ── Route Matcher ───────────────────────────────────────────────────────────
export function isLearnReadingRoute(pathname = '') {
  const p = (pathname || '').split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
  if (p === '/learn/guides') return true;
  if (/^\/learn\/guides\/[a-z0-9-]+$/.test(p)) return true;
  const lessonMatch = p.match(/^\/learn\/([a-z0-9-]+)\/([a-z0-9-]+)$/);
  if (lessonMatch && lessonMatch[1] !== 'glossary') return true;
  return false;
}

// ── Environment Helpers ─────────────────────────────────────────────────────
function isDark() {
  return document.documentElement.getAttribute('data-theme') === 'dark';
}

function prefersReducedMotion() {
  return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

function isCoarseTouch() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches);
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

function readPref(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : v;
  } catch {
    return fallback;
  }
}

function ensureStyles() {
  if (!document.getElementById('rp-lr-v4-css-link')) {
    const link = document.createElement('link');
    link.id = 'rp-lr-v4-css-link';
    link.rel = 'stylesheet';
    link.href = 'css/pages/learn-reading-v4.css';
    document.head.appendChild(link);
  }
  if (!document.getElementById('rp-lr-v4-runtime-styles')) {
    const s = document.createElement('style');
    s.id = 'rp-lr-v4-runtime-styles';
    s.textContent = `${TEMPO_CSS}\n${COUNTER_CSS}`;
    document.head.appendChild(s);
  }
}

function applySavedReadingPrefs() {
  const surface = readPref(STORAGE_SURFACE, 'frosted');
  const validSurface = ['frosted', 'hybrid', 'clear'].includes(surface) ? surface : 'frosted';
  document.body.setAttribute('data-lr-surface', validSurface);

  const scale = clamp(parseFloat(readPref(STORAGE_TEXT_SCALE, '1')) || 1, 0.9, 1.25);
  document.documentElement.style.setProperty('--lr-text-scale', String(scale));

  const ambient = readPref(STORAGE_AMBIENT, 'on') !== 'off';
  document.body.classList.toggle('lr-ambient-off', !ambient);

  const focus = readPref(STORAGE_FOCUS, 'off') === 'on';
  document.body.setAttribute('data-lr-focus', focus ? 'on' : 'off');

  return { surface: validSurface, scale, ambient, focus };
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

// Pure #FFFFFF studio refraction backdrop in light mode (ZERO color wash on page).
// Subtle neutral meniscus contrast right at the rim lets squircle bevels visibly bend light.
function paintStudioBackdrop(ctx, lx, ly, w, h, padX, padTop, padBottom, dark, opts = {}) {
  const rw = w + 2 * padX;
  const rh = h + padTop + padBottom;

  if (dark) {
    const vw = Math.max(1, window.innerWidth || 1440);
    const vh = Math.max(1, window.innerHeight || 900);
    ctx.fillStyle = '#000000';
    ctx.fillRect(-padX, -padTop, rw, rh);

    const gBase = ctx.createLinearGradient(-padX, -padTop, rw, rh);
    gBase.addColorStop(0, '#000000');
    gBase.addColorStop(0.5, '#000000');
    gBase.addColorStop(1, '#000000');
    ctx.fillStyle = gBase;
    ctx.fillRect(-padX, -padTop, rw, rh);

    const arcs = [
      [0.16 * vw, 0.14 * vh, 0.50 * vw, 'rgba(0, 0, 0, 0)'],
      [0.86 * vw, 0.24 * vh, 0.44 * vw, 'rgba(0, 0, 0, 0)'],
      [0.52 * vw, 0.80 * vh, 0.48 * vw, 'rgba(0, 0, 0, 0)']
    ];
    for (const [bx, by, rad, col] of arcs) {
      const g = ctx.createRadialGradient(bx - lx, by - ly, 0, bx - lx, by - ly, rad);
      g.addColorStop(0, col);
      g.addColorStop(1, 'rgba(5,7,12,0)');
      ctx.fillStyle = g;
      ctx.fillRect(-padX, -padTop, rw, rh);
    }

    if (opts.nested) {
      ctx.fillStyle = 'rgba(22, 30, 46, 0.46)';
      ctx.fillRect(-padX, -padTop, rw, rh);
    }
    return;
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-padX, -padTop, rw, rh);

  const diag = ctx.createLinearGradient(-padX, -padTop, rw, rh);
  diag.addColorStop(0, 'rgba(255, 255, 255, 1)');
  diag.addColorStop(0.55, 'rgba(252, 253, 255, 1)');
  diag.addColorStop(1, 'rgba(241, 245, 250, 1)');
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
}

function buildLiquidFace(surface, width, height, dark, floating, amount, role = 'control') {
  const face = faceOf(surface, width, height, dark, floating, amount);
  face.squircle = true;

  if (role === 'card') {
    face.bezel = Math.min(22, Math.max(12, Math.min(width, height) * 0.20));
    face.shadow = dark
      ? { y: 10, sigma: 22, alpha: 0.36 }
      : { y: 8, sigma: 20, alpha: 0.085 };
    face.follow = 0;
    face.kitLight = undefined;
    if (!dark) {
      face.lift = 0.96;
      face.gain = 0.14;
      face.curve = 0.08;
      face.shine = 0.38;
      face.sheen = 0.18;
      face.hairline = 0.48;
      face.hairlineCap = 0.34;
      face.split = 0.025;
    } else {
      face.lift = 0.11;
      face.gain = 0.38;
      face.curve = 0.14;
      face.shine = 0.075;
      face.sheen = 0.03;
      face.hairline = 0.035;
      face.hairlineCap = 0.012;
      face.split = 0.025;
    }
    if (dark) { face.follow = 0; face.kitLight = undefined; face.hairline = 0; face.hairlineCap = 0; face.split = 0; face.shine = role === 'accent' ? 0.09 : 0.04; face.sheen = role === 'accent' ? 0.03 : 0.015; if (role !== 'accent') { face.lift = role === 'card' ? 0.09 : 0.14; face.gain = role === 'card' ? 0.42 : 0.34; face.curve = role === 'card' ? 0.14 : 0.10; } }
    return face;
  }

  if (role === 'badge') {
    face.kitLight = undefined;
    face.follow = 0;
    face.shadow = dark
      ? { y: 2, sigma: 6, alpha: 0.22 }
      : { y: 2, sigma: 6, alpha: 0.055 };
    if (!dark) {
      face.lift = 0.94;
      face.gain = 0.14;
      face.curve = 0.08;
      face.shine = 0.34;
      face.sheen = 0.16;
      face.hairline = 0.44;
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
    face.saturation = 1.28;
    face.shine = dark ? 0.12 : 0.34;
    face.sheen = dark ? 0.045 : 0.18;
    face.hairline = dark ? 0.06 : 0.36;
    face.hairlineCap = dark ? 0.02 : 0.24;
    face.split = 0.025;
    face.follow = 0;
    face.kitLight = undefined;
    face.shadow = dark
      ? { y: 8, sigma: 18, alpha: 0.34 }
      : { y: 7, sigma: 16, alpha: 0.16 };
    if (dark) { face.follow = 0; face.kitLight = undefined; face.hairline = 0; face.hairlineCap = 0; face.split = 0; face.shine = role === 'accent' ? 0.09 : 0.04; face.sheen = role === 'accent' ? 0.03 : 0.015; if (role !== 'accent') { face.lift = role === 'card' ? 0.09 : 0.14; face.gain = role === 'card' ? 0.42 : 0.34; face.curve = role === 'card' ? 0.14 : 0.10; } }
    return face;
  }

  if (role === 'nested') {
    face.kitLight = undefined;
    face.follow = 0;
    face.shadow = dark
      ? { y: 4, sigma: 10, alpha: 0.24 }
      : { y: 4, sigma: 10, alpha: 0.075 };
    if (!dark) {
      face.lift = 0.95;
      face.gain = 0.14;
      face.curve = 0.08;
      face.shine = 0.38;
      face.sheen = 0.18;
      face.hairline = 0.46;
      face.hairlineCap = 0.32;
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
    face.lift = 0.95;
    face.gain = 0.14;
    face.curve = 0.08;
    face.shine = 0.40;
    face.sheen = 0.18;
    face.hairline = 0.48;
    face.hairlineCap = 0.34;
    face.split = 0.20;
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
    tintAmount = 0.32,
    tintColor = null,
    floating = false,
    swell = false,
    pull = false,
    role = 'control',
    nested = false,
    refractBase = 52,
    refractPress = 34,
    dispersion = 0.22,
    reflectionEnabled = true,
    cursorLight = false,
    pointerLight = false,
    backdropRoot = document.getElementById('app') || document.body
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
  let baseSurface = darkGlass ? [0.043, 0.047, 0.063] : [1, 1, 1];
  let sampled = false;
  let hovered = false;
  let pressed = false;
  let ready = false;
  let unstretched = '';
  let unstretchedAt = '';
  let tintRgb = null;
  let lastFill = '';

  const press = { x: 0, v: 0 };
  const growX = { x: 0, v: 0 };
  const growY = { x: 0, v: 0 };
  const scale = { x: 1, v: 0 };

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

  const maxScale = () => Math.max(1.012, Math.min(1.044, 1 + 9 / Math.max(w, h, 24)));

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
    baseSurface = dark ? [0, 0, 0] : [1, 1, 1];
    if (dark !== darkGlass) {
      darkGlass = dark;
      lastFill = '';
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
      if (still) {
        press.x = growX.x = growY.x = press.v = growX.v = growY.v = 0;
        scale.x = 1;
        scale.v = 0;
        view.grow = 1;
        return false;
      }
      const down = pressed || view.held === true;
      const hov = hovered ? 1 : 0;
      const targetScale = !swell ? 1 : down ? Math.min(1.038, maxScale()) : hov ? Math.min(1.020, maxScale()) : 1;
      const a = stepSpring(press, down ? 1 : 0, SPRINGS.press, dt);
      const b = stepSpring(growX, hov, SPRINGS.hoverX, dt);
      const c = stepSpring(growY, hov, SPRINGS.hoverY, dt);
      const d = stepSpring(scale, targetScale, SPRINGS.press, dt);
      if (swell) view.grow = clamp(scale.x, 0.94, 1.12);
      const moving = a || b || c || d;
      if (moving) view.dirty = true;
      return moving;
    },
    lens(refresh) {
      if (!host.isConnected) return null;
      if (!sampled || isDark() !== darkGlass) readStyle();
      if (w < 2 || h < 2) return null;

      const p = clamp(press.x, -0.08, 1.08);
      const s = Math.max(0.6, scale.x);
      const k = !swell ? 1 : lerp(1, Math.min(1.038, maxScale()), p) / s;
      const grow = !swell ? 0 : (h * 0.022) / s;
      const hy = (h / 2) * k + grow * growY.x;
      const hx = (w / 2) * k + grow * growX.x;
      const px = view.pulled?.sx ?? 1;
      const py = view.pulled?.sy ?? 1;

      const curSurface = getSurface();
      const face = clear && curSurface !== 'liquid'
        ? buildLiquidFace(curSurface, w, h, darkGlass, floating, tintAmount, role)
        : undefined;
      if (face && tintRgb) face.tint = tintRgb;

      const faceRoom = face ? Math.ceil(1.6 * Math.max(FROSTED.frost, face.frost ?? 0, face.shadow.sigma)) + 4 : 0;
      const maxPad = role === 'card' ? 30 : role === 'badge' ? 12 : 24;
      const padX = Math.max(8, Math.min(maxPad, faceRoom));
      const padTop = Math.max(6, Math.min(maxPad - 2, faceRoom));
      const padBottom = Math.max(8, Math.min(role === 'badge' ? 12 : maxPad + 6, faceRoom + (face ? Math.ceil(face.shadow.y) : 10)));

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
        color: mixRgb(baseSurface, [1, 1, 1], 0.16),
        surface: baseSurface,
        edgeClear: darkGlass ? 0.0 : (curSurface === 'clear' ? 0.44 : 0.28),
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
                  skip: (el) => el === host || el.hasAttribute('data-glass-skip') || el.hasAttribute('data-lg-v4-canvas'),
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
            const fill = darkNow ? 'rgb(5 7 12)' : 'rgb(255 255 255)';
            const changed = fill !== lastFill || darkNow !== darkGlass;
            lastFill = fill;
            paintStudioBackdrop(back, lx, ly, w, h, padX, padTop, padBottom, darkNow, { nested });
            return changed;
          },
          refract: lerp(refractBase, refractPress, clamp(press.x)),
          magnify: 0,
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
    invalidate() {
      sampled = false;
      lastFill = '';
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

// ── Mount GlassTabs Travelling Spring/Flex Lens (exact createTabBarMotion) ──
function mountGlassTabs(tabsEl, cleanups) {
  if (!tabsEl || tabsEl.dataset.lrTabsMounted === '1') return;
  const btnSelector = 'button[data-tab-value], button[data-set-lang], button[data-lang], button[data-lr-surface-opt]';
  const buttons = () => Array.from(tabsEl.querySelectorAll(btnSelector));
  const list = buttons();
  if (list.length < 2) return;

  tabsEl.dataset.lrTabsMounted = '1';
  const lens = document.createElement('span');
  lens.className = 'lr-glass-tabs-lens';
  lens.setAttribute('aria-hidden', 'true');
  tabsEl.insertBefore(lens, tabsEl.firstChild);

  const reduced = prefersReducedMotion();
  const findActiveIndex = () => {
    const idx = buttons().findIndex((b) => b.classList.contains('active') || b.getAttribute('aria-checked') === 'true' || b.getAttribute('aria-selected') === 'true');
    return idx >= 0 ? idx : 0;
  };

  const readLayout = () => {
    const rect = tabsEl.getBoundingClientRect();
    const btns = buttons();
    const slots = btns.map((el) => {
      const r = el.getBoundingClientRect();
      return { x: r.left - rect.left + r.width / 2, w: Math.max(1, r.width) };
    });
    return { w: Math.max(1, rect.width), h: Math.max(1, rect.height), slots };
  };

  let activeIdx = findActiveIndex();
  const motion = createTabBarMotion(readLayout(), activeIdx);
  let rafId = 0;
  let lastT = performance.now();

  const syncLayout = (snap = false) => {
    const btns = buttons();
    if (!btns.length) return false;
    const cRect = tabsEl.getBoundingClientRect();
    if (cRect.width < 4 || cRect.height < 4) return false;
    const next = readLayout();
    motion.layout(next);
    if (snap) {
      motion.rest(activeIdx);
      const s = next.slots[activeIdx] || next.slots[0];
      lens.style.width = `${s.w}px`;
      lens.style.transform = `translate3d(${s.x - s.w / 2}px, 0, 0)`;
      lens.removeAttribute('data-moving');
    }
    return true;
  };

  const tick = (now) => {
    rafId = 0;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
    lastT = now;
    const frame = motion.step(dt);
    const w = Math.max(8, frame.lens.w);
    const x = frame.lens.x - w / 2;
    lens.style.width = `${w}px`;
    lens.style.transform = `translate3d(${x}px, 0, 0) scaleY(${frame.lens.sy || 1})`;
    if (frame.moving) {
      lens.setAttribute('data-moving', '1');
      rafId = requestAnimationFrame(tick);
    } else {
      lens.removeAttribute('data-moving');
    }
  };

  const kick = () => {
    if (reduced) { syncLayout(true); return; }
    if (!rafId) {
      lastT = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  };

  requestAnimationFrame(() => syncLayout(true));

  const onClick = (e) => {
    const btn = e.target.closest('button');
    if (!btn || !tabsEl.contains(btn)) return;
    const idx = buttons().indexOf(btn);
    if (idx < 0) return;
    activeIdx = idx;
    syncLayout(false);
    motion.select(idx);
    kick();
  };

  tabsEl.addEventListener('click', onClick);
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => syncLayout(true)) : null;
  if (ro) ro.observe(tabsEl);

  cleanups.push(() => {
    if (rafId) cancelAnimationFrame(rafId);
    tabsEl.removeEventListener('click', onClick);
    if (ro) ro.disconnect();
    if (lens.parentElement === tabsEl) tabsEl.removeChild(lens);
    delete tabsEl.dataset.lrTabsMounted;
  });
}

// ── Live GlassCounter Helpers (3D Spinning Digit Reels) ─────────────────────
export function updateReadingProgressCounter(pct) {
  if (!_state || !_state.progressCounter) return;
  const clamped = Math.max(0, Math.min(100, Math.round(pct)));
  if (clamped === _state.lastPct) return;
  _state.lastPct = clamped;
  _state.progressCounter.update(`${clamped}%`, clamped);
}

export function updateGuidesCountCounter(count, suffix = '') {
  if (!_state || !_state.guidesCounter) return;
  const num = Math.max(0, Math.round(count));
  const suffixEl = document.getElementById('guides-counter-suffix');
  if (suffixEl && suffix) suffixEl.textContent = ` ${suffix}`;
  _state.guidesCounter.update(String(num), num);
}

function mountCounters(cleanups) {
  let progressCounter = null;
  let guidesCounter = null;

  const pctHost = document.getElementById('guide-sticky-progress-pct');
  if (pctHost && !prefersReducedMotion()) {
    const initial = pctHost.textContent?.trim() || '0%';
    const num = parseInt(initial, 10) || 0;
    try {
      progressCounter = createGlassCounter(pctHost, `${num}%`, num, { follow: true });
      cleanups.push(() => { try { progressCounter.destroy(); } catch {} });
    } catch {}
  }

  const guidesHost = document.getElementById('guides-counter-display');
  if (guidesHost && !prefersReducedMotion()) {
    const raw = (guidesHost.textContent || '').trim();
    const match = raw.match(/^(\d+)\s*(.*)$/);
    if (match) {
      const numHost = document.createElement('span');
      const sufHost = document.createElement('span');
      sufHost.id = 'guides-counter-suffix';
      sufHost.textContent = match[2] ? ` ${match[2]}` : '';
      guidesHost.replaceChildren(numHost, sufHost);
      try {
        guidesCounter = createGlassCounter(numHost, match[1], parseInt(match[1], 10) || 0, { follow: true });
        cleanups.push(() => { try { guidesCounter.destroy(); } catch {} });
      } catch {}
    }
  }

  return { progressCounter, guidesCounter };
}

// ── Public Lifecycle ────────────────────────────────────────────────────────
export function initLearnReadingLiquidGlassV4() {
  destroyLearnReadingLiquidGlassV4();
  ensureStyles();
  applySavedReadingPrefs();

  const cleanups = [];
  const entries = [];
  const entryByHost = new Map();
  const pendingEntries = new Set();
  let resizeRaf = 0;
  let syncRaf = 0;

  // 1. Mount GlassTabs spring/flex lens on every .lr-glass-tabs bar
  document.querySelectorAll('.lr-glass-tabs').forEach((el) => mountGlassTabs(el, cleanups));

  // 2. Mount GlassCounter 3D digit drums
  const { progressCounter, guidesCounter } = mountCounters(cleanups);

  const engine = canUseWebGL2() ? getGlassEngine() : null;
  if (!engine) {
    _state = { entries, cleanups, progressCounter, guidesCounter, lastPct: -1, refresh() {} };
    return _state;
  }

  const touch = isCoarseTouch();
  const allowHoverFx = !touch;

  const frostedSurface = () => 'frosted';
  const hybridSurface = () => ((document.documentElement.getAttribute('data-theme') === 'dark') ? 'frosted' : 'hybrid');
  const clearSurface = () => ((document.documentElement.getAttribute('data-theme') === 'dark') ? 'frosted' : 'clear');

  const cardTintFor = () => (isDark() ? 'rgba(24, 27, 35, 0.90)' : 'rgba(255, 255, 255, 0.88)');
  const pillTintFor = () => (isDark() ? 'rgba(28, 28, 30, 0.54)' : 'rgba(255, 255, 255, 0.86)');
  const nestedTintFor = () => (isDark() ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.90)');
  const blueCtaTintFor = () => 'rgba(0, 102, 204, 0.92)';

  // Buggy .guide-sticky-bar & .lesson-sticky-subnav intentionally EXCLUDED (hidden via CSS)
  const specs = [
    // ── Navbar (desktop & mobile) ──
    {
      sel: '#navbar .nav-link',
      opts: {
        getSurface: hybridSurface,
        role: 'control',
        tintAmount: 0.30,
        tintColor: (el) => (el && el.classList && el.classList.contains('active') ? (isDark() ? 'rgba(10, 132, 255, 0.24)' : 'rgba(0, 102, 204, 0.12)') : pillTintFor(el)),
        floating: true,
        swell: allowHoverFx,
        pull: allowHoverFx,
        cursorLight: false,
        pointerLight: false,
        reflectionEnabled: false,
        refractBase: 54,
        dispersion: 0.24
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
        tintAmount: 0.30,
        tintColor: pillTintFor,
        floating: true,
        swell: allowHoverFx,
        pull: allowHoverFx,
        cursorLight: false,
        pointerLight: false,
        reflectionEnabled: false,
        refractBase: 60,
        refractPress: 38,
        dispersion: 0.30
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
        dispersion: 0.16
      }
    },

    // ── Hero & Section Major Cards (every lesson & guide) ──
    {
      sel: '.lr-hero-glass-shell, .lesson-section-block, .guide-chapter-block, .guide-card, .lesson-nav-card',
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
        refractBase: 48,
        dispersion: 0.20
      }
    },

    // ── Inner Lesson Content Cards ──
    {
      sel: '.lesson-step-card, .lesson-visual-table-wrapper, .financial-formula-card, .nepal-context-card, .practical-scenario-card, .lesson-target-audience-card, .lesson-pros-card, .lesson-cons-card, .mistake-comparison-card, .lesson-decision-callout, .lesson-resource-card, .lesson-faq-item',
      opts: {
        getSurface: hybridSurface,
        role: 'nested',
        nested: true,
        tintAmount: 0.28,
        tintColor: nestedTintFor,
        swell: false,
        pull: false,
        cursorLight: false,
        pointerLight: false,
        reflectionEnabled: false,
        refractBase: 44,
        dispersion: 0.18
      }
    },

    // ── Action Pills, Language Switch & Secondary Buttons ──
    {
      sel: '.lesson-action-pill, .lr-glass-tabs, .res-card-icon, .guides-hero-badge, .lr-flowing-badge',
      opts: {
        getSurface: hybridSurface,
        role: 'control',
        tintAmount: 0.28,
        tintColor: pillTintFor,
        floating: false,
        swell: false,
        pull: false,
        cursorLight: false,
        pointerLight: false,
        reflectionEnabled: false,
        refractBase: 48,
        dispersion: 0.22
      }
    },

    // ── Compact Badges Inside Cards ──
    {
      sel: '.step-badge, .nepal-context-badge, .scenario-highlight-badge, .audience-badge, .proscons-badge, .decision-opt-badge',
      opts: {
        getSurface: hybridSurface,
        role: 'badge',
        nested: true,
        tintAmount: 0.26,
        tintColor: nestedTintFor,
        swell: false,
        pull: false,
        cursorLight: false,
        pointerLight: false,
        reflectionEnabled: false,
        refractBase: 36,
        dispersion: 0.16
      }
    },

    // ── Primary Blue CTAs Inside Lessons ──
    {
      sel: '.formula-card-footer .btn-primary, .res-download-btn',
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
        dispersion: 0.18
      }
    },

    // ── Floating Advisor Capsule & Footer Social Droplets ──
    {
      sel: '.advisor-capsule-float, .footer .footer-social a, .footer .footer-bottom .nepali-tag',
      opts: {
        getSurface: hybridSurface,
        role: 'control',
        tintAmount: 0.28,
        tintColor: pillTintFor,
        floating: true,
        swell: allowHoverFx,
        pull: allowHoverFx,
        cursorLight: false,
        pointerLight: false,
        reflectionEnabled: false,
        refractBase: 56,
        dispersion: 0.26
      }
    }
  ];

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
          match.invalidate();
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
      pendingEntries.forEach((e) => { if (e.view.visible) { e.needsRefresh = false; e.invalidate(); } else { e.needsRefresh = true; } });
      pendingEntries.clear();
      engine.wake();
    });
  }) : null;

  const syncHosts = (forceInvalidate = false) => {
    const matched = new Set();
    for (const spec of specs) {
      document.querySelectorAll(spec.sel).forEach((el) => {
        if (el.closest('[hidden], .guide-sticky-bar, .lesson-sticky-subnav')) return;
        if (el.offsetWidth < 12 || el.offsetHeight < 12) return;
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
            e.invalidate();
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
  window.addEventListener('rp-theme-changed', refreshAll);

  const themeObs = new MutationObserver(refreshAll);
  themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  // Re-attach when language toggle switches EN ↔ नेपाली or FAQ opens/resizes
  const wrapper = document.querySelector('.learn-page-wrapper') || document.getElementById('app');
  const domObs = new MutationObserver(scheduleSync);
  if (wrapper) domObs.observe(wrapper, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'open'] });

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
    if (vpResizeTimer) clearTimeout(vpResizeTimer);
    ro?.disconnect();
    io?.disconnect();
    themeObs.disconnect();
    domObs.disconnect();
    window.removeEventListener('resize', onViewportResize);
    window.removeEventListener('rp-theme-changed', refreshAll);
  });

  _state = {
    entries,
    cleanups,
    progressCounter,
    guidesCounter,
    lastPct: -1,
    refresh() {
      syncHosts(true);
    }
  };
  return _state;
}

export function destroyLearnReadingLiquidGlassV4() {
  if (!_state) return;
  const s = _state;
  _state = null;
  s.cleanups.forEach((fn) => { try { fn(); } catch {} });
  s.entries.forEach((e) => { try { e.destroy(); } catch {} });
}
