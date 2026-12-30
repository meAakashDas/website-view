// ============================================================================
// risePaisa: Mobile Slide-Out Drawer (#mobile-menu) — Pure #FFFFFF Liquid Glass v4.0
// Direct vanilla-JS integration of bilalgursen/liquid-glass v4.0 (MIT License)
// Source: https://liquidglass.onemorethink.dev/
//
// 100% pure #FFFFFF white background in light mode (zero color wash) and calm
// deep obsidian (#000000) with subtle sapphire/emerald depth in dark mode.
// Zero new buttons, controls, or features. Crystal-clear contrast & fluid spring physics.
// ============================================================================
import {
  DESIGN_HEIGHT,
  SPRINGS,
  clamp,
  getGlassEngine,
  lerp,
  mixRgb,
  stepSpring
} from '../../assets/vendor/liquidglass-v4/engine.js';
import { faceOf } from '../../assets/vendor/liquidglass-v4/glass-surface.js';
import { TAB_BAR } from '../../assets/vendor/liquidglass-v4/glass-tab-bar-motion.js';

let _state = null;

function isDark() {
  return document.documentElement.getAttribute('data-theme') === 'dark';
}

function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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

function parseRadius(cs, w, h) {
  const raw = [
    cs.borderTopLeftRadius,
    cs.borderTopRightRadius,
    cs.borderBottomRightRadius,
    cs.borderBottomLeftRadius
  ].map((v) => parseFloat(v) || 0);
  const maxR = Math.min(w, h) / 2;
  const clamped = raw.map((v) => Math.min(v, maxR));
  if (clamped.every((v) => v >= maxR - 1)) return null;
  return clamped[0];
}

// Pure #FFFFFF studio refraction backdrop in light mode (zero color wash)
// and calm deep obsidian sapphire-emerald depth in dark mode.
function paintDrawerBackdrop(ctx, lx, ly, w, h, padX, padTop, padBottom, dark, dw, dh, kind = '') {
  const rw = w + 2 * padX;
  const rh = h + padTop + padBottom;
  if (dark) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(-padX, -padTop, rw, rh);
    const arcs = [
      [0.22 * dw, 0.14 * dh, 0.72 * dw, 'rgba(0, 0, 0, 0)'],
      [0.82 * dw, 0.52 * dh, 0.65 * dw, 'rgba(0, 0, 0, 0)'],
      [0.35 * dw, 0.90 * dh, 0.68 * dw, 'rgba(0, 0, 0, 0)']
    ];
    for (const [ax, ay, ar, col] of arcs) {
      const g = ctx.createRadialGradient(ax - lx, ay - ly, 0, ax - lx, ay - ly, ar);
      g.addColorStop(0, col);
      g.addColorStop(1, 'rgba(6, 9, 16, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(-padX, -padTop, rw, rh);
    }
    return;
  }

  // Pure #FFFFFF flat refraction base for nested/primary buttons so zero seam shows against parent glass card
  if (kind === 'blue' || kind === 'green') {
    ctx.fillStyle = dark ? '#0d1420' : '#ffffff';
    ctx.fillRect(-padX, -padTop, rw, rh);
    return;
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-padX, -padTop, rw, rh);
  // Subtle neutral specular meniscus right at the rim on pure white
  const rim = ctx.createLinearGradient(0, -padTop, 0, h + padBottom);
  rim.addColorStop(0, 'rgba(15, 23, 42, 0.012)');
  rim.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
  rim.addColorStop(1, 'rgba(15, 23, 42, 0.030)');
  ctx.fillStyle = rim;
  ctx.fillRect(-padX, -padTop, rw, rh);
}

function buildDrawerFace(kind, w, h, dark, active) {
  if (kind === 'blue' || kind === 'green') {
    const face = faceOf((typeof darkNow !== "undefined" ? darkNow : dark) ? "frosted" : "clear", w, h, dark, true, 0.22);
    face.frost = 0;
    face.lift = 0;
    face.gain = 1;
    face.curve = 0;
    face.saturation = 1.28;
    face.shine = dark ? 0.30 : 0.36;
    face.sheen = dark ? 0.16 : 0.20;
    face.hairline = dark ? 0.28 : 0.42;
    face.hairlineCap = dark ? 0.08 : 0.28;
    face.split = 0.025;
    face.follow = 0;
    face.kitLight = undefined;
    face.shadow = dark
      ? { y: 5, sigma: 11, alpha: 0.34 }
      : { y: 4, sigma: 10, alpha: 0.17 };
  if (typeof dark !== "undefined" && dark) { face.follow = 0; face.kitLight = undefined; face.hairline = 0; face.hairlineCap = 0; face.split = 0; face.shine = 0.045; face.sheen = 0.015; }
    return face;
  }

  if (kind === 'row' && active) {
    const face = faceOf((typeof darkNow !== "undefined" ? darkNow : dark) ? "frosted" : "hybrid", w, h, dark, false, 0.28);
    face.kitLight = undefined;
      if (typeof darkNow !== "undefined" && darkNow) { face.follow = 0; face.hairline = 0; face.hairlineCap = 0; face.split = 0; face.shine = 0.045; face.sheen = 0.015; face.lift = 0.14; face.gain = 0.34; face.curve = 0.10; }
    face.follow = 0;
    face.shadow = dark
      ? { y: 4, sigma: 10, alpha: 0.32 }
      : { y: 4, sigma: 10, alpha: 0.10 };
    if (!dark) {
      face.lift = 0.90;
      face.gain = 0.18;
      face.curve = 0.08;
      face.shine = 0.44;
      face.sheen = 0.20;
      face.hairline = 0.46;
      face.hairlineCap = 0.30;
      face.split = 0.025;
    } else {
      face.lift = 0.14;
      face.gain = 0.68;
      face.curve = 0.26;
      face.shine = 0.30;
      face.sheen = 0.03;
      face.hairline = 0.035;
      face.hairlineCap = 0.012;
      face.split = 0.025;
    }
  if (typeof dark !== "undefined" && dark) { face.follow = 0; face.kitLight = undefined; face.hairline = 0; face.hairlineCap = 0; face.split = 0; face.shine = 0.045; face.sheen = 0.015; }
    return face;
  }

  const isCard = kind === 'card';
  const isTrack = kind === 'track';
  const face = faceOf(dark || isCard || isTrack ? 'frosted' : 'hybrid', w, h, dark, kind === 'circle', 0.30);
  face.kitLight = undefined;
      if (typeof darkNow !== "undefined" && darkNow) { face.follow = 0; face.hairline = 0; face.hairlineCap = 0; face.split = 0; face.shine = 0.045; face.sheen = 0.015; face.lift = 0.14; face.gain = 0.34; face.curve = 0.10; }
  face.follow = 0;
  face.shadow = dark
    ? { y: isCard ? 5 : 4, sigma: isCard ? 12 : 9, alpha: isTrack ? 0.22 : 0.30 }
    : { y: isCard ? 5 : 3, sigma: isCard ? 12 : 8, alpha: isTrack ? 0.06 : 0.085 };
  if (!dark) {
    face.lift = isTrack ? 0.93 : 0.96;
    face.gain = 0.13;
    face.curve = 0.08;
    face.shine = isCard ? 0.36 : 0.42;
    face.sheen = 0.18;
    face.hairline = isTrack ? 0.34 : 0.46;
    face.hairlineCap = 0.32;
    face.split = 0.025;
  } else {
    face.lift = isTrack ? 0.08 : 0.14;
    face.gain = 0.34;
    face.curve = 0.10;
    face.shine = 0.04;
    face.sheen = 0.015;
    face.hairline = 0;
    face.hairlineCap = 0;
    face.split = 0;
  }
  if (typeof dark !== "undefined" && dark) { face.follow = 0; face.kitLight = undefined; face.hairline = 0; face.hairlineCap = 0; face.split = 0; face.shine = 0.045; face.sheen = 0.015; }
  return face;
}

function attachDrawerSurface(engine, drawer, host, kind) {
  if (!host || host.querySelector(':scope > canvas[data-lg-v4-canvas]')) return null;

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.setAttribute('data-lg-v4-canvas', '');
  canvas.setAttribute('data-drawer-glass', kind);
  canvas.style.cssText = [
    'position:absolute',
    'pointer-events:none',
    'z-index:-1',
    'display:block',
    'visibility:visible',
    'background:transparent',
    'width:0',
    'height:0',
    'max-width:none',
    'max-height:none',
    'margin:0',
    'padding:0',
    'transform-origin:0 0'
  ].join(';');
  host.setAttribute('data-glass-host', '');
  host.prepend(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.remove();
    host.removeAttribute('data-glass-host');
    return null;
  }

  let w = 0;
  let h = 0;
  let corner = null;
  let darkGlass = isDark();
  let active = host.classList.contains('active');
  let baseSurface = darkGlass ? [0.043, 0.047, 0.063] : [1, 1, 1];
  let tintRgb = null;
  let pressed = false;
  let sampled = false;
  let ready = false;
  let lastFill = '';

  const interactive = kind !== 'card' && kind !== 'track';
  const press = { x: 0, v: 0 };
  const scale = { x: 1, v: 0 };

  const resolveTint = () => {
    let raw = '';
    if (kind === 'blue') {
      raw = darkGlass ? 'rgba(41, 151, 255, 0.90)' : 'rgba(0, 113, 227, 0.92)';
    } else if (kind === 'green') {
      raw = 'rgba(37, 211, 102, 0.92)';
    } else if (kind === 'row' && active) {
      raw = darkGlass ? 'rgba(41, 151, 255, 0.24)' : 'rgba(0, 113, 227, 0.12)';
    } else if (kind === 'track') {
      raw = darkGlass ? 'rgba(255, 255, 255, 0.07)' : 'rgba(241, 245, 249, 0.85)';
    } else {
      raw = darkGlass ? 'rgba(26, 26, 28, 0.56)' : 'rgba(255, 255, 255, 0.88)';
    }
    const tc = engine.resolveColor(raw);
    tintRgb = tc[3] > 0.005 ? { color: [tc[0], tc[1], tc[2]], alpha: tc[3] } : null;
  };

  const readStyle = () => {
    if (!host.isConnected) return;
    w = host.offsetWidth;
    h = host.offsetHeight;
    const cs = getComputedStyle(host);
    corner = (kind === 'circle' || kind === 'track' || kind === 'blue' || kind === 'green' || kind === 'search')
      ? null
      : parseRadius(cs, w, h);
    darkGlass = isDark();
    active = host.classList.contains('active');
    baseSurface = darkGlass ? [0.043, 0.047, 0.063] : [1, 1, 1];
    resolveTint();
    sampled = true;
  };

  const onDown = () => {
    if (!interactive) return;
    pressed = true;
    view.dirty = true;
    engine.wake();
    engine.light(view, { press: true });
  };
  const onUp = () => {
    if (!pressed) return;
    pressed = false;
    view.dirty = true;
    engine.wake();
  };

  if (interactive) {
    host.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  }

  let classObs = null;
  if (kind === 'row') {
    classObs = new MutationObserver(() => {
      const next = host.classList.contains('active');
      if (next !== active) {
        active = next;
        resolveTint();
        lastFill = '';
        view.dirty = true;
        engine.wake();
      }
    });
    classObs.observe(host, { attributes: true, attributeFilter: ['class'] });
  }

  const view = {
    canvas,
    ctx,
    dirty: true,
    visible: true,
    // Keep button: false so stacked drawer rows stay crisp separate Liquid Glass pills
    button: false,
    pull: false,
    flash: interactive ? 1 : 0,
    grow: 1,
    step(dt, still) {
      if (still || !interactive) {
        press.x = press.v = 0;
        scale.x = 1;
        scale.v = 0;
        return false;
      }
      const targetScale = pressed ? (kind === 'circle' ? 1.06 : 1.018) : 1;
      const a = stepSpring(press, pressed ? 1 : 0, SPRINGS.press, dt);
      const b = stepSpring(scale, targetScale, SPRINGS.press, dt);
      const moving = a || b;
      if (moving) view.dirty = true;
      return moving;
    },
    lens(refresh) {
      if (!host.isConnected) return null;
      if (refresh || !sampled || isDark() !== darkGlass || host.classList.contains('active') !== active) {
        readStyle();
      }
      if (w < 2 || h < 2) return null;

      const p = clamp(press.x, -0.06, 1.08);
      const s = Math.max(0.92, scale.x);
      const hx = (w / 2) * s;
      const hy = (h / 2) * s;
      const face = buildDrawerFace(kind, w, h, darkGlass, active);
      if (face && tintRgb) face.tint = tintRgb;

      const padX = kind === 'blue' ? 20 : kind === 'circle' ? 14 : 10;
      const padTop = kind === 'blue' ? 16 : 8;
      const padBottom = kind === 'blue' ? 18 : 12;

      const sh = Math.max(1, h);
      const unit = sh / DESIGN_HEIGHT;
      const radius = corner === null ? 999 : corner;
      const bevel = lerp(DESIGN_HEIGHT * 0.42, 54, clamp(p));

      return {
        left: -padX - host.clientLeft,
        top: -padTop - host.clientTop,
        width: w + 2 * padX,
        height: h + padTop + padBottom,
        room: { x: padX, top: padTop },
        unit,
        cx: padX + w / 2,
        cy: padTop + h / 2,
        hx,
        hy,
        radius,
        bodyX: 0,
        bezel: corner === null ? bevel : Math.min(bevel, (radius / Math.max(unit, 0.01)) * 1.18),
        face,
        shadow: face ? 0 : 0.10,
        shadowSoftness: 20,
        shadowOffset: 8,
        strength: 1,
        color: kind === 'blue'
          ? (darkGlass ? [0.16, 0.59, 1.0] : [0.0, 0.44, 0.89])
          : kind === 'green'
            ? [0.15, 0.83, 0.40]
            : mixRgb(baseSurface, [1, 1, 1], 0.16),
        surface: baseSurface,
        edgeClear: (typeof darkGlass !== "undefined" && darkGlass) ? 0.0 : (kind === 'blue' || kind === 'green' ? 0.44 : 0.30),
        ...(darkGlass ? { rim: 0, fresnel: 0, bezelShine: 0, borderAlpha: 0 } : {}),
        cursorLight: false,
        pointerLight: false,
        refraction: {
          paint: (back) => {
            back.translate(padX, padTop);
            const dr = drawer.getBoundingClientRect();
            const r = host.getBoundingClientRect();
            const lx = r.left - dr.left;
            const ly = r.top - dr.top;
            const darkNow = isDark();
            const key = `${darkNow ? 'd' : 'l'}:${active ? 'a' : 'i'}:${w}x${h}`;
            const changed = key !== lastFill || darkNow !== darkGlass;
            lastFill = key;
            paintDrawerBackdrop(back, lx, ly, w, h, padX, padTop, padBottom, darkNow, dr.width || 346, dr.height || 844, kind);
            return changed;
          },
          refract: kind === 'blue' || kind === 'green' ? lerp(36, 24, clamp(p)) : lerp(48, 30, clamp(p)),
          magnify: 0,
          dispersion: kind === 'blue' || kind === 'green' ? 0.16 : 0.22
        }
      };
    },
    drawn() {
      if (!ready && host.isConnected) {
        ready = true;
        host.setAttribute('data-glass-ready', '');
      }
    }
  };

  engine.add(view);
  return {
    host,
    view,
    markDirty() {
      readStyle();
      lastFill = '';
      view.dirty = true;
    },
    destroy() {
      classObs?.disconnect();
      if (interactive) {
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

// Travelling WebGL2 Liquid Glass v4.0 lens for the Appearance (Light | Dark) segmented control
function attachThemeLens(engine, drawer, track) {
  if (!track) return null;
  const lightBtn = track.querySelector('#seg-btn-light');
  const darkBtn = track.querySelector('#seg-btn-dark');
  if (!lightBtn || !darkBtn) return null;

  const trackSurf = attachDrawerSurface(engine, drawer, track, 'track');

  // Dedicated floating pill lens rendered in WebGL2 right between the track and button labels
  const lensEl = document.createElement('span');
  lensEl.className = 'mobile-theme-glass-lens';
  lensEl.setAttribute('aria-hidden', 'true');
  lensEl.style.cssText = [
    'position:absolute',
    'top:3px',
    'left:3px',
    'height:calc(100% - 6px)',
    'border-radius:9999px',
    'pointer-events:none',
    'z-index:1',
    'overflow:visible',
    'will-change:transform,width'
  ].join(';');
  track.prepend(lensEl);

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.setAttribute('data-lg-v4-canvas', '');
  canvas.setAttribute('data-drawer-glass', 'lens');
  canvas.style.cssText = [
    'position:absolute',
    'pointer-events:none',
    'z-index:-1',
    'display:block',
    'background:transparent',
    'max-width:none',
    'max-height:none',
    'margin:0',
    'padding:0'
  ].join(';');
  lensEl.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    lensEl.remove();
    return trackSurf ? { markDirty: () => trackSurf.markDirty(), destroy: () => trackSurf.destroy() } : null;
  }

  const posX = { x: 0, v: 0 };
  const posW = { x: 64, v: 0 };
  let targetX = 0;
  let targetW = 64;
  let h = 32;
  let darkGlass = isDark();
  let sampled = false;
  let lastFill = '';

  const measure = (snap = false) => {
    const activeBtn = isDark() ? darkBtn : lightBtn;
    const tr = track.getBoundingClientRect();
    const br = activeBtn.getBoundingClientRect();
    if (br.width < 10 || tr.width < 20) return;
    targetX = br.left - tr.left - 3;
    targetW = br.width;
    h = Math.max(26, br.height);
    if (snap || !sampled || prefersReducedMotion()) {
      posX.x = targetX;
      posX.v = 0;
      posW.x = targetW;
      posW.v = 0;
    }
    lensEl.style.width = `${posW.x.toFixed(2)}px`;
    lensEl.style.transform = `translate3d(${posX.x.toFixed(2)}px, 0, 0)`;
    darkGlass = isDark();
    sampled = true;
  };

  measure(true);
  track.setAttribute('data-tabs-glass-ready', '');

  const lensView = {
    canvas,
    ctx,
    dirty: true,
    visible: true,
    button: false,
    pull: false,
    flash: 1,
    grow: 1,
    step(dt, still) {
      if (still || prefersReducedMotion()) {
        measure(true);
        return false;
      }
      const cfg = TAB_BAR.settle;
      const omega = (2 * Math.PI) / cfg.response;
      const a = stepSpring(posX, targetX, { omega, zeta: cfg.damping }, dt);
      const b = stepSpring(posW, targetW, { omega: (2 * Math.PI) / TAB_BAR.size.response, zeta: 1 }, dt);
      if (a || b) {
        lensEl.style.width = `${posW.x.toFixed(2)}px`;
        lensEl.style.transform = `translate3d(${posX.x.toFixed(2)}px, 0, 0)`;
        lensView.dirty = true;
        return true;
      }
      return false;
    },
    lens(refresh) {
      if (!track.isConnected) return null;
      if (refresh || !sampled || isDark() !== darkGlass) {
        measure(false);
      }
      const lw = Math.max(20, posW.x);
      const lh = Math.max(24, h);
      const darkNow = isDark();
      const face = faceOf((typeof darkNow !== "undefined" ? darkNow : dark) ? "frosted" : "hybrid", lw, lh, darkNow, true, 0.30);
      face.kitLight = undefined;
      if (typeof darkNow !== "undefined" && darkNow) { face.follow = 0; face.hairline = 0; face.hairlineCap = 0; face.split = 0; face.shine = 0.045; face.sheen = 0.015; face.lift = 0.14; face.gain = 0.34; face.curve = 0.10; }
      face.follow = 0;
      face.shadow = darkNow
        ? { y: 3, sigma: 8, alpha: 0.42 }
        : { y: 2, sigma: 7, alpha: 0.14 };
      if (!darkNow) {
        face.lift = 0.99;
        face.gain = 0.10;
        face.curve = 0.06;
        face.shine = 0.46;
        face.sheen = 0.22;
        face.hairline = 0.52;
        face.hairlineCap = 0.36;
      } else {
        face.lift = 0.20;
        face.gain = 0.72;
        face.curve = 0.26;
        face.shine = 0.36;
        face.sheen = 0.03;
        face.hairline = 0.26;
        face.hairlineCap = 0.012;
      }
      const padX = 8;
      const padTop = 6;
      const padBottom = 10;
      const unit = lh / DESIGN_HEIGHT;
      const baseSurface = darkNow ? [0, 0, 0] : [1, 1, 1];
      return {
        left: -padX,
        top: -padTop,
        width: lw + 2 * padX,
        height: lh + padTop + padBottom,
        room: { x: padX, top: padTop },
        unit,
        cx: padX + lw / 2,
        cy: padTop + lh / 2,
        hx: lw / 2,
        hy: lh / 2,
        radius: 999,
        bodyX: 0,
        bezel: DESIGN_HEIGHT * 0.46,
        face,
        shadow: 0,
        shadowSoftness: 16,
        shadowOffset: 6,
        strength: 1,
        color: mixRgb(baseSurface, [1, 1, 1], 0.24),
        surface: baseSurface,
        edgeClear: (typeof darkGlass !== "undefined" && darkGlass) ? 0.0 : (0.36),
        ...(darkGlass ? { rim: 0, fresnel: 0, bezelShine: 0, borderAlpha: 0 } : {}),
        cursorLight: false,
        pointerLight: false,
        refraction: {
          paint: (back) => {
            back.translate(padX, padTop);
            const dr = drawer.getBoundingClientRect();
            const r = lensEl.getBoundingClientRect();
            const key = `${darkNow ? 'd' : 'l'}:${Math.round(lw)}x${Math.round(lh)}`;
            const changed = key !== lastFill;
            lastFill = key;
            paintDrawerBackdrop(back, r.left - dr.left, r.top - dr.top, lw, lh, padX, padTop, padBottom, darkNow, dr.width || 346, dr.height || 844);
            return changed;
          },
          refract: 50,
          magnify: 0.06,
          dispersion: 0.22
        }
      };
    },
    drawn() {}
  };

  engine.add(lensView);

  const onSegClick = () => {
    requestAnimationFrame(() => {
      measure(false);
      engine.light(lensView, { press: true });
      lensView.dirty = true;
      engine.wake();
    });
  };
  lightBtn.addEventListener('click', onSegClick);
  darkBtn.addEventListener('click', onSegClick);

  return {
    markDirty() {
      trackSurf?.markDirty();
      measure(false);
      lastFill = '';
      lensView.dirty = true;
    },
    destroy() {
      lightBtn.removeEventListener('click', onSegClick);
      darkBtn.removeEventListener('click', onSegClick);
      engine.remove(lensView);
      lensEl.remove();
      trackSurf?.destroy();
      track.removeAttribute('data-tabs-glass-ready');
    }
  };
}

export function destroyMobileDrawerGlassV4() {
  if (!_state) return;
  _state.themeObs?.disconnect();
  _state.authObs?.disconnect();
  window.removeEventListener('rp-theme-changed', _state.onTheme);
  window.removeEventListener('resize', _state.onResize);
  _state.surfaces.forEach((s) => s.destroy());
  _state.themeLens?.destroy();
  _state = null;
}

export function initMobileDrawerGlassV4(drawerEl) {
  const drawer = drawerEl || document.getElementById('mobile-menu');
  if (!drawer || !canUseWebGL2()) return { mounted: false };

  destroyMobileDrawerGlassV4();
  const engine = getGlassEngine();
  if (!engine) return { mounted: false };

  const surfaces = [];
  const mount = (el, kind) => {
    const inst = attachDrawerSurface(engine, drawer, el, kind);
    if (inst) surfaces.push(inst);
  };

  mount(drawer.querySelector('#mobile-menu-close'), 'circle');
  mount(drawer.querySelector('#mobile-drawer-search-btn'), 'search');
  mount(drawer.querySelector('.mobile-auth-guest-card, .mobile-auth-user-card'), 'card');
  mount(drawer.querySelector('.mobile-auth-signin-btn'), 'blue');
  drawer.querySelectorAll('.mobile-nav-links .mobile-link').forEach((link) => mount(link, 'row'));
  mount(drawer.querySelector('.mobile-drawer-wa-btn'), 'green');

  const themeLens = attachThemeLens(engine, drawer, drawer.querySelector('.mobile-theme-segmented'));

  const onTheme = () => {
    surfaces.forEach((s) => s.markDirty());
    themeLens?.markDirty();
    engine.wake();
  };

  const onResize = () => {
    surfaces.forEach((s) => s.markDirty());
    themeLens?.markDirty();
    engine.wake();
  };

  // If Firebase auth swaps Guest card <-> Signed-in User card while drawer is open, attach glass to the new nodes
  let authObs = null;
  const authSlot = drawer.querySelector('#mobile-auth-container');
  if (authSlot) {
    authObs = new MutationObserver(() => {
      const card = authSlot.querySelector('.mobile-auth-guest-card, .mobile-auth-user-card');
      const btn = authSlot.querySelector('.mobile-auth-signin-btn');
      if (card && !card.querySelector(':scope > canvas[data-lg-v4-canvas]')) mount(card, 'card');
      if (btn && !btn.querySelector(':scope > canvas[data-lg-v4-canvas]')) mount(btn, 'blue');
      engine.wake();
    });
    authObs.observe(authSlot, { childList: true, subtree: true });
  }

  const themeObs = new MutationObserver(onTheme);
  themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  window.addEventListener('rp-theme-changed', onTheme);
  window.addEventListener('resize', onResize, { passive: true });

  _state = { engine, surfaces, themeLens, themeObs, authObs, onTheme, onResize };
  engine.wake();

  return { mounted: true, count: surfaces.length + (themeLens ? 2 : 0) };
}
