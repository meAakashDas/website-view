// ============================================================================
// risePaisa: Blog Hub Authentic Liquid Glass v4.0 Runtime
// Direct vanilla-JS integration of bilalgursen/liquid-glass v4.0 (MIT License)
// Source: https://github.com/bilalgursen/liquid-glass
//
// Strictly budgeted for 60fps & zero glitch/lag on Desktop, Tablet & Mobile:
// - Real WebGL2 GlassCard (exact faceOf() + glass-adapt.js) ONLY on the
//   strategic showcase surfaces (Featured Lead Story overlay, Masthead stats
//   pill, and Academy Reading-List Bridge) — ~3-5 canvases total instead of 19!
// - Real WebGL2 GlassButton (swell + GLOW + gel pull) on Featured & Bridge CTAs
// - Exact GlassTabBar spring flex motion (createTabBarMotion) on Category Tabs
//   and Grid / List view switcher
// - Exact GlassCounter 3D spinning digit drums (createGlassCounter) for live
//   article count, saved count, and total read time
// - Full keyboard, ARIA, light/dark theme, and prefers-reduced-motion support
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
  rgbCss,
  stepSpring,
  surfaceColorOf
} from '../../assets/vendor/liquidglass-v4/engine.js';
import { drawAround, drawDom } from '../../assets/vendor/liquidglass-v4/dom-snapshot.js';
import { createAdapting, readLevels } from '../../assets/vendor/liquidglass-v4/glass-adapt.js';
import { FROSTED, faceOf } from '../../assets/vendor/liquidglass-v4/glass-surface.js';
import { createTabBarMotion } from '../../assets/vendor/liquidglass-v4/glass-tab-bar-motion.js';
import { COUNTER_CSS, createGlassCounter } from '../../assets/vendor/liquidglass-v4/glass-counter.js';

let _blogV4Cleanup = null;

function isDark() {
  return document.documentElement.getAttribute('data-theme') === 'dark';
}

function prefersReducedMotion() {
  return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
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

function injectBlogV4Styles() {
  if (document.getElementById('rp-blog-v4-runtime-styles')) return;
  const style = document.createElement('style');
  style.id = 'rp-blog-v4-runtime-styles';
  style.textContent = `
${TEMPO_CSS}
${COUNTER_CSS}

body.is-blog-v4 [data-glass-host] {
  isolation: isolate;
  -webkit-tap-highlight-color: transparent;
}
body.is-blog-v4 [data-glass-host]:not(.rp-blog-featured-panel) {
  position: relative;
}
body.is-blog-v4 [data-glass-host][data-glass-ready] {
  background: transparent !important;
  background-image: none !important;
  border-color: transparent !important;
  box-shadow: none !important;
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
}
body.is-blog-v4 [data-glass-host] > canvas[data-lg-v4-canvas] {
  position: absolute;
  pointer-events: none;
  z-index: -1;
  display: block;
}
body.is-blog-v4 [data-glass-host]:focus-visible {
  outline: 2px solid #0071E3;
  outline-offset: 2px;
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

function safeResolveColor(engine, raw, dark) {
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const c = engine.resolveColor(raw.trim());
      if (Array.isArray(c) && c.length >= 3) return c;
    } catch {}
  }
  return dark ? [0.06, 0.08, 0.14, 1] : [0.96, 0.97, 0.99, 1];
}

function attachBlogGlassView(engine, host, opts = {}) {
  const {
    material = 'clear',
    surface = 'frosted',
    tintAmount = 0.56,
    tintColor = null,
    floating = false,
    swell = false,
    pull = false,
    adaptive = false,
    backdropRoot = document.body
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
  let color = [[0, 0.443, 0.89], [0, 0.443, 0.89]];
  let colorT = 1;
  let sampled = false;
  let darkGlass = isDark();
  let hovered = false;
  let pressed = false;
  let ready = false;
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

  let adapting = adaptive && clear ? createAdapting((typeof surface === 'function' ? surface() : surface) === 'clear', darkGlass) : null;
  let adaptingDark = darkGlass;
  let readAt = 0;
  let tintRgb = null;

  const getSurface = () => (typeof surface === 'function' ? surface() : surface);

  const refreshTint = () => {
    if (!clear || !tintColor) {
      tintRgb = null;
      return;
    }
    const raw = typeof tintColor === 'function' ? tintColor(isDark()) : tintColor;
    if (typeof raw !== 'string' || !raw.trim()) {
      tintRgb = null;
      return;
    }
    const tc = safeResolveColor(engine, raw, isDark());
    tintRgb = { color: [tc[0], tc[1], tc[2]], alpha: tc[3] };
  };
  refreshTint();

  const maxScale = () => Math.max(1.01, Math.min(1.10, 1 + 10 / Math.max(w, h, 20)));

  const onEnter = () => { if (!swell) return; hovered = true; view.dirty = true; engine.wake(); };
  const onLeave = () => { if (!swell) return; hovered = false; pressed = false; view.dirty = true; engine.wake(); };
  const onDown = () => { if (!swell) return; pressed = true; view.dirty = true; engine.wake(); };
  const onUp = () => { if (!swell) return; pressed = false; view.dirty = true; engine.wake(); };

  if (swell) {
    host.addEventListener('pointerenter', onEnter);
    host.addEventListener('pointerleave', onLeave);
    host.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onUp, { passive: true });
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
    const sc = safeResolveColor(engine, surfCss, isDark());
    baseSurface = [sc[0], sc[1], sc[2]];

    const dark = isDark();
    const curSurf = getSurface();
    if (dark !== darkGlass || (adaptive && clear && dark !== adaptingDark)) {
      darkGlass = dark;
      adaptingDark = dark;
      adapting = adaptive && clear ? createAdapting(curSurf === 'clear', dark) : null;
      page.stale = true;
    }
    // Always re-resolve tint on style refresh so offscreen hosts stay theme-accurate
    refreshTint();

    if (!clear) {
      const raw = typeof tintColor === 'function' ? tintColor(dark) : (tintColor || cs.backgroundColor);
      const bg = safeResolveColor(engine, raw, dark);
      const next = bg[3] > 0.05 ? mixRgb(baseSurface, [bg[0], bg[1], bg[2]], bg[3]) : [0, 0.443, 0.89];
      const now = sampled ? mixRgb(color[0], color[1], colorT) : next;
      const changed = sampled && now.some((v, i) => Math.abs(v - next[i]) > 0.004);
      color = [now, next];
      colorT = changed ? 0 : 1;
      sampled = true;
    } else {
      sampled = true;
    }

    if (needsReadyToggle) {
      host.setAttribute('data-glass-ready', '');
      void getComputedStyle(host).backgroundColor;
      host.style.transition = prevTrans;
    }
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
      const targetScale = !swell ? 1 : down ? Math.min(1.06, maxScale()) : hov ? Math.min(1.028, maxScale()) : 1;
      const a = stepSpring(press, down ? 1 : 0, SPRINGS.press, dt);
      const b = stepSpring(growX, hov, SPRINGS.hoverX, dt);
      const c = stepSpring(growY, hov, SPRINGS.hoverY, dt);
      const d = stepSpring(scale, targetScale, SPRINGS.press, dt);
      if (swell) view.grow = clamp(scale.x, 0.92, 1.12);
      if (colorT < 1) {
        colorT = Math.min(1, colorT + dt * 5);
        view.dirty = true;
      }
      const moving = a || b || c || d || answering || colorT < 1;
      if (moving) view.dirty = true;
      return moving;
    },
    lens(refresh) {
      if (!host.isConnected) return null;
      if (refresh || !sampled) readStyle();
      if (w < 2 || h < 2) return null;

      const p = clamp(press.x, -0.1, 1.1);
      const s = Math.max(0.5, scale.x);
      const k = !swell ? 1 : lerp(1, Math.min(1.06, maxScale()), p) / s;
      const grow = !swell ? 0 : (h * 0.028) / s;
      const hy = (h / 2) * k + grow * growY.x;
      const hx = (w / 2) * k + grow * growX.x;
      const px = view.pulled?.sx ?? 1;
      const py = view.pulled?.sy ?? 1;

      const curSurf = getSurface();
      const isFace = curSurf !== 'liquid';
      const face = isFace ? faceOf(curSurf, w, h, darkGlass, floating, tintAmount) : undefined;
      if (face) {
        face.squircle = true;
        if (tintRgb) face.tint = tintRgb;
        if (adapting) adapting.apply(face);
      }

      const faceRoom = face ? Math.ceil(2.2 * Math.max(FROSTED.frost, face.frost ?? 0, face.shadow.sigma)) + 4 : 0;
      const padX = Math.max(10, faceRoom);
      const padTop = Math.max(10, faceRoom);
      const padBottom = Math.max(14, faceRoom + (face ? Math.ceil(face.shadow.y) : 12));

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
      const bevel = lerp(DESIGN_HEIGHT * 0.36, 52, clamp(press.x));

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
        bezel: corner === null ? bevel : Math.min(bevel, (radius / Math.max(unit, 0.01)) * 1.1),
        band: corner === null ? undefined : bevel * 0.32,
        face,
        shadow: face ? 0 : 0.14 * lerp(0.6, 1, clamp(press.x)),
        shadowSoftness: 28,
        shadowOffset: 16,
        strength: 1,
        color: mixRgb(color[0], color[1], colorT),
        surface: baseSurface,
        edgeClear: 0.2,
        ...(darkGlass ? { rim: 0, fresnel: 0, bezelShine: 0, borderAlpha: 0 } : {}),
        cursorLight: false,
        pointerLight: false,
        reflection: !clear || getSurface() === 'frosted'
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
                    skip: (el) => el === host || el.hasAttribute('data-glass-skip') || el.hasAttribute('data-lg-v4-canvas') || (host.contains(el) && el !== host),
                    onStale: () => { page.stale = true; view.dirty = true; engine.wake(); },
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
              refract: lerp(40, 34, clamp(press.x)),
              magnify: 0,
              dispersion: 0.14,
              blurCenter: 0.35,
              blurEdge: 1.8,
              frost: face ? 0 : 0.45,
              blur: face ? (face.frost ?? FROSTED.frost) : 6,
              radial: !swell ? 0.055 : undefined
            },
        screenX: rect.left + rect.width / 2,
        screenY: rect.top + rect.height / 2,
        scale: rect.width / Math.max(w * px, 1e-3)
      };
    },
    drawn() {
      if (ready) return;
      ready = true;
      host.setAttribute('data-glass-ready', '');
    },
    lost() {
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
      darkGlass = isDark();
      refreshTint();
      page.stale = true;
      sampled = false;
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
      try { canvas.remove(); } catch {}
    }
  };
}

/**
 * Exact GlassTabBar / GlassTabs flex lens motion controller (vanilla JS port)
 */
export function attachGlassLensBar(group, itemSelector, { onSelect } = {}) {
  if (!group) return null;
  const reduced = prefersReducedMotion();
  let lens = group.querySelector(':scope > .rp-blog-lens');
  if (!lens) {
    lens = document.createElement('span');
    lens.className = 'rp-blog-lens';
    lens.setAttribute('aria-hidden', 'true');
    group.insertBefore(lens, group.firstChild);
  }

  const getTabs = () => Array.from(group.querySelectorAll(itemSelector));
  const measure = () => {
    const tabs = getTabs();
    const w = group.scrollWidth || group.offsetWidth;
    const h = group.offsetHeight || 40;
    const slots = tabs.map((btn) => ({
      x: btn.offsetLeft + btn.offsetWidth / 2,
      w: btn.offsetWidth,
      off: Boolean(btn.disabled)
    }));
    return { w, h, slots };
  };

  let motion = createTabBarMotion(measure(), Math.max(0, getTabs().findIndex(b => b.classList.contains('active'))));
  let rafId = 0;
  let lastT = 0;
  let dragging = false;
  let dragStartX = 0;
  let dragMoved = false;

  const paint = (frame) => {
    const hPad = 4;
    const baseH = Math.max(28, (group.offsetHeight || 40) - hPad * 2);
    const lx = frame.lens.x - frame.lens.w / 2;
    const ly = hPad - frame.lens.grow * 0.14;
    lens.style.width = `${Math.max(0, frame.lens.w).toFixed(1)}px`;
    lens.style.height = `${(baseH + frame.lens.grow * 0.28).toFixed(1)}px`;
    lens.style.transform = `translate3d(${lx.toFixed(1)}px, ${ly.toFixed(1)}px, 0) scaleY(${frame.lens.sy.toFixed(3)})`;
    lens.style.opacity = '1';
    if (frame.up > 0.14 && !reduced) {
      lens.setAttribute('data-moving', '1');
      group.setAttribute('data-lens-moving', '1');
    } else {
      lens.removeAttribute('data-moving');
      group.removeAttribute('data-lens-moving');
    }
  };

  const applyImmediate = (idx) => {
    const tabs = getTabs();
    const btn = tabs[idx];
    if (!btn || btn.offsetWidth === 0) return;
    motion.layout(measure());
    motion.rest(idx);
    paint({
      lens: { x: btn.offsetLeft + btn.offsetWidth / 2, w: btn.offsetWidth, grow: 0, sy: 1 },
      up: 0,
      moving: false
    });
  };

  const tick = (now) => {
    const dt = Math.min(0.032, Math.max(0.001, (now - (lastT || now)) / 1000));
    lastT = now;
    const frame = motion.step(dt);
    paint(frame);
    if (frame.moving && !reduced) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = 0;
      lastT = 0;
    }
  };

  const wake = () => {
    if (reduced) {
      const activeIdx = Math.max(0, getTabs().findIndex(b => b.classList.contains('active')));
      applyImmediate(activeIdx);
      return;
    }
    if (!rafId) rafId = requestAnimationFrame(tick);
  };

  const selectIndex = (idx) => {
    const tabs = getTabs();
    if (idx < 0 || idx >= tabs.length) return;
    motion.layout(measure());
    motion.select(idx);
    wake();
  };

  const isScrollable = () => group.scrollWidth > group.clientWidth + 6;

  const onClick = (e) => {
    const btn = e.target.closest(itemSelector);
    if (!btn || !group.contains(btn)) return;
    const idx = getTabs().indexOf(btn);
    if (idx >= 0) selectIndex(idx);
  };

  const onPointerDown = (e) => {
    if (reduced || e.button !== 0 || isScrollable()) return;
    const btn = e.target.closest(itemSelector);
    if (!btn || !group.contains(btn)) return;
    const rect = group.getBoundingClientRect();
    dragging = true;
    dragMoved = false;
    dragStartX = e.clientX;
    motion.layout(measure());
    motion.press({ x: e.clientX - rect.left + group.scrollLeft, y: e.clientY - rect.top });
    wake();
  };

  const onPointerMove = (e) => {
    if (!dragging) return;
    const dx = e.clientX - dragStartX;
    if (!dragMoved && Math.abs(dx) < 6) return;
    dragMoved = true;
    const rect = group.getBoundingClientRect();
    motion.move({ x: e.clientX - rect.left + group.scrollLeft, y: e.clientY - rect.top });
    wake();
  };

  const onPointerUp = () => {
    if (!dragging) return;
    const wasDrag = dragMoved;
    dragging = false;
    dragMoved = false;
    const chosen = motion.release(wasDrag);
    wake();
    if (wasDrag) {
      const btn = getTabs()[chosen];
      if (btn && !btn.classList.contains('active')) {
        if (onSelect) onSelect(btn, chosen);
        else btn.click();
      }
    }
  };

  const onKeyDown = (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    const tabs = getTabs();
    const cur = tabs.indexOf(document.activeElement);
    if (cur < 0 || tabs.length < 2) return;
    let next = cur;
    if (e.key === 'ArrowRight') next = (cur + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') next = (cur - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tabs.length - 1;
    if (next !== cur) {
      e.preventDefault();
      tabs[next].focus();
      tabs[next].click();
    }
  };

  const ro = new ResizeObserver(() => {
    const idx = Math.max(0, getTabs().findIndex(b => b.classList.contains('active')));
    applyImmediate(idx);
  });
  ro.observe(group);

  group.addEventListener('click', onClick);
  group.addEventListener('keydown', onKeyDown);
  group.addEventListener('pointerdown', onPointerDown, { passive: true });
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerup', onPointerUp, { passive: true });
  window.addEventListener('pointercancel', onPointerUp, { passive: true });

  // Measure immediately & again once webfonts finish settling
  const initIdx = Math.max(0, getTabs().findIndex(b => b.classList.contains('active')));
  requestAnimationFrame(() => applyImmediate(initIdx));
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (!group.isConnected) return;
      const curIdx = Math.max(0, getTabs().findIndex(b => b.classList.contains('active')));
      applyImmediate(curIdx);
    }).catch(() => {});
  }

  return {
    sync(idx) {
      const targetIdx = typeof idx === 'number' ? idx : Math.max(0, getTabs().findIndex(b => b.classList.contains('active')));
      selectIndex(targetIdx);
    },
    destroy() {
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      group.removeEventListener('click', onClick);
      group.removeEventListener('keydown', onKeyDown);
      group.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      group.removeAttribute('data-lens-moving');
      try { lens.remove(); } catch {}
    }
  };
}

/**
 * Exact GlassCounter spinning digit drum wrapper (preserves sr-only raw text)
 */
export function attachBlogCounter(el, initialValue = 0) {
  if (!el) return null;
  const raw = document.createElement('span');
  raw.className = 'rp-blog-gc-sr';
  raw.textContent = String(initialValue);

  const reelWrap = document.createElement('span');
  reelWrap.className = 'rp-blog-gc-reel';
  reelWrap.setAttribute('aria-hidden', 'true');

  el.textContent = '';
  el.appendChild(reelWrap);
  el.appendChild(raw);

  const ctrl = createGlassCounter(reelWrap, String(initialValue), initialValue, { follow: true });
  return {
    set(val) {
      const n = Number(val) || 0;
      const str = String(n);
      raw.textContent = str;
      ctrl.update(str, n);
    },
    destroy() {
      try { ctrl.destroy(); } catch {}
    }
  };
}

function isCoarseTouch() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches);
}

function ensureBlogHubCss() {
  if (typeof document === 'undefined') return;
  const existing = document.querySelector('link[href*="blog-hub-v4.css"]');
  if (!existing && !document.getElementById('rp-blog-hub-v4-css-link')) {
    const link = document.createElement('link');
    link.id = 'rp-blog-hub-v4-css-link';
    link.rel = 'stylesheet';
    link.href = 'css/pages/blog-hub-v4.css';
    document.head.appendChild(link);
  }
}

function buildHubLiquidFace(surface, width, height, dark, floating, amount, role = 'control') {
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
  return face;
}

function attachBlogHubGlassView(engine, host, opts = {}) {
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
        ? buildHubLiquidFace(curSurface, w, h, darkGlass, floating, tintAmount, role)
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

/**
 * Initialize authentic bilalgursen/liquid-glass v4.0 WebGL2 surfaces on /blog.
 */
export function initBlogLiquidGlassV4() {
  destroyBlogLiquidGlassV4();
  const root = document.getElementById('blog-page-root');
  if (!root) return;

  COHESION.on = true;
  ensureBlogHubCss();
  document.body.classList.add('is-blog-v4');
  injectBlogV4Styles();

  const cleanups = [];
  const entries = [];
  const entryByHost = new Map();
  const engine = canUseWebGL2() ? getGlassEngine() : null;

  if (engine) {
    const backdropRoot = document.getElementById('app') || document.body;
    const allowHoverFx = !isCoarseTouch();

    const frostedSurface = () => 'frosted';
    const hybridSurface = () => ((document.documentElement.getAttribute('data-theme') === 'dark') ? 'frosted' : 'hybrid');
    const clearSurface = () => ((document.documentElement.getAttribute('data-theme') === 'dark') ? 'frosted' : 'clear');

    const cardTintFor = () => (isDark() ? 'rgba(24, 27, 35, 0.90)' : 'rgba(255, 255, 255, 0.80)');
    const pillTintFor = () => (isDark() ? 'rgba(32, 36, 46, 0.92)' : 'rgba(255, 255, 255, 0.84)');
    const blueCtaTintFor = () => 'rgba(10, 132, 255, 0.96)';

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
          backdropRoot
        }
      },
      {
        sel: '#blog-page-root .rp-blog-card',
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
          dispersion: 0.26,
          backdropRoot
        }
      }
    ];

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
          const entry = attachBlogHubGlassView(engine, el, spec.opts);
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

    cleanups.push({
      destroy() {
        if (initRaf) cancelAnimationFrame(initRaf);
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
        for (const entry of entries) {
          try { entry.destroy(); } catch {}
        }
      }
    });
  }

  _blogV4Cleanup = () => {
    for (const c of cleanups) {
      try { c.destroy(); } catch {}
    }
    document.body.classList.remove('is-blog-v4');
  };
}

export function destroyBlogLiquidGlassV4() {
  if (!_blogV4Cleanup) return;
  const fn = _blogV4Cleanup;
  _blogV4Cleanup = null;
  fn();
}

// ── Individual Blog Article (/blog/:slug) Liquid Glass v4.0 Runtime ──
let _blogPostV4Cleanup = null;

function ensureBlogPostCss() {
  if (typeof document === 'undefined') return;
  const existing = document.querySelector('link[href*="blog-post-v4.css"]');
  if (!existing && !document.getElementById('rp-blog-post-v4-css-link')) {
    const link = document.createElement('link');
    link.id = 'rp-blog-post-v4-css-link';
    link.rel = 'stylesheet';
    link.href = 'css/pages/blog-post-v4.css';
    document.head.appendChild(link);
  }
}

export function initBlogPostLiquidGlassV4() {
  destroyBlogPostLiquidGlassV4();
  const root = document.getElementById('post-page-root');
  if (!root) return;

  COHESION.on = true;
  ensureBlogPostCss();
  document.body.classList.add('is-blog-v4', 'is-blog-post-v4');
  injectBlogV4Styles();

  const cleanups = [];
  const entries = [];
  const entryByHost = new Map();
  const engine = canUseWebGL2() ? getGlassEngine() : null;

  if (engine) {
    const backdropRoot = document.getElementById('app') || document.body;
    const allowHoverFx = !isCoarseTouch();

    const frostedSurface = () => 'frosted';
    const hybridSurface = () => ((document.documentElement.getAttribute('data-theme') === 'dark') ? 'frosted' : 'hybrid');
    const clearSurface = () => ((document.documentElement.getAttribute('data-theme') === 'dark') ? 'frosted' : 'clear');

    const cardTintFor = () => (isDark() ? 'rgba(24, 27, 35, 0.90)' : 'rgba(255, 255, 255, 0.80)');
    const pillTintFor = () => (isDark() ? 'rgba(32, 36, 46, 0.92)' : 'rgba(255, 255, 255, 0.84)');
    const blueCtaTintFor = () => 'rgba(10, 132, 255, 0.96)';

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
        sel: '#navbar .nav-cta, #post-page-root .rp-post-callout-cta',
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
        sel: '#post-page-root .rp-post-rail-card, #post-page-root .rp-post-callout-card, #post-page-root .rp-post-sources-card, #post-page-root .rp-post-nav-card, #post-page-root .rp-post-related .rp-blog-card',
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
        sel: '#post-page-root #post-mobile-dock, .advisor-capsule-float, .footer .footer-social a, .footer .footer-bottom .nepali-tag',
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
          const entry = attachBlogHubGlassView(engine, el, spec.opts);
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

    cleanups.push({
      destroy() {
        if (initRaf) cancelAnimationFrame(initRaf);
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
        for (const entry of entries) {
          try { entry.destroy(); } catch {}
        }
      }
    });
  }

  _blogPostV4Cleanup = () => {
    for (const c of cleanups) {
      try { c.destroy(); } catch {}
    }
    document.body.classList.remove('is-blog-v4', 'is-blog-post-v4');
  };
}

export function destroyBlogPostLiquidGlassV4() {
  if (!_blogPostV4Cleanup) return;
  const fn = _blogPostV4Cleanup;
  _blogPostV4Cleanup = null;
  fn();
}
