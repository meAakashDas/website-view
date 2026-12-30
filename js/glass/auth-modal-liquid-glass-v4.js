// ============================================================================
// risePaisa: Auth Modal Dialog (#rp-auth-modal) — Pure #FFFFFF Liquid Glass v4.0
// Direct vanilla-JS integration of bilalgursen/liquid-glass v4.0 (MIT License)
// Source: https://liquidglass.onemorethink.dev/docs/dialog
//
// Pure #FFFFFF white glass dialog in light mode (zero color wash) and calm
// deep obsidian (#000000) with subtle sapphire depth in dark mode.
// Zero new buttons, controls, or features. Crystal-clear text & fluid springs.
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

function paintAuthBackdrop(ctx, w, h, padX, padTop, padBottom, dark, kind) {
  const rw = w + 2 * padX;
  const rh = h + padTop + padBottom;
  if (!dark) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-padX, -padTop, rw, rh);
    return;
  }

  ctx.fillStyle = kind === 'dialog' ? '#000000' : '#000000';
  ctx.fillRect(-padX, -padTop, rw, rh);
  if (kind === 'dialog') {
    const g = ctx.createRadialGradient(w * 0.18, h * 0.10, 0, w * 0.18, h * 0.10, w * 0.9);
    g.addColorStop(0, 'rgba(0, 0, 0, 0)');
    g.addColorStop(1, 'rgba(8, 13, 24, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(-padX, -padTop, rw, rh);
  }
}

function buildAuthFace(kind, w, h, dark) {
  if (kind === 'blue') {
    const face = faceOf((typeof darkNow !== "undefined" ? darkNow : dark) ? "frosted" : "clear", w, h, dark, true, 0.22);
    face.frost = 0;
    face.lift = 0;
    face.gain = 1;
    face.curve = 0;
    face.saturation = 1.28;
    face.shine = dark ? 0.30 : 0.38;
    face.sheen = dark ? 0.16 : 0.20;
    face.hairline = dark ? 0.28 : 0.42;
    face.hairlineCap = dark ? 0.08 : 0.28;
    face.split = 0.025;
    face.follow = 0;
    face.kitLight = undefined;
    face.shadow = dark
      ? { y: 6, sigma: 14, alpha: 0.40 }
      : { y: 5, sigma: 12, alpha: 0.20 };
  if (typeof dark !== "undefined" && dark) { face.follow = 0; face.kitLight = undefined; face.hairline = 0; face.hairlineCap = 0; face.split = 0; face.shine = 0.045; face.sheen = 0.015; }
    return face;
  }

  if (kind === 'dialog') {
    const face = faceOf('frosted', w, h, dark, true, 0.24);
    face.kitLight = undefined;
      if (typeof darkNow !== "undefined" && darkNow) { face.follow = 0; face.hairline = 0; face.hairlineCap = 0; face.split = 0; face.shine = 0.045; face.sheen = 0.015; face.lift = 0.14; face.gain = 0.34; face.curve = 0.10; }
    face.follow = 0;
    face.shadow = dark
      ? { y: 12, sigma: 22, alpha: 0.48 }
      : { y: 10, sigma: 18, alpha: 0.14 };
    if (!dark) {
      face.lift = 0.985;
      face.gain = 0.08;
      face.curve = 0.06;
      face.shine = 0.36;
      face.sheen = 0.16;
      face.hairline = 0.52;
      face.hairlineCap = 0.34;
      face.split = 0.025;
    } else {
      face.lift = 0.08;
      face.gain = 0.62;
      face.curve = 0.30;
      face.shine = 0.075;
      face.sheen = 0.03;
      face.hairline = 0.035;
      face.hairlineCap = 0.012;
      face.split = 0.025;
    }
  if (typeof dark !== "undefined" && dark) { face.follow = 0; face.kitLight = undefined; face.hairline = 0; face.hairlineCap = 0; face.split = 0; face.shine = 0.045; face.sheen = 0.015; }
    return face;
  }

  const isTrack = kind === 'track';
  const isInput = kind === 'input';
  const face = faceOf(isTrack || isInput ? 'frosted' : 'hybrid', w, h, dark, kind === 'circle', 0.28);
  face.kitLight = undefined;
      if (typeof darkNow !== "undefined" && darkNow) { face.follow = 0; face.hairline = 0; face.hairlineCap = 0; face.split = 0; face.shine = 0.045; face.sheen = 0.015; face.lift = 0.14; face.gain = 0.34; face.curve = 0.10; }
  face.follow = 0;
  face.shadow = dark
    ? { y: isInput || isTrack ? 2 : 4, sigma: isInput || isTrack ? 6 : 10, alpha: isInput || isTrack ? 0.22 : 0.32 }
    : { y: isInput || isTrack ? 2 : 4, sigma: isInput || isTrack ? 6 : 10, alpha: isInput || isTrack ? 0.05 : 0.09 };
  if (!dark) {
    face.lift = isTrack || isInput ? 0.955 : 0.98;
    face.gain = 0.11;
    face.curve = 0.08;
    face.shine = isInput ? 0.28 : 0.42;
    face.sheen = isInput ? 0.10 : 0.18;
    face.hairline = isInput || isTrack ? 0.34 : 0.46;
    face.hairlineCap = 0.30;
    face.split = 0.025;
  } else {
    face.lift = isTrack || isInput ? 0.09 : 0.11;
    face.gain = 0.60;
    face.curve = 0.28;
    face.shine = isInput ? 0.18 : 0.24;
    face.sheen = 0.08;
    face.hairline = isInput || isTrack ? 0.13 : 0.16;
    face.hairlineCap = 0.012;
    face.split = 0.025;
  }
  if (typeof dark !== "undefined" && dark) { face.follow = 0; face.kitLight = undefined; face.hairline = 0; face.hairlineCap = 0; face.split = 0; face.shine = 0.045; face.sheen = 0.015; }
  return face;
}

function attachAuthSurface(engine, host, kind) {
  if (!host || host.querySelector(':scope > canvas[data-lg-v4-canvas]')) return null;

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.setAttribute('data-lg-v4-canvas', '');
  canvas.setAttribute('data-auth-glass', kind);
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
  let darkGlass = isDark();
  let baseSurface = darkGlass ? [0.043, 0.047, 0.063] : [1, 1, 1];
  let tintRgb = null;
  let pressed = false;
  let hovered = false;
  let sampled = false;
  let ready = false;
  let lastFill = '';

  const interactive = kind === 'circle' || kind === 'blue' || kind === 'button';
  const press = { x: 0, v: 0 };
  const scale = { x: 1, v: 0 };

  const resolveTint = () => {
    let raw = '';
    if (kind === 'blue') {
      raw = darkGlass ? 'rgba(41, 151, 255, 0.90)' : 'rgba(0, 113, 227, 0.94)';
    } else if (kind === 'dialog') {
      raw = darkGlass ? 'rgba(18, 18, 20, 0.92)' : 'rgba(255, 255, 255, 0.98)';
    } else if (kind === 'track' || kind === 'input') {
      raw = darkGlass ? 'rgba(255, 255, 255, 0.065)' : 'rgba(241, 245, 249, 0.88)';
    } else {
      raw = darkGlass ? 'rgba(26, 26, 28, 0.60)' : 'rgba(255, 255, 255, 0.92)';
    }
    const tc = engine.resolveColor(raw);
    tintRgb = tc[3] > 0.005 ? { color: [tc[0], tc[1], tc[2]], alpha: tc[3] } : null;
  };

  const readStyle = () => {
    if (!host.isConnected) return;
    w = host.offsetWidth;
    h = host.offsetHeight;
    darkGlass = isDark();
    baseSurface = darkGlass ? [0.043, 0.047, 0.063] : [1, 1, 1];
    resolveTint();
    sampled = true;
  };

  const onEnter = () => {
    if (!interactive) return;
    hovered = true;
    view.dirty = true;
    engine.wake();
  };
  const onLeave = () => {
    if (!interactive) return;
    hovered = false;
    pressed = false;
    view.dirty = true;
    engine.wake();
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
    host.addEventListener('pointerenter', onEnter);
    host.addEventListener('pointerleave', onLeave);
    host.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  }

  const radiusOf = () => {
    if (kind === 'circle' || kind === 'blue' || kind === 'button') return 999;
    if (kind === 'dialog') return 24;
    if (kind === 'track') return 12;
    return 12;
  };

  const view = {
    canvas,
    ctx,
    dirty: true,
    visible: true,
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
      const targetScale = pressed ? (kind === 'circle' ? 1.07 : 1.022) : hovered ? 1.012 : 1;
      const a = stepSpring(press, pressed ? 1 : 0, SPRINGS.press, dt);
      const b = stepSpring(scale, targetScale, SPRINGS.press, dt);
      const moving = a || b;
      if (moving) view.dirty = true;
      return moving;
    },
    lens(refresh) {
      if (!host.isConnected) return null;
      if (refresh || !sampled || isDark() !== darkGlass) readStyle();
      if (w < 2 || h < 2) return null;

      const p = clamp(press.x, -0.06, 1.08);
      const s = Math.max(0.92, scale.x);
      const hx = (w / 2) * s;
      const hy = (h / 2) * s;
      const face = buildAuthFace(kind, w, h, darkGlass);
      if (face && tintRgb) face.tint = tintRgb;

      const padX = kind === 'dialog' ? 52 : kind === 'blue' ? 20 : 12;
      const padTop = kind === 'dialog' ? 36 : kind === 'blue' ? 14 : 10;
      const padBottom = kind === 'dialog' ? 60 : kind === 'blue' ? 18 : 12;

      const rad = radiusOf();
      const unit = Math.max(1, h) / DESIGN_HEIGHT;
      const bevel = rad === 999
        ? lerp(DESIGN_HEIGHT * 0.44, 56, clamp(p))
        : Math.min(DESIGN_HEIGHT * 0.34, (rad / Math.max(unit, 0.01)) * 1.15);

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
        radius: rad,
        bodyX: 0,
        bezel: bevel,
        face,
        shadow: 0,
        shadowSoftness: 20,
        shadowOffset: 8,
        strength: 1,
        color: kind === 'blue'
          ? (darkGlass ? [0.16, 0.59, 1.0] : [0.0, 0.44, 0.89])
          : mixRgb(baseSurface, [1, 1, 1], 0.16),
        surface: baseSurface,
        edgeClear: (typeof darkGlass !== "undefined" && darkGlass) ? 0.0 : (kind === 'blue' ? 0.44 : 0.30),
        ...(darkGlass ? { rim: 0, fresnel: 0, bezelShine: 0, borderAlpha: 0 } : {}),
        cursorLight: false,
        pointerLight: false,
        refraction: {
          paint: (back) => {
            back.translate(padX, padTop);
            const darkNow = isDark();
            const key = `${darkNow ? 'd' : 'l'}:${w}x${h}`;
            const changed = key !== lastFill || darkNow !== darkGlass;
            lastFill = key;
            paintAuthBackdrop(back, w, h, padX, padTop, padBottom, darkNow, kind);
            return changed;
          },
          refract: kind === 'blue' ? lerp(36, 24, clamp(p)) : kind === 'dialog' ? 28 : 44,
          magnify: 0,
          dispersion: kind === 'blue' ? 0.16 : 0.18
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
      if (interactive) {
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

// Travelling WebGL2 Liquid Glass v4.0 lens for Sign In | Create Account tabs
function attachAuthTabLens(engine, track) {
  if (!track) return null;
  const tabBtns = Array.from(track.querySelectorAll('.rp-auth-tab')).filter(
    (b) => getComputedStyle(b).display !== 'none'
  );
  if (tabBtns.length < 2) return null;

  const trackSurf = attachAuthSurface(engine, track, 'track');

  const lensEl = document.createElement('span');
  lensEl.className = 'rp-auth-glass-lens';
  lensEl.setAttribute('aria-hidden', 'true');
  lensEl.style.cssText = [
    'position:absolute',
    'top:3px',
    'left:3px',
    'height:calc(100% - 6px)',
    'border-radius:9px',
    'pointer-events:none',
    'z-index:1',
    'overflow:visible',
    'will-change:transform,width'
  ].join(';');
  track.prepend(lensEl);

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.setAttribute('data-lg-v4-canvas', '');
  canvas.setAttribute('data-auth-glass', 'lens');
  canvas.style.cssText = [
    'position:absolute',
    'pointer-events:none',
    'z-index:-1',
    'display:block',
    'background:transparent',
    'width:0',
    'height:0',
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
  const posW = { x: 100, v: 0 };
  let targetX = 0;
  let targetW = 100;
  let h = 32;
  let darkGlass = isDark();
  let sampled = false;
  let lastFill = '';

  const measure = (snap = false) => {
    const activeBtn = track.querySelector('.rp-auth-tab.active') || tabBtns[0];
    const tr = track.getBoundingClientRect();
    const br = activeBtn.getBoundingClientRect();
    if (br.width < 12 || tr.width < 24) return;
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
      const a = stepSpring(posX, targetX, { omega: (2 * Math.PI) / cfg.response, zeta: cfg.damping }, dt);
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
      if (refresh || !sampled || isDark() !== darkGlass) measure(false);
      const lw = Math.max(24, posW.x);
      const lh = Math.max(24, h);
      const darkNow = isDark();
      const face = faceOf((typeof darkNow !== "undefined" ? darkNow : dark) ? "frosted" : "hybrid", lw, lh, darkNow, true, 0.28);
      face.kitLight = undefined;
      if (typeof darkNow !== "undefined" && darkNow) { face.follow = 0; face.hairline = 0; face.hairlineCap = 0; face.split = 0; face.shine = 0.045; face.sheen = 0.015; face.lift = 0.14; face.gain = 0.34; face.curve = 0.10; }
      face.follow = 0;
      face.shadow = darkNow
        ? { y: 3, sigma: 8, alpha: 0.40 }
        : { y: 2, sigma: 7, alpha: 0.14 };
      if (!darkNow) {
        face.lift = 0.995;
        face.gain = 0.08;
        face.curve = 0.05;
        face.shine = 0.44;
        face.sheen = 0.20;
        face.hairline = 0.50;
        face.hairlineCap = 0.34;
      } else {
        face.lift = 0.18;
        face.gain = 0.70;
        face.curve = 0.26;
        face.shine = 0.32;
        face.sheen = 0.03;
        face.hairline = 0.035;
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
        radius: 9,
        bodyX: 0,
        bezel: Math.min(DESIGN_HEIGHT * 0.40, (9 / Math.max(unit, 0.01)) * 1.15),
        face,
        shadow: 0,
        shadowSoftness: 16,
        shadowOffset: 6,
        strength: 1,
        color: mixRgb(baseSurface, [1, 1, 1], 0.24),
        surface: baseSurface,
        edgeClear: (typeof darkGlass !== "undefined" && darkGlass) ? 0.0 : (0.34),
        ...(darkGlass ? { rim: 0, fresnel: 0, bezelShine: 0, borderAlpha: 0 } : {}),
        cursorLight: false,
        pointerLight: false,
        refraction: {
          paint: (back) => {
            back.translate(padX, padTop);
            const key = `${darkNow ? 'd' : 'l'}:${Math.round(lw)}x${Math.round(lh)}`;
            const changed = key !== lastFill;
            lastFill = key;
            paintAuthBackdrop(back, lw, lh, padX, padTop, padBottom, darkNow, 'lens');
            return changed;
          },
          refract: 44,
          magnify: 0.05,
          dispersion: 0.18
        }
      };
    },
    drawn() {}
  };

  engine.add(lensView);

  const onTabTrigger = () => {
    requestAnimationFrame(() => {
      measure(false);
      engine.light(lensView, { press: true });
      lensView.dirty = true;
      engine.wake();
    });
  };
  const tabObs = new MutationObserver(onTabTrigger);
  track.querySelectorAll('.rp-auth-tab').forEach((btn) => {
    tabObs.observe(btn, { attributes: true, attributeFilter: ['class'] });
    btn.addEventListener('click', onTabTrigger);
  });

  return {
    markDirty() {
      trackSurf?.markDirty();
      measure(false);
      lastFill = '';
      lensView.dirty = true;
    },
    destroy() {
      tabObs.disconnect();
      track.querySelectorAll('.rp-auth-tab').forEach((btn) => {
        btn.removeEventListener('click', onTabTrigger);
      });
      engine.remove(lensView);
      lensEl.remove();
      trackSurf?.destroy();
      track.removeAttribute('data-tabs-glass-ready');
    }
  };
}

export function destroyAuthModalGlassV4() {
  if (!_state) return;
  _state.themeObs?.disconnect();
  _state.groupObs?.disconnect();
  _state.resizeObs?.disconnect();
  window.removeEventListener('rp-theme-changed', _state.onTheme);
  window.removeEventListener('resize', _state.onResize);
  _state.surfaces.forEach((s) => s.destroy());
  _state.tabLens?.destroy();
  _state = null;
}

export function initAuthModalGlassV4(modalEl) {
  const modal = modalEl || document.getElementById('rp-auth-modal');
  const card = modal?.querySelector('.rp-auth-modal-card');
  if (!modal || !card || !canUseWebGL2()) return { mounted: false };

  destroyAuthModalGlassV4();
  const engine = getGlassEngine();
  if (!engine) return { mounted: false };

  const surfaces = [];
  const mount = (el, kind) => {
    const inst = attachAuthSurface(engine, el, kind);
    if (inst) surfaces.push(inst);
  };

  mount(card, 'dialog');
  mount(card.querySelector('#rp-auth-close'), 'circle');
  card.querySelectorAll('.rp-input-wrap').forEach((wrap) => {
    if (wrap.offsetWidth > 0 && wrap.offsetHeight > 0) mount(wrap, 'input');
  });
  mount(card.querySelector('#rp-auth-submit'), 'blue');
  mount(card.querySelector('#rp-auth-google'), 'button');

  // Attach glass lazily to the Full Name input when Create Account tab makes it visible
  const nameGroup = card.querySelector('#rp-group-name');
  let groupObs = null;
  if (nameGroup) {
    groupObs = new MutationObserver(() => {
      const wrap = nameGroup.querySelector('.rp-input-wrap');
      if (wrap && wrap.offsetWidth > 0 && !wrap.querySelector(':scope > canvas[data-lg-v4-canvas]')) {
        mount(wrap, 'input');
        engine.wake();
      }
    });
    groupObs.observe(nameGroup, { attributes: true, attributeFilter: ['style', 'class'] });
  }

  const tabLens = attachAuthTabLens(engine, card.querySelector('#rp-auth-tabs'));

  const onTheme = () => {
    surfaces.forEach((s) => s.markDirty());
    tabLens?.markDirty();
    engine.wake();
  };
  const onResize = () => {
    surfaces.forEach((s) => s.markDirty());
    tabLens?.markDirty();
    engine.wake();
  };

  // Track dynamic card height changes (Sign In <-> Create Account <-> Forgot password, alerts)
  let resizeObs = null;
  if (typeof ResizeObserver !== 'undefined') {
    resizeObs = new ResizeObserver(() => {
      surfaces.forEach((s) => s.markDirty());
      tabLens?.markDirty();
      engine.wake();
    });
    resizeObs.observe(card);
  }

  const themeObs = new MutationObserver(onTheme);
  themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  window.addEventListener('rp-theme-changed', onTheme);
  window.addEventListener('resize', onResize, { passive: true });

  _state = { engine, surfaces, tabLens, themeObs, groupObs, resizeObs, onTheme, onResize };
  engine.wake();

  return { mounted: true, count: surfaces.length + (tabLens ? 2 : 0) };
}
