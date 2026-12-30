// ============================================================================
// risePaisa: Liquid Glass v4.0 WebGL2 Runtime (Vanilla JS Adapter)
// Engine: https://liquidglass.onemorethink.dev (bilalgursen/liquid-glass, MIT)
// Uses 1 single centralized WebGL2 context for the entire page, pauses when
// idle, supports frosted / hybrid / clear / tinted materials, pointer-reactive
// rim light, press glow (GLOW), gel pull & stretch, and instant theme sync.
// ============================================================================
import {
  DESIGN_HEIGHT,
  SPRINGS,
  clamp,
  getGlassEngine,
  lerp,
  mixRgb,
  rgbCss,
  stepSpring,
  surfaceColorOf,
  TEMPO_CSS
} from '../../assets/vendor/liquidglass-v4/engine.js';
import { drawAround, drawDom } from '../../assets/vendor/liquidglass-v4/dom-snapshot.js';
import { createAdapting, readLevels } from '../../assets/vendor/liquidglass-v4/glass-adapt.js';
import { faceOf as officialFaceOf } from '../../assets/vendor/liquidglass-v4/glass-surface.js';
import { initCalculatorsLiquidGlassV4, destroyCalculatorsLiquidGlassV4 } from './calculators-liquid-glass-v4.js';

// Official v4.0 material constants tuned for unmistakable Liquid Glass depth,
// icy bevels, subtle prismatic dispersion, and crisp pointer-reactive rim light
// on a pure #FFFFFF white canvas as well as in dark mode.
const FROSTED = {
  frost: 14,
  light: { gamma: 1.42, lift: 226 / 255, gain: 0.22, curve: 0.12, saturation: 1.45, shine: 0.88, sheen: 0.58, hairline: 0.40, hairlineCap: 0.30 },
  dark: { gamma: 0.82, lift: 34 / 255, gain: 0.86, curve: 0.44, saturation: 1.48, shine: 0.52, sheen: 0.22, hairline: 0.56, hairlineCap: 0.12 },
  shadow: {
    control: { y: 4, sigma: 8, alpha: 0.09 },
    panel: { y: 10, sigma: 18, alpha: 0.08 },
    floating: { y: 12, sigma: 24, alpha: 0.11 },
    floatingDark: { y: 12, sigma: 24, alpha: 0.24 }
  }
};

const CLEAR = {
  bezel: 0.44,
  pull: 1.38,
  split: 0.52,
  light: { shine: 0.82, sheen: 0.52, hairline: 0.42, hairlineCap: 0.30 },
  dark: { shine: 0.48, sheen: 0.22, hairline: 0.54, hairlineCap: 0.12 }
};

const HYBRID = { follow: 0, shine: 1.45, dark: { gain: 0.62, curve: 0.32 } };

const HOVER_GROW = 0.032;
const HOVER_SCALE = 1.032;
const PRESS_SCALE = 1.07;

function buildFace(surface, width, height, dark, floating = false, amount = 0.5) {
  if (typeof document !== 'undefined' && (document.body?.classList.contains('is-calculators-v4') || document.body?.classList.contains('is-about-v4'))) {
    return officialFaceOf(surface, width, height, dark, floating, amount);
  }
  const tone = dark ? FROSTED.dark : FROSTED.light;
  const shorter = Math.max(1, Math.min(width, height));
  const panel = clamp((shorter - 64) / 96);
  const { control, panel: wide, floating: high, floatingDark } = FROSTED.shadow;
  const hybrid = surface === 'hybrid';
  const bare = surface === 'clear';
  const more = surface === 'frosted' ? clamp(amount) - 0.5 : 0;
  const range = 1 - (dark ? 0.25 : 0.42) * more;
  const made = !more
    ? tone
    : {
      ...tone,
      lift: dark ? tone.lift : clamp(tone.lift * (1 + 0.45 * more)),
      gain: tone.gain * range,
      curve: tone.curve * range,
      saturation: tone.saturation * (1 - 0.25 * more)
    };

  return {
    ...made,
    ...(more ? { frost: FROSTED.frost * (1 + 0.65 * more) } : null),
    ...(bare ? { frost: 0, lift: 0, gain: 1, curve: 0, saturation: 1, split: CLEAR.split } : null),
    ...(hybrid && dark ? HYBRID.dark : null),
    shine: tone.shine * (hybrid ? HYBRID.shine : 1),
    ...(bare ? (dark ? CLEAR.dark : CLEAR.light) : null),
    dark,
    follow: hybrid && !dark ? HYBRID.follow : undefined,
    ...(hybrid && dark ? { kitLight: 0.58, hairline: 0 } : null),
    bezel: Math.min(20, shorter * (bare ? CLEAR.bezel : 0.26)),
    pull: Math.min(bare ? CLEAR.pull : 1, 120 / shorter),
    shadow: floating
      ? (dark ? floatingDark : high)
      : {
        y: lerp(control.y, wide.y, panel),
        sigma: lerp(control.sigma, wide.sigma, panel),
        alpha: lerp(control.alpha, wide.alpha, panel) * (dark ? 2.4 : 1)
      }
  };
}

function injectGlassV4Styles() {
  if (typeof document === 'undefined') return;
  if (document.getElementById('rp-lg-v4-styles')) return;
  const style = document.createElement('style');
  style.id = 'rp-lg-v4-styles';
  style.textContent = `
${TEMPO_CSS}
/* Keep position:fixed and position:sticky intact when mounted as WebGL2 glass hosts */
[data-glass-host]:not(.rp-learning-dock):not(.whatsapp-float):not(.advisor-capsule-float):not(.rp-article-floating-bar):not(.rp-calc-floating-bar):not(.rp-course-floating-buy):not(.rp-home-floating-buy):not(.guide-sticky-bar):not(.lesson-sticky-subnav):not(.cd-mobile-sticky-bar) {
  position: relative;
}
[data-glass-host] { isolation: isolate; -webkit-tap-highlight-color: transparent; }
[data-glass-host][data-glass-ready] {
  background: transparent !important;
  background-image: none !important;
  border-color: transparent !important;
  box-shadow: none !important;
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
}
/* Unmistakable sculpted Liquid Glass meniscus dome + translucent lens + prismatic rim on airy white */
html:not([data-theme="dark"]) :is(body.is-content-glass-page:not(.is-calculators-v4):not(.is-courses-page):not(:has(.glossary-detail-page))) [data-glass-host][data-glass-ready]:not(.hero-btn-primary):not(#flagship-buy-course-btn):not(.btn-primary):not(.btn-whatsapp):not(.cl-top-enroll-cta):not(.learn-res-primary-btn):not(.res-download-btn):not(.learn-journey-card.active):not(.rp-stat-card.maturity) {
  background-image:
    linear-gradient(180deg, rgba(255, 255, 255, 0.72) 0%, rgba(255, 255, 255, 0.26) 44%, rgba(232, 242, 255, 0.34) 100%) !important;
  -webkit-backdrop-filter: blur(18px) saturate(190%) !important;
  backdrop-filter: blur(18px) saturate(190%) !important;
  box-shadow:
    inset 0 1.5px 1px rgba(255, 255, 255, 0.98),
    inset 0 -1px 1.5px rgba(100, 145, 210, 0.14),
    inset 0 0 0 1px rgba(255, 255, 255, 0.84),
    0 0 0 0.75px rgba(15, 23, 42, 0.065),
    0 12px 28px -12px rgba(15, 23, 42, 0.12),
    0 3px 10px -4px rgba(0, 113, 227, 0.08) !important;
}
html:not([data-theme="dark"]) :is(body.is-content-glass-page:not(.is-calculators-v4):not(.is-courses-page):not(:has(.glossary-detail-page))) [data-glass-host][data-glass-ready]:not(.hero-btn-primary):not(#flagship-buy-course-btn):not(.btn-primary):not(.btn-whatsapp):not(.cl-top-enroll-cta):not(.learn-res-primary-btn):not(.res-download-btn):not(.learn-journey-card.active):not(.rp-stat-card.maturity):hover {
  background-image:
    radial-gradient(300px circle at var(--lg-mx, 30%) var(--lg-my, 15%), rgba(255, 255, 255, 0.94), rgba(195, 224, 255, 0.42) 45%, transparent 74%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.96) 0%, rgba(212, 232, 255, 0.42) 55%, rgba(232, 226, 255, 0.32) 100%) !important;
  box-shadow:
    inset 0 2.5px 2.5px rgba(255, 255, 255, 1),
    inset 2px 0 2px rgba(255, 255, 255, 0.98),
    inset -2px -3px 8px rgba(0, 113, 227, 0.14),
    inset 0 0 0 1.25px rgba(0, 113, 227, 0.32),
    inset 0 0 0 3px rgba(255, 255, 255, 0.78),
    0 28px 58px -12px rgba(15, 23, 42, 0.24),
    0 12px 28px -6px rgba(0, 113, 227, 0.16) !important;
}
/* Pure Neutral Crystal Liquid Glass for /courses (zero blue/purple gradients, crisp white frosted depth) */
html:not([data-theme="dark"]) :is(body.is-courses-page, body:has(#course-page)) [data-glass-host][data-glass-ready]:not(.btn-primary):not(.btn-whatsapp):not(.cd-free-demo-pill) {
  background-color: rgba(255, 255, 255, 0.76) !important;
  background-image: none !important;
  -webkit-backdrop-filter: blur(22px) saturate(140%) !important;
  backdrop-filter: blur(22px) saturate(140%) !important;
  box-shadow:
    inset 0 1px 0.5px rgba(255, 255, 255, 0.98),
    inset 0 -0.5px 0.5px rgba(15, 23, 42, 0.04),
    0 0 0 0.75px rgba(15, 23, 42, 0.08),
    0 12px 32px -12px rgba(15, 23, 42, 0.10),
    0 2px 8px -2px rgba(15, 23, 42, 0.04) !important;
}
html:not([data-theme="dark"]) :is(body.is-courses-page, body:has(#course-page)) [data-glass-host][data-glass-ready]:not(.btn-primary):not(.btn-whatsapp):not(.cd-free-demo-pill):hover {
  background-color: rgba(255, 255, 255, 0.90) !important;
  background-image: none !important;
  box-shadow:
    inset 0 1.5px 0.5px rgba(255, 255, 255, 1),
    0 0 0 0.75px rgba(15, 23, 42, 0.12),
    0 16px 36px -12px rgba(15, 23, 42, 0.12),
    0 4px 12px -2px rgba(15, 23, 42, 0.05) !important;
}
[data-theme="dark"] :is(body.is-home-page, body.is-learn-page, body.is-content-glass-page:not(.is-calculators-v4):not(.is-courses-page)) [data-glass-host][data-glass-ready]:not(.hero-btn-primary):not(#flagship-buy-course-btn):not(.btn-primary):not(.btn-whatsapp):not(.cl-top-enroll-cta):not(.learn-res-primary-btn):not(.res-download-btn):not(.learn-journey-card.active):not(.rp-stat-card.maturity) {
  background: rgba(18, 18, 20, 0.90) !important;
  background-image: none !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.07),
    inset 0 0 0 1px rgba(255, 255, 255, 0.09),
    0 12px 30px -12px rgba(0, 0, 0, 0.82) !important;
}
[data-theme="dark"] :is(body.is-home-page, body.is-learn-page, body.is-content-glass-page:not(.is-calculators-v4)) [data-glass-host][data-glass-ready]:not(.hero-btn-primary):not(#flagship-buy-course-btn):not(.btn-primary):not(.btn-whatsapp):not(.cl-top-enroll-cta):not(.learn-res-primary-btn):not(.res-download-btn):not(.learn-journey-card.active):not(.rp-stat-card.maturity):hover {
  background: rgba(26, 26, 28, 0.94) !important;
  background-image: none !important;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.12),
    inset 0 0 0 1px rgba(255, 255, 255, 0.16),
    0 16px 36px -12px rgba(0, 0, 0, 0.88) !important;
}
html:not([data-theme="dark"]) body.is-learn-page .learn-journey-card.active[data-glass-host][data-glass-ready] {
  box-shadow:
    inset 0 1.5px 1px rgba(255, 255, 255, 0.98),
    inset 0 0 0 1.5px #0071E3,
    0 14px 32px -10px rgba(0, 113, 227, 0.16),
    0 2px 6px rgba(0, 113, 227, 0.08) !important;
}
[data-glass-host]:focus-visible { outline: 2px solid #3291FF; outline-offset: 2px; }
[data-glass-host] > canvas[data-lg-v4-canvas] {
  position: absolute;
  pointer-events: none;
  z-index: -1;
  display: block;
}
`;
  document.head.appendChild(style);
}

function parseRadius(cs, w, h) {
  const raw = [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius]
    .map(v => parseFloat(v) || 0);
  const maxR = Math.min(w, h) / 2;
  const clamped = raw.map(v => Math.min(v, maxR));
  const isPill = clamped.every(v => v >= maxR - 1);
  if (isPill) return { corner: null, corners: null };
  const same = clamped.every(v => Math.abs(v - clamped[0]) < 0.5);
  return { corner: same ? clamped[0] : clamped[0], corners: same ? null : clamped };
}

function isDarkTheme() {
  return document.documentElement.getAttribute('data-theme') === 'dark';
}

function shouldEnableV4() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-transparency: reduce)').matches) return false;
  if (window.matchMedia && window.matchMedia('(prefers-contrast: more)').matches) return false;
  try {
    if (typeof window.__rpGl2Ok === 'boolean') {
      if (!window.__rpGl2Ok) return false;
    } else {
      window.__rpGl2Ok = Boolean(getGlassEngine());
      if (!window.__rpGl2Ok) return false;
    }
  } catch {
    window.__rpGl2Ok = false;
    return false;
  }
  return true;
}

/**
 * Attach a single Liquid Glass v4.0 WebGL2 view to a host element.
 */
function attachGlassView(engine, host, opts = {}) {
  const {
    material = 'clear',       // 'clear' | 'tinted'
    surface = 'hybrid',       // 'frosted' | 'hybrid' | 'clear' | 'liquid'
    darkSurface = null,
    tintAmount = 0.42,        // 0 (transparent) .. 1 (frostier)
    floating = false,
    swell = false,            // button swell + press GLOW
    pull = false,             // gel pull & stretch while held
    adaptive = false,
    squircle = true,
    backdropRoot = null,
    tintColor = null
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
  let baseSurface = [1, 1, 1];
  let color = [[1, 1, 1], [1, 1, 1]];
  let colorT = 1;
  let sampled = false;
  let darkGlass = isDarkTheme();
  let hovered = false;
  let pressed = false;
  let ready = false;
  let unpaintable = false;
  let unstretched = '';
  let unstretchedAt = '';

  const press = { x: 0, v: 0 };
  const growX = { x: 0, v: 0 };
  const growY = { x: 0, v: 0 };
  const scale = { x: 1, v: 0 };

  const page = {
    canvas: document.createElement('canvas'),
    ctx: null,
    key: '',
    at: 0,
    stale: true,
    fill: '',
    read: ''
  };

  let adapting = adaptive && clear ? createAdapting(surface === 'clear', darkGlass) : null;
  let adaptingDark = darkGlass;
  let readAt = 0;

  const maxScale = () => Math.max(1.01, Math.min(1.12, 1 + 12 / Math.max(w, h, 20)));

  const onEnter = () => {
    if (!swell) return;
    hovered = true;
    view.dirty = true;
    engine.wake();
  };
  const onLeave = () => {
    if (!swell) return;
    hovered = false;
    pressed = false;
    view.dirty = true;
    engine.wake();
  };
  const onDown = () => {
    if (!swell) return;
    pressed = true;
    view.dirty = true;
    engine.wake();
  };
  const onUp = () => {
    if (!swell) return;
    pressed = false;
    view.dirty = true;
    engine.wake();
  };

  if (swell) {
    host.addEventListener('pointerenter', onEnter);
    host.addEventListener('pointerleave', onLeave);
    host.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  }

  const readStyle = () => {
    if (!host.isConnected) return;
    const needsReadyToggle = !clear && !tintColor && host.hasAttribute('data-glass-ready');
    const prevTrans = needsReadyToggle ? host.style.transition : '';
    if (needsReadyToggle) {
      host.style.transition = 'none';
      host.removeAttribute('data-glass-ready');
    }
    const cs = getComputedStyle(host);
    w = host.offsetWidth;
    h = host.offsetHeight;
    const rad = parseRadius(cs, w, h);
    corner = rad.corner;
    corners = rad.corners;

    const surfCss = surfaceColorOf(host.parentElement);
    const sc = engine.resolveColor(surfCss);
    baseSurface = [sc[0], sc[1], sc[2]];

    const dark = isDarkTheme();
    if (dark !== darkGlass || (adaptive && clear && dark !== adaptingDark)) {
      darkGlass = dark;
      adaptingDark = dark;
      adapting = adaptive && clear ? createAdapting(surface === 'clear', dark) : null;
      page.stale = true;
    }

    if (!clear) {
      const rawBg = tintColor || cs.backgroundColor;
      const safeBg = typeof rawBg === 'string' && rawBg.trim() ? rawBg.trim() : '#0071E3';
      const bg = engine.resolveColor(safeBg);
      const next = bg[3] > 0.05 ? mixRgb(baseSurface, [bg[0], bg[1], bg[2]], bg[3]) : [0.0, 0.443, 0.89];
      const now = sampled ? mixRgb(color[0], color[1], colorT) : next;
      const changed = sampled && now.some((v, i) => Math.abs(v - next[i]) > 0.004);
      color = [now, next];
      colorT = changed ? 0 : 1;
      unpaintable = false;
      sampled = true;
    } else {
      unpaintable = false;
      sampled = true;
    }

    if (needsReadyToggle) {
      host.setAttribute('data-glass-ready', '');
      void getComputedStyle(host).backgroundColor;
      host.style.transition = prevTrans;
    }
  };

  let tintRgb = null;
  if (clear && typeof tintColor === 'string' && tintColor.trim()) {
    const tc = engine.resolveColor(tintColor.trim());
    tintRgb = { color: [tc[0], tc[1], tc[2]], alpha: tc[3] };
  }

  const view = {
    canvas,
    ctx,
    dirty: true,
    visible: typeof IntersectionObserver === 'undefined',
    button: swell,
    pull: pull && swell,
    grow: 1,
    step: (dt, still) => {
      const answering = adapting ? adapting.step(dt, still) : false;
      if (answering) view.dirty = true;

      if (still) {
        press.x = growX.x = growY.x = press.v = growX.v = growY.v = 0;
        scale.x = 1;
        scale.v = 0;
        view.grow = 1;
        colorT = 1;
        return false;
      }

      const down = pressed || (swell && view.held === true);
      const hov = hovered ? 1 : 0;
      const targetScale = !swell ? 1 : down ? Math.min(PRESS_SCALE, maxScale()) : hov ? Math.min(HOVER_SCALE, maxScale()) : 1;

      const a = stepSpring(press, down ? 1 : 0, SPRINGS.press, dt);
      const b = stepSpring(growX, hov, SPRINGS.hoverX, dt);
      const c = stepSpring(growY, hov, SPRINGS.hoverY, dt);
      const d = stepSpring(scale, targetScale, SPRINGS.press, dt);

      if (swell) {
        view.grow = clamp(scale.x, 0.9, 1.15);
      }

      if (colorT < 1) {
        colorT = Math.min(1, colorT + dt * 5);
        view.dirty = true;
      }

      const moving = a || b || c || d || answering || colorT < 1;
      if (moving) view.dirty = true;
      return moving;
    },
    lens: (refresh) => {
      if (!host.isConnected) return null;
      if (refresh || !sampled) readStyle();
      if (w < 2 || h < 2 || unpaintable) return null;

      const p = clamp(press.x, -0.1, 1.12);
      const s = Math.max(0.5, scale.x);
      const k = !swell ? 1 : lerp(1, Math.min(PRESS_SCALE, maxScale()), p) / s;
      const grow = !swell ? 0 : (h * HOVER_GROW) / s;
      const hy = (h / 2) * k + grow * growY.x;
      const hx = (w / 2) * k + grow * growX.x;

      const px = view.pulled?.sx ?? 1;
      const py = view.pulled?.sy ?? 1;

      const chosenSurface = darkGlass && darkSurface ? darkSurface : surface;
      const isFace = chosenSurface !== 'liquid';
      const face = isFace ? buildFace(chosenSurface, w, h, darkGlass, floating, tintAmount) : undefined;
      if (face) {
        face.squircle = squircle;
        if (tintRgb && !darkGlass) face.tint = tintRgb;
        if (adapting) adapting.apply(face);
      }

      const faceRoom = face ? Math.ceil(2.4 * Math.max(FROSTED.frost, face.frost ?? 0, face.shadow.sigma)) + 4 : 0;
      const padX = Math.max(12, faceRoom);
      const padTop = Math.max(12, faceRoom);
      const padBottom = Math.max(16, faceRoom + (face ? Math.ceil(face.shadow.y) : 14));

      const origin = `${padX + w / 2}px ${padTop + h / 2}px`;
      const undo = px === 1 && py === 1 ? '' : `${(1 / px).toFixed(6)} ${(1 / py).toFixed(6)}`;
      if (undo !== unstretched || (undo && origin !== unstretchedAt)) {
        canvas.style.transformOrigin = unstretchedAt = origin;
        canvas.style.scale = unstretched = undo;
      }

      const rect = host.getBoundingClientRect();
      const sh = Math.max(1, h);
      const unit = sh / DESIGN_HEIGHT;
      const radius = corner === null ? 999 : corner * (hy / Math.max(h / 2, 1));
      const each = corners ? corners.map(r => r * (hy / Math.max(h / 2, 1))) : undefined;
      const bevel = lerp(DESIGN_HEIGHT * 0.40, 58, clamp(press.x));

      const rootEl = backdropRoot || document.body;

      return {
        left: -padX - host.clientLeft,
        top: -padTop - host.clientTop,
        width: w + 2 * padX,
        height: h + padTop + padBottom,
        unit,
        cx: padX + w / 2,
        cy: padTop + h / 2,
        hx: hx * px,
        hy: hy * py,
        radius,
        corners: each,
        bodyX: 0,
        bevel: corner === null ? bevel : Math.min(bevel, (radius / Math.max(unit, 0.01)) * 1.15),
        band: corner === null ? undefined : bevel * 0.35,
        face,
        shadow: face ? 0 : 0.14 * lerp(0.6, 1, clamp(press.x)),
        shadowSoftness: 32,
        shadowOffset: 18,
        strength: 1,
        color: mixRgb(color[0], color[1], colorT),
        surface: baseSurface,
        edgeClear: 0.22,
        ...(darkGlass ? { rim: 0, fresnel: 0, bezelShine: 0, borderAlpha: 0 } : {}),
        cursorLight: false,
        pointerLight: false,
        reflection: !clear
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
              drawAround(around, rootEl, box, reach, {
                skip: (el) => el === host || el.hasAttribute('data-glass-skip') || el.hasAttribute('data-lg-v4-canvas'),
                onStale: () => {
                  view.dirty = true;
                  engine.wake();
                }
              });
            }
          },
        refraction: !clear
          ? undefined
          : {
            paint: (back) => {
              back.translate(padX, padTop);
              const fill = rgbCss(baseSurface);
              const recoloured = fill !== page.fill;
              page.fill = fill;
              back.fillStyle = fill;
              back.fillRect(-padX, -padTop, w + 2 * padX, h + padTop + padBottom);

              const r = host.getBoundingClientRect();
              const lx = r.left + (r.width - w) / 2;
              const ly = r.top + (r.height - h) / 2;
              const target = back.canvas;
              const key = `${target.width}:${target.height}:${Math.round(lx)}:${Math.round(ly)}:${Math.round(window.scrollX)}:${Math.round(window.scrollY)}:${darkGlass ? 1 : 0}`;
              const now = performance.now();

              if (!page.ctx) page.ctx = page.canvas.getContext('2d');
              const shouldRedraw = page.stale || recoloured || (key !== page.key && now - page.at > 150);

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
                drawDom(pc2, rootEl, {
                  origin: { left: lx, top: ly },
                  region,
                  pinnedIn: region,
                  skip: (el) => el === host || el.hasAttribute('data-glass-skip') || el.hasAttribute('data-lg-v4-canvas') || (host.contains(el) && el !== host),
                  onStale: () => {
                    page.stale = true;
                    view.dirty = true;
                    engine.wake();
                  },
                  found: { pinned: [], touched: false, loose: false, text: false, within: { left: lx, top: ly, right: lx + w, bottom: ly + h } }
                });

                if (adapting && now - readAt > 300) {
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
            refract: lerp(42, 36, clamp(press.x)),
            magnify: 0,
            dispersion: 0.16,
            blurCenter: 0.35,
            blurEdge: 2.0,
            frost: face ? 0 : 0.45,
            blur: face ? (face.frost ?? FROSTED.frost) : 6,
            radial: !swell ? 0.065 : undefined
          },
        screenX: rect.left + rect.width / 2,
        screenY: rect.top + rect.height / 2,
        scale: rect.width / Math.max(w * px, 1e-3)
      };
    },
    drawn: () => {
      if (ready) return;
      ready = true;
      host.setAttribute('data-glass-ready', '');
    },
    lost: () => {
      ready = false;
      host.removeAttribute('data-glass-ready');
      view.grow = 1;
    }
  };

  engine.add(view);

  return {
    view,
    host,
    invalidate() {
      page.stale = true;
      view.dirty = true;
      view.repaint = true;
      engine.wake();
    },
    destroy() {
      engine.remove(view);
      if (swell) {
        host.removeEventListener('pointerenter', onEnter);
        host.removeEventListener('pointerleave', onLeave);
        host.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
      }
      host.removeAttribute('data-glass-ready');
      host.removeAttribute('data-glass-host');
      host.style.removeProperty('scale');
      try { canvas.remove(); } catch { }
    }
  };
}

let _homeV4State = null;

export function mountLiquidGlassV4Specs(specs) {
  if (!shouldEnableV4()) {
    return { success: false, mode: 'css-fallback', count: 0, state: null };
  }

  injectGlassV4Styles();
  const engine = getGlassEngine();
  if (!engine) {
    return { success: false, mode: 'css-fallback', count: 0, state: null };
  }

  const backdropRoot = document.getElementById('app') || document.body;
  const entries = [];
  const io = new IntersectionObserver(
    (obs) => {
      let wake = false;
      for (const item of obs) {
        const entry = entries.find(e => e.host === item.target);
        if (!entry) continue;
        entry.view.visible = item.isIntersecting;
        if (item.isIntersecting) {
          entry.view.dirty = true;
          wake = true;
        }
      }
      if (wake) engine.wake();
    },
    { rootMargin: '80px 0px' }
  );

  const ro = new ResizeObserver((obs) => {
    for (const item of obs) {
      const entry = entries.find(e => e.host === item.target);
      if (entry) entry.invalidate();
    }
  });

  const attachMatching = () => {
    for (const spec of specs) {
      let nodes;
      try {
        nodes = document.querySelectorAll(spec.sel);
      } catch {
        continue;
      }
      nodes.forEach((host) => {
        // Never nest WebGL2 glass canvases inside OR around an existing glass host (keeps 60fps & crisp optics)
        if (host.hasAttribute('data-glass-host') || host.closest('[data-glass-host]') || host.querySelector('[data-glass-host]')) return;
        if (host.offsetWidth < 24 || host.offsetHeight < 18) return;
        const entry = attachGlassView(engine, host, { ...spec.opts, backdropRoot });
        if (!entry) return;
        entries.push(entry);
        io.observe(host);
        ro.observe(host);
      });
    }
  };

  const attachSliders = () => {
    const isCalcV4 = document.body.classList.contains('is-calculators-v4');
    const sliders = document.querySelectorAll('input[type="range"].rp-range-slider, input[type="range"].rp-slider');
    const reducedM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    sliders.forEach((input) => {
      if (isCalcV4 && input.closest('#calculator-display-section')) return;
      if (input._rpLgSlider) {
        input._rpLgSlider.sync();
        return;
      }
      const parent = input.parentElement;
      if (!parent) return;
      if (getComputedStyle(parent).position === 'static') {
        parent.style.position = 'relative';
      }

      const thumb = document.createElement('span');
      thumb.className = 'rp-lg-thumb';
      thumb.setAttribute('aria-hidden', 'true');
      parent.appendChild(thumb);
      input.setAttribute('data-lg-slider', '1');

      const THUMB_W = 32;
      let lastX = null;
      let stretchTimer = 0;
      let isSyncing = false;

      const sync = () => {
        if (isSyncing || !input.isConnected || !thumb.isConnected) return;
        isSyncing = true;
        try {
          const min = parseFloat(input.min);
          const max = parseFloat(input.max);
          const val = parseFloat(input.value);
          const pct = Number.isFinite(min) && Number.isFinite(max) && max > min && Number.isFinite(val)
            ? Math.max(0, Math.min(1, (val - min) / (max - min)))
            : 0;
          const nextPct = `${(pct * 100).toFixed(2)}%`;
          if (input.style.getPropertyValue('--slider-fill-pct') !== nextPct) {
            input.style.setProperty('--slider-fill-pct', nextPct);
          }
          const w = input.offsetWidth;
          if (w < 10) {
            if (thumb.style.opacity !== '0') thumb.style.opacity = '0';
            return;
          }
          if (thumb.style.opacity !== '') thumb.style.opacity = '';
          const trackCenterX = THUMB_W / 2 + pct * Math.max(0, w - THUMB_W);
          const nextFill = `${((trackCenterX / w) * 100).toFixed(2)}%`;
          if (input.style.getPropertyValue('--lg-track-fill') !== nextFill) {
            input.style.setProperty('--lg-track-fill', nextFill);
          }
          const cx = `${(input.offsetLeft + trackCenterX).toFixed(1)}px`;
          const cy = `${(input.offsetTop + input.offsetHeight / 2).toFixed(1)}px`;
          if (thumb.style.left !== cx) thumb.style.left = cx;
          if (thumb.style.top !== cy) thumb.style.top = cy;
          const tip = parent.querySelector('.rp-slider-glass-tooltip');
          if (tip) {
            tip.style.left = cx;
          }
        } finally {
          isSyncing = false;
        }
      };

      const onDown = (e) => {
        thumb.classList.add('is-pressed');
        lastX = typeof e.clientX === 'number' ? e.clientX : null;
        sync();
      };
      const onMove = (e) => {
        if (!thumb.classList.contains('is-pressed') || reducedM) return;
        if (typeof e.clientX === 'number' && lastX !== null) {
          const dx = e.clientX - lastX;
          lastX = e.clientX;
          const sx = Math.max(1, Math.min(1.20, 1 + Math.abs(dx) * 0.015));
          thumb.style.setProperty('--lg-sx', sx.toFixed(3));
          if (stretchTimer) clearTimeout(stretchTimer);
          stretchTimer = setTimeout(() => thumb.style.setProperty('--lg-sx', '1'), 110);
        }
        sync();
      };
      const onUp = () => {
        thumb.classList.remove('is-pressed');
        thumb.style.setProperty('--lg-sx', '1');
        lastX = null;
        sync();
      };
      const onEnter = () => thumb.classList.add('is-hovered');
      const onLeave = () => thumb.classList.remove('is-hovered');

      input.addEventListener('input', sync);
      input.addEventListener('change', sync);
      input.addEventListener('pointerdown', onDown);
      input.addEventListener('pointerenter', onEnter);
      input.addEventListener('pointerleave', onLeave);
      window.addEventListener('pointermove', onMove, { passive: true });
      window.addEventListener('pointerup', onUp, { passive: true });
      window.addEventListener('pointercancel', onUp, { passive: true });

      const styleObs = new MutationObserver(() => sync());
      styleObs.observe(input, { attributes: true, attributeFilter: ['style', 'value'] });

      const resizeObs = new ResizeObserver(() => sync());
      resizeObs.observe(input);

      sync();

      input._rpLgSlider = {
        sync,
        destroy() {
          try { input.removeEventListener('input', sync); } catch { }
          try { input.removeEventListener('change', sync); } catch { }
          try { input.removeEventListener('pointerdown', onDown); } catch { }
          try { input.removeEventListener('pointerenter', onEnter); } catch { }
          try { input.removeEventListener('pointerleave', onLeave); } catch { }
          try { window.removeEventListener('pointermove', onMove); } catch { }
          try { window.removeEventListener('pointerup', onUp); } catch { }
          try { window.removeEventListener('pointercancel', onUp); } catch { }
          try { styleObs.disconnect(); } catch { }
          try { resizeObs.disconnect(); } catch { }
          if (stretchTimer) clearTimeout(stretchTimer);
          input.removeAttribute('data-lg-slider');
          try { thumb.remove(); } catch { }
          delete input._rpLgSlider;
        }
      };
      sliderCleanups.push(input._rpLgSlider);
    });
  };

  const sliderCleanups = [];
  const lensCleanups = [];
  const counterCleanups = [];
  const pullCleanups = [];

  // ── Travelling Liquid Glass Lens for Tabs & Segmented Controls ──────────
  // Matches liquidglass.onemorethink.dev GlassTabs / GlassLens v4.0:
  // Spring-physics gliding lens that lifts into clear refractive glass while
  // travelling, supports pointer drag-to-select & ArrowLeft/ArrowRight keys,
  // and settles into a luminous frosted crystal pill over the active option.
  const LENS_GROUP_SEL = [
    '.rp-calc-tabs-wrapper',
    '.rp-unit-switch',
    '.rp-freq-switch',
    '.rp-marital-switch',
    '.rp-cagr-mode-switch',
    '.rp-loan-tabs-list',
    '.rp-fdrd-subtabs',
    '.rp-retire-subtabs',
    '.rp-share-subtabs',
    '.rp-directory-filter-bar'
  ].join(', ');

  const LENS_ITEM_SEL = [
    '.rp-calc-tab-btn',
    '.rp-unit-btn',
    '.rp-freq-btn',
    '.rp-marital-btn',
    '.rp-cagr-mode-btn',
    '.rp-loan-tab-btn',
    '.rp-fdrd-tab-btn',
    '.rp-retire-tab-btn',
    '.rp-subtab-btn',
    '.rp-dir-filter-btn'
  ].join(', ');

  const attachTabLenses = () => {
    const reducedM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isCalcV4 = document.body?.classList.contains('is-calculators-v4');
    document.querySelectorAll(LENS_GROUP_SEL).forEach((group) => {
      // On /calculators, calculators-liquid-glass-v4.js owns #calc-tabs-scroll lens physics
      // exclusively so two competing rAF spring loops never fight over the same DOM node.
      if (isCalcV4 && group.id === 'calc-tabs-scroll') {
        group.setAttribute('data-lg-lens-group', '1');
        if (!group.querySelector(':scope > .rp-lg-lens')) {
          const lens = document.createElement('span');
          lens.className = 'rp-lg-lens';
          lens.setAttribute('aria-hidden', 'true');
          group.insertBefore(lens, group.firstChild);
        }
        return;
      }
      if (group._rpLgLens) {
        group._rpLgLens.sync(true);
        return;
      }
      const items = () => Array.from(group.querySelectorAll(':scope > button, :scope > [role="tab"], :scope > [role="radio"]'))
        .filter(el => el.matches(LENS_ITEM_SEL) && el.offsetWidth > 0 && el.offsetHeight > 0);

      if (!items().length && !group.querySelector(LENS_ITEM_SEL)) return;

      group.setAttribute('data-lg-lens-group', '1');
      const lens = document.createElement('span');
      lens.className = 'rp-lg-lens';
      lens.setAttribute('aria-hidden', 'true');
      group.insertBefore(lens, group.firstChild);

      const springX = { x: 0, v: 0 };
      const springY = { x: 0, v: 0 };
      const springW = { x: 0, v: 0 };
      const springH = { x: 0, v: 0 };
      let target = { x: 0, y: 0, w: 0, h: 0 };
      let ready = false;
      let rafId = 0;
      let lastT = 0;
      let dragging = false;
      let dragStartX = 0;
      let dragMoved = false;
      let activeDragBtn = null;

      const apply = (x, y, w, h, stretchX = 1) => {
        lens.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scaleX(${stretchX.toFixed(3)})`;
        lens.style.width = `${Math.max(0, w).toFixed(1)}px`;
        lens.style.height = `${Math.max(0, h).toFixed(1)}px`;
      };

      const stopAnim = () => {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        group.removeAttribute('data-lens-moving');
        lens.removeAttribute('data-moving');
      };

      const tick = (now) => {
        const dt = Math.min(0.032, Math.max(0.001, (now - (lastT || now)) / 1000));
        lastT = now;
        const stiffness = 360;
        const damping = 30;
        const step = (s, tgt) => {
          const acc = stiffness * (tgt - s.x) - damping * s.v;
          s.v += acc * dt;
          s.x += s.v * dt;
          return Math.abs(tgt - s.x) < 0.25 && Math.abs(s.v) < 2;
        };
        const dx = step(springX, target.x);
        const dy = step(springY, target.y);
        const dw = step(springW, target.w);
        const dh = step(springH, target.h);
        const speed = Math.abs(springX.v);
        const stretch = clamp(1 + speed / 2800, 1, 1.12);
        apply(springX.x, springY.x, springW.x, springH.x, stretch);

        if (dx && dy && dw && dh) {
          springX.x = target.x; springX.v = 0;
          springY.x = target.y; springY.v = 0;
          springW.x = target.w; springW.v = 0;
          springH.x = target.h; springH.v = 0;
          apply(target.x, target.y, target.w, target.h, 1);
          stopAnim();
          return;
        }
        rafId = requestAnimationFrame(tick);
      };

      const moveTo = (btn, instant = false) => {
        if (!btn || btn.offsetWidth === 0 || btn.offsetHeight === 0) {
          lens.style.opacity = '0';
          return;
        }
        target = {
          x: btn.offsetLeft,
          y: btn.offsetTop,
          w: btn.offsetWidth,
          h: btn.offsetHeight
        };
        lens.style.opacity = '1';
        if (!ready || instant || reducedM) {
          ready = true;
          springX.x = target.x; springX.v = 0;
          springY.x = target.y; springY.v = 0;
          springW.x = target.w; springW.v = 0;
          springH.x = target.h; springH.v = 0;
          apply(target.x, target.y, target.w, target.h, 1);
          stopAnim();
          return;
        }
        group.setAttribute('data-lens-moving', '1');
        lens.setAttribute('data-moving', '1');
        lastT = performance.now();
        if (!rafId) rafId = requestAnimationFrame(tick);
      };

      const sync = (instant = false) => {
        if (!group.isConnected) return;
        const active = group.querySelector('.active') || items()[0];
        if (!active || active.offsetWidth === 0) {
          lens.style.opacity = '0';
          return;
        }
        moveTo(active, instant);
      };

      const onClick = (e) => {
        const btn = e.target.closest(LENS_ITEM_SEL);
        if (btn && btn.parentElement === group) {
          requestAnimationFrame(() => moveTo(btn, false));
        }
      };

      const onKeyDown = (e) => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
        const list = items();
        if (list.length < 2) return;
        const curIdx = list.indexOf(document.activeElement);
        if (curIdx === -1) return;
        let nextIdx = curIdx;
        if (e.key === 'ArrowRight') nextIdx = (curIdx + 1) % list.length;
        else if (e.key === 'ArrowLeft') nextIdx = (curIdx - 1 + list.length) % list.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = list.length - 1;
        if (nextIdx !== curIdx) {
          e.preventDefault();
          list[nextIdx].focus();
          list[nextIdx].click();
        }
      };

      // Interactive pointer drag along the lens (like GlassLens v4.0)
      const isScrollable = () => group.scrollWidth > group.clientWidth + 4;
      const onPointerDown = (e) => {
        if (reducedM || e.button !== 0 || isScrollable()) return;
        const btn = e.target.closest(LENS_ITEM_SEL);
        if (!btn || btn.parentElement !== group) return;
        dragging = true;
        dragMoved = false;
        dragStartX = e.clientX;
        activeDragBtn = btn;
        group.setAttribute('data-lens-moving', '1');
        lens.setAttribute('data-moving', '1');
      };
      const onPointerMove = (e) => {
        if (!dragging) return;
        const dx = e.clientX - dragStartX;
        if (!dragMoved && Math.abs(dx) < 8) return;
        dragMoved = true;
        const gr = group.getBoundingClientRect();
        const relX = e.clientX - gr.left + group.scrollLeft;
        const list = items();
        let closest = list[0];
        let best = Infinity;
        for (const it of list) {
          const mid = it.offsetLeft + it.offsetWidth / 2;
          const dist = Math.abs(relX - mid);
          if (dist < best) { best = dist; closest = it; }
        }
        if (closest) {
          activeDragBtn = closest;
          moveTo(closest, false);
        }
      };
      const onPointerUp = () => {
        if (!dragging) return;
        const wasMoved = dragMoved;
        const btnToActivate = activeDragBtn;
        dragging = false;
        dragMoved = false;
        activeDragBtn = null;
        if (wasMoved && btnToActivate && !btnToActivate.classList.contains('active')) {
          btnToActivate.click();
        } else {
          sync(false);
        }
      };

      const mo = new MutationObserver(() => {
        requestAnimationFrame(() => sync(false));
      });
      mo.observe(group, { attributes: true, attributeFilter: ['class', 'aria-selected', 'aria-pressed'], subtree: true });

      const roLens = new ResizeObserver(() => {
        requestAnimationFrame(() => sync(true));
      });
      roLens.observe(group);

      group.addEventListener('click', onClick);
      group.addEventListener('keydown', onKeyDown);
      group.addEventListener('pointerdown', onPointerDown, { passive: true });
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      window.addEventListener('pointerup', onPointerUp, { passive: true });
      window.addEventListener('pointercancel', onPointerUp, { passive: true });

      requestAnimationFrame(() => sync(true));

      const api = {
        sync,
        destroy() {
          stopAnim();
          try { mo.disconnect(); } catch { }
          try { roLens.disconnect(); } catch { }
          try { group.removeEventListener('click', onClick); } catch { }
          try { group.removeEventListener('keydown', onKeyDown); } catch { }
          try { group.removeEventListener('pointerdown', onPointerDown); } catch { }
          try { window.removeEventListener('pointermove', onPointerMove); } catch { }
          try { window.removeEventListener('pointerup', onPointerUp); } catch { }
          try { window.removeEventListener('pointercancel', onPointerUp); } catch { }
          group.removeAttribute('data-lg-lens-group');
          group.removeAttribute('data-lens-moving');
          try { lens.remove(); } catch { }
          delete group._rpLgLens;
        }
      };
      group._rpLgLens = api;
      lensCleanups.push(api);
    });
  };

  // ── Subtle GlassCounter Pop-in on Live Result Values ────────────────────
  // Disabled on /calculators (is-calculators-v4) because forced `void el.offsetWidth`
  // reflows on every slider drag tick cause severe jank.
  const attachResultCounters = () => {
    if (document.body?.classList.contains('is-calculators-v4')) return;
    const reducedM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedM) return;
    const section = document.getElementById('calculator-display-section');
    if (!section || section._rpLgCounterObs) return;
    const mo = new MutationObserver((mutations) => {
      const seen = new Set();
      for (const m of mutations) {
        const el = (m.target.nodeType === 1 ? m.target : m.target.parentElement)?.closest?.('.rp-stat-value');
        if (!el || el.classList.contains('maturity-large') || seen.has(el)) continue;
        seen.add(el);
        el.classList.remove('rp-counter-tick');
        void el.offsetWidth;
        el.classList.add('rp-counter-tick');
      }
    });
    mo.observe(section, { characterData: true, childList: true, subtree: true });
    section._rpLgCounterObs = mo;
    counterCleanups.push({
      destroy() {
        try { mo.disconnect(); } catch { }
        delete section._rpLgCounterObs;
      }
    });
  };

  // ── Subtle GlassButton Gel Micro-Pull on Key Calculator Actions ─────────
  const attachGlassButtonPull = () => {
    const reducedM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePtr = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (reducedM || !finePtr) return;

    let activeBtn = null;
    let startX = 0;
    let startY = 0;

    const onDown = (e) => {
      const btn = e.target?.closest?.('.rp-calc-card .calc-arrow-btn, .rp-dir-filter-btn, .rp-calc-scroll-btn');
      if (!btn || e.button !== 0) return;
      activeBtn = btn;
      startX = e.clientX;
      startY = e.clientY;
      btn.setAttribute('data-lg-pulled', '1');
    };
    const onMove = (e) => {
      if (!activeBtn) return;
      const dx = clamp((e.clientX - startX) * 0.16, -6, 6);
      const dy = clamp((e.clientY - startY) * 0.16, -5, 5);
      activeBtn.style.setProperty('--lg-pull-x', `${dx.toFixed(1)}px`);
      activeBtn.style.setProperty('--lg-pull-y', `${dy.toFixed(1)}px`);
    };
    const onUp = () => {
      if (!activeBtn) return;
      const btn = activeBtn;
      activeBtn = null;
      btn.style.removeProperty('--lg-pull-x');
      btn.style.removeProperty('--lg-pull-y');
      btn.removeAttribute('data-lg-pulled');
    };

    document.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onUp, { passive: true });

    pullCleanups.push({
      destroy() {
        document.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
      }
    });
  };

  attachMatching();
  attachSliders();
  attachTabLenses();
  attachResultCounters();
  attachGlassButtonPull();

  // Watch for late-mounted floating UI (#rp-learning-dock, #rp-mobile-toc-fab,
  // floating bars, dynamic tabs/accordions, Firebase-loaded cards)
  let domTimer = 0;
  const domObserver = new MutationObserver((mutations) => {
    let meaningful = false;
    for (const m of mutations) {
      for (const n of m.addedNodes) {
        if (n.nodeType !== 1) continue;
        if (n.hasAttribute && (n.hasAttribute('data-lg-v4-canvas') || n.classList?.contains('rp-lg-thumb'))) continue;
        meaningful = true;
        break;
      }
      if (meaningful) break;
    }
    if (!meaningful) return;
    if (domTimer) clearTimeout(domTimer);
    domTimer = setTimeout(() => {
      domTimer = 0;
      attachMatching();
      attachSliders();
      attachTabLenses();
      attachResultCounters();
      engine.wake();
    }, 120);
  });
  domObserver.observe(document.body, { childList: true, subtree: true });

  // Also re-scan & refresh when user switches calculator / academy sub-tabs so
  // previously hidden panes (display:none -> visible) immediately get WebGL2 glass
  let tabTimer = 0;
  const onTabClick = (e) => {
    const t = e.target;
    if (!t || !t.closest) return;
    if (!t.closest('.rp-calc-tab-btn, .rp-loan-tab-btn, .rp-fdrd-tab-btn, .rp-retire-tab-btn, .rp-subtab-btn, .rp-cagr-mode-btn, .rp-dir-filter-btn, .rp-unit-btn, .rp-freq-btn, .rp-marital-btn, .rp-vtype-btn, .rp-deductions-toggle, .rp-preset-btn, .rp-tax-preset-btn, .rp-goal-preset-btn, .rp-cagr-quick-btn, .rp-kitta-btn')) return;
    if (tabTimer) clearTimeout(tabTimer);
    tabTimer = setTimeout(() => {
      tabTimer = 0;
      attachMatching();
      attachSliders();
      attachTabLenses();
      for (const entry of entries) {
        if (entry.host.isConnected && entry.host.offsetWidth > 0) {
          entry.view.visible = true;
          entry.invalidate();
        }
      }
      engine.wake();
    }, 90);
  };
  document.addEventListener('click', onTabClick, { passive: true });

  // Smooth pointer-reactive specular lens sheen across hovered glass hosts
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const onPointerMove = (e) => {
    if (reducedMotion || !finePointer) return;
    const host = e.target && e.target.closest ? e.target.closest('[data-glass-host][data-glass-ready]') : null;
    if (!host) return;
    const r = host.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return;
    host.style.setProperty('--lg-mx', `${Math.round(e.clientX - r.left)}px`);
    host.style.setProperty('--lg-my', `${Math.round(e.clientY - r.top)}px`);
  };
  // Pointer-following white specular highlight disabled

  let scrollTimer = 0;
  const onScroll = () => {
    if (scrollTimer) clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => {
      scrollTimer = 0;
      for (const entry of entries) {
        if (entry.view.visible) {
          entry.view.repaint = true;
        }
      }
      engine.wake();
    }, 160);
  };
  window.addEventListener('scroll', onScroll, { passive: true });

  const refreshAll = () => {
    setTimeout(() => {
      for (const entry of entries) entry.invalidate();
    }, 30);
  };
  window.addEventListener('rp-theme-changed', refreshAll);

  const themeObserver = new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.type === 'attributes' && m.attributeName === 'data-theme') {
        refreshAll();
        break;
      }
    }
  });
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  engine.wake();

  const state = { entries, sliderCleanups, lensCleanups, counterCleanups, pullCleanups, io, ro, onScroll, refreshAll, themeObserver, domObserver, onTabClick, onPointerMove, getTabTimer: () => tabTimer, getDomTimer: () => domTimer, engine };
  return { success: true, mode: 'webgl2-v4', count: entries.length, state };
}

export function unmountLiquidGlassV4State(state) {
  if (!state) return;
  const { entries, sliderCleanups, lensCleanups, counterCleanups, pullCleanups, io, ro, onScroll, refreshAll, themeObserver, domObserver, onTabClick, onPointerMove, getTabTimer, getDomTimer } = state;
  try { io.disconnect(); } catch { }
  try { ro.disconnect(); } catch { }
  try { if (scrollTimer) clearTimeout(scrollTimer); window.removeEventListener('scroll', onScroll); } catch { }
  try { window.removeEventListener('rp-theme-changed', refreshAll); } catch { }
  try { themeObserver.disconnect(); } catch { }
  try { domObserver && domObserver.disconnect(); } catch { }
  try { onTabClick && document.removeEventListener('click', onTabClick); } catch { }
  try { onPointerMove && document.removeEventListener('pointermove', onPointerMove); } catch { }
  try { const tt = getTabTimer && getTabTimer(); if (tt) clearTimeout(tt); } catch { }
  try { const t = getDomTimer && getDomTimer(); if (t) clearTimeout(t); } catch { }
  if (sliderCleanups) {
    for (const sc of sliderCleanups) {
      try { sc.destroy(); } catch { }
    }
  }
  if (lensCleanups) {
    for (const lc of lensCleanups) {
      try { lc.destroy(); } catch { }
    }
  }
  if (counterCleanups) {
    for (const cc of counterCleanups) {
      try { cc.destroy(); } catch { }
    }
  }
  if (pullCleanups) {
    for (const pc of pullCleanups) {
      try { pc.destroy(); } catch { }
    }
  }
  for (const entry of entries) {
    try { entry.destroy(); } catch { }
  }
}

/**
 * Initialize Liquid Glass v4.0 (liquidglass.onemorethink.dev) across the entire
 * RisePaisa homepage using 1 single centralized WebGL2 context.
 */
export function initHomeLiquidGlassV4() {
  destroyHomeLiquidGlassV4();
  // Keep light-mode homepage crisp, minimal, and pure #FFFFFF without tinted WebGL2 refraction layers.
  if (!isDarkTheme()) {
    return { success: true, mode: 'clean-white-light', count: 0 };
  }
  const isCompact = window.matchMedia && window.matchMedia('(max-width: 767px)').matches;
  const LIGHT_TINT = null;
  const LIGHT_PILL_TINT = null;

  const specs = [
    { sel: '#hero-section .hero-eyebrow', opts: { material: 'clear', surface: 'hybrid', tintAmount: 0.45, tintColor: LIGHT_PILL_TINT, floating: false, swell: false, squircle: true } },
    { sel: '#hero-section .hero-btn-primary', opts: { material: 'tinted', surface: 'liquid', swell: true, pull: true, squircle: true, tintColor: '#0071E3' } },
    { sel: '#hero-section .hero-btn-secondary', opts: { material: 'clear', surface: 'hybrid', tintAmount: 0.45, tintColor: LIGHT_PILL_TINT, swell: true, pull: true, squircle: true } },
    { sel: '#hero-section .hero-pillars-dock', opts: { material: 'clear', surface: 'frosted', tintAmount: 0.42, tintColor: LIGHT_PILL_TINT, floating: true, swell: false, squircle: true } },
    { sel: '#featured-course .flagship-eyebrow', opts: { material: 'clear', surface: 'hybrid', tintAmount: 0.45, tintColor: LIGHT_PILL_TINT, swell: false } },
    { sel: '#flagship-nepse-showcase', opts: { material: 'clear', surface: 'frosted', tintAmount: 0.42, tintColor: LIGHT_TINT, floating: true, swell: false, squircle: true } },
    { sel: '#flagship-buy-course-btn', opts: { material: 'tinted', surface: 'liquid', swell: true, pull: true, tintColor: '#1DB956' } },
    { sel: '#flagship-explore-course-btn', opts: { material: 'clear', surface: 'hybrid', tintAmount: 0.45, tintColor: LIGHT_PILL_TINT, swell: true, pull: true } },
    { sel: '#calculators-spotlight .section-eyebrow', opts: { material: 'clear', surface: 'hybrid', tintAmount: 0.45, tintColor: LIGHT_PILL_TINT, swell: false } },
    { sel: '#calculators-spotlight .calc-spotlight-card', opts: { material: 'clear', surface: isCompact ? 'frosted' : 'hybrid', tintAmount: 0.42, tintColor: LIGHT_TINT, floating: false, swell: false, squircle: true } },
    { sel: '#calculators-spotlight .calc-spotlight-bottom-action .btn', opts: { material: 'clear', surface: 'hybrid', tintAmount: 0.45, tintColor: LIGHT_PILL_TINT, swell: true, pull: true } },
    { sel: '#learn-explore .section-eyebrow', opts: { material: 'clear', surface: 'hybrid', tintAmount: 0.45, tintColor: LIGHT_PILL_TINT, swell: false } },
    { sel: '#learn-explore .learn-explore-card', opts: { material: 'clear', surface: isCompact ? 'frosted' : 'hybrid', tintAmount: 0.42, tintColor: LIGHT_TINT, floating: false, swell: false, squircle: true } },
    { sel: '#about-teaser-section .about-eyebrow', opts: { material: 'clear', surface: 'hybrid', tintAmount: 0.45, tintColor: LIGHT_PILL_TINT, swell: false } },
    { sel: '#about-teaser-section .about-teaser', opts: { material: 'clear', surface: 'frosted', tintAmount: 0.42, tintColor: LIGHT_TINT, floating: true, swell: false, squircle: true } },
    { sel: '#about-teaser-section .about-teaser-actions .btn', opts: { material: 'clear', surface: 'hybrid', tintAmount: 0.45, tintColor: LIGHT_PILL_TINT, swell: true, pull: true } },
    { sel: '.footer-bottom .nepali-tag', opts: { material: 'clear', surface: 'hybrid', tintAmount: 0.45, tintColor: LIGHT_PILL_TINT, swell: false } },
    { sel: '.whatsapp-float, .advisor-capsule-float', opts: { material: 'clear', surface: 'frosted', tintAmount: 0.42, tintColor: LIGHT_PILL_TINT, floating: true, swell: true, pull: true, squircle: true } }
  ];

  const res = mountLiquidGlassV4Specs(specs);
  _homeV4State = res.state;
  return { success: res.success, mode: res.mode, count: res.count };
}

export function destroyHomeLiquidGlassV4() {
  if (!_homeV4State) return;
  const s = _homeV4State;
  _homeV4State = null;
  unmountLiquidGlassV4State(s);
}

export function getHomeLiquidGlassV4Count() {
  return _homeV4State ? _homeV4State.entries.length : 0;
}

// ── Learn Academy Page (/learn) Liquid Glass v4.0 Coordinator ──
let _learnV4State = null;

export function initLearnLiquidGlassV4() {
  destroyLearnLiquidGlassV4();
  // Keep light-mode /learn crisp, minimal, and pure #FFFFFF without tinted WebGL2 refraction layers.
  if (!isDarkTheme()) {
    return { success: true, mode: 'clean-white-light', count: 0 };
  }
  const isCompact = window.matchMedia && window.matchMedia('(max-width: 767px)').matches;
  const LIGHT_TINT = null;
  const LIGHT_PILL_TINT = null;

  const specs = [
    // Hero
    { sel: '#learn-hero .learn-pill-badge', opts: { material: 'clear', surface: 'hybrid', tintAmount: 0.45, tintColor: LIGHT_PILL_TINT, swell: false, squircle: true } },
    { sel: '#learn-hero .learn-search-box', opts: { material: 'clear', surface: 'frosted', tintAmount: 0.42, tintColor: LIGHT_PILL_TINT, floating: true, swell: false, squircle: true } },

    // Tab 1: Browse Topics
    { sel: '#tab-browse .learn-side-nav', opts: { material: 'clear', surface: 'frosted', tintAmount: 0.42, tintColor: LIGHT_TINT, swell: false, squircle: true } },
    { sel: '#tab-browse .learn-accordion', opts: { material: 'clear', surface: 'frosted', tintAmount: 0.42, tintColor: LIGHT_TINT, swell: false, squircle: true } },

    // Tab 2: Glossary
    { sel: '#tab-glossary .learn-glossary-card', opts: { material: 'clear', surface: isCompact ? 'frosted' : 'hybrid', tintAmount: 0.42, tintColor: LIGHT_TINT, swell: false, squircle: true } },
    { sel: '#tab-glossary .learn-glossary-footer .btn', opts: { material: 'clear', surface: 'hybrid', tintAmount: 0.45, tintColor: LIGHT_PILL_TINT, swell: true, pull: true } },

    // Footer Badge & Floating Controls
    { sel: '.footer-bottom .nepali-tag', opts: { material: 'clear', surface: 'hybrid', tintAmount: 0.45, tintColor: LIGHT_PILL_TINT, swell: false } },
    { sel: '.whatsapp-float, .advisor-capsule-float', opts: { material: 'clear', surface: 'frosted', tintAmount: 0.42, tintColor: LIGHT_PILL_TINT, floating: true, swell: true, pull: true, squircle: true } }
  ];

  const res = mountLiquidGlassV4Specs(specs);
  _learnV4State = res.state;
  return { success: res.success, mode: res.mode, count: res.count };
}

export function refreshLearnLiquidGlassV4() {
  if (!_learnV4State) return;
  requestAnimationFrame(() => {
    if (!_learnV4State) return;
    for (const entry of _learnV4State.entries) {
      if (entry.host.isConnected && entry.host.offsetWidth > 0) {
        entry.view.visible = true;
        entry.invalidate();
      }
    }
    _learnV4State.engine.wake();
  });
}

export function destroyLearnLiquidGlassV4() {
  if (!_learnV4State) return;
  const s = _learnV4State;
  _learnV4State = null;
  unmountLiquidGlassV4State(s);
}

// ── Universal All-Pages Liquid Glass v4.0 Coordinator ───────────────────────
// Automatically applies to ALL existing & future pages (Guides, Lessons,
// Course Learn Player, Categories, Glossary, Resources, Courses, Calculators,
// Blog, About, Founder, Contact, Search, Legal, FAQ) on Desktop & Mobile.
// Excludes / (Home), /learn (Learn Academy), and /admin/*.
let _contentV4State = null;

export function isContentGlassRoute(pathname = '') {
  const p = (pathname || '').split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
  if (p === '/' || p === '/learn' || p === '/blog' || p.startsWith('/blog/') || p === '/about' || p === '/resources' || p.startsWith('/resources/')) return false;
  if (p === '/courses' || /^\/courses\/[a-z0-9-]+$/.test(p)) return false;
  if (/^\/courses\/[a-z0-9-]+\/learn(?:\/[a-z0-9-]+)?$/.test(p)) return false;
  if (p === '/learn/guides' || /^\/learn\/guides\/[a-z0-9-]+$/.test(p)) return false;
  const lessonMatch = p.match(/^\/learn\/([a-z0-9-]+)\/([a-z0-9-]+)$/);
  if (lessonMatch && lessonMatch[1] !== 'glossary') return false;
  if (p.startsWith('/admin')) return false;
  return true;
}

export function initContentLiquidGlassV4() {
  if (typeof document !== 'undefined' && (document.getElementById('cl-page') || document.body.classList.contains('is-course-learn-v4'))) {
    return { success: true, mode: 'delegated-course-learn-v4', count: 0 };
  }
  if (typeof document !== 'undefined' && (document.getElementById('course-page') || document.body.classList.contains('is-courses-v4'))) {
    return { success: true, mode: 'delegated-courses-v4', count: 0 };
  }
  destroyContentLiquidGlassV4();
  const isCompact = window.matchMedia && window.matchMedia('(max-width: 767px)').matches;
  const LIGHT_TINT = isDarkTheme() ? null : 'rgba(205, 224, 252, 0.52)';
  const LIGHT_PILL_TINT = isDarkTheme() ? null : 'rgba(214, 230, 255, 0.58)';

  const surfaceKind = isCompact ? 'frosted' : 'hybrid';

  const specs = [
    // Floating Docks, FABs & Capsules (always real WebGL2 glass everywhere!)
    { sel: '#rp-learning-dock', opts: { material: 'clear', surface: 'frosted', tintAmount: 0.36, tintColor: LIGHT_PILL_TINT, floating: true, swell: false, squircle: true } },
    { sel: '#rp-article-floating-bar, #rp-calc-floating-bar', opts: { material: 'clear', surface: 'frosted', tintAmount: 0.38, tintColor: LIGHT_PILL_TINT, floating: true, swell: false, squircle: true } },

    // Guide Detail (/learn/guides/:slug) — works for every current & future guide
    { sel: '.guide-chapter-block, .nepal-context-card, .lesson-visual-table-wrapper, .practical-scenario-card, .guide-calculator-bridge-card, .guide-editorial-footer-bar, .where-next-panel', opts: { material: 'clear', surface: 'frosted', tintAmount: 0.44, tintColor: LIGHT_TINT, swell: false, squircle: true } },
    { sel: '.lesson-resource-card', opts: { material: 'clear', surface: surfaceKind, tintAmount: 0.44, tintColor: LIGHT_TINT, swell: false, squircle: true } },
    { sel: '.lesson-faq-item', opts: { material: 'clear', surface: 'frosted', tintAmount: 0.44, tintColor: LIGHT_TINT, swell: false, squircle: true } },
    { sel: '.guide-hero-actions-row .lesson-action-pill, .guide-hero-actions-row .btn-icon-capsule', opts: { material: 'clear', surface: 'hybrid', tintAmount: 0.46, tintColor: LIGHT_PILL_TINT, swell: false, squircle: true } },

    // Lesson Detail (/learn/:category/:slug) — works for every current & future lesson
    { sel: '.lesson-section-block, .financial-formula-card, .lesson-target-audience-card, .lesson-decision-callout, .mistake-comparison-card, .lesson-pros-card, .lesson-cons-card', opts: { material: 'clear', surface: 'frosted', tintAmount: 0.44, tintColor: LIGHT_TINT, swell: false, squircle: true } },
    { sel: '.lesson-step-card', opts: { material: 'clear', surface: surfaceKind, tintAmount: 0.44, tintColor: LIGHT_TINT, swell: false, squircle: true } },
    { sel: '.lesson-hero-actions-row .lesson-action-pill, .lesson-hero-actions-row .lesson-action-btn', opts: { material: 'clear', surface: 'hybrid', tintAmount: 0.46, tintColor: LIGHT_PILL_TINT, swell: false, squircle: true } },

    // Guides Hub (/learn/guides)
    { sel: '.guides-featured-card, .guides-search-filter-card, .guides-bridge-card, .knowledge-guide-card, .journey-card', opts: { material: 'clear', surface: surfaceKind, tintAmount: 0.44, tintColor: LIGHT_TINT, swell: false, squircle: true } },
    { sel: '.guides-hero-badge', opts: { material: 'clear', surface: 'hybrid', tintAmount: 0.46, tintColor: LIGHT_PILL_TINT, swell: false, squircle: true } },

    // Glossary Hub & Detail (/learn/glossary, /learn/glossary/:slug)
    { sel: '.glossary-search-container, .domain-card, .glossary-popular-card, .glossary-entry-card, .learning-bridge-card, .glossary-definition-card, .glossary-summary-card, .glossary-example-card, .glossary-formula-card, .glossary-how-card, .glossary-nepal-card, .glossary-why-card, .glossary-whereused-card, .glossary-next-banner', opts: { material: 'clear', surface: surfaceKind, tintAmount: 0.44, tintColor: LIGHT_TINT, swell: false, squircle: true } },
    { sel: '.glossary-hero-badge, .glossary-quick-pills-row .quick-pill-link', opts: { material: 'clear', surface: 'hybrid', tintAmount: 0.46, tintColor: LIGHT_PILL_TINT, swell: false, squircle: true } },

    // Category Pages (/learn/:category)
    { sel: '.learn-category-hero-card, .learn-module-card, .learn-cat-lesson-card, .learn-cat-overview-card, .learn-bridge-card, .learn-accordion', opts: { material: 'clear', surface: surfaceKind, tintAmount: 0.44, tintColor: LIGHT_TINT, swell: false, squircle: true } },

    // Resources Hub & Detail (/resources, /resources/:slug) — works for every current & future resource
    { sel: '.resource-card, .resource-detail-card, .resource-preview-card, .resource-preview-window, .resources-empty-state, .res-hero-card, .res-feature-card, .res-faq-item, .res-purchase-card, .cd-audience-card, .cd-how-item, .cd-learn-item, .cd-feature-item, .cd-seq-step, .cd-instructor-row, .cd-access-unlock-box, .rp-access-card, .cd-accordion .accordion-item, .companion-tool-card', opts: { material: 'clear', surface: surfaceKind, tintAmount: 0.44, tintColor: LIGHT_TINT, swell: false, squircle: true } },
    { sel: '.filter-tabs, .cd-category-tag, .cd-section-eyebrow, .cd-discount-badge, .cd-how-step-badge, .cd-seq-badge, .companion-tool-badge, .resource-window-badge, .cd-secondary-ask-cta', opts: { material: 'clear', surface: 'hybrid', tintAmount: 0.46, tintColor: LIGHT_PILL_TINT, swell: false, squircle: true } },

    // Calculators Suite (ALL 12 Calculators + Hub Directory)
    { sel: '.rp-calc-controls-card, .rp-stat-card:not(.maturity), .rp-donut-card, .rp-chart-card, .rp-summary-flow-card, .rp-ltv-card, .rp-sustainability-card, .rp-fd-sip-compare-card, .rp-flat-rate-notice-card, .rp-special-rules-card, .rp-statutory-disclaimer-box, .rp-statutory-notice-box, .rp-deductions-container, .rp-comp-card, .rp-cagr-comp-card, .rp-cagr-milestone-card, .rp-edu-card, .rp-nepal-ex-item, .rp-table-responsive, .rp-comparison-section, .rp-calc-card', opts: { material: 'clear', surface: 'frosted', tintAmount: 0.44, tintColor: LIGHT_TINT, swell: false, squircle: true } },
    { sel: '.rp-hub-badge, .rp-loan-tabs-nav, .rp-fdrd-subtabs, .rp-retire-subtabs, .rp-share-subtabs', opts: { material: 'clear', surface: 'hybrid', tintAmount: 0.46, tintColor: LIGHT_PILL_TINT, swell: false, squircle: true } },

    // Courses, Blog, About, Founder, Contact, Search, Legal, FAQ
    { sel: '.course-card, .cd-purchase-card, .cd-outcome-card, .cd-highlight-card, .cd-curriculum-accordion, .cd-faq-item, .card.article-card, .blog-post-body, .article-tool-callout, .article-author-box, .article-disclaimer-box, .article-sources-box, .about-founder-card, .about-narrative-card, .about-offering-card, .about-pillar-card, .about-value-item, .about-story-quote-card, .about-cta-card, .about-disclaimer-box, .about-disclaimer-card, .founder-hero-card, .edu-card, .impact-stat-card, .contact-inquiry-card, .legal-contact-card, .legal-callout-box, .sr-result-card', opts: { material: 'clear', surface: surfaceKind, tintAmount: 0.44, tintColor: LIGHT_TINT, swell: false, squircle: true } },
    { sel: '.search-bar, .blog-post-meta .badge, .blog-post-footer .btn-ghost, .blog-post-footer .btn-secondary, .about-cta-buttons .btn-secondary, .about-founder-actions .btn-secondary, #app .section-eyebrow, #app .about-eyebrow-pill, #app .about-spec-pill, #app .founder-hero-badge, #app .founder-cred-pill, #app .cd-free-demo-pill, #app .cd-card-trust-badge', opts: { material: 'clear', surface: 'hybrid', tintAmount: 0.46, tintColor: LIGHT_PILL_TINT, swell: false, squircle: true } },

    // Course Learn Player (/courses/:slug/learn) — video wrapper intentionally excluded to stay unclipped
    { sel: '.cl-lesson-meta-card, .cl-resources-card, .cl-sidebar-card, .cl-nav-step-btn, .cl-empty-catalog-card, .cl-locked-screen', opts: { material: 'clear', surface: 'frosted', tintAmount: 0.44, tintColor: LIGHT_TINT, swell: false, squircle: true } },
    { sel: '.cl-mobile-contents-btn', opts: { material: 'clear', surface: 'hybrid', tintAmount: 0.46, tintColor: LIGHT_PILL_TINT, swell: true, pull: true, squircle: true } },
    { sel: '#app .btn-whatsapp', opts: { material: 'tinted', surface: 'liquid', swell: true, pull: true, tintColor: '#1DB956' } },

    // Shared primary CTAs & footer badge
    { sel: '#app .btn-primary, #app .res-download-btn', opts: { material: 'tinted', surface: 'liquid', swell: true, pull: true, tintColor: '#0071E3' } },
    { sel: '.footer-bottom .nepali-tag', opts: { material: 'clear', surface: 'hybrid', tintAmount: 0.46, tintColor: LIGHT_PILL_TINT, swell: false } }
  ];

  const isContactPage = Boolean(document.getElementById('contact-social-section'));
  const isLegalPage = Boolean(document.querySelector('.legal-page'));
  const isAakashPage = Boolean(document.getElementById('aakash-profile-section'));

  const isCalcPage = Boolean(document.getElementById('calculators-hero'));
  if (isCalcPage) {
    document.body.classList.add('is-calculators-v4');
  }

  const isCoursesPage = Boolean(document.getElementById('course-page'));
  if (isCoursesPage) {
    document.body.classList.add('is-courses-page');
  }

  const COURSE_LIGHT_TINT = isDarkTheme() ? null : 'rgba(255, 255, 255, 0.74)';
  const COURSE_LIGHT_PILL_TINT = isDarkTheme() ? null : 'rgba(255, 255, 255, 0.84)';

  // On /calculators: keep WebGL2 strictly on the focal interactive & floating chrome
  // (floating bar, advisor capsule, hero/directory badges, unified actions toolbar,
  // and GlassSearch) while repeating cards & tables render with crisp, zero-latency
  // CSS Liquid Glass matching the exact v4.0 tokens (tiny GPU budget, silky 60fps!).
  // On /courses: keep genuine neutral-white WebGL2 Liquid Glass strictly on focal
  // controls (purchase card, expand toggle, secondary WhatsApp CTA, primary buy CTA,
  // footer badge) while accordions/cards use 60fps neutral frosted CSS Liquid Glass —
  // eliminating ResizeObserver stutter, double-glass boxes, and blue tint gradients.
  const activeSpecs = isCalcPage
    ? [
      { sel: '#rp-calc-floating-bar', opts: { material: 'clear', surface: 'frosted', tintAmount: 0.38, tintColor: LIGHT_PILL_TINT, floating: true, swell: false, squircle: true } },
      { sel: '.rp-hub-badge', opts: { material: 'clear', surface: 'hybrid', tintAmount: 0.46, tintColor: LIGHT_PILL_TINT, swell: false, squircle: true } },
      { sel: '.rp-dir-search-wrap', opts: { material: 'clear', surface: 'frosted', tintAmount: 0.46, tintColor: LIGHT_PILL_TINT, floating: false, swell: false, squircle: true } },
    ]
    : (isContactPage || isLegalPage || isAakashPage)
      ? []
      : isCoursesPage
      ? [
        { sel: '.cd-purchase-card', opts: { material: 'clear', surface: 'frosted', tintAmount: 0.56, tintColor: COURSE_LIGHT_TINT, floating: true, swell: false, squircle: true } },
        { sel: '.cd-expand-toggle-btn, .cd-secondary-ask-cta', opts: { material: 'clear', surface: 'hybrid', tintAmount: 0.58, tintColor: COURSE_LIGHT_PILL_TINT, swell: true, pull: false, squircle: true } },
        { sel: '.footer-bottom .nepali-tag', opts: { material: 'clear', surface: 'hybrid', tintAmount: 0.58, tintColor: COURSE_LIGHT_PILL_TINT, swell: false, squircle: true } }
      ]
      : specs;

  const res = mountLiquidGlassV4Specs(activeSpecs);
  _contentV4State = res.state;
  if (isCalcPage) {
    try { initCalculatorsLiquidGlassV4(); } catch (err) { console.warn('[risePaisa] calculators-liquid-glass-v4 init:', err); }
  }
  return { success: res.success, mode: res.mode, count: res.count };
}

export function destroyContentLiquidGlassV4() {
  try { destroyCalculatorsLiquidGlassV4(); } catch { }
  if (!_contentV4State) return;
  const s = _contentV4State;
  _contentV4State = null;
  unmountLiquidGlassV4State(s);
}
