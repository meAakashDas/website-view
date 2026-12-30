// ============================================================================
// risePaisa: Mobile Navbar Liquid Glass v4.0
// Direct vanilla-JS integration of bilalgursen/liquid-glass v4.0 (MIT License)
// Source: https://liquidglass.onemorethink.dev/docs/select
//
// 1. Makes the 3 mobile quick-action controls (#mobile-nav-courses,
//    #mobile-nav-my-courses, #mobile-nav-others) three separate real WebGL2
//    Liquid Glass pill buttons (zero outer shell, zero accidental cohesion melt).
// 2. Gives the #mobile-nav-others button + #mobile-others-menu dropdown the
//    authentic v4.0 Select animation: the list swells out of the button as
//    ONE continuous WebGL2 glass body, holds on by a peaked-falloff liquid neck
//    that stretches, thins into a thread, and snaps with spring recoil — and
//    plays smoothly in reverse when closing.
// ============================================================================
import {
  DESIGN_HEIGHT,
  GOOEY,
  SPRINGS,
  clamp,
  getGlassEngine,
  lerp,
  mixRgb,
  smooth,
  stepSpring
} from '../../assets/vendor/liquidglass-v4/engine.js';
import { drawAround } from '../../assets/vendor/liquidglass-v4/dom-snapshot.js';
import { faceOf } from '../../assets/vendor/liquidglass-v4/glass-surface.js';

let _state = null;

function isDark() {
  return document.documentElement.getAttribute('data-theme') === 'dark';
}

function isMobileViewport() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(max-width: 1023px)').matches;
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

// Pure #FFFFFF studio refraction backdrop in light mode (zero color wash)
// and deep obsidian sapphire-emerald depth in dark mode.
function paintNavBackdrop(ctx, lx, ly, w, h, padLeft, padTop, padRight, padBottom, dark) {
  const rw = w + padLeft + padRight;
  const rh = h + padTop + padBottom;
  if (dark) {
    const vw = Math.max(1, window.innerWidth || 390);
    const vh = Math.max(1, window.innerHeight || 844);
    ctx.fillStyle = '#000000';
    ctx.fillRect(-padLeft, -padTop, rw, rh);
    const arcs = [
      [0.18 * vw, 0.08 * vh, 0.65 * vw, 'rgba(0, 0, 0, 0)'],
      [0.86 * vw, 0.14 * vh, 0.52 * vw, 'rgba(0, 0, 0, 0)']
    ];
    // Pure solid #000000 in dark mode (skip zero-alpha radial gradients)
    return;
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-padLeft, -padTop, rw, rh);
  // Subtle neutral specular meniscus right along the glass perimeter on pure white
  const rim = ctx.createLinearGradient(0, -padTop, 0, h + padBottom);
  rim.addColorStop(0, 'rgba(15, 23, 42, 0.015)');
  rim.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
  rim.addColorStop(1, 'rgba(15, 23, 42, 0.035)');
  ctx.fillStyle = rim;
  ctx.fillRect(-padLeft, -padTop, rw, rh);
}

function buildPillFace(w, h, dark, active) {
  const face = faceOf(dark ? "frosted" : (active ? 'clear' : 'hybrid'), w, h, dark, true, active ? 0.24 : 0.30);
  if (active) {
    face.frost = 0;
    face.lift = 0;
    face.gain = 1;
    face.curve = 0;
    face.saturation = 1.28;
    face.shine = dark ? 0.30 : 0.36;
    face.sheen = dark ? 0.15 : 0.20;
    face.hairline = dark ? 0.28 : 0.42;
    face.hairlineCap = dark ? 0.08 : 0.26;
    face.split = 0.025;
    face.follow = 0;
    face.kitLight = undefined;
    face.shadow = dark
      ? { y: 5, sigma: 11, alpha: 0.42 }
      : { y: 4, sigma: 10, alpha: 0.22 };
  if (typeof dark !== "undefined" && dark) { face.follow = 0; face.kitLight = undefined; face.hairline = 0; face.hairlineCap = 0; face.split = 0; face.shine = 0.045; face.sheen = 0.015; }
    return face;
  }

  face.kitLight = undefined;
  face.follow = 0;
  face.shadow = dark
    ? { y: 4, sigma: 10, alpha: 0.36 }
    : { y: 4, sigma: 10, alpha: 0.115 };
  if (!dark) {
    face.lift = 0.96;
    face.gain = 0.14;
    face.curve = 0.08;
    face.shine = 0.44;
    face.sheen = 0.20;
    face.hairline = 0.50;
    face.hairlineCap = 0.34;
    face.split = 0.20;
  } else {
    face.lift = 0.11;
    face.gain = 0.64;
    face.curve = 0.28;
    face.shine = 0.075;
    face.sheen = 0.03;
    face.hairline = 0.035;
    face.hairlineCap = 0.012;
    face.split = 0.025;
  }
  if (typeof dark !== "undefined" && dark) { face.follow = 0; face.kitLight = undefined; face.hairline = 0; face.hairlineCap = 0; face.split = 0; face.shine = 0.045; face.sheen = 0.015; }
  return face;
}

function buildBlobMaterial(dark) {
  if (dark) {
    return {
      frost: 0.82,
      blur: 20,
      bendCurve: 1.55,
      bendDepth: 0.85,
      borderWidth: 1,
      borderAlpha: 0.16,
      borderShade: 1,
      color: [0.09, 0.09, 0.10],
      saturation: 1.18
    };
  }
  return {
    frost: 0.86,
    blur: 20,
    bendCurve: 1.55,
    bendDepth: 0.85,
    borderWidth: 1,
    borderAlpha: 0.45,
    borderShade: 1,
    color: [1, 1, 1],
    saturation: 1.12
  };
}

function attachMobilePill(engine, host, selectOpts = null) {
  const isSelect = Boolean(selectOpts && selectOpts.wrapper && selectOpts.menu);
  const wrapper = selectOpts?.wrapper || null;
  const menu = selectOpts?.menu || null;
  const menuItems = menu ? Array.from(menu.querySelectorAll('.nav-dropdown-item')) : [];

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.setAttribute('data-lg-v4-canvas', '');
  canvas.setAttribute('data-mobile-nav-canvas', isSelect ? 'select' : 'pill');
  canvas.style.cssText = [
    'position:absolute',
    'pointer-events:none',
    'z-index:-1',
    'display:block',
    'visibility:visible',
    'background:transparent',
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
  let active = host.classList.contains('active');
  let baseSurface = darkGlass ? [0.043, 0.047, 0.063] : [1, 1, 1];
  let tintRgb = null;
  let pressed = false;
  let hovered = false;
  let sampled = false;
  let ready = false;
  let lastFill = '';

  const press = { x: 0, v: 0 };
  const scale = { x: 1, v: 0 };

  // Authentic Select GOOEY state (only used when isSelect === true)
  let menuOpen = isSelect ? wrapper.classList.contains('open') : false;
  let attached = false;
  let neckAmt = 0; // 0 = no bridge, 1 = full melted neck
  let openProg = { x: menuOpen ? 1 : 0, v: 0 };
  let recoil = { x: 0, v: 0 };
  let menuW = 180;
  let menuH = 104;
  let menuGap = 12;
  let itemsTimer = 0;
  let itemsVisible = false;
  let lastMenuDisplay = '';

  const resolveTint = () => {
    const raw = active
      ? (darkGlass ? 'rgba(41, 151, 255, 0.90)' : 'rgba(0, 113, 227, 0.92)')
      : (darkGlass ? 'rgba(32, 36, 46, 0.92)' : 'rgba(255, 255, 255, 0.88)');
    const tc = engine.resolveColor(raw);
    tintRgb = tc[3] > 0.005 ? { color: [tc[0], tc[1], tc[2]], alpha: tc[3] } : null;
  };

  const measureMenu = () => {
    if (!menu) return;
    menuW = Math.max(176, menu.offsetWidth || 180);
    menuH = Math.max(96, menu.offsetHeight || 104);
  };

  const readStyle = () => {
    if (!host.isConnected) return;
    w = host.offsetWidth;
    h = host.offsetHeight;
    darkGlass = isDark();
    active = host.classList.contains('active');
    baseSurface = darkGlass ? [0.043, 0.047, 0.063] : [1, 1, 1];
    resolveTint();
    if (isSelect) measureMenu();
    sampled = true;
  };

  const syncMenuVisuals = (p, dt) => {
    if (!isSelect || !menu) return;

    const showing = menuOpen || p > 0.015;
    if (showing) {
      if (lastMenuDisplay !== 'block') {
        menu.setAttribute('data-select-glass-active', '');
        menu.style.visibility = 'visible';
        menu.style.opacity = '1';
        lastMenuDisplay = 'block';
      }
      menu.style.pointerEvents = menuOpen && p > 0.6 ? 'auto' : 'none';
      // Detached subtle shadow fades in cleanly only once the list breaks away
      const shAlpha = smooth(0.32, 0.92, p);
      menu.style.setProperty('--rp-select-shadow-alpha', shAlpha.toFixed(3));
    } else {
      if (lastMenuDisplay !== 'none') {
        menu.removeAttribute('data-select-glass-active');
        menu.style.visibility = 'hidden';
        menu.style.opacity = '0';
        menu.style.pointerEvents = 'none';
        menu.style.setProperty('--rp-select-shadow-alpha', '0');
        lastMenuDisplay = 'none';
      }
    }

    // Staggered item reveal matching GOOEY.itemsAt / itemsGap / itemsFade
    if (menuOpen && p >= Math.min(GOOEY.itemsAt, 0.80)) {
      if (!itemsVisible) {
        itemsVisible = true;
        itemsTimer = 0;
      } else {
        itemsTimer += dt;
      }
      menuItems.forEach((item, i) => {
        const t = clamp((itemsTimer - i * GOOEY.itemsGap) / Math.max(0.08, GOOEY.itemsFade), 0, 1);
        const eased = 1 - Math.pow(1 - t, 3);
        item.style.opacity = eased.toFixed(3);
        item.style.transform = `translate3d(0, ${((1 - eased) * 6).toFixed(2)}px, 0)`;
      });
    } else {
      itemsVisible = false;
      itemsTimer = 0;
      const out = menuOpen ? 0 : smooth(0.42, 0.85, p);
      menuItems.forEach((item) => {
        item.style.opacity = out.toFixed(3);
        item.style.transform = `translate3d(0, ${((1 - out) * -4).toFixed(2)}px, 0)`;
      });
    }
  };

  const setMenuOpen = (next) => {
    if (!isSelect || next === menuOpen) return;
    menuOpen = next;
    measureMenu();
    if (prefersReducedMotion()) {
      openProg.x = next ? 1 : 0;
      openProg.v = 0;
      neckAmt = 0;
      attached = false;
      recoil.x = recoil.v = 0;
      syncMenuVisuals(openProg.x, 0.016);
      view.dirty = true;
      engine.wake();
      return;
    }
    if (next) {
      attached = true;
      neckAmt = 1;
      // Nudge velocity so the list leaps out of the pill immediately
      openProg.v = Math.max(openProg.v, 2.2);
      engine.light(view, { press: true });
    } else {
      attached = false;
      // Kick slightly downward before retracting if it was open
      if (openProg.x > 0.5) recoil.v = Math.min(recoil.v, -1.8);
    }
    view.dirty = true;
    engine.wake();
  };

  const onEnter = () => {
    hovered = true;
    view.dirty = true;
    engine.wake();
  };
  const onLeave = () => {
    hovered = false;
    pressed = false;
    view.dirty = true;
    engine.wake();
  };
  const onDown = () => {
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

  host.addEventListener('pointerenter', onEnter);
  host.addEventListener('pointerleave', onLeave);
  host.addEventListener('pointerdown', onDown);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);

  let wrapperObs = null;
  if (isSelect && wrapper) {
    wrapperObs = new MutationObserver(() => {
      setMenuOpen(wrapper.classList.contains('open'));
    });
    wrapperObs.observe(wrapper, { attributes: true, attributeFilter: ['class'] });
  }

  const classObs = new MutationObserver(() => {
    const nextActive = host.classList.contains('active');
    if (nextActive !== active) {
      active = nextActive;
      resolveTint();
      lastFill = '';
      view.dirty = true;
      engine.wake();
    }
  });
  classObs.observe(host, { attributes: true, attributeFilter: ['class'] });

  const view = {
    canvas,
    ctx,
    dirty: true,
    visible: true,
    // Keep button: false so COHESION never accidentally melts the 3 separate mobile pills together.
    button: false,
    pull: false,
    flash: 1,
    grow: 1,
    step(dt, still) {
      const safeDt = Math.min(dt, 0.05);
      if (still) {
        press.x = press.v = 0;
        scale.x = 1;
        scale.v = 0;
        recoil.x = recoil.v = 0;
        openProg.x = menuOpen ? 1 : 0;
        openProg.v = 0;
        neckAmt = 0;
        attached = false;
        syncMenuVisuals(openProg.x, safeDt);
        return false;
      }

      const targetScale = pressed ? 1.055 : hovered ? 1.022 : 1;
      const mPress = stepSpring(press, pressed ? 1 : 0, SPRINGS.press, safeDt);
      const mScale = stepSpring(scale, targetScale, SPRINGS.press, safeDt);
      let moving = mPress || mScale;

      if (isSelect) {
        const target = menuOpen ? 1 : 0;
        const speed = menuOpen ? GOOEY.openSpeed * 1.48 : GOOEY.closeSpeed * 1.2;
        const damp = menuOpen ? 0.88 : 1.0;
        const mOpen = stepSpring(openProg, target, { omega: speed, zeta: damp }, safeDt);
        const p = openProg.x;

        if (menuOpen) {
          if (attached && p >= GOOEY.detachAt) {
            attached = false;
            // Neck just let go — trigger authentic liquid recoil jolt!
            recoil.v += GOOEY.kick * 0.45;
          }
          if (!attached) {
            const nextNeck = neckAmt * Math.exp(-GOOEY.snapSpeed * 1.15 * safeDt);
            if (Math.abs(nextNeck - neckAmt) > 0.002) moving = true;
            neckAmt = nextNeck < 0.008 ? 0 : nextNeck;
          } else {
            neckAmt = 1;
          }
        } else {
          // Reverse playback: neck catches the returning list and pulls it straight back in
          const catchAmt = p <= 0.01 ? 0 : smooth(0.02, 0.22, p) * (1 - smooth(0.32, 0.72, p));
          const targetNeck = p <= 0.01 ? 0 : Math.min(1, catchAmt * 1.45);
          const nextNeck = lerp(neckAmt, targetNeck, 1 - Math.exp(-16 * safeDt));
          if (Math.abs(nextNeck - neckAmt) > 0.002) moving = true;
          neckAmt = nextNeck < 0.008 ? 0 : nextNeck;
        }

        const mRecoil = stepSpring(
          recoil,
          0,
          { omega: GOOEY.recoilSpeed * 2.2, zeta: GOOEY.recoilDamping * 0.78 },
          safeDt
        );
        if (mOpen || mRecoil || (menuOpen && itemsVisible && itemsTimer < 0.6)) moving = true;
        syncMenuVisuals(clamp(p, 0, 1.08), safeDt);
      }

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

      // Liquid Select blob geometry (only active when opening / open / closing)
      const prog = isSelect ? openProg.x : 0;
      const hasBlob = isSelect && (prog > 0.003 || neckAmt > 0.005);

      // When the Select dropdown blob is open on an active route (/calculators or /learn),
      // keep the WebGL2 blob body neutral pure frosted white / smoked obsidian so the blue
      // active pill tint never bleeds into the Learn / Calculators dropdown card.
      // (A crisp cobalt cap inside #mobile-nav-others keeps the trigger button vividly blue.)
      const useBlueOnShader = active && !hasBlob;
      const face = buildPillFace(w, h, darkGlass, useBlueOnShader);
      if (face) {
        if (useBlueOnShader && tintRgb) {
          face.tint = tintRgb;
        } else {
          const neutralRaw = darkGlass ? 'rgba(22, 22, 24, 0.88)' : 'rgba(255, 255, 255, 0.94)';
          const ntc = engine.resolveColor(neutralRaw);
          face.tint = ntc[3] > 0.005 ? { color: [ntc[0], ntc[1], ntc[2]], alpha: ntc[3] } : undefined;
        }
      }
      if (isSelect) {
        if (hasBlob && active) host.setAttribute('data-select-active-open', '');
        else host.removeAttribute('data-select-active-open');
      }

      let padLeft = 14;
      let padRight = 14;
      let padTop = 10;
      let padBottom = 14;
      let blob;

      if (hasBlob) {
        const clampedP = clamp(prog, 0, 1.06);
        const swellEase = smooth(0, 0.35, clampedP);
        // Right-align the emerging panel with the right edge of the Others button
        const finalCenterX = -(menuW - w) / 2;
        const finalCenterY = h / 2 + menuGap + menuH / 2;

        // While emerging, pour straight down below the Others button first, then widen leftward so My Courses is never overlapped
        const curW = lerp(w * 0.86, menuW, smooth(0.10, 0.92, clampedP));
        const curH = lerp(h * 0.92, menuH, smooth(0.06, 0.92, clampedP));
        const curX = lerp(0, finalCenterX, smooth(0.24, 0.96, clampedP));
        // Slight lean back toward the trigger while the neck pulls it
        const pullBack = neckAmt * GOOEY.neckPull * 0.45;
        const curY = lerp(h * 0.46, finalCenterY, clampedP) - pullBack + recoil.x * 1.4;
        const curR = lerp(h / 2, 18, smooth(0.22, 0.88, clampedP));

        // Neck softness & width: thins sharply into a glistening liquid thread before snapping
        const baseSoft = lerp(GOOEY.smallNeckSoftness, 28, swellEase);
        const neckSoft = baseSoft * Math.pow(clamp(neckAmt, 0, 1), 0.76);
        const neckHalfW = lerp(6.5, Math.min(w * 0.42, 26), Math.pow(clamp(neckAmt, 0, 1), 0.65));

        blob = {
          x: curX,
          y: curY,
          hx: curW / 2,
          hy: curH / 2,
          r: curR,
          k: neckSoft > 0.35 ? neckSoft : 0.001,
          neck: {
            x: 0, // Bridge pours directly from the center of the Others pill
            w: neckSoft > 0.35 ? neckHalfW : 0
          },
          fade: {
            amount: GOOEY.smallEdgeFade,
            reach: GOOEY.smallEdgeReach
          },
          material: buildBlobMaterial(darkGlass)
        };

        // Expand canvas bounds so BOTH the button and the full stretched liquid blob + shadow fit cleanly
        const leftReach = Math.max(0, -(curX - curW / 2) - w / 2) + 28;
        const rightReach = Math.max(0, (curX + curW / 2) - w / 2) + 28;
        const bottomReach = Math.max(0, (curY + curH / 2) - h / 2) + 34;
        padLeft = Math.max(padLeft, Math.ceil(leftReach));
        padRight = Math.max(padRight, Math.ceil(rightReach));
        padBottom = Math.max(padBottom, Math.ceil(bottomReach));
      }

      const sh = Math.max(1, h);
      const unit = sh / DESIGN_HEIGHT;
      const bevel = lerp(DESIGN_HEIGHT * 0.46, 58, clamp(p));
      const sagY = isSelect ? clamp(neckAmt * 1.4 - recoil.x * 0.8, -2.5, 2.5) : 0;

      return {
        left: -padLeft - host.clientLeft,
        top: -padTop - host.clientTop,
        width: w + padLeft + padRight,
        height: h + padTop + padBottom,
        room: { x: padLeft, top: padTop },
        unit,
        cx: padLeft + w / 2,
        cy: padTop + h / 2 + sagY,
        hx,
        hy,
        radius: 999,
        bodyX: 0,
        bezel: bevel,
        face,
        blob,
        shadow: face ? 0 : 0.14,
        shadowSoftness: 24,
        shadowOffset: 10,
        strength: 1,
        color: useBlueOnShader
          ? (darkGlass ? [0.16, 0.59, 1.0] : [0.0, 0.44, 0.89])
          : mixRgb(baseSurface, [1, 1, 1], 0.16),
        surface: baseSurface,
        edgeClear: (typeof darkGlass !== "undefined" && darkGlass) ? 0.0 : (useBlueOnShader ? 0.44 : 0.30),
        ...(darkGlass ? { rim: 0, fresnel: 0, bezelShine: 0, borderAlpha: 0 } : {}),
        cursorLight: false,
        pointerLight: false,
        reflection: {
          height: sh,
          live: hasBlob,
          paint: (around, reach) => {
            const bgRoot = document.getElementById('app') || document.body;
            if (!bgRoot) return;
            const r = host.getBoundingClientRect();
            const box = {
              left: r.left + (r.width - w) / 2 - padLeft,
              top: r.top + (r.height - h) / 2 - padTop,
              width: w + padLeft + padRight,
              height: h + padTop + padBottom
            };
            drawAround(around, bgRoot, box, reach, {
              skip: (el) => el === host || el === menu || (menu && menu.contains(el)) || el.hasAttribute('data-glass-skip') || el.hasAttribute('data-lg-v4-canvas'),
              onStale: () => { view.dirty = true; engine.wake(); }
            });
          }
        },
        refraction: {
          paint: (back) => {
            back.translate(padLeft, padTop);
            const r = host.getBoundingClientRect();
            const rw = w + padLeft + padRight;
            const rh = h + padTop + padBottom;
            const lx = r.left + (r.width - w) / 2;
            const ly = r.top + (r.height - h) / 2;
            const darkNow = isDark();
            const fillKey = `${darkNow ? 'd' : 'l'}:${active ? 'a' : 'i'}:${w}x${h}:${hasBlob ? 'b' : 'p'}`;
            const changed = fillKey !== lastFill || darkNow !== darkGlass;
            lastFill = fillKey;

            paintNavBackdrop(back, lx, ly, w, h, padLeft, padTop, padRight, padBottom, darkNow);

            // When the Select dropdown stretches out, composite real page content behind it so the liquid neck bends live pixels
            if (hasBlob) {
              const bgRoot = document.getElementById('app') || document.body;
              if (bgRoot) {
                back.save();
                back.translate(-padLeft, -padTop);
                drawAround(back, bgRoot, {
                  left: lx - padLeft,
                  top: ly - padTop,
                  width: rw,
                  height: rh
                }, 1, {
                  skip: (el) => el === host || el === menu || (menu && menu.contains(el)) || el.hasAttribute('data-glass-skip') || el.hasAttribute('data-lg-v4-canvas'),
                  onStale: () => { view.dirty = true; engine.wake(); }
                });
                back.restore();
              }
            }
            return changed || hasBlob;
          },
          refract: active ? lerp(36, 24, clamp(p)) : lerp(54, 34, clamp(p)),
          magnify: 0,
          dispersion: active ? 0.16 : 0.24
        }
      };
    },
    drawn() {
      if (!ready && host.isConnected) {
        ready = true;
        host.setAttribute('data-glass-ready', '');
        if (isSelect && menu) menu.setAttribute('data-select-glass-ready', '');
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
      wrapperObs?.disconnect();
      classObs.disconnect();
      host.removeEventListener('pointerenter', onEnter);
      host.removeEventListener('pointerleave', onLeave);
      host.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      engine.remove(view);
      canvas.remove();
      host.removeAttribute('data-glass-ready');
      host.removeAttribute('data-glass-host');
      host.removeAttribute('data-select-active-open');
      if (isSelect && menu) {
        menu.removeAttribute('data-select-glass-ready');
        menu.removeAttribute('data-select-glass-active');
        menu.style.visibility = '';
        menu.style.opacity = '';
        menu.style.pointerEvents = '';
        menu.style.removeProperty('--rp-select-shadow-alpha');
        menuItems.forEach((item) => {
          item.style.opacity = '';
          item.style.transform = '';
        });
      }
    }
  };
}

export function destroyMobileNavGlassV4() {
  if (!_state) return;
  _state.themeObs?.disconnect();
  window.removeEventListener('rp-theme-changed', _state.onTheme);
  window.removeEventListener('resize', _state.onResize);
  window.removeEventListener('scroll', _state.onScroll);
  _state.instances.forEach((inst) => inst.destroy());
  _state = null;
}

export function refreshMobileNavGlassV4() {
  if (!_state) return;
  _state.instances.forEach((inst) => inst.markDirty());
  _state.engine.wake();
}

export function initMobileNavGlassV4() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return { mounted: false };

  // Listen for viewport breakpoint changes so desktop↔mobile switches stay seamless
  if (!window._rpMobileNavMediaBound && window.matchMedia) {
    window._rpMobileNavMediaBound = true;
    const mq = window.matchMedia('(max-width: 1023px)');
    const onMq = () => {
      if (mq.matches) initMobileNavGlassV4();
      else destroyMobileNavGlassV4();
    };
    if (mq.addEventListener) mq.addEventListener('change', onMq);
    else if (mq.addListener) mq.addListener(onMq);
  }

  if (!isMobileViewport() || !canUseWebGL2()) {
    destroyMobileNavGlassV4();
    return { mounted: false };
  }

  const coursesBtn = document.getElementById('mobile-nav-courses');
  const myCoursesBtn = document.getElementById('mobile-nav-my-courses');
  const othersBtn = document.getElementById('mobile-nav-others');
  const othersWrapper = document.getElementById('mobile-others-wrapper');
  const othersMenu = document.getElementById('mobile-others-menu');

  if (!coursesBtn || !myCoursesBtn || !othersBtn) return { mounted: false };

  // Already mounted on the exact same DOM nodes? Just refresh!
  if (
    _state &&
    _state.instances.length === 3 &&
    _state.instances[0].host === coursesBtn &&
    _state.instances[1].host === myCoursesBtn &&
    _state.instances[2].host === othersBtn
  ) {
    refreshMobileNavGlassV4();
    return { mounted: true, count: 3 };
  }

  destroyMobileNavGlassV4();
  const engine = getGlassEngine();
  if (!engine) return { mounted: false };

  const instances = [
    attachMobilePill(engine, coursesBtn),
    attachMobilePill(engine, myCoursesBtn),
    attachMobilePill(engine, othersBtn, { wrapper: othersWrapper, menu: othersMenu })
  ].filter(Boolean);

  if (!instances.length) return { mounted: false };

  const onTheme = () => {
    instances.forEach((inst) => inst.markDirty());
    engine.wake();
  };

  let resizeRaf = 0;
  const onResize = () => {
    if (resizeRaf) return;
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = 0;
      instances.forEach((inst) => inst.markDirty());
      engine.wake();
    });
  };

  let scrollTimer = 0;
  const onScroll = () => {
    // Only refresh mobile nav pills during scroll when the Select dropdown blob is actively open.
    const menuActive = othersMenu && othersMenu.hasAttribute('data-select-glass-active');
    if (!menuActive) return;
    if (scrollTimer) return;
    scrollTimer = requestAnimationFrame(() => {
      scrollTimer = 0;
      instances[2].view.dirty = true;
      engine.wake();
    });
  };

  const themeObs = new MutationObserver(onTheme);
  themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  window.addEventListener('rp-theme-changed', onTheme);
  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });

  _state = { engine, instances, themeObs, onTheme, onResize, onScroll };
  engine.wake();

  return { mounted: true, count: instances.length };
}
