// ============================================================================
// risePaisa: Calculators Hub (/calculators) — Pure #FFFFFF Liquid Glass v4.0
// Direct vanilla-JS integration of bilalgursen/liquid-glass v4.0 (MIT License)
// Source: https://github.com/bilalgursen/liquid-glass
//
// Works alongside the official WebGL2 RangeSlider, Switch, Checkbox, and
// GlassTabBar motion in calculators-liquid-glass-v4.js.
// 100% pure #FFFFFF white background in light mode (zero color wash) and
// deep adaptive obsidian (#000000) in dark mode. Zero new buttons or features.
// Zero math/formula modifications.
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

let _state = null;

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
  const existingCss = document.querySelector('link[href*="calculators-hub-v4.css"]');
  if (!existingCss && !document.getElementById('rp-calc-hub-v4-css-link')) {
    const link = document.createElement('link');
    link.id = 'rp-calc-hub-v4-css-link';
    link.rel = 'stylesheet';
    link.href = 'css/pages/calculators-hub-v4.css';
    document.head.appendChild(link);
  }
  if (!document.getElementById('rp-calc-hub-v4-runtime-styles')) {
    const s = document.createElement('style');
    s.id = 'rp-calc-hub-v4-runtime-styles';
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

// Pure #FFFFFF studio refraction backdrop (ZERO background color wash in light mode).
// Subtle neutral meniscus contrast right at the rim lets squircle bevels visibly bend light
// while keeping the entire /calculators page completely pure #FFFFFF white.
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
      [0.14 * vw, 0.12 * vh, 0.50 * vw, 'rgba(59, 130, 246, 0.18)'],
      [0.86 * vw, 0.22 * vh, 0.44 * vw, 'rgba(99, 102, 241, 0.13)'],
      [0.52 * vw, 0.80 * vh, 0.48 * vw, 'rgba(56, 189, 248, 0.11)']
    ];
    for (const [bx, by, rad, col] of arcs) {
      const g = ctx.createRadialGradient(bx - lx, by - ly, 0, bx - lx, by - ly, rad);
      g.addColorStop(0, col);
      g.addColorStop(1, 'rgba(5,7,12,0)');
      ctx.fillStyle = g;
      ctx.fillRect(-padX, -padTop, rw, rh);
    }

    if (opts.nested) {
      ctx.fillStyle = 'rgba(20, 28, 44, 0.46)';
      ctx.fillRect(-padX, -padTop, rw, rh);
    }
    if (opts.maturity) {
      const mg = ctx.createLinearGradient(-padX, -padTop, rw, rh);
      mg.addColorStop(0, 'rgba(29, 78, 216, 0.34)');
      mg.addColorStop(1, 'rgba(14, 116, 144, 0.24)');
      ctx.fillStyle = mg;
      ctx.fillRect(-padX, -padTop, rw, rh);
    }
    return;
  }

  // Light mode: pure #FFFFFF center, crisp neutral meniscus edge
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-padX, -padTop, rw, rh);

  if (opts.maturity) {
    const mg = ctx.createLinearGradient(-padX, -padTop, rw, rh);
    mg.addColorStop(0, 'rgba(232, 243, 255, 1)');
    mg.addColorStop(0.55, 'rgba(244, 249, 255, 1)');
    mg.addColorStop(1, 'rgba(224, 239, 255, 1)');
    ctx.fillStyle = mg;
    ctx.fillRect(-padX, -padTop, rw, rh);
  } else {
    const diag = ctx.createLinearGradient(-padX, -padTop, rw, rh);
    diag.addColorStop(0, 'rgba(255, 255, 255, 1)');
    diag.addColorStop(0.55, 'rgba(252, 253, 255, 1)');
    diag.addColorStop(1, 'rgba(242, 245, 250, 1)');
    ctx.fillStyle = diag;
    ctx.fillRect(-padX, -padTop, rw, rh);
  }

  const edgeV = ctx.createLinearGradient(0, -padTop, 0, h + padBottom);
  edgeV.addColorStop(0, 'rgba(15, 23, 42, 0.068)');
  edgeV.addColorStop(0.18, 'rgba(255, 255, 255, 0)');
  edgeV.addColorStop(0.82, 'rgba(255, 255, 255, 0)');
  edgeV.addColorStop(1, 'rgba(15, 23, 42, 0.105)');
  ctx.fillStyle = edgeV;
  ctx.fillRect(-padX, -padTop, rw, rh);

  const edgeH = ctx.createLinearGradient(-padX, 0, w + padX, 0);
  edgeH.addColorStop(0, 'rgba(15, 23, 42, 0.045)');
  edgeH.addColorStop(0.16, 'rgba(255, 255, 255, 0)');
  edgeH.addColorStop(0.84, 'rgba(255, 255, 255, 0)');
  edgeH.addColorStop(1, 'rgba(15, 23, 42, 0.045)');
  ctx.fillStyle = edgeH;
  ctx.fillRect(-padX, -padTop, rw, rh);
}

function buildLiquidFace(surface, width, height, dark, floating, amount, role = 'control') {
  const face = faceOf(surface, width, height, dark, floating, amount);
  face.squircle = true;

  if (role === 'card') {
    face.bezel = Math.min(22, Math.max(12, Math.min(width, height) * 0.22));
    face.shadow = dark
      ? { y: 10, sigma: 22, alpha: 0.36 }
      : { y: 10, sigma: 22, alpha: 0.095 };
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

  if (role === 'maturity') {
    face.bezel = Math.min(22, Math.max(14, Math.min(width, height) * 0.22));
    face.shadow = dark
      ? { y: 12, sigma: 24, alpha: 0.42 }
      : { y: 10, sigma: 24, alpha: 0.13 };
    face.follow = 0;
    face.kitLight = undefined;
    if (!dark) {
      face.lift = 0.92;
      face.gain = 0.16;
      face.curve = 0.09;
      face.shine = 0.42;
      face.sheen = 0.20;
      face.hairline = 0.48;
      face.hairlineCap = 0.34;
      face.split = 0.20;
    } else {
      face.lift = 0.12;
      face.gain = 0.68;
      face.curve = 0.30;
      face.shine = 0.30;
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
    face.shine = dark ? 0.26 : 0.32;
    face.sheen = dark ? 0.13 : 0.16;
    face.hairline = dark ? 0.20 : 0.34;
    face.hairlineCap = dark ? 0.02 : 0.24;
    face.split = 0.025;
    face.follow = 0;
    face.kitLight = undefined;
    face.shadow = dark
      ? { y: 8, sigma: 18, alpha: 0.34 }
      : { y: 8, sigma: 18, alpha: 0.16 };
    if (dark) { face.follow = 0; face.kitLight = undefined; face.hairline = 0; face.hairlineCap = 0; face.split = 0; face.shine = role === 'accent' ? 0.09 : 0.04; face.sheen = role === 'accent' ? 0.03 : 0.015; if (role !== 'accent') { face.lift = role === 'card' ? 0.09 : 0.14; face.gain = role === 'card' ? 0.42 : 0.34; face.curve = role === 'card' ? 0.14 : 0.10; } }
    return face;
  }

  if (role === 'nested') {
    face.kitLight = undefined;
    face.follow = 0;
    face.shadow = dark
      ? { y: 4, sigma: 10, alpha: 0.24 }
      : { y: 4, sigma: 11, alpha: 0.085 };
    if (!dark) {
      face.lift = 0.94;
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
    : { y: floating ? 10 : 6, sigma: floating ? 20 : 12, alpha: floating ? 0.115 : 0.085 };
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
    maturity = false,
    refractBase = 54,
    refractPress = 36,
    dispersion = 0.24,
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
      let cachedRect = null;
      const getRect = () => (cachedRect || (cachedRect = host.getBoundingClientRect()));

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
      const maxPad = role === 'card' || role === 'maturity' ? 32 : 24;
      const padX = Math.max(10, Math.min(maxPad, faceRoom));
      const padTop = Math.max(8, Math.min(maxPad - 4, faceRoom));
      const padBottom = Math.max(12, Math.min(maxPad + 6, faceRoom + (face ? Math.ceil(face.shadow.y) : 10)));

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
                const r = getRect();
                const box = {
                  left: r.left + (r.width - w) / 2 - padX,
                  top: r.top + (r.height - h) / 2 - padTop,
                  width: w + 2 * padX,
                  height: h + padTop + padBottom
                };
                drawAround(around, backdropRoot, box, reach, {
                  skip: (el) => el === host || el.hasAttribute('data-glass-skip') || el.hasAttribute('data-lg-v4-canvas') || el.classList?.contains('rp-gl-slider-canvas'),
                  onStale: () => { view.dirty = true; engine.wake(); }
                });
              }
            },
        refraction: {
          paint: (back) => {
            back.translate(padX, padTop);
            const r = getRect();
            const lx = r.left + (r.width - w) / 2;
            const ly = r.top + (r.height - h) / 2;
            const darkNow = isDark();
            const fill = darkNow ? 'rgb(5 7 12)' : 'rgb(255 255 255)';
            const changed = fill !== lastFill || darkNow !== darkGlass;
            lastFill = fill;
            paintStudioBackdrop(back, lx, ly, w, h, padX, padTop, padBottom, darkNow, { nested, maturity });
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

export function initCalculatorsSurfaceGlassV4() {
  destroyCalculatorsSurfaceGlassV4();
  ensureStyles();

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

  // Pure luminous white tints in light mode; calm smoked sapphire-slate (#111827 matched to RangeSlider!) in dark mode
  const cardTintFor = () => (isDark() ? 'rgba(24, 27, 35, 0.90)' : 'rgba(255, 255, 255, 0.88)');
  const maturityTintFor = () => (isDark() ? 'rgba(29, 78, 216, 0.24)' : 'rgba(235, 245, 255, 0.82)');
  const pillTintFor = () => (isDark() ? 'rgba(28, 28, 30, 0.54)' : 'rgba(255, 255, 255, 0.86)');
  const nestedTintFor = () => (isDark() ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.90)');
  const blueCtaTintFor = () => 'rgba(10, 132, 255, 0.96)';

  const specs = [
    // ── Shared Navbar Glass Controls (desktop & mobile) ──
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

    // ── Calculator Tab Bar Track (non-scrolling outer shell; keeps GlassTabBar motion + lens & horizontal scroll 100% intact) ──
    {
      sel: '.rp-calc-nav-shell',
      opts: {
        getSurface: hybridSurface,
        role: 'control',
        tintAmount: 0.30,
        tintColor: pillTintFor,
        floating: true,
        swell: false,
        pull: false,
        cursorLight: false,
        pointerLight: false,
        reflectionEnabled: false,
        refractBase: 52,
        dispersion: 0.24
      }
    },

    // ── Main Calculator Surfaces (active pane cards) ──
    {
      sel: '.rp-calc-controls-card, .rp-donut-card, .rp-growth-chart-container, .rp-chart-card, .rp-summary-flow-card, .rp-table-section, .rp-comp-card, .rp-cagr-comp-card, .rp-cagr-milestone-card, .rp-edu-card, .rp-ltv-card, .rp-sustainability-card, .rp-fd-sip-compare-card, .rp-flat-rate-notice-card, .rp-special-rules-card, .rp-statutory-disclaimer-box, .rp-statutory-notice-box, .rp-deductions-container, .rp-comparison-section, .rp-calc-card',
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

    // ── KPI Stat Cards (Standard & Featured Maturity Card) ──
    {
      sel: '.rp-stat-card:not(.maturity)',
      opts: {
        getSurface: frostedSurface,
        role: 'card',
        tintAmount: 0.32,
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
      sel: '.rp-stat-card.maturity',
      opts: {
        getSurface: hybridSurface,
        role: 'maturity',
        maturity: true,
        tintAmount: 0.28,
        tintColor: maturityTintFor,
        floating: true,
        swell: false,
        pull: false,
        cursorLight: false,
        pointerLight: false,
        reflectionEnabled: false,
        refractBase: 56,
        dispersion: 0.26
      }
    },

    // ── Nested Badges, Input Wraps, Flow Steps & Unit Switches ──
    {
      sel: '.rp-badge, .rp-input-affix-wrap, .rp-unit-switch, .rp-freq-switch, .rp-marital-switch, .rp-cagr-mode-switch, .rp-flow-step',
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

    // ── Floating Advisor Capsule & Footer Social Droplets ──
    {
      sel: '.advisor-capsule-float',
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
        refractBase: 58,
        dispersion: 0.28
      }
    },
    {
      sel: '.footer .footer-social a, .footer .footer-bottom .nepali-tag',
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
        dispersion: 0.26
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
        if (el.closest('[hidden], .rp-calc-pane:not(.active)')) return;
        if (el.offsetWidth < 12 || el.offsetHeight < 12) return;
        // Skip hosts already claimed by liquid-glass-v4.js (e.g. .rp-hub-badge, .rp-dir-search-wrap)
        if (el.hasAttribute('data-glass-host') && !entryByHost.has(el)) return;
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

  // Re-attach only when calculator tabs/panes toggle or meaningful non-glass DOM is added
  const displayEl = document.getElementById('calculator-display-section');
  const domObs = new MutationObserver((mutations) => {
    let relevant = false;
    for (const m of mutations) {
      if (m.type === 'attributes') {
        const el = m.target;
        if (el && el.classList && (el.classList.contains('rp-calc-pane') || el.classList.contains('rp-loan-pane') || el.classList.contains('rp-fdrd-pane') || el.classList.contains('rp-retire-pane') || el.classList.contains('rp-calc-tab-btn'))) {
          relevant = true;
          break;
        }
      } else if (m.type === 'childList') {
        for (const n of m.addedNodes) {
          if (n.nodeType !== 1) continue;
          if (n.hasAttribute && (n.hasAttribute('data-lg-v4-canvas') || n.classList?.contains('rp-gl-slider-canvas') || n.classList?.contains('rp-lg-thumb'))) continue;
          relevant = true;
          break;
        }
        if (relevant) break;
      }
    }
    if (relevant) scheduleSync();
  });
  if (displayEl) domObs.observe(displayEl, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });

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
    refresh() {
      syncHosts(true);
    }
  };
  return _state;
}

export function refreshCalculatorsSurfaceGlassV4() {
  _state?.refresh?.();
}

export function destroyCalculatorsSurfaceGlassV4() {
  if (!_state) return;
  const s = _state;
  _state = null;
  s.cleanups.forEach((fn) => { try { fn(); } catch {} });
  s.entries.forEach((e) => { try { e.destroy(); } catch {} });
}
