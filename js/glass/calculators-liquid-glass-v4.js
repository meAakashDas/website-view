// ============================================================================
// risePaisa: Calculators Authentic Liquid Glass v4.0 Engine
// Direct vanilla-JS integration of bilalgursen/liquid-glass v4.0 (MIT License)
// Source: https://github.com/bilalgursen/liquid-glass
//
// Renders on /calculators (and all /calculators/<slug> routes):
// - Real WebGL2 RangeSlider (controls/runtime.js + pressedLens + drawTrack)
// - Real WebGL2 Switch (controls/runtime.js + swelling clear lens + drag)
// - Real WebGL2 Checkbox (controls/runtime.js + permanent clear glass cap)
// - Exact GlassTabBar / GlassTabs flex motion (glass-tab-bar-motion.js)
// - Zero-jank GlassCounter discrete roll (on presets/tab switches only)
// Zero frameworks, zero math changes, full keyboard/ARIA/reduced-motion support.
// ============================================================================
import { getGlassEngine } from '../../assets/vendor/liquidglass-v4/engine.js';
import { getGlassRuntime } from '../../assets/vendor/liquidglass-v4/controls/runtime.js';
import { drawTrack, scaleOptics } from '../../assets/vendor/liquidglass-v4/controls/draw.js';
import { PRESS, pressedLens, sliderOptics, stepSpring as stepCtrlSpring, saturate } from '../../assets/vendor/liquidglass-v4/controls/physics.js';
import { glassTokens } from '../../assets/vendor/liquidglass-v4/controls/tokens.js';
import { createTabBarMotion } from '../../assets/vendor/liquidglass-v4/glass-tab-bar-motion.js';
import { initCalculatorsSurfaceGlassV4, destroyCalculatorsSurfaceGlassV4 } from './calculators-surface-glass-v4.js';

// Official RangeSlider.tsx design constants
const TRACK = 32;
const LENS = { w: 245, h: 120 };
const REST = { w: 132, h: 68 };
const PRESS_LEAD = 22;
const MARGIN = { x: 80, top: 80, bottom: 220 };
const TRACK_HEIGHT_PX = 10; // Crisp Apple proportion between sm (8) and md (12)

// Official Switch.tsx design constants (scaled cleanly via scaleOptics)
const SW_TRACK_H = 26;
const SW_TRACK_W = 48;
const SW_KNOB_D = 22;
const SW_TRAVEL = SW_TRACK_W - SW_KNOB_D - 4; // 22px travel inside 2px padding
const SW_MARGIN = 18;
const SW_LENS_SCALE = 1.55;
const SW_OPTICS = scaleOptics(
  { ...sliderOptics, refraction: 26, restRefraction: 4, shadowOpacity: 0.14 },
  (SW_KNOB_D * SW_LENS_SCALE) / LENS.h
);

// Official Checkbox.tsx design constants
const CB_BOX = 20;
const CB_MARGIN = 12;
const CB_OPTICS = scaleOptics(
  { ...sliderOptics, refraction: 18, restRefraction: 10, cornerRadius: 28, shadowOpacity: 0.10 },
  (CB_BOX * 1.18) / LENS.h
);

let _calcV4Cleanup = null;

function isDark() {
  return document.documentElement.getAttribute('data-theme') === 'dark';
}

function hasWebGL2() {
  try {
    if (typeof window.__rpGl2Ok === 'boolean') return window.__rpGl2Ok;
    window.__rpGl2Ok = Boolean(getGlassEngine());
    return window.__rpGl2Ok;
  } catch {
    window.__rpGl2Ok = false;
    return false;
  }
}

function injectCalcV4Styles() {
  if (document.getElementById('rp-calc-v4-exact-styles')) return;
  const style = document.createElement('style');
  style.id = 'rp-calc-v4-exact-styles';
  style.textContent = `
/* ── Let the REAL WebGL2 faceOf() shader breathe unmasked on /calculators ── */
body.is-calculators-v4 [data-glass-host][data-glass-ready]:not(.rp-stat-card.maturity):not(.btn-primary):not(.btn-whatsapp) {
  background: transparent !important;
  background-image: none !important;
  border-color: transparent !important;
  box-shadow: none !important;
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
}

/* Native <input type="range"> stays invisible & interactive over the WebGL2 RangeSlider canvas */
body.is-calculators-v4 .rp-gl-slider-wrap {
  position: relative;
  width: 100%;
  display: flex;
  align-items: center;
  touch-action: pan-y;
  -webkit-tap-highlight-color: transparent;
  user-select: none;
  -webkit-user-select: none;
}

body.is-calculators-v4 .rp-gl-slider-wrap canvas.rp-gl-slider-canvas {
  position: absolute;
  pointer-events: none;
  z-index: 1;
  display: block;
}

body.is-calculators-v4 .rp-gl-slider-wrap > input[type="range"].rp-range-slider,
body.is-calculators-v4 .rp-gl-slider-wrap > input[type="range"].rp-slider {
  position: relative;
  z-index: 3;
  width: 100%;
  height: 100% !important;
  margin: 0 !important;
  opacity: 0 !important;
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
  cursor: grab;
  -webkit-appearance: none;
  appearance: none;
}

body.is-calculators-v4 .rp-gl-slider-wrap > input[type="range"]:active {
  cursor: grabbing;
}

body.is-calculators-v4 .rp-gl-slider-wrap:has(input:focus-visible) {
  outline: 2px solid #3291FF;
  outline-offset: 4px;
  border-radius: 9999px;
}

/* Hide legacy CSS pill thumb whenever the REAL WebGL2 RangeSlider canvas is mounted */
body.is-calculators-v4 .rp-gl-slider-wrap ~ .rp-lg-thumb,
body.is-calculators-v4 .rp-gl-slider-wrap .rp-lg-thumb {
  display: none !important;
}

/* Smooth glass surface color matched to card tone so WebGL2 slider edges vanish seamlessly */
html:not([data-theme="dark"]) body.is-calculators-v4 {
  --glass-surface: #FFFFFF;
}
html[data-theme="dark"] body.is-calculators-v4 {
  --glass-surface: #111827;
}

/* Ensure floating tooltip clears the entire .rp-field-top row (label + input box) cleanly */
body.is-calculators-v4 .rp-gl-slider-wrap > .rp-slider-glass-tooltip {
  bottom: calc(100% + 58px);
  z-index: 25;
}
body.is-calculators-v4 .rp-gl-slider-wrap > .rp-slider-glass-tooltip::after {
  border-width: 5px 5px 0 5px;
}

/* GlassCounter 3D spinning drum container — preserves sr-only raw text for a11y & tests */
body.is-calculators-v4 .rp-gc-host {
  position: relative;
  display: inline-flex;
  align-items: baseline;
}

/* ── Real WebGL2 Switch (Tax statutory toggles, etc.) ── */
body.is-calculators-v4 .rp-checkbox-label.rp-gl-switch-label {
  display: flex !important;
  align-items: flex-start !important;
  justify-content: space-between !important;
  gap: 14px !important;
  padding: 12px 14px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.56);
  border: 1px solid rgba(255, 255, 255, 0.85);
  box-shadow: inset 0 1px 0.5px #FFFFFF, 0 0 0 0.75px rgba(15, 23, 42, 0.055), 0 4px 12px -6px rgba(15, 23, 42, 0.08);
  cursor: pointer;
  transition: background 180ms ease, border-color 180ms ease, box-shadow 180ms ease;
  -webkit-tap-highlight-color: transparent;
}
body.is-calculators-v4 .rp-checkbox-label.rp-gl-switch-label:hover {
  background: rgba(255, 255, 255, 0.78);
  border-color: rgba(0, 113, 227, 0.22);
}
[data-theme="dark"] body.is-calculators-v4 .rp-checkbox-label.rp-gl-switch-label {
  background: rgba(255, 255, 255, 0.055);
  border-color: rgba(255, 255, 255, 0.12);
  box-shadow: inset 0 1px 0.5px rgba(255, 255, 255, 0.10), 0 4px 14px -6px rgba(0, 0, 0, 0.45);
}
[data-theme="dark"] body.is-calculators-v4 .rp-checkbox-label.rp-gl-switch-label:hover {
  background: rgba(255, 255, 255, 0.09);
  border-color: rgba(96, 184, 255, 0.28);
}
body.is-calculators-v4 .rp-gl-switch-wrap {
  position: relative;
  flex: 0 0 auto;
  width: ${SW_TRACK_W}px;
  height: ${SW_TRACK_H}px;
  margin-top: 2px;
  order: 2;
  touch-action: pan-y;
}
body.is-calculators-v4 .rp-gl-switch-wrap > canvas.rp-gl-switch-canvas {
  position: absolute;
  left: ${-SW_MARGIN}px;
  top: ${-SW_MARGIN}px;
  width: ${SW_TRACK_W + SW_MARGIN * 2}px;
  height: ${SW_TRACK_H + SW_MARGIN * 2}px;
  pointer-events: none;
  z-index: 1;
}
body.is-calculators-v4 .rp-gl-switch-wrap > input[type="checkbox"] {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0 !important;
  opacity: 0 !important;
  cursor: pointer;
  z-index: 3;
}
body.is-calculators-v4 .rp-gl-switch-wrap:has(input:focus-visible) {
  outline: 2px solid #3291FF;
  outline-offset: 4px;
  border-radius: 9999px;
}

/* ── Real WebGL2 Checkbox (for multi-choice options) ── */
body.is-calculators-v4 .rp-gl-checkbox-wrap {
  position: relative;
  flex: 0 0 auto;
  width: ${CB_BOX}px;
  height: ${CB_BOX}px;
  margin-top: 2px;
}
body.is-calculators-v4 .rp-gl-checkbox-wrap > canvas.rp-gl-checkbox-canvas {
  position: absolute;
  left: ${-CB_MARGIN}px;
  top: ${-CB_MARGIN}px;
  width: ${CB_BOX + CB_MARGIN * 2}px;
  height: ${CB_BOX + CB_MARGIN * 2}px;
  pointer-events: none;
  z-index: 1;
}
body.is-calculators-v4 .rp-gl-checkbox-wrap > input[type="checkbox"] {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0 !important;
  opacity: 0 !important;
  cursor: pointer;
  z-index: 3;
}
body.is-calculators-v4 .rp-gl-checkbox-wrap:has(input:focus-visible) {
  outline: 2px solid #3291FF;
  outline-offset: 4px;
  border-radius: 7px;
}

/* Subtle discrete pop animation on KPI value updates (never during continuous drag) */
@keyframes rpGlassStatPop {
  0% { transform: translateY(4px) scale(0.985); opacity: 0.72; }
  60% { transform: translateY(-1px) scale(1.012); opacity: 1; }
  100% { transform: translateY(0) scale(1); opacity: 1; }
}
body.is-calculators-v4 .rp-stat-value.rp-gc-pop {
  animation: rpGlassStatPop 260ms cubic-bezier(0.22, 1, 0.36, 1) both;
}
@media (prefers-reduced-motion: reduce) {
  body.is-calculators-v4 .rp-stat-value.rp-gc-pop { animation: none; }
}

/* Tab bar flex lens uses exact official GlassTabBar motion (frosted at rest, clear liquid while travelling) */
body.is-calculators-v4 [data-lg-lens-group="1"] > .rp-lg-lens {
  will-change: transform, width, height;
  border-radius: 9999px;
}
html:not([data-theme="dark"]) body.is-calculators-v4 #calc-tabs-scroll > .rp-lg-lens:not([data-moving="1"]) {
  background: linear-gradient(180deg, #FFFFFF 0%, rgba(246, 250, 255, 0.94) 100%);
  box-shadow:
    inset 0 1.5px 0.5px #FFFFFF,
    0 0 0 0.75px rgba(15, 23, 42, 0.08),
    0 4px 12px -4px rgba(15, 23, 42, 0.16),
    0 1px 3px rgba(15, 23, 42, 0.08);
}
[data-theme="dark"] body.is-calculators-v4 #calc-tabs-scroll > .rp-lg-lens:not([data-moving="1"]) {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.19) 0%, rgba(255, 255, 255, 0.10) 100%);
  box-shadow:
    inset 0 1px 0.5px rgba(255, 255, 255, 0.28),
    0 0 0 0.75px rgba(255, 255, 255, 0.14),
    0 6px 16px -4px rgba(0, 0, 0, 0.52);
}
body.is-calculators-v4 [data-lg-lens-group="1"] > .rp-lg-lens[data-moving="1"] {
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.36) 0%,
    rgba(255, 255, 255, 0.08) 50%,
    rgba(195, 226, 255, 0.24) 100%
  );
  box-shadow:
    inset 0 2px 2px rgba(255, 255, 255, 0.96),
    inset 2.5px 0 3px rgba(0, 210, 255, 0.28),
    inset -2.5px 0 3px rgba(170, 130, 255, 0.26),
    inset 0 -2px 3px rgba(0, 120, 255, 0.28),
    0 0 0 0.6px rgba(15, 23, 42, 0.12),
    0 12px 30px -6px rgba(15, 23, 42, 0.24),
    0 4px 12px -2px rgba(0, 113, 227, 0.22);
}
[data-theme="dark"] body.is-calculators-v4 [data-lg-lens-group="1"] > .rp-lg-lens[data-moving="1"] {
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.22) 0%,
    rgba(120, 180, 255, 0.08) 52%,
    rgba(155, 130, 255, 0.18) 100%
  );
  box-shadow:
    inset 0 1.5px 1.5px rgba(255, 255, 255, 0.42),
    inset 0 -2px 3px rgba(56, 148, 255, 0.28),
    0 0 0 0.75px rgba(255, 255, 255, 0.18),
    0 12px 28px -6px rgba(0, 0, 0, 0.64);
}
`;
  document.head.appendChild(style);
}

/**
 * Mount the REAL official bilalgursen/liquid-glass v4.0 WebGL2 RangeSlider
 * onto every <input type="range"> inside /calculators.
 */
async function attachWebGL2Sliders(cleanups) {
  let rt;
  try {
    rt = await getGlassRuntime();
  } catch (err) {
    console.warn('[risePaisa] WebGL2 RangeSlider runtime unavailable:', err);
    return;
  }
  if (!rt) return;

  const sliders = Array.from(document.querySelectorAll('#calculator-display-section .rp-calc-pane.active input[type="range"].rp-range-slider, #calculator-display-section .rp-calc-pane.active input[type="range"].rp-slider'));

  for (const input of sliders) {
    // Only mount WebGL2 sliders that are currently visible; hidden sub-tabs mount lazily on click
    if (input.offsetParent === null) continue;
    if (input._rpGlV4Mounted) {
      input._rpGlV4Mounted.sync();
      continue;
    }

    const parent = input.parentElement;
    if (!parent) continue;

    // Wrap the native input cleanly in .rp-gl-slider-wrap (move tooltip inside if present)
    const wrap = document.createElement('div');
    wrap.className = 'rp-gl-slider-wrap';
    const unit = TRACK_HEIGHT_PX / TRACK;
    const areaH = Math.ceil(REST.h * unit + 12);
    wrap.style.height = `${areaH}px`;

    input.before(wrap);
    wrap.appendChild(input);

    // Move existing tooltip into wrap if present so it stays positioned directly over the thumb
    const existingTip = parent.querySelector(':scope > .rp-slider-glass-tooltip');
    if (existingTip) wrap.appendChild(existingTip);

    // Remove legacy CSS fake thumb if already added by liquid-glass-v4.js
    const legacyThumb = parent.querySelector(':scope > .rp-lg-thumb');
    if (legacyThumb) legacyThumb.remove();

    const canvas = document.createElement('canvas');
    canvas.className = 'rp-gl-slider-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    wrap.insertBefore(canvas, input);

    const readVal = () => {
      const min = parseFloat(input.min);
      const max = parseFloat(input.max);
      const val = parseFloat(input.value);
      return Number.isFinite(min) && Number.isFinite(max) && max > min && Number.isFinite(val)
        ? saturate((val - min) / (max - min))
        : 0;
    };

    const sim = {
      value: { x: readVal(), v: 0 },
      press: { x: 0, v: 0 },
      stretch: 0,
      pressed: false,
      targetFrac: readVal(),
    };

    let areaW = Math.max(wrap.offsetWidth, 80);
    let lastAreaW = -1;
    let lastDark = null;
    const updateCanvasGeom = (force = false) => {
      const w = wrap.offsetWidth;
      if (w > 20) areaW = w;
      if (!force && areaW === lastAreaW) return;
      lastAreaW = areaW;
      const cw = areaW + MARGIN.x * 2 * unit;
      const ch = (MARGIN.top + MARGIN.bottom) * unit;
      canvas.style.left = `${-MARGIN.x * unit}px`;
      canvas.style.top = `${areaH / 2 - MARGIN.top * unit}px`;
      canvas.style.width = `${cw}px`;
      canvas.style.height = `${ch}px`;
    };
    updateCanvasGeom(true);

    const getLength = () => Math.max(areaW / unit, 1);
    const getLensAndX = () => {
      const len = getLength();
      // Keep the resting thumb sculpted & unmistakable on BOTH light and dark glass cards:
      // In light mode frostAtRest 0.72 yields icy bevel + subtle shadow; in dark mode
      // 0.76 with smoked-crystal frost tint avoids a flat bright white sticker look.
      const dark = isDark();
      const restFrost = dark ? 0.76 : 0.70;
      const lens = pressedLens(sim.press.x, REST, LENS, restFrost, sliderOptics);
      if (sim.press.x < 0.05) {
        lens.shadowOpacity = Math.max(lens.shadowOpacity, dark ? 0.28 : 0.14);
        lens.shadowSoftness = Math.max(lens.shadowSoftness, dark ? 22 : 16);
        lens.shadowOffset = Math.max(lens.shadowOffset, dark ? 8 : 6);
        lens.rim = Math.max(lens.rim, dark ? 0.42 : 0.36);
      }
      const pc = saturate(sim.press.x);
      const inset = lens.hx * (1 - 0.44 * pc);
      const x = Math.min(len - inset, Math.max(inset, sim.value.x * len - PRESS_LEAD * pc));
      return { lens, x };
    };

    const syncSurface = () => {
      const dark = isDark();
      if (dark === lastDark) return;
      lastDark = dark;
      canvas.style.setProperty('--glass-surface', dark ? '#131926' : '#f2f6fc');
    };
    syncSurface();

    let viewHandle = null;
    try {
      viewHandle = await rt.createView(
        canvas,
        () => ({
          width: areaW + MARGIN.x * 2 * unit,
          height: (MARGIN.top + MARGIN.bottom) * unit,
          unit,
          cursorLight: false,
          theme: isDark() ? 'dark' : 'light',
          step(dt, reducedMotion) {
            const pressTarget = sim.pressed ? 1 : 0;
            if (reducedMotion) {
              sim.value.x = sim.targetFrac; sim.value.v = 0;
              sim.press.x = pressTarget; sim.press.v = 0;
              sim.stretch = 0;
              return false;
            }
            const moving = stepCtrlSpring(sim.value, sim.targetFrac, 30, 1, dt);
            const speed = sim.value.v * getLength();
            const stretch = Math.max(-0.04, Math.min(0.04, speed * 3e-5 * 3));
            sim.stretch += (stretch - sim.stretch) * Math.min(1, dt * 18);
            const pressing = stepCtrlSpring(sim.press, pressTarget, PRESS.omega, PRESS.zeta, dt);
            return moving || pressing || Math.abs(sim.stretch) > 1e-4;
          },
          draw(bg, _fg, tokens, theme) {
            const activeTok = theme === 'dark' ? glassTokens.dark : glassTokens.light;
            drawTrack(bg, {
              x: MARGIN.x * unit,
              y: MARGIN.top * unit,
              length: areaW,
              height: TRACK * unit,
              fillEnd: (MARGIN.x + sim.value.x * getLength()) * unit,
              track: theme === 'dark' ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.12)',
              accent: theme === 'dark' ? '#2997FF' : '#0071E3',
            });
            const { lens, x } = getLensAndX();
            return {
              ...lens,
              x: MARGIN.x + x,
              y: MARGIN.top,
              stretchX: 1 + Math.abs(sim.stretch),
              stretchY: 1 - Math.abs(sim.stretch) * 0.45,
              shiftX: sim.stretch * -60,
              frostCenter: theme === 'dark' ? '#dce6f5' : '#ffffff',
              frostEdge: theme === 'dark' ? '#7e93b2' : '#d2dceb',
              visible: true,
              _tok: activeTok,
            };
          },
        }),
        (gone) => {
          if (gone) canvas.style.visibility = 'hidden';
        }
      );
    } catch (err) {
      console.warn('[risePaisa] WebGL2 slider view failed:', err);
      continue;
    }

    let tipWidth = 0;
    let syncRaf = 0;
    const applySync = (resize = false) => {
      sim.targetFrac = readVal();
      if (resize) updateCanvasGeom(false);
      syncSurface();
      const tip = wrap.querySelector('.rp-slider-glass-tooltip');
      if (tip) {
        if (!tipWidth || tip.classList.contains('visible')) {
          tipWidth = tip.offsetWidth || tipWidth || 84;
        }
        const rawPx = REST.w * unit * 0.5 + sim.targetFrac * Math.max(0, areaW - REST.w * unit);
        const halfTip = Math.max(40, tipWidth / 2);
        const clampedPx = Math.max(halfTip, Math.min(Math.max(halfTip, areaW - halfTip), rawPx));
        tip.style.left = `${clampedPx.toFixed(1)}px`;
      }
      if (viewHandle) viewHandle.invalidate();
    };
    const sync = (resize = false) => {
      if (resize) {
        applySync(true);
        return;
      }
      if (syncRaf) return;
      syncRaf = requestAnimationFrame(() => {
        syncRaf = 0;
        applySync(false);
      });
    };

    const onDown = () => {
      sim.pressed = true;
      wrap.setAttribute('data-gl-pressed', '1');
      const tip = wrap.querySelector('.rp-slider-glass-tooltip');
      if (tip) tip.classList.add('visible');
      sync();
    };
    const onUp = () => {
      if (!sim.pressed) return;
      sim.pressed = false;
      wrap.removeAttribute('data-gl-pressed');
      const tip = wrap.querySelector('.rp-slider-glass-tooltip');
      if (tip) tip.classList.remove('visible');
      sync();
    };
    const onInput = () => sync();

    input.addEventListener('input', onInput);
    input.addEventListener('change', onInput);
    input.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onUp, { passive: true });

    const ro = new ResizeObserver(() => sync(true));
    ro.observe(wrap);

    const api = {
      sync: (resize = false) => sync(resize),
      setPressed(p) {
        sim.pressed = Boolean(p);
        if (viewHandle) viewHandle.invalidate();
      },
      destroy() {
        if (syncRaf) cancelAnimationFrame(syncRaf);
        input.removeEventListener('input', onInput);
        input.removeEventListener('change', onInput);
        input.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        ro.disconnect();
        if (viewHandle) viewHandle.dispose();
        if (canvas.isConnected) canvas.remove();
        delete input._rpGlV4Mounted;
      },
    };
    input._rpGlV4Mounted = api;
    cleanups.push(api);
    applySync(true);
  }
}

/**
 * Mount the REAL official bilalgursen/liquid-glass v4.0 WebGL2 Switch
 * onto instant-effect checkbox toggles (e.g., Tax statutory toggles).
 * Preserves real <input type="checkbox"> IDs, form state, Space/Enter, and ARIA.
 */
async function attachWebGL2Switches(cleanups) {
  let rt;
  try { rt = await getGlassRuntime(); } catch { return; }
  if (!rt) return;

  const inputs = Array.from(document.querySelectorAll('#calculator-display-section .rp-calc-pane.active input[type="checkbox"]'));
  for (const input of inputs) {
    if (input.offsetParent === null) continue;
    if (input._rpGlSwitchMounted || input.hasAttribute('data-glass-checkbox')) continue;
    const label = input.closest('label.rp-checkbox-label');
    if (!label) continue;

    label.classList.add('rp-gl-switch-label');
    input.setAttribute('role', 'switch');
    input.setAttribute('aria-checked', String(input.checked));

    const wrap = document.createElement('span');
    wrap.className = 'rp-gl-switch-wrap';
    input.before(wrap);
    wrap.appendChild(input);

    const canvas = document.createElement('canvas');
    canvas.className = 'rp-gl-switch-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    wrap.insertBefore(canvas, input);

    const sim = {
      pos: { x: input.checked ? 1 : 0, v: 0 },
      press: { x: 0, v: 0 },
      target: input.checked ? 1 : 0,
      pressed: false,
      dragged: false,
      startX: 0,
    };

    const syncSurface = () => {
      canvas.style.setProperty('--glass-surface', isDark() ? '#1a2234' : '#f4f7fc');
    };
    syncSurface();

    let viewHandle = null;
    try {
      viewHandle = await rt.createView(
        canvas,
        () => ({
          width: SW_TRACK_W + SW_MARGIN * 2,
          height: SW_TRACK_H + SW_MARGIN * 2,
          unit: 1,
          cursorLight: false,
          theme: isDark() ? 'dark' : 'light',
          step(dt, reducedMotion) {
            const pt = sim.pressed ? 1 : 0;
            if (reducedMotion) {
              sim.pos.x = sim.target; sim.pos.v = 0;
              sim.press.x = pt; sim.press.v = 0;
              return false;
            }
            const m1 = stepCtrlSpring(sim.pos, sim.target, 22, 0.72, dt);
            const m2 = stepCtrlSpring(sim.press, pt, PRESS.omega, PRESS.zeta, dt);
            return m1 || m2;
          },
          draw(bg, _fg, _tok, theme) {
            const dark = theme === 'dark';
            const fillColor = dark ? '#2997FF' : '#0071E3';
            const trackColor = dark ? 'rgba(255,255,255,0.20)' : 'rgba(15,23,42,0.14)';
            // Track pill
            drawTrack(bg, {
              x: SW_MARGIN,
              y: SW_MARGIN + SW_TRACK_H / 2,
              length: SW_TRACK_W,
              height: SW_TRACK_H,
              fillEnd: SW_MARGIN + SW_TRACK_H + sim.pos.x * (SW_TRACK_W - SW_TRACK_H),
              fillOpacity: saturate(sim.pos.x),
              track: trackColor,
              accent: fillColor,
            });
            const p = saturate(sim.press.x);
            const restSize = { w: SW_KNOB_D, h: SW_KNOB_D };
            const lensSize = { w: SW_KNOB_D * 1.48, h: SW_KNOB_D * SW_LENS_SCALE };
            const restFrost = dark ? 0.90 : 0.78;
            const lens = pressedLens(sim.press.x, restSize, lensSize, restFrost, SW_OPTICS);
            if (!dark && p < 0.05) {
              lens.shadowOpacity = Math.max(lens.shadowOpacity, 0.16);
              lens.shadowSoftness = Math.max(lens.shadowSoftness, 6);
              lens.shadowOffset = Math.max(lens.shadowOffset, 2.5);
              lens.rim = Math.max(lens.rim, 0.34);
            }
            const cx = SW_MARGIN + 2 + SW_KNOB_D / 2 + sim.pos.x * SW_TRAVEL;
            const cy = SW_MARGIN + SW_TRACK_H / 2;
            return {
              ...lens,
              x: cx,
              y: cy,
              stretchX: 1 + Math.min(0.14, Math.abs(sim.pos.v) * 0.03),
              stretchY: 1 - Math.min(0.06, Math.abs(sim.pos.v) * 0.015),
              shiftX: 0,
              frostCenter: theme === 'dark' ? '#e2ebf7' : '#ffffff',
              frostEdge: theme === 'dark' ? '#899ec0' : '#dbe3f0',
              visible: true,
            };
          },
        }),
        (gone) => { if (gone) canvas.style.visibility = 'hidden'; }
      );
    } catch (err) {
      console.warn('[risePaisa] WebGL2 Switch failed:', err);
      continue;
    }

    const sync = () => {
      sim.target = input.checked ? 1 : 0;
      input.setAttribute('aria-checked', String(input.checked));
      syncSurface();
      if (viewHandle) viewHandle.invalidate();
    };

    const onChange = () => sync();
    const onDown = (e) => {
      sim.pressed = true;
      sim.dragged = false;
      sim.startX = e.clientX;
      if (viewHandle) viewHandle.invalidate();
    };
    const onMove = (e) => {
      if (!sim.pressed) return;
      const dx = e.clientX - sim.startX;
      if (Math.abs(dx) > 4) sim.dragged = true;
      if (sim.dragged) {
        const next = dx > 4 ? 1 : dx < -4 ? 0 : sim.target;
        sim.target = next;
        if (viewHandle) viewHandle.invalidate();
      }
    };
    const onUp = () => {
      if (!sim.pressed) return;
      sim.pressed = false;
      if (sim.dragged) {
        const want = sim.target >= 0.5;
        if (want !== input.checked) {
          input.checked = want;
          input.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }
      sim.dragged = false;
      sync();
    };

    input.addEventListener('change', onChange);
    wrap.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onUp, { passive: true });

    const api = {
      sync,
      destroy() {
        input.removeEventListener('change', onChange);
        wrap.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        if (viewHandle) viewHandle.dispose();
        if (canvas.isConnected) canvas.remove();
        delete input._rpGlSwitchMounted;
      },
    };
    input._rpGlSwitchMounted = api;
    cleanups.push(api);
  }
}

/**
 * Mount the REAL official bilalgursen/liquid-glass v4.0 WebGL2 Checkbox
 * (permanent clear glass cap over rounded box + animated check mark)
 * onto any checkbox marked with `data-glass-checkbox`.
 */
export async function attachWebGL2Checkboxes(cleanups, selector = 'input[type="checkbox"][data-glass-checkbox]') {
  let rt;
  try { rt = await getGlassRuntime(); } catch { return; }
  if (!rt) return;

  const inputs = Array.from(document.querySelectorAll(selector));
  for (const input of inputs) {
    if (input.offsetParent === null || input._rpGlCbMounted) continue;
    const wrap = document.createElement('span');
    wrap.className = 'rp-gl-checkbox-wrap';
    input.before(wrap);
    wrap.appendChild(input);

    const canvas = document.createElement('canvas');
    canvas.className = 'rp-gl-checkbox-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    wrap.insertBefore(canvas, input);

    const sim = {
      mark: { x: input.checked ? 1 : 0, v: 0 },
      press: { x: 0, v: 0 },
      target: input.checked ? 1 : 0,
      pressed: false,
    };

    const syncSurface = () => {
      canvas.style.setProperty('--glass-surface', isDark() ? '#1a2234' : '#f4f7fc');
    };
    syncSurface();

    let viewHandle = null;
    try {
      viewHandle = await rt.createView(
        canvas,
        () => ({
          width: CB_BOX + CB_MARGIN * 2,
          height: CB_BOX + CB_MARGIN * 2,
          unit: 1,
          cursorLight: false,
          theme: isDark() ? 'dark' : 'light',
          step(dt, reducedMotion) {
            const pt = sim.pressed ? 1 : 0;
            if (reducedMotion) {
              sim.mark.x = sim.target; sim.mark.v = 0;
              sim.press.x = pt; sim.press.v = 0;
              return false;
            }
            const m1 = stepCtrlSpring(sim.mark, sim.target, 26, 0.78, dt);
            const m2 = stepCtrlSpring(sim.press, pt, PRESS.omega, PRESS.zeta, dt);
            return m1 || m2;
          },
          draw(bg, _fg, _tok, theme) {
            const dark = theme === 'dark';
            const t = saturate(sim.mark.x);
            const x = CB_MARGIN;
            const y = CB_MARGIN;
            const r = 6;
            bg.beginPath();
            bg.roundRect(x, y, CB_BOX, CB_BOX, r);
            bg.fillStyle = dark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.08)';
            bg.fill();
            if (t > 0.01) {
              bg.save();
              bg.globalAlpha = t;
              bg.beginPath();
              bg.roundRect(x, y, CB_BOX, CB_BOX, r);
              bg.fillStyle = dark ? '#2997FF' : '#0071E3';
              bg.fill();
              bg.strokeStyle = '#ffffff';
              bg.lineWidth = 2.4;
              bg.lineCap = 'round';
              bg.lineJoin = 'round';
              bg.beginPath();
              const p1 = Math.min(1, t * 1.6);
              bg.moveTo(x + 5, y + 10.4);
              bg.lineTo(x + 5 + 3.6 * p1, y + 10.4 + 3.6 * p1);
              if (t > 0.35) {
                const p2 = Math.min(1, (t - 0.35) / 0.65);
                bg.lineTo(x + 8.6 + 6.4 * p2, y + 14 - 7.6 * p2);
              }
              bg.stroke();
              bg.restore();
            }
            const restSize = { w: CB_BOX, h: CB_BOX };
            const lensSize = { w: CB_BOX * 1.18, h: CB_BOX * 1.18 };
            const lens = pressedLens(sim.press.x, restSize, lensSize, 0.08, CB_OPTICS);
            return {
              ...lens,
              x: x + CB_BOX / 2,
              y: y + CB_BOX / 2,
              stretchX: 1,
              stretchY: 1,
              shiftX: 0,
              frostCenter: '#ffffff',
              frostEdge: '#dfe7f3',
              visible: true,
            };
          },
        }),
        (gone) => { if (gone) canvas.style.visibility = 'hidden'; }
      );
    } catch { continue; }

    const sync = () => {
      sim.target = input.checked ? 1 : 0;
      syncSurface();
      if (viewHandle) viewHandle.invalidate();
    };
    const onChange = () => sync();
    const onDown = () => { sim.pressed = true; if (viewHandle) viewHandle.invalidate(); };
    const onUp = () => { if (!sim.pressed) return; sim.pressed = false; if (viewHandle) viewHandle.invalidate(); };

    input.addEventListener('change', onChange);
    wrap.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onUp, { passive: true });

    const api = {
      sync,
      destroy() {
        input.removeEventListener('change', onChange);
        wrap.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        if (viewHandle) viewHandle.dispose();
        if (canvas.isConnected) canvas.remove();
        delete input._rpGlCbMounted;
      },
    };
    input._rpGlCbMounted = api;
    cleanups.push(api);
  }
}

/**
 * Trigger a subtle GPU-composited pop on focal KPI hero values when a discrete
 * action occurs (preset button, unit switch, tab switch) — NEVER during slider drag.
 */
function attachGlassCounters(cleanups) {
  const reducedM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedM) return;

  const onDiscreteClick = (e) => {
    const trigger = e.target?.closest?.('.rp-preset-btn, .rp-tax-preset-btn, .rp-goal-preset-btn, .rp-cagr-quick-btn, .rp-kitta-btn, .rp-unit-btn, .rp-freq-btn, .rp-marital-btn, .rp-gl-switch-wrap, .rp-gl-switch-label');
    if (!trigger) return;
    const pane = trigger.closest('.rp-calc-pane.active');
    if (!pane) return;
    requestAnimationFrame(() => {
      const vals = pane.querySelectorAll('.rp-stat-value');
      vals.forEach((el) => {
        el.classList.remove('rp-gc-pop');
      });
      // Single batched reflow outside any drag loop
      if (vals[0]) void vals[0].offsetWidth;
      vals.forEach((el) => {
        el.classList.add('rp-gc-pop');
      });
    });
  };
  document.addEventListener('click', onDiscreteClick, { passive: true });
  cleanups.push({
    destroy() {
      document.removeEventListener('click', onDiscreteClick);
    },
  });
}

/**
 * Upgrade the main floating Glass Tab Bar lens with exact official TAB_BAR / createTabBarMotion physics
 * (velocity-driven flex lengthening & thinning + rubber-band edge pull).
 */
function attachExactTabBarMotion(cleanups) {
  const wrapper = document.getElementById('calc-tabs-scroll');
  const shell = wrapper?.closest('.rp-calc-nav-shell');
  if (!wrapper || !shell || shell._rpExactTabMotion) return;
  const reducedM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedM) return;

  const getTabs = () => Array.from(wrapper.querySelectorAll('.rp-calc-tab-btn'));
  const measure = () => {
    const tabs = getTabs();
    const slots = tabs.map((btn) => ({
      x: btn.offsetLeft + btn.offsetWidth / 2,
      w: btn.offsetWidth,
      off: btn.disabled,
    }));
    return { w: wrapper.scrollWidth || 1, h: wrapper.offsetHeight || 44, slots };
  };

  let tabs = getTabs();
  let activeIdx = Math.max(0, tabs.findIndex((b) => b.classList.contains('active')));
  const motion = createTabBarMotion(measure(), activeIdx);
  let rafId = 0;
  let lastT = 0;

  const lensEl = () => wrapper.querySelector('.rp-lg-lens');

  const tick = (now) => {
    const dt = lastT ? Math.min((now - lastT) / 1000, 1 / 20) : 1 / 60;
    lastT = now;
    const frame = motion.step(dt);
    const lens = lensEl();
    if (lens) {
      const topPad = 2;
      const baseH = Math.max(30, wrapper.offsetHeight - topPad * 2);
      const activeBtn = !frame.moving ? getTabs().find((b) => b.classList.contains('active')) : null;
      const drawW = activeBtn ? activeBtn.offsetWidth : frame.lens.w;
      const maxX = Math.max(0, wrapper.scrollWidth - drawW);
      const rawX = activeBtn ? activeBtn.offsetLeft : (frame.lens.x - frame.lens.w / 2);
      const lx = Math.max(0, Math.min(maxX, rawX));
      const ly = topPad - (activeBtn ? 0 : frame.lens.grow * 0.28);
      lens.style.width = `${Math.max(0, drawW).toFixed(1)}px`;
      lens.style.height = `${(baseH + (activeBtn ? 0 : frame.lens.grow * 0.56)).toFixed(1)}px`;
      lens.style.transform = `translate3d(${lx.toFixed(1)}px, ${ly.toFixed(1)}px, 0) scaleY(${(activeBtn ? 1 : frame.lens.sy).toFixed(3)})`;
      if (lens.style.opacity !== '1') lens.style.opacity = '1';
      if (!activeBtn && frame.up > 0.12) {
        if (!lens.hasAttribute('data-moving')) lens.setAttribute('data-moving', '1');
      } else if (lens.hasAttribute('data-moving')) {
        lens.removeAttribute('data-moving');
      }
    }
    // Keep the sticky floating nav shell anchored rock-solid (only the lens glides)
    if (shell.style.transform) shell.style.removeProperty('transform');

    if (frame.moving) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = 0;
      lastT = 0;
    }
  };

  const wake = () => {
    if (!rafId) rafId = requestAnimationFrame(tick);
  };

  const onClick = (e) => {
    const btn = e.target.closest('.rp-calc-tab-btn');
    if (!btn) return;
    tabs = getTabs();
    const idx = tabs.indexOf(btn);
    if (idx >= 0) {
      motion.layout(measure());
      motion.select(idx);
      wake();
    }
  };

  let dragMoved = false;
  let dragStartX = 0;
  const isScrollable = () => wrapper.scrollWidth > wrapper.clientWidth + 4;
  const onPointerDown = (e) => {
    if (e.button !== 0 || isScrollable()) return;
    const rect = wrapper.getBoundingClientRect();
    dragMoved = false;
    dragStartX = e.clientX;
    motion.layout(measure());
    motion.press({ x: e.clientX - rect.left + wrapper.scrollLeft, y: e.clientY - rect.top });
    wake();
  };
  const onPointerMove = (e) => {
    if (!motion.held || isScrollable()) return;
    if (Math.abs(e.clientX - dragStartX) > 8) dragMoved = true;
    const rect = wrapper.getBoundingClientRect();
    motion.move({ x: e.clientX - rect.left + wrapper.scrollLeft, y: e.clientY - rect.top });
    wake();
  };
  const onPointerUp = () => {
    if (!motion.held) return;
    const prevIdx = motion.selected;
    const nextIdx = motion.release(dragMoved && !isScrollable());
    if (dragMoved && !isScrollable() && nextIdx !== prevIdx) {
      const targetBtn = getTabs()[nextIdx];
      if (targetBtn && !targetBtn.classList.contains('active')) {
        targetBtn.click();
      }
    }
    dragMoved = false;
    wake();
  };

  wrapper.addEventListener('click', onClick);
  wrapper.addEventListener('pointerdown', onPointerDown, { passive: true });
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerup', onPointerUp, { passive: true });
  window.addEventListener('pointercancel', onPointerUp, { passive: true });

  const ro = new ResizeObserver(() => {
    const active = getTabs().find((b) => b.classList.contains('active'));
    if (active && wrapper.scrollWidth > wrapper.clientWidth) {
      const targetLeft = active.offsetLeft - (wrapper.clientWidth - active.offsetWidth) / 2;
      wrapper.scrollLeft = Math.max(0, targetLeft);
    }
    motion.layout(measure());
    const idx = Math.max(0, getTabs().findIndex((b) => b.classList.contains('active')));
    motion.rest(idx);
    wake();
  });
  ro.observe(wrapper);

  // Re-measure tab widths once webfonts settle so the glass lens frames labels symmetrically
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (!shell._rpExactTabMotion) return;
      motion.layout(measure());
      const idx = Math.max(0, getTabs().findIndex((b) => b.classList.contains('active')));
      motion.rest(idx);
      wake();
    }).catch(() => {});
  }

  const api = {
    destroy() {
      if (rafId) cancelAnimationFrame(rafId);
      wrapper.removeEventListener('click', onClick);
      wrapper.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      ro.disconnect();
      shell.style.removeProperty('transform');
      delete shell._rpExactTabMotion;
    },
  };
  shell._rpExactTabMotion = api;
  cleanups.push(api);
}

/**
 * Initialize authentic bilalgursen/liquid-glass v4.0 WebGL2 suite on /calculators.
 */
export function initCalculatorsLiquidGlassV4() {
  destroyCalculatorsLiquidGlassV4();
  if (typeof document === 'undefined' || !document.getElementById('calculators-hero')) return;
  if (!hasWebGL2()) return;

  document.body.classList.add('is-calculators-v4');
  injectCalcV4Styles();

  const cleanups = [];
  attachWebGL2Sliders(cleanups);
  attachWebGL2Switches(cleanups);
  attachWebGL2Checkboxes(cleanups);
  attachGlassCounters(cleanups);
  attachExactTabBarMotion(cleanups);
  try { initCalculatorsSurfaceGlassV4(); } catch (err) { console.warn('[risePaisa] calculators-surface-glass-v4 init:', err); }

  // Re-attach WebGL2 sliders, switches & checkboxes only when switching tabs (hidden panes/sub-tabs become visible)
  let tabTimer = 0;
  const onTabClick = (e) => {
    if (!e.target?.closest?.('.rp-calc-tab-btn, .rp-loan-tab-btn, .rp-fdrd-tab-btn, .rp-retire-tab-btn, .rp-subtab-btn, .rp-cagr-mode-btn')) return;
    if (tabTimer) clearTimeout(tabTimer);
    tabTimer = setTimeout(() => {
      tabTimer = 0;
      attachWebGL2Sliders(cleanups);
      attachWebGL2Switches(cleanups);
      attachWebGL2Checkboxes(cleanups);
    }, 60);
  };
  document.addEventListener('click', onTabClick, { passive: true });

  // Sync slider surface colors instantaneously on light/dark theme toggle
  const onTheme = () => {
    setTimeout(() => {
      cleanups.forEach((c) => { if (typeof c.sync === 'function') c.sync(); });
    }, 25);
  };
  window.addEventListener('rp-theme-changed', onTheme);
  const themeObs = new MutationObserver(() => onTheme());
  themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  _calcV4Cleanup = () => {
    if (tabTimer) clearTimeout(tabTimer);
    document.removeEventListener('click', onTabClick);
    window.removeEventListener('rp-theme-changed', onTheme);
    themeObs.disconnect();
    for (const c of cleanups) {
      try { c.destroy(); } catch {}
    }
    try { destroyCalculatorsSurfaceGlassV4(); } catch {}
    document.body.classList.remove('is-calculators-v4');
  };
}

export function destroyCalculatorsLiquidGlassV4() {
  if (!_calcV4Cleanup) return;
  const fn = _calcV4Cleanup;
  _calcV4Cleanup = null;
  fn();
}
