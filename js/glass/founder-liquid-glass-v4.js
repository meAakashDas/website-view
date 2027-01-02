// ============================================================================
// risePaisa: Founder Profile (/aakash-das)
// Pure #FFFFFF Liquid Glass v4.0 Engine (Vanilla JS)
// Direct integration of bilalgursen/liquid-glass v4.0 (MIT License)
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
  if (!document.querySelector('link[href*="founder-hub-v4.css"]') && !document.getElementById('rp-founder-hub-v4-css-link')) {
    const link = document.createElement('link');
    link.id = 'rp-founder-hub-v4-css-link';
    link.rel = 'stylesheet';
    link.href = 'css/pages/founder-hub-v4.css';
    document.head.appendChild(link);
  }
  if (!document.getElementById('rp-founder-v4-runtime-styles')) {
    const s = document.createElement('style');
    s.id = 'rp-founder-v4-runtime-styles';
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

function buildLiquidFace(surface, width, height, dark, floating, amount, role = 'control') {
  const face = faceOf(surface, width, height, dark, floating, amount);
  face.squircle = true;

  if (role === 'card') {
    face.bezel = Math.min(22, Math.max(12, Math.min(width, height) * 0.22));
    face.shadow = dark
      ? { y: 12, sigma: 24, alpha: 0.48 }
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
      : { y: 8, sigma: 18, alpha: 0.18 };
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
    getSurface = () => opts.surface || 'hybrid',
    tintAmount = 0.30,
    tintColor = null,
    floating = false,
    swell = false,
    pull = false,
    role = 'control',
    refractBase = 54,
    refractPress = 36,
    dispersion = 0.24,
    reflectionEnabled = true,
    cursorLight = false,
    pointerLight = false,
    backdropRoot = document.getElementById('app') || document.body
  } = opts;

  const canvas = document.createElement('canvas');
  canvas.setAttribute('data-lg-v4-canvas', '');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.width = '0px';
  canvas.style.height = '0px';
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
    if (typeof raw === 'string' && raw.trim()) {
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
      if (refresh || !sampled || isDark() !== darkGlass) readStyle();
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
      const face = curSurface !== 'liquid'
        ? buildLiquidFace(curSurface, w, h, darkGlass, floating, tintAmount, role)
        : undefined;
      if (face && tintRgb) face.tint = tintRgb;

      const faceRoom = face ? Math.ceil(1.6 * Math.max(FROSTED.frost, face.frost ?? 0, face.shadow.sigma)) + 4 : 0;
      const maxPad = role === 'card' ? 32 : 24;
      const padX = Math.max(8, Math.min(maxPad, faceRoom));
      const padTop = Math.max(6, Math.min(maxPad - 2, faceRoom));
      const padBottom = Math.max(8, Math.min(maxPad + 6, faceRoom + (face ? Math.ceil(face.shadow.y) : 10)));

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
      const canMirror = Boolean(reflectionEnabled && (curSurface === 'clear' || curSurface === 'hybrid' || curSurface === 'frosted'));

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
            const darkNow = isDark();
            const fill = darkNow ? 'rgb(11 12 16)' : 'rgb(255 255 255)';
            const changed = fill !== lastFill || darkNow !== darkGlass;
            lastFill = fill;
            back.fillStyle = fill;
            back.fillRect(-padX, -padTop, w + 2 * padX, h + padTop + padBottom);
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

export function initFounderLiquidGlassV4() {
  destroyFounderLiquidGlassV4();
  if (!document.getElementById('aakash-hero')) return null;

  COHESION.on = true;
  ensureStyles();
  const engine = canUseWebGL2() ? getGlassEngine() : null;
  if (!engine) return null;

  const backdropRoot = document.getElementById('app') || document.body;
  const allowHoverFx = !isCoarseTouch();

  const frostedSurface = () => 'frosted';
  const hybridSurface = () => ((document.documentElement.getAttribute('data-theme') === 'dark') ? 'frosted' : 'hybrid');
  const clearSurface = () => ((document.documentElement.getAttribute('data-theme') === 'dark') ? 'frosted' : 'clear');

  const cardTintFor = () => (isDark() ? 'rgba(24, 27, 35, 0.90)' : 'rgba(255, 255, 255, 0.80)');
  const pillTintFor = () => (isDark() ? 'rgba(32, 36, 46, 0.92)' : 'rgba(255, 255, 255, 0.84)');
  const badgeTintFor = () => (isDark() ? 'rgba(59, 130, 246, 0.18)' : 'rgba(240, 246, 255, 0.88)');
  const blueCtaTintFor = () => 'rgba(10, 132, 255, 0.96)';
  const greenCtaTintFor = () => 'rgba(40, 199, 111, 0.94)';

  const specs = [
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
        dispersion: 0.24,
        backdropRoot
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
        dispersion: 0.30,
        backdropRoot
      }
    },
    {
      sel: '#navbar .nav-cta, .founder-cta-row .btn-primary',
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
        backdropRoot
      }
    },
    {
      sel: '.founder-cta-row .btn-whatsapp, #aakash-contact-section .btn-whatsapp',
      opts: {
        getSurface: clearSurface,
        role: 'accent',
        tintAmount: 0.22,
        tintColor: greenCtaTintFor,
        floating: true,
        swell: allowHoverFx,
        pull: allowHoverFx,
        cursorLight: false,
        pointerLight: false,
        reflectionEnabled: false,
        refractBase: 36,
        refractPress: 24,
        dispersion: 0.16,
        backdropRoot
      }
    },
    {
      sel: '#aakash-hero, .timeline-card, .edu-card, .project-card, .skill-group-card, .impact-stat-card, #app .article-card, #app .entity-fact-set, #aakash-about-section .card, #aakash-contact-section a.card, #aakash-disclaimer .container > div',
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
        dispersion: 0.22,
        backdropRoot
      }
    },
    {
      sel: '.founder-hero-badge, #app .section-eyebrow',
      opts: {
        getSurface: hybridSurface,
        role: 'control',
        tintAmount: 0.26,
        tintColor: badgeTintFor,
        floating: true,
        swell: false,
        pull: false,
        cursorLight: false,
        pointerLight: false,
        reflectionEnabled: false,
        refractBase: 48,
        dispersion: 0.22,
        backdropRoot
      }
    },
    {
      sel: '.founder-cred-pill, .social-icon-btn, .founder-cta-row .btn-secondary, #aakash-contact-section .btn-secondary, #aakash-contact-section .btn-ghost, .advisor-capsule-float, .footer .footer-social a, .footer .footer-bottom .nepali-tag',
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
        dispersion: 0.26,
        backdropRoot
      }
    }
  ];

  const entries = [];
  const entryByHost = new Map();
  const pendingEntries = new Set();
  let resizeRaf = 0;
  let syncRaf = 0;

  const io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver((obs) => {
    const darkNow = isDark();
    let wake = false;
    for (const item of obs) {
      const entry = entryByHost.get(item.target);
      if (!entry) continue;
      const wasVis = entry.view.visible;
      entry.view.visible = item.isIntersecting;
      if (item.isIntersecting) {
        if (entry.lastDark !== darkNow || entry.needsRefresh) {
          entry.lastDark = darkNow;
          entry.needsRefresh = false;
          entry.invalidate();
        }
        if (!wasVis) wake = true;
      }
    }
    if (wake) engine.wake();
  }, { rootMargin: '1600px 0px' }) : null;

  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver((obs) => {
    for (const item of obs) {
      const entry = entryByHost.get(item.target);
      if (entry && entry.host.isConnected) {
        if (entry.view.visible) {
          pendingEntries.add(entry);
        } else {
          entry.needsRefresh = true;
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
        if (el.closest('[hidden]')) return;
        if (el.offsetWidth < 12 || el.offsetHeight < 12 || el.offsetHeight > 2200) return;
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

  const appEl = document.getElementById('app');
  const domObs = new MutationObserver(scheduleSync);
  if (appEl) domObs.observe(appEl, { childList: true, subtree: true });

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

  _state = {
    entries,
    cleanups: [
      () => {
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
      }
    ]
  };
  return _state;
}

export function destroyFounderLiquidGlassV4() {
  if (!_state) return;
  const s = _state;
  _state = null;
  s.cleanups.forEach((fn) => { try { fn(); } catch {} });
  s.entries.forEach((e) => { try { e.destroy(); } catch {} });
}
