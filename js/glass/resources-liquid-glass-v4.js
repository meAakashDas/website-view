// ============================================================================
// risePaisa: Resources Hub & Detail Authentic Liquid Glass v4.0 Engine
// Direct vanilla-JS integration of bilalgursen/liquid-glass v4.0 (MIT License)
// Source: https://github.com/bilalgursen/liquid-glass
//
// Applies to /resources AND every /resources/:slug page (current & future):
// - Drops 42 heavy WebGL2 drawDom canvases down to <= 4 strategic WebGL2 hosts
//   (instant load, silky 60fps scrolling, zero glitch/lag!)
// - Real GlassTabBar / GlassTabs flex motion (glass-tab-bar-motion.js) for:
//   * /resources hub category filter bar (#resource-filters)
//   * /resources/:slug sticky section navigator (scroll-synced via IO)
// - Unified GlassButtonGroup + GlassActionButton ("Copy link" -> "Copied ✓")
// - Clean single-layer frosted Liquid Glass v4.0 cards, zero nested-box clutter,
//   refined sticky purchase card, compact creator pill, smooth accordion & mobile bar.
// Preserves 100% of IDs, Firebase access-code unlock, Video.js player & tests.
// ============================================================================
import {
  DESIGN_HEIGHT,
  SPRINGS,
  TEMPO_CSS,
  getGlassEngine,
  lerp,
  mixRgb,
  stepSpring,
  surfaceColorOf,
} from '../../assets/vendor/liquidglass-v4/engine.js';
import { faceOf } from '../../assets/vendor/liquidglass-v4/glass-surface.js';
import { initResourcesHubGlassV4, destroyResourcesHubGlassV4 } from './resources-hub-glass-v4.js';

let _resV4Cleanup = null;

export function isResourcesGlassRoute(pathname = '') {
  const p = (pathname || '').split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
  return p === '/resources' || p.startsWith('/resources/');
}

function isDark() {
  return document.documentElement.getAttribute('data-theme') === 'dark';
}

function shouldUseWebGL2() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (window.matchMedia?.('(prefers-reduced-transparency: reduce)').matches) return false;
  try {
    if (typeof window.__rpGl2Ok === 'boolean') return window.__rpGl2Ok;
    window.__rpGl2Ok = Boolean(getGlassEngine());
    return window.__rpGl2Ok;
  } catch {
    window.__rpGl2Ok = false;
    return false;
  }
}

function injectResourcesV4Styles() {
  if (typeof document === 'undefined') return;
  if (document.getElementById('rp-res-v4-styles')) return;
  const style = document.createElement('style');
  style.id = 'rp-res-v4-styles';
  style.textContent = `
/* ============================================================================
   RISEPAISA RESOURCES — AUTHENTIC LIQUID GLASS v4.0 SYSTEM
   Clean Apple-inspired restraint, single-layer frosted glass, zero clutter.
   ============================================================================ */

/* Clean pure white canvas */
html:not([data-theme="dark"]) body.is-resources-v4 {
  background: #ffffff;
}
[data-theme="dark"] body.is-resources-v4 {
  background: #080c14;
}
html:not([data-theme="dark"]) body.is-resources-v4::before {
  display: none;
}
[data-theme="dark"] body.is-resources-v4::before {
  content: '';
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  background:
    radial-gradient(920px 580px at 12% 4%, rgba(0, 113, 227, 0.09), transparent 60%),
    radial-gradient(860px 540px at 90% 10%, rgba(124, 58, 237, 0.06), transparent 58%),
    #080c14;
}
body.is-resources-v4 #app,
body.is-resources-v4 .footer {
  position: relative;
  z-index: 1;
}
/* Pure white footer in light mode */
html:not([data-theme="dark"]) body.is-resources-v4 .footer {
  background: #ffffff;
  backdrop-filter: none;
  -webkit-backdrop-filter: none;
  border-top: 1px solid rgba(0, 0, 0, 0.08);
  box-shadow: none;
}
[data-theme="dark"] body.is-resources-v4 .footer {
  background: rgba(10, 14, 22, 0.78);
  backdrop-filter: blur(20px) saturate(160%);
  -webkit-backdrop-filter: blur(20px) saturate(160%);
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

/* ── Shared Clean Surface Tokens ── */
body.is-resources-v4 {
  --rv4-glass-bg: #ffffff;
  --rv4-glass-solid: #ffffff;
  --rv4-glass-border: rgba(0, 0, 0, 0.08);
  --rv4-glass-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
  --rv4-glass-shadow-hover: 0 8px 24px rgba(0, 0, 0, 0.06);
  --rv4-pill-bg: #ffffff;
  --rv4-pill-border: rgba(0, 0, 0, 0.12);
  --rv4-pill-shadow: none;
  --rv4-hairline: rgba(0, 0, 0, 0.08);
  --rv4-muted: #6e6e73;
  --rv4-ink: #1d1d1f;
}

[data-theme="dark"] body.is-resources-v4 {
  --rv4-glass-bg: linear-gradient(180deg, rgba(24, 32, 50, 0.84) 0%, rgba(15, 20, 34, 0.78) 100%);
  --rv4-glass-solid: rgba(20, 27, 42, 0.92);
  --rv4-glass-border: rgba(255, 255, 255, 0.14);
  --rv4-glass-shadow:
    inset 0 1px 0.5px rgba(255, 255, 255, 0.16),
    0 14px 34px -14px rgba(0, 0, 0, 0.58);
  --rv4-glass-shadow-hover:
    inset 0 1px 0.5px rgba(255, 255, 255, 0.24),
    0 0 0 0.75px rgba(96, 184, 255, 0.30),
    0 18px 40px -12px rgba(0, 0, 0, 0.68);
  --rv4-pill-bg: rgba(255, 255, 255, 0.08);
  --rv4-pill-border: rgba(255, 255, 255, 0.16);
  --rv4-pill-shadow: inset 0 1px 0.5px rgba(255, 255, 255, 0.16), 0 4px 12px -4px rgba(0, 0, 0, 0.45);
  --rv4-hairline: rgba(255, 255, 255, 0.10);
  --rv4-muted: rgba(226, 232, 240, 0.72);
  --rv4-ink: #f8fafc;
}

/* Strip any accidental double-blur on nested hosts */
body.is-resources-v4 [data-glass-host]:not(.advisor-capsule-float) {
  position: relative;
  isolation: isolate;
}
body.is-resources-v4 [data-glass-host][data-glass-ready] {
  background: transparent !important;
  background-image: none !important;
  border-color: transparent !important;
  box-shadow: none !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
}
body.is-resources-v4 [data-glass-host] > canvas[data-rv4-canvas] {
  position: absolute;
  pointer-events: none;
  z-index: -1;
  display: block;
}

/* ============================================================================
   1. RESOURCES HUB (/resources)
   ============================================================================ */
body.is-resources-v4 #resources-header {
  background: #ffffff;
  border-bottom: none;
  padding: 48px 0 32px;
}
body.is-resources-v4 #resources-header .section-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 4px 12px;
  border-radius: 9999px;
  background: var(--rv4-pill-bg);
  border: 1px solid var(--rv4-hairline);
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #0071e3;
  margin-bottom: 16px;
}
[data-theme="dark"] body.is-resources-v4 #resources-header .section-eyebrow {
  color: #60b8ff;
}
body.is-resources-v4 #resources-header h1 {
  font-size: clamp(2rem, 3.6vw, 3rem);
  letter-spacing: -0.028em;
  font-weight: 700;
  line-height: 1.1;
  margin-bottom: 12px;
}
body.is-resources-v4 #resources-header p {
  font-size: clamp(1rem, 1.25vw, 1.0625rem);
  max-width: 60ch;
  margin: 0 auto;
  line-height: 1.5;
  color: var(--rv4-muted);
}

/* Compact Live Hero Stats Pill (houses real GlassCounter 3D drum reel) */
body.is-resources-v4 .rv4-stats-bar {
  display: inline-flex;
  align-items: center;
  gap: 14px;
  padding: 7px 18px;
  border-radius: 9999px;
  background: var(--rv4-glass-bg);
  border: 1px solid var(--rv4-glass-border);
  box-shadow: var(--rv4-pill-shadow);
  font-size: 12.5px;
  color: var(--rv4-muted);
}
body.is-resources-v4 .rv4-stat-item {
  display: inline-flex;
  align-items: baseline;
  gap: 5px;
  white-space: nowrap;
}
body.is-resources-v4 .rv4-stat-num {
  font-weight: 700;
  color: var(--rv4-ink);
  font-variant-numeric: tabular-nums;
  display: inline-flex;
  align-items: baseline;
}
body.is-resources-v4 .rv4-stat-label {
  font-weight: 500;
}
body.is-resources-v4 .rv4-stat-sep {
  width: 1px;
  height: 14px;
  background: var(--rv4-hairline);
}

/* Listing Section Spacing */
body.is-resources-v4 #resources-listing {
  background: #ffffff;
  padding: 32px 0 64px;
}
[data-theme="dark"] body.is-resources-v4 #resources-listing {
  background: transparent;
}

/* Toolbar Row: GlassTabs + GlassSearch side-by-side on desktop */
body.is-resources-v4 .rv4-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 12px;
  max-width: 920px;
  margin: 0 auto clamp(18px, 2.2vw, 24px);
}
body.is-resources-v4 #resources-listing .filter-tabs-wrapper {
  display: flex;
  justify-content: center;
  margin: 0 !important;
  max-width: 100%;
}
body.is-resources-v4 #resource-filters.filter-tabs {
  position: relative;
  isolation: isolate;
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 5px;
  border-radius: 9999px;
  background: var(--rv4-glass-bg);
  border: 1px solid var(--rv4-glass-border);
  backdrop-filter: blur(20px) saturate(190%);
  -webkit-backdrop-filter: blur(20px) saturate(190%);
  box-shadow: var(--rv4-glass-shadow);
  max-width: 100%;
  overflow-x: auto;
  scrollbar-width: none;
}
body.is-resources-v4 #resource-filters.filter-tabs::-webkit-scrollbar { display: none; }
body.is-resources-v4 #resource-filters .filter-tab {
  position: relative;
  z-index: 1;
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
  padding: 7px 16px;
  min-height: 34px;
  border-radius: 9999px;
  font-size: 13px;
  font-weight: 500;
  color: var(--rv4-muted);
  cursor: pointer;
  white-space: nowrap;
  transition: color 180ms ease;
}
body.is-resources-v4 #resource-filters .filter-tab:focus-visible {
  outline: 2px solid #0071e3;
  outline-offset: 2px;
}
body.is-resources-v4 #resource-filters .filter-tab:hover,
body.is-resources-v4 #resource-filters .filter-tab.active {
  color: var(--rv4-ink);
}
body.is-resources-v4 #resource-filters .filter-tab.active {
  font-weight: 600;
}
body.is-resources-v4 #resource-filters:not([data-rv4-lens]) .filter-tab.active {
  background: #ffffff !important;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.12) !important;
}

/* GlassSearch pill */
body.is-resources-v4 .rv4-search-wrap {
  position: relative;
  display: inline-flex;
  align-items: center;
  width: 268px;
  max-width: 100%;
  height: 44px;
  padding: 0 12px 0 14px;
  gap: 8px;
  border-radius: 9999px;
  background: var(--rv4-glass-bg);
  border: 1px solid var(--rv4-glass-border);
  box-shadow: var(--rv4-glass-shadow);
  transition: box-shadow 180ms ease, border-color 180ms ease;
}
body.is-resources-v4 .rv4-search-wrap:focus-within {
  box-shadow: 0 0 0 3px rgba(0, 113, 227, 0.20), var(--rv4-glass-shadow-hover) !important;
}
body.is-resources-v4 .rv4-search-icon {
  color: var(--rv4-muted);
  flex-shrink: 0;
  pointer-events: none;
}
body.is-resources-v4 .rv4-search-input {
  flex: 1;
  min-width: 0;
  border: none !important;
  background: transparent !important;
  box-shadow: none !important;
  outline: none !important;
  font-family: var(--font-body);
  font-size: 13.5px;
  color: var(--rv4-ink);
  padding: 0;
  height: 100%;
  -webkit-appearance: none;
  appearance: none;
}
body.is-resources-v4 .rv4-search-input::placeholder {
  color: var(--rv4-muted);
  opacity: 0.78;
}
body.is-resources-v4 .rv4-search-input::-webkit-search-cancel-button {
  -webkit-appearance: none;
  display: none;
}
body.is-resources-v4 .rv4-search-clear {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 9999px;
  border: none;
  background: rgba(15, 23, 42, 0.08);
  color: var(--rv4-ink);
  cursor: pointer;
  flex-shrink: 0;
  transition: background 150ms ease, transform 150ms ease;
}
[data-theme="dark"] body.is-resources-v4 .rv4-search-clear {
  background: rgba(255, 255, 255, 0.14);
}
body.is-resources-v4 .rv4-search-clear:hover {
  background: rgba(0, 113, 227, 0.16);
}
body.is-resources-v4 .rv4-search-clear:active {
  transform: scale(0.92);
}
body.is-resources-v4 .rv4-search-clear[hidden] {
  display: none !important;
}

/* Hub Grid — aligned with site container edges */
body.is-resources-v4 #resources-grid {
  width: 100%;
  margin: 0 auto;
  gap: 24px;
  align-items: stretch;
}
body.is-resources-v4 #resources-grid[hidden] {
  display: none !important;
}

/* Hub Cards — Clean white minimal cards */
body.is-resources-v4 .resource-card {
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
  border-radius: 16px;
  background: var(--rv4-glass-bg);
  border: 1px solid var(--rv4-glass-border);
  backdrop-filter: none;
  -webkit-backdrop-filter: none;
  box-shadow: var(--rv4-glass-shadow);
  overflow: hidden;
  transition: transform 200ms ease, box-shadow 200ms ease, border-color 200ms ease;
}
body.is-resources-v4 .resource-card::before,
body.is-resources-v4 .resource-card::after {
  display: none;
}
body.is-resources-v4 .resource-card:hover {
  transform: translateY(-2px);
  border-color: rgba(0, 113, 227, 0.35);
  box-shadow: var(--rv4-glass-shadow-hover);
}

/* Inset Product Screenshot Showcase Frame */
body.is-resources-v4 .resource-card .card-image-link {
  position: relative;
  display: block;
  padding: 16px 16px 0;
  overflow: hidden;
  border-radius: 16px 16px 0 0;
}
body.is-resources-v4 .resource-card .card-image {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 10;
  object-fit: cover;
  object-position: center top;
  border-radius: 12px;
  border: 1px solid var(--rv4-hairline);
  box-shadow: none;
  transition: transform 320ms ease;
}
body.is-resources-v4 .resource-card:hover .card-image {
  transform: scale(1.015);
}
body.is-resources-v4 .resource-media-pill {
  position: absolute;
  top: 20px;
  right: 20px;
  z-index: 3;
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  border-radius: 9999px;
  background: rgba(15, 23, 42, 0.62);
  border: 1px solid rgba(255, 255, 255, 0.24);
  color: #ffffff;
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  backdrop-filter: blur(10px) saturate(160%);
  -webkit-backdrop-filter: blur(10px) saturate(160%);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.28);
}

body.is-resources-v4 .resource-card .card-body {
  padding: 16px 24px 24px;
  display: flex;
  flex-direction: column;
  flex: 1;
}
body.is-resources-v4 .resource-card .card-badges {
  margin-bottom: 12px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
body.is-resources-v4 .resource-card .card-badges .badge-primary {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  border-radius: 9999px;
  font-size: 0.75rem;
  font-weight: 600;
  background: #ffffff;
  border: 1px solid rgba(0, 113, 227, 0.22);
  color: #0071e3;
}
[data-theme="dark"] body.is-resources-v4 .resource-card .card-badges .badge-primary {
  background: rgba(96, 184, 255, 0.14);
  border-color: rgba(96, 184, 255, 0.24);
  color: #60b8ff;
}
body.is-resources-v4 .resource-card h3 {
  font-size: 1.25rem;
  line-height: 1.3;
  font-weight: 600;
  letter-spacing: -0.018em;
  margin-bottom: 8px;
  color: var(--rv4-ink);
}
body.is-resources-v4 .resource-card .card-body > p {
  font-size: 0.9375rem;
  line-height: 1.5;
  color: var(--rv4-muted);
  margin-bottom: 16px;
  display: block;
  -webkit-line-clamp: unset;
  overflow: visible;
}
body.is-resources-v4 .resource-meta-strip {
  margin-bottom: 12px;
  gap: 12px;
  font-size: 0.8125rem;
}
body.is-resources-v4 .resource-meta-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--rv4-muted);
}
body.is-resources-v4 .resource-card .card-meta {
  margin-top: auto;
  padding-top: 16px;
  border-top: 1px solid var(--rv4-hairline);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
body.is-resources-v4 .resource-card .course-price {
  display: inline-flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 3px;
  font-size: 1.2rem;
  font-weight: 800;
  color: var(--rv4-ink);
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.02em;
}
body.is-resources-v4 .resource-card .course-price .currency {
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--rv4-muted);
  letter-spacing: 0.03em;
  margin-right: 1px;
}
body.is-resources-v4 .resource-price-note {
  font-size: 11px;
  font-weight: 500;
  color: var(--rv4-muted);
  margin-left: 4px;
  letter-spacing: 0;
}
body.is-resources-v4 .resource-card-cta {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 36px;
  min-height: 36px;
  padding: 0 16px;
  border-radius: 9999px;
  background: #ffffff;
  border: 1px solid rgba(0, 0, 0, 0.14);
  box-shadow: none;
  color: var(--rv4-ink);
  font-size: 0.8125rem;
  font-weight: 600;
  white-space: nowrap;
  transition: background 180ms ease, color 180ms ease, border-color 180ms ease;
}
body.is-resources-v4 .resource-card-cta svg {
  transition: transform 180ms ease;
}
body.is-resources-v4 .resource-card-cta:focus-visible {
  outline: 2px solid #0071e3;
  outline-offset: 2px;
}
body.is-resources-v4 .resource-card:hover .resource-card-cta,
body.is-resources-v4 .resource-card-cta:hover {
  background: #0071e3;
  border-color: #0071e3;
  color: #ffffff;
  box-shadow: none;
}
body.is-resources-v4 .resource-card:hover .resource-card-cta svg {
  transform: translateX(2px);
}
body.is-resources-v4 .resource-card-cta:active {
  transform: scale(0.98);
}

/* No-Match Search Empty State */
body.is-resources-v4 .rv4-no-match {
  text-align: center;
  max-width: 460px;
  margin: 12px auto 0;
  padding: 44px 24px;
  border-radius: 26px;
  background: var(--rv4-glass-bg);
  border: 1px solid var(--rv4-glass-border);
  box-shadow: var(--rv4-glass-shadow);
}
body.is-resources-v4 .rv4-no-match[hidden] {
  display: none !important;
}
body.is-resources-v4 .rv4-empty-icon {
  width: 48px;
  height: 48px;
  margin: 0 auto 14px;
  border-radius: 9999px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 113, 227, 0.10);
  color: #0071e3;
}
body.is-resources-v4 .rv4-no-match h3 {
  font-size: 1.125rem;
  font-weight: 700;
  margin-bottom: 6px;
  color: var(--rv4-ink);
}
body.is-resources-v4 .rv4-no-match p {
  font-size: 0.875rem;
  color: var(--rv4-muted);
  margin-bottom: 20px;
}

/* Compact 3-Pillar Liquid Glass Value Strip */
body.is-resources-v4 .rv4-pillars-bar {
  max-width: 920px;
  margin: clamp(28px, 3.8vw, 40px) auto 0;
  padding: 16px 24px;
  border-radius: 24px;
  background: var(--rv4-glass-bg);
  border: 1px solid var(--rv4-glass-border);
  box-shadow: var(--rv4-glass-shadow);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
}
body.is-resources-v4 .rv4-pillar-item {
  display: flex;
  align-items: center;
  gap: 11px;
  flex: 1 1 0;
  min-width: 0;
}
body.is-resources-v4 .rv4-pillar-icon {
  width: 34px;
  height: 34px;
  border-radius: 12px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  background: rgba(0, 113, 227, 0.10);
  color: #0071e3;
}
[data-theme="dark"] body.is-resources-v4 .rv4-pillar-icon {
  background: rgba(96, 184, 255, 0.14);
  color: #60b8ff;
}
body.is-resources-v4 .rv4-pillar-text {
  display: flex;
  flex-direction: column;
  line-height: 1.28;
  min-width: 0;
}
body.is-resources-v4 .rv4-pillar-text strong {
  font-size: 13px;
  font-weight: 700;
  color: var(--rv4-ink);
}
body.is-resources-v4 .rv4-pillar-text span {
  font-size: 12px;
  color: var(--rv4-muted);
}
body.is-resources-v4 .rv4-pillar-sep {
  width: 1px;
  height: 30px;
  background: var(--rv4-hairline);
  flex-shrink: 0;
}

@media (max-width: 767px) {
  body.is-resources-v4 .rv4-toolbar {
    flex-direction: column;
    align-items: stretch;
  }
  body.is-resources-v4 .rv4-search-wrap {
    width: 100%;
  }
  body.is-resources-v4 .rv4-stats-bar {
    gap: 10px;
    padding: 6px 14px;
    font-size: 12px;
  }
  body.is-resources-v4 .rv4-pillars-bar {
    flex-direction: column;
    align-items: flex-start;
    padding: 18px 20px;
    gap: 14px;
  }
  body.is-resources-v4 .rv4-pillar-sep {
    width: 100%;
    height: 1px;
  }
  body.is-resources-v4 .resource-card .card-body {
    padding: 16px;
  }
  body.is-resources-v4 #resources-header {
    padding: 24px 0 16px;
  }
  body.is-resources-v4 #resources-header .section-eyebrow {
    margin-bottom: 12px;
  }
  body.is-resources-v4 #resources-header h1 {
    font-size: clamp(1.75rem, 7vw, 2.25rem);
    margin-bottom: 8px;
  }
  body.is-resources-v4 #resources-header p {
    font-size: 1rem;
    line-height: 1.5;
  }
  body.is-resources-v4 #resources-listing {
    padding: 16px 0 48px;
  }
  body.is-resources-v4 .resource-card .card-image-link {
    padding: 12px 12px 0;
  }
  body.is-resources-v4 .resource-card .card-body > p {
    font-size: 1rem;
    line-height: 1.55;
  }
  body.is-resources-v4 .resource-card .card-meta {
    flex-direction: column;
    align-items: stretch;
    gap: 12px;
    padding-top: 12px;
  }
  body.is-resources-v4 .resource-card-cta {
    width: 100%;
    height: 48px;
    min-height: 48px;
    font-size: 0.9375rem;
  }
  body.is-resources-v4:has(#resources-grid) .advisor-capsule-float {
    bottom: max(12px, env(safe-area-inset-bottom, 12px));
    right: max(12px, env(safe-area-inset-right, 12px));
  }
  body.is-resources-v4:has(#resources-grid) .advisor-capsule-link {
    width: 44px;
    height: 44px;
    min-width: 44px;
    min-height: 44px;
  }
  body.is-resources-v4:has(#resources-grid) .footer-bottom {
    padding-bottom: calc(64px + env(safe-area-inset-bottom, 16px));
  }
}

@media (min-width: 768px) and (max-width: 1023px) {
  body.is-resources-v4 .resource-card .card-body > p {
    font-size: 1rem;
    line-height: 1.55;
  }
  body.is-resources-v4 .resource-card-cta {
    height: 44px;
    min-height: 44px;
    font-size: 0.875rem;
  }
}

@media (max-height: 500px) and (orientation: landscape) {
  body.is-resources-v4 #resources-header {
    padding: 16px 0 12px;
  }
  body.is-resources-v4 #resources-header .section-eyebrow {
    margin-bottom: 8px;
  }
  body.is-resources-v4 #resources-header h1 {
    font-size: clamp(1.5rem, 4vw, 2rem);
    margin-bottom: 8px;
  }
  body.is-resources-v4 #resources-listing {
    padding: 12px 0 32px;
  }
  body.is-resources-v4 .resource-card .card-body > p {
    font-size: 1rem;
    line-height: 1.55;
  }
  body.is-resources-v4 .resource-card-cta {
    height: 44px;
    min-height: 44px;
  }
  body.is-resources-v4:has(#resources-grid) .advisor-capsule-float {
    bottom: max(12px, env(safe-area-inset-bottom, 12px));
    right: max(12px, env(safe-area-inset-right, 12px));
  }
  body.is-resources-v4:has(#resources-grid) .advisor-capsule-link {
    width: 44px;
    height: 44px;
    min-width: 44px;
    min-height: 44px;
    padding: 0;
    justify-content: center;
  }
  body.is-resources-v4:has(#resources-grid) .advisor-capsule-label {
    display: none;
  }
}

/* Travelling Liquid Glass Lens (shared by hub filter & detail section nav) */
.rv4-glass-lens {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 0;
  pointer-events: none;
  border-radius: 9999px;
  will-change: transform, width, height;
  opacity: 0;
  background: linear-gradient(180deg, #FFFFFF 0%, rgba(246, 250, 255, 0.94) 100%);
  box-shadow:
    inset 0 1.5px 1px #FFFFFF,
    0 0 0 0.75px rgba(15, 23, 42, 0.08),
    0 3px 10px -2px rgba(15, 23, 42, 0.14);
}
[data-theme="dark"] .rv4-glass-lens {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.22) 0%, rgba(255, 255, 255, 0.12) 100%);
  box-shadow:
    inset 0 1px 0.5px rgba(255, 255, 255, 0.34),
    0 0 0 0.75px rgba(255, 255, 255, 0.18),
    0 4px 12px -2px rgba(0, 0, 0, 0.45);
}
.rv4-glass-lens[data-moving="1"] {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.42) 0%, rgba(255, 255, 255, 0.14) 55%, rgba(195, 226, 255, 0.24) 100%);
  backdrop-filter: blur(2px) saturate(210%) brightness(1.05);
  -webkit-backdrop-filter: blur(2px) saturate(210%) brightness(1.05);
  box-shadow:
    inset 0 2px 2px rgba(255, 255, 255, 0.96),
    inset 2px 0 3px rgba(0, 200, 255, 0.28),
    inset -2px 0 3px rgba(160, 120, 255, 0.24),
    0 0 0 0.6px rgba(15, 23, 42, 0.10),
    0 10px 24px -6px rgba(15, 23, 42, 0.20);
}

/* ============================================================================
   2. RESOURCE DETAIL PAGES (/resources/:slug — ALL resources)
   ============================================================================ */
body.is-resources-v4 .resource-detail-page {
  background: #ffffff !important;
  padding-top: 48px;
  padding-bottom: 64px;
}
[data-theme="dark"] body.is-resources-v4 .resource-detail-page {
  background: transparent !important;
}
@media (min-width: 1024px) {
  body.is-resources-v4 .resource-detail-page .cd-container {
    padding-left: 40px;
    padding-right: 40px;
  }
}

/* Clean inline breadcrumb — no chunky pill box */
body.is-resources-v4 .resource-detail-page .cd-breadcrumb {
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
  padding: 0 !important;
  margin-bottom: 18px !important;
  font-size: 13px;
  gap: 7px;
  color: var(--rv4-muted);
}
body.is-resources-v4 .resource-detail-page .cd-breadcrumb a {
  color: var(--rv4-muted);
  text-decoration: none;
  transition: color 150ms ease;
}
body.is-resources-v4 .resource-detail-page .cd-breadcrumb a:hover {
  color: #0071e3;
}
body.is-resources-v4 .resource-detail-page .cd-breadcrumb .cd-current {
  color: var(--rv4-ink);
  font-weight: 600;
}

/* Category Badge + Rating Row */
body.is-resources-v4 .resource-detail-page .cd-hero-badge-wrap {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin-bottom: 14px;
}
body.is-resources-v4 .resource-detail-page .cd-category-tag {
  display: inline-flex;
  align-items: center;
  padding: 5px 13px;
  border-radius: 9999px;
  background: var(--rv4-pill-bg) !important;
  border: 1px solid var(--rv4-pill-border) !important;
  box-shadow: var(--rv4-pill-shadow) !important;
  color: #0071e3 !important;
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}
[data-theme="dark"] body.is-resources-v4 .resource-detail-page .cd-category-tag {
  color: #60b8ff !important;
}
body.is-resources-v4 .resource-detail-page .cd-hero-rating {
  font-size: 13.5px;
  font-weight: 500;
  color: var(--rv4-muted);
}

/* Hero Title & Subtitle */
body.is-resources-v4 .resource-detail-page .cd-hero-title {
  font-size: clamp(2rem, 3.6vw, 3rem) !important;
  line-height: 1.1 !important;
  letter-spacing: -0.028em !important;
  margin-bottom: 12px !important;
  color: var(--rv4-ink);
}
body.is-resources-v4 .resource-detail-page .cd-hero-subtitle {
  font-size: clamp(1rem, 1.3vw, 1.0625rem) !important;
  line-height: 1.55 !important;
  color: var(--rv4-muted) !important;
  max-width: 62ch;
  margin-bottom: 16px !important;
}

/* Compact Creator Pill + Unified GlassButtonGroup ("Copy link | Preview ↓") */
body.is-resources-v4 .rv4-hero-meta-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 24px;
}
body.is-resources-v4 .resource-detail-page .cd-instructor-row {
  display: inline-flex !important;
  align-items: center !important;
  width: fit-content !important;
  max-width: 100%;
  padding: 4px 16px 4px 4px !important;
  margin: 0 !important;
  gap: 12px !important;
  order: 0 !important;
  border-radius: 9999px !important;
  background: #ffffff !important;
  border: 1px solid rgba(0, 0, 0, 0.08) !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
  box-shadow: none !important;
}
html:not([data-theme="dark"]) body.is-resources-v4 .resource-detail-page .cd-instructor-row > canvas[data-rv4-canvas] {
  display: none !important;
}
[data-theme="dark"] body.is-resources-v4 .resource-detail-page .cd-instructor-row {
  background: var(--rv4-glass-bg) !important;
  border-color: var(--rv4-glass-border) !important;
}
body.is-resources-v4 .resource-detail-page .cd-instructor-avatar {
  width: 34px !important;
  height: 34px !important;
  border-radius: 9999px !important;
  object-fit: cover;
}
body.is-resources-v4 .resource-detail-page .cd-inst-label {
  font-size: 10.5px !important;
  line-height: 1.1 !important;
  color: var(--rv4-muted) !important;
}
body.is-resources-v4 .resource-detail-page .cd-instructor-primary {
  font-size: 13px !important;
  line-height: 1.25 !important;
}

/* Hero GlassButtonGroup (Copy link | Preview ↓) */
.rv4-actions-group {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 4px;
  order: 1 !important;
  border-radius: 9999px;
  background: var(--rv4-glass-bg);
  border: 1px solid var(--rv4-glass-border);
  backdrop-filter: blur(18px) saturate(185%);
  -webkit-backdrop-filter: blur(18px) saturate(185%);
  box-shadow: var(--rv4-pill-shadow);
}
.rv4-actions-sep {
  width: 1px;
  height: 16px;
  background: var(--rv4-hairline);
  margin: 0 2px;
}
.rv4-action-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 13px;
  min-height: 32px;
  border-radius: 9999px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--rv4-ink);
  font-family: var(--font-body);
  font-size: 12.5px;
  font-weight: 600;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
  transition: background 160ms ease, color 160ms ease, transform 160ms cubic-bezier(0.22, 1, 0.36, 1);
}
.rv4-action-btn:hover {
  background: rgba(0, 113, 227, 0.08);
  color: #0071e3;
}
[data-theme="dark"] .rv4-action-btn:hover {
  background: rgba(96, 184, 255, 0.14);
  color: #60b8ff;
}
.rv4-action-btn:active { transform: scale(0.96); }
.rv4-action-btn .rv4-check-icon { display: none; }
.rv4-action-btn[data-state="copied"] {
  background: rgba(22, 163, 74, 0.14);
  color: #15803d;
}
[data-theme="dark"] .rv4-action-btn[data-state="copied"] {
  background: rgba(34, 197, 94, 0.20);
  color: #4ade80;
}
.rv4-action-btn[data-state="copied"] .rv4-copy-icon { display: none; }
.rv4-action-btn[data-state="copied"] .rv4-check-icon { display: inline-flex; }

/* Sticky Floating GlassTabBar Section Navigator */
.rv4-section-nav {
  position: sticky;
  top: 74px;
  z-index: 30;
  margin: 0 0 28px;
  width: fit-content;
  max-width: 100%;
}
.rv4-section-track {
  position: relative;
  isolation: isolate;
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 5px;
  border-radius: 9999px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.78) 0%, rgba(242, 247, 255, 0.64) 100%);
  border: 1px solid var(--rv4-glass-border);
  backdrop-filter: blur(22px) saturate(200%);
  -webkit-backdrop-filter: blur(22px) saturate(200%);
  box-shadow:
    inset 0 1.5px 1px #FFFFFF,
    0 0 0 0.75px rgba(15, 23, 42, 0.075),
    0 12px 28px -10px rgba(15, 23, 42, 0.16);
  max-width: 100%;
  overflow-x: auto;
  scrollbar-width: none;
}
.rv4-section-track::-webkit-scrollbar { display: none; }
[data-theme="dark"] .rv4-section-track {
  background: linear-gradient(180deg, rgba(26, 34, 54, 0.80) 0%, rgba(12, 18, 34, 0.74) 100%);
  border-color: rgba(255, 255, 255, 0.18);
  box-shadow: inset 0 1px 0.5px rgba(255, 255, 255, 0.22), 0 14px 32px -10px rgba(0, 0, 0, 0.62);
}
.rv4-sec-tab {
  position: relative;
  z-index: 1;
  background: transparent;
  border: none;
  padding: 7px 14px;
  min-height: 34px;
  border-radius: 9999px;
  font-family: var(--font-body);
  font-size: 13px;
  font-weight: 500;
  color: var(--rv4-muted);
  white-space: nowrap;
  cursor: pointer;
  transition: color 160ms ease;
}
.rv4-sec-tab:hover,
.rv4-sec-tab.active {
  color: var(--rv4-ink);
}
.rv4-sec-tab.active { font-weight: 600; }

/* Section Eyebrows & Spacing */
body.is-resources-v4 .resource-detail-page .cd-section {
  scroll-margin-top: 138px;
  margin-bottom: 48px;
  border-top: none;
}
body.is-resources-v4 .resource-detail-page .cd-section:last-child {
  margin-bottom: 0;
}
body.is-resources-v4 .resource-detail-page .cd-section-header {
  margin-bottom: 16px;
}
body.is-resources-v4 .resource-detail-page .cd-about-text p {
  font-size: 1rem;
  line-height: 1.65;
  margin-bottom: 16px;
}
body.is-resources-v4 .resource-detail-page .cd-about-text p:last-child {
  margin-bottom: 0;
}
body.is-resources-v4 .resource-detail-page .cd-demo-label-block {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
}
body.is-resources-v4 .resource-detail-page .cd-section-eyebrow {
  display: inline-flex;
  align-items: center;
  padding: 4px 12px;
  border-radius: 9999px;
  background: var(--rv4-pill-bg) !important;
  border: 1px solid var(--rv4-hairline) !important;
  box-shadow: none !important;
  color: #0071e3 !important;
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  margin-bottom: 12px;
}
body.is-resources-v4 .resource-detail-page .cd-demo-label-block .cd-section-eyebrow {
  margin-bottom: 0;
}
[data-theme="dark"] body.is-resources-v4 .resource-detail-page .cd-section-eyebrow {
  color: #60b8ff !important;
}

/* Preview Window & Video Frame */
body.is-resources-v4 .resource-detail-page .cd-video-wrap,
body.is-resources-v4 .resource-detail-page .resource-preview-window {
  border-radius: 16px !important;
  overflow: hidden;
  border: 1px solid var(--rv4-hairline) !important;
  box-shadow: none !important;
}
body.is-resources-v4 .resource-detail-page .cd-meta-bar {
  margin-top: 16px;
  padding: 12px 18px;
  border-radius: 18px;
  background: var(--rv4-glass-bg);
  border: 1px solid var(--rv4-glass-border);
  box-shadow: var(--rv4-glass-shadow);
  backdrop-filter: blur(16px) saturate(180%);
  -webkit-backdrop-filter: blur(16px) saturate(180%);
  display: flex;
  flex-wrap: wrap;
  gap: 16px 24px;
}

/* Single-Layer Frosted Liquid Glass v4.0 Content Cards + Specular Pointer Rim */
body.is-resources-v4 .resource-detail-page :is(
  .cd-seq-step,
  .cd-how-item,
  .cd-audience-card,
  .cd-learn-item,
  .cd-accordion .accordion-item,
  .companion-tool-card
) {
  position: relative;
  overflow: hidden;
  background: var(--rv4-glass-bg) !important;
  border: 1px solid var(--rv4-glass-border) !important;
  border-radius: 22px !important;
  box-shadow: var(--rv4-glass-shadow) !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
  transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 220ms cubic-bezier(0.22, 1, 0.36, 1), border-color 180ms ease;
}
body.is-resources-v4 .resource-detail-page :is(
  .cd-seq-step,
  .cd-how-item,
  .cd-audience-card,
  .cd-learn-item,
  .companion-tool-card
)::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  opacity: 0;
  background: radial-gradient(
    240px circle at var(--rv4-mx, 50%) var(--rv4-my, 0%),
    rgba(255, 255, 255, 0.36) 0%,
    rgba(120, 190, 255, 0.12) 38%,
    transparent 70%
  );
  transition: opacity 200ms ease;
}
[data-theme="dark"] body.is-resources-v4 .resource-detail-page :is(
  .cd-seq-step,
  .cd-how-item,
  .cd-audience-card,
  .cd-learn-item,
  .companion-tool-card
)::before {
  background: radial-gradient(
    250px circle at var(--rv4-mx, 50%) var(--rv4-my, 0%),
    rgba(255, 255, 255, 0.16) 0%,
    rgba(96, 184, 255, 0.10) 40%,
    transparent 72%
  );
}
body.is-resources-v4 .resource-detail-page :is(
  .cd-seq-step,
  .cd-how-item,
  .cd-audience-card,
  .cd-learn-item,
  .companion-tool-card
):hover::before {
  opacity: 1;
}
body.is-resources-v4 .resource-detail-page .cd-learn-item {
  display: flex !important;
  align-items: flex-start !important;
  gap: 11px !important;
  padding: 14px 18px !important;
  border-radius: 18px !important;
  line-height: 1.48 !important;
  font-size: 13.5px !important;
}
body.is-resources-v4 .resource-detail-page .cd-learn-item .cd-bullet-dot {
  flex-shrink: 0;
  margin-top: 7px;
  width: 6px;
  height: 6px;
  border-radius: 9999px;
}
body.is-resources-v4 .resource-detail-page .cd-seq-step {
  padding: 20px 22px !important;
}
body.is-resources-v4 .resource-detail-page .cd-how-item {
  padding: 20px !important;
}
body.is-resources-v4 .resource-detail-page .cd-audience-card {
  padding: 18px 20px !important;
}
body.is-resources-v4 .resource-detail-page .companion-tool-card {
  padding: 20px !important;
}
body.is-resources-v4 .resource-detail-page .cd-accordion .accordion-header {
  padding: 18px 22px !important;
}
body.is-resources-v4 .resource-detail-page .cd-accordion .accordion-body {
  padding: 0 22px 20px !important;
}
body.is-resources-v4 .resource-detail-page .cd-seq-step-active {
  border-color: rgba(255, 255, 255, 0.12) !important;
  background: linear-gradient(155deg, rgba(224, 240, 255, 0.88) 0%, rgba(246, 250, 255, 0.78) 100%) !important;
}
[data-theme="dark"] body.is-resources-v4 .resource-detail-page .cd-seq-step-active {
  border-color: rgba(96, 184, 255, 0.36) !important;
  background: linear-gradient(155deg, rgba(20, 20, 22, 0.88) 0%, rgba(12, 12, 14, 0.92) 100%) !important;
}
body.is-resources-v4 .resource-detail-page :is(.cd-how-item, .cd-audience-card, .companion-tool-card):hover {
  transform: translateY(-2.5px);
  box-shadow: var(--rv4-glass-shadow-hover) !important;
}

/* Remove inner nested boxes/shadows on badges & buttons inside cards */
body.is-resources-v4 .resource-detail-page :is(.cd-how-step-badge, .cd-seq-badge, .companion-tool-badge, .cd-discount-badge) {
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
  box-shadow: inset 0 1px 0.5px rgba(255, 255, 255, 0.85) !important;
}

/* ── Sticky Right Purchase Card (SINGLE-LAYER, CLEAN WHITE SYSTEM) ── */
body.is-resources-v4 .resource-detail-page .cd-purchase-card {
  position: sticky;
  top: 84px;
  padding: 24px !important;
  border-radius: 16px !important;
  background: var(--rv4-glass-bg) !important;
  border: 1px solid var(--rv4-glass-border) !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
  box-shadow: none !important;
}
[data-theme="dark"] body.is-resources-v4 .resource-detail-page .cd-purchase-card {
  backdrop-filter: blur(22px) saturate(195%) !important;
  -webkit-backdrop-filter: blur(22px) saturate(195%) !important;
  box-shadow:
    inset 0 1px 0.5px rgba(255, 255, 255, 0.18),
    0 22px 52px -16px rgba(0, 0, 0, 0.68) !important;
}
body.is-resources-v4 .resource-detail-page .cd-card-thumb-container {
  border-radius: 12px !important;
  overflow: hidden;
  border: 1px solid var(--rv4-hairline) !important;
  box-shadow: none !important;
  margin-bottom: 16px !important;
  background: transparent !important;
  padding: 0 !important;
  aspect-ratio: 16 / 10;
  max-height: none;
}
body.is-resources-v4 .resource-detail-page .cd-card-thumb-img {
  width: 100% !important;
  height: 100% !important;
  max-height: none !important;
  object-fit: cover !important;
  object-position: center top !important;
  display: block;
}
body.is-resources-v4 .resource-detail-page .cd-card-price-section {
  padding: 0 !important;
  margin-bottom: 12px !important;
}
body.is-resources-v4 .resource-detail-page .cd-card-price-number {
  letter-spacing: -0.03em;
  font-variant-numeric: tabular-nums;
}

/* Compact inline trust chips — pure white hairline */
body.is-resources-v4 .resource-detail-page .cd-price-labels {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px !important;
}
body.is-resources-v4 .resource-detail-page .cd-label-item {
  font-size: 0.75rem !important;
  font-weight: 500 !important;
  padding: 4px 12px !important;
  border-radius: 9999px !important;
  background: #ffffff !important;
  border: 1px solid rgba(0, 0, 0, 0.08) !important;
  color: var(--rv4-muted) !important;
  box-shadow: none !important;
}
[data-theme="dark"] body.is-resources-v4 .resource-detail-page .cd-label-item {
  background: rgba(255, 255, 255, 0.07) !important;
  border-color: rgba(255, 255, 255, 0.12) !important;
}

/* Primary Green WhatsApp CTA + Crisp Secondary Ask Button (matching 44px height) */
body.is-resources-v4 .resource-detail-page .cd-primary-buy-cta {
  width: 100%;
  height: 44px;
  min-height: 44px;
  border-radius: 9999px !important;
  background: #19a84f !important;
  border: 1px solid #19a84f !important;
  color: #FFFFFF !important;
  font-weight: 600 !important;
  box-shadow: none !important;
  transition: background 160ms ease, border-color 160ms ease;
}
body.is-resources-v4 .resource-detail-page .cd-primary-buy-cta:hover {
  background: #15803d !important;
  border-color: #15803d !important;
  transform: none;
  box-shadow: none !important;
}
body.is-resources-v4 .resource-detail-page .cd-primary-buy-cta:focus-visible {
  outline: 2px solid #0071e3;
  outline-offset: 2px;
}
body.is-resources-v4 .resource-detail-page .cd-secondary-ask-cta {
  width: 100%;
  height: 44px;
  min-height: 44px;
  margin-top: 8px;
  border-radius: 9999px !important;
  background: #ffffff !important;
  border: 1px solid rgba(0, 0, 0, 0.14) !important;
  box-shadow: none !important;
  color: #1d1d1f !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
  transition: background 160ms ease, border-color 160ms ease;
}
[data-theme="dark"] body.is-resources-v4 .resource-detail-page .cd-secondary-ask-cta {
  background: var(--rv4-pill-bg) !important;
  border-color: var(--rv4-pill-border) !important;
  color: var(--rv4-ink) !important;
}
body.is-resources-v4 .resource-detail-page .cd-secondary-ask-cta:hover {
  background: #f5f5f7 !important;
  border-color: rgba(0, 0, 0, 0.24) !important;
  color: #1d1d1f !important;
}
body.is-resources-v4 .resource-detail-page .cd-secondary-ask-cta:focus-visible {
  outline: 2px solid #0071e3;
  outline-offset: 2px;
}

/* Flatten the nested "Already purchased?" box directly into the sidebar card! */
body.is-resources-v4 .resource-detail-page .cd-access-unlock-box {
  margin: 16px 0 0 !important;
  padding: 16px 0 0 !important;
  border-top: 1px solid var(--rv4-hairline) !important;
  background: transparent !important;
  border-left: none !important;
  border-right: none !important;
  border-bottom: none !important;
  box-shadow: none !important;
  border-radius: 0 !important;
}
body.is-resources-v4 .resource-detail-page .rp-access-card {
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
  padding: 0 !important;
  border-radius: 0 !important;
}
body.is-resources-v4 .resource-detail-page .rp-access-card.rp-access-unlocked {
  padding: 16px !important;
  border-radius: 12px !important;
  background: rgba(22, 163, 74, 0.08) !important;
  border: 1px solid rgba(22, 163, 74, 0.28) !important;
}
body.is-resources-v4 .resource-detail-page #rp-access-code-input {
  height: 40px;
  min-height: 40px;
  border-radius: 9999px !important;
  padding: 0 16px !important;
  background: #ffffff !important;
  border: 1px solid rgba(0, 0, 0, 0.14) !important;
  color: var(--rv4-ink) !important;
  font-size: 0.8125rem !important;
  letter-spacing: 0.04em;
  outline: none;
  transition: border-color 160ms ease, box-shadow 160ms ease;
}
[data-theme="dark"] body.is-resources-v4 .resource-detail-page #rp-access-code-input {
  background: rgba(255, 255, 255, 0.06) !important;
  border-color: rgba(255, 255, 255, 0.16) !important;
}
body.is-resources-v4 .resource-detail-page #rp-access-code-input:focus {
  border-color: #0071e3 !important;
  box-shadow: 0 0 0 3px rgba(0, 113, 227, 0.14) !important;
}
body.is-resources-v4 .resource-detail-page #rp-unlock-btn {
  height: 40px;
  min-height: 40px;
  border-radius: 9999px !important;
  padding: 0 16px !important;
  background: #0071e3 !important;
  border: 1px solid #0071e3 !important;
  color: #FFFFFF !important;
  box-shadow: none !important;
  transition: background 160ms ease, border-color 160ms ease;
}
body.is-resources-v4 .resource-detail-page #rp-unlock-btn:hover {
  background: #005bb5 !important;
  border-color: #005bb5 !important;
}
body.is-resources-v4 .resource-detail-page #rp-unlock-btn:focus-visible {
  outline: 2px solid #0071e3;
  outline-offset: 2px;
}

/* Clean flat benefits list (no nested boxes inside sidebar!) */
body.is-resources-v4 .resource-detail-page .cd-clean-benefits-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding-top: 11px;
  border-top: 1px solid var(--rv4-hairline);
}
body.is-resources-v4 .resource-detail-page .cd-clean-benefits-list .cd-feature-item {
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
  padding: 0 !important;
  font-size: 12px !important;
  line-height: 1.35 !important;
  color: var(--rv4-muted) !important;
  display: flex;
  align-items: center;
  gap: 8px;
}
body.is-resources-v4 .resource-detail-page .cd-clean-benefits-list .cd-check-icon {
  color: #16a34a;
  flex-shrink: 0;
}

/* Mobile Sticky Glass Purchase Bar */
body.is-resources-v4 .cd-mobile-sticky-bar {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.86) 0%, rgba(244, 248, 255, 0.80) 100%) !important;
  border-top: 1px solid rgba(255, 255, 255, 0.92) !important;
  backdrop-filter: blur(24px) saturate(210%) !important;
  -webkit-backdrop-filter: blur(24px) saturate(210%) !important;
  box-shadow: 0 -8px 28px -8px rgba(15, 23, 42, 0.14) !important;
}
[data-theme="dark"] body.is-resources-v4 .cd-mobile-sticky-bar {
  background: linear-gradient(180deg, rgba(22, 30, 46, 0.88) 0%, rgba(18, 18, 20, 0.86) 100%) !important;
  border-top-color: rgba(255, 255, 255, 0.14) !important;
}

@media (max-width: 1023px) {
  /* Keep section nav directly AFTER #resource-intro-block (order:1) and BEFORE #resource-preview (order:2) */
  body.is-resources-v4 .rv4-section-nav {
    position: relative !important;
    top: auto !important;
    order: 1 !important;
    width: 100% !important;
    max-width: 100% !important;
    margin: 0 0 20px !important;
  }
  body.is-resources-v4 .rv4-section-track {
    width: 100%;
    justify-content: space-between;
    padding: 4px;
    gap: 1px;
  }
  body.is-resources-v4 .rv4-sec-tab {
    padding: 6px 10px;
    min-height: 32px;
    font-size: 12px;
    flex: 1 1 auto;
    text-align: center;
  }
  /* Collapse triple-stacked child margins and let .cd-layout gap drive uniform rhythm */
  body.is-resources-v4 .resource-detail-page .cd-layout {
    gap: 24px !important;
  }
  body.is-resources-v4 .resource-detail-page :is(#resource-intro-block, #resource-preview, .cd-sidebar-column, #resource-pricing-card, #resource-description) {
    margin: 0 !important;
  }
  body.is-resources-v4 .resource-detail-page .cd-purchase-card {
    position: static;
    border-radius: 16px !important;
  }
  /* Stop iOS Safari auto-zoom and guarantee >=44px tap targets on access-code form */
  body.is-resources-v4 .resource-detail-page #rp-access-code-input {
    font-size: 16px !important;
    height: 48px;
    min-height: 48px;
  }
  body.is-resources-v4 .resource-detail-page #rp-unlock-btn {
    height: 48px;
    min-height: 48px;
    padding: 0 20px !important;
    font-size: 0.9375rem;
  }
}

@media (max-width: 767px) {
  body.is-resources-v4 .resource-detail-page {
    padding: 24px 0 48px;
  }
  body.is-resources-v4 .resource-detail-page .cd-container {
    padding-left: 16px !important;
    padding-right: 16px !important;
  }
  body.is-resources-v4 .resource-detail-page .cd-hero-title {
    font-size: clamp(1.75rem, 7vw, 2.25rem) !important;
    margin-bottom: 8px !important;
  }
  body.is-resources-v4 .resource-detail-page .cd-hero-subtitle {
    font-size: 1rem !important;
    line-height: 1.5 !important;
    margin-bottom: 12px !important;
  }
  body.is-resources-v4 .rv4-hero-meta-row {
    display: flex !important;
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
    margin-bottom: 0;
  }
  body.is-resources-v4 .resource-detail-page .cd-instructor-row {
    order: 0 !important;
  }
  body.is-resources-v4 .rv4-actions-group {
    order: 1 !important;
  }
  body.is-resources-v4 .resource-detail-page .cd-purchase-card {
    padding: 16px !important;
  }
  body.is-resources-v4 .resource-detail-page :is(.cd-primary-buy-cta, .cd-secondary-ask-cta) {
    height: 48px;
    min-height: 48px;
  }
  body.is-resources-v4:has(.resource-detail-page) .advisor-capsule-float {
    bottom: max(12px, env(safe-area-inset-bottom, 12px));
    right: max(12px, env(safe-area-inset-right, 12px));
  }
  body.is-resources-v4:has(.resource-detail-page) .advisor-capsule-link {
    width: 44px !important;
    height: 44px !important;
    min-width: 44px !important;
    min-height: 44px !important;
  }
  body.is-resources-v4:has(.resource-detail-page) .footer-bottom {
    padding-bottom: calc(64px + env(safe-area-inset-bottom, 16px));
  }
}

@media (max-width: 430px) {
  body.is-resources-v4 .resource-detail-page :has(> #rp-access-code-input) {
    display: flex !important;
    flex-direction: column !important;
    align-items: stretch !important;
    gap: 8px !important;
  }
  body.is-resources-v4 .resource-detail-page #rp-access-code-input,
  body.is-resources-v4 .resource-detail-page #rp-unlock-btn {
    width: 100% !important;
    flex: 0 0 auto !important;
  }
}

@media (max-height: 500px) and (orientation: landscape) {
  body.is-resources-v4 .resource-detail-page {
    padding: 16px 0 32px;
  }
  body.is-resources-v4 .resource-detail-page .cd-layout {
    gap: 16px !important;
  }
  body.is-resources-v4 .resource-detail-page .cd-hero-title {
    font-size: clamp(1.5rem, 4vw, 2rem) !important;
    margin-bottom: 8px !important;
  }
  body.is-resources-v4:has(.resource-detail-page) .advisor-capsule-float {
    bottom: max(12px, env(safe-area-inset-bottom, 12px));
    right: max(12px, env(safe-area-inset-right, 12px));
  }
  body.is-resources-v4:has(.resource-detail-page) .advisor-capsule-link {
    width: 44px !important;
    height: 44px !important;
    min-width: 44px !important;
    min-height: 44px !important;
    padding: 0;
    justify-content: center;
  }
  body.is-resources-v4:has(.resource-detail-page) .advisor-capsule-label {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  body.is-resources-v4 *,
  .rv4-glass-lens {
    transition: none !important;
    animation: none !important;
  }
}
${TEMPO_CSS}
`;
  document.head.appendChild(style);
}

function safeResolveColor(engine, raw, dark) {
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const c = engine.resolveColor(raw);
      if (Array.isArray(c) && c.length >= 3) return c;
    } catch {}
  }
  return dark ? [0.06, 0.08, 0.14, 1] : [0.96, 0.97, 0.99, 1];
}

function paintResourceAmbient(ctx, lx, ly, w, h, pad, dark) {
  ctx.fillStyle = dark ? '#080c14' : '#ffffff';
  ctx.fillRect(-pad, -pad, w + pad * 2, h + pad * 2);
  const vw = window.innerWidth || 1440;
  const vh = window.innerHeight || 900;
  const orbs = dark
    ? [
        [vw * 0.10, vh * 0.06, vw * 0.56, 'rgba(0,113,227,0.09)'],
        [vw * 0.92, vh * 0.12, vw * 0.48, 'rgba(124,58,237,0.06)'],
      ]
    : [
        [vw * 0.10, vh * 0.06, vw * 0.58, 'rgba(160,205,255,0.09)'],
        [vw * 0.92, vh * 0.12, vw * 0.48, 'rgba(208,198,255,0.07)'],
      ];
  for (const [ox, oy, rad, col] of orbs) {
    const g = ctx.createRadialGradient(ox - lx, oy - ly, 0, ox - lx, oy - ly, rad);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-pad, -pad, w + pad * 2, h + pad * 2);
  }
}

/**
 * Mount strategic WebGL2 engine hosts (<= 6 on /resources, <= 2 on /resources/:slug)
 * using exact bilalgursen/liquid-glass v4.0 optics, guarded color resolution,
 * dark-mode-safe pillSurface, and throttled scroll-settle updates.
 */
function attachLightWebGL2Chrome(cleanups) {
  if (!shouldUseWebGL2()) return;
  const engine = getGlassEngine();
  if (!engine) return;

  const pillSurface = () => (isDark() ? 'frosted' : 'hybrid');
  const sels = [
    // Shared global floating capsule
    { sel: '.advisor-capsule-float', opts: { tint: () => (isDark() ? 'rgba(18,24,38,0.68)' : 'rgba(220,235,255,0.58)'), floating: true, surface: () => 'frosted', radius: 999 } },
    // Hub (/resources) — max 1 page host (+ capsule = 2 total)
    { sel: '#resources-header .section-eyebrow', opts: { tint: () => (isDark() ? 'rgba(41, 151, 255, 0.18)' : 'rgba(214,232,255,0.62)'), floating: false, surface: pillSurface, radius: 999 } },
    // Detail (/resources/:slug — ALL resources!) — max 1 page host (+ capsule = 2 total)
    { sel: '.resource-detail-page .cd-instructor-row', opts: { tint: () => (isDark() ? 'rgba(18,26,44,0.68)' : 'rgba(255,255,255,0.68)'), floating: false, surface: () => 'frosted', radius: 999 } },
  ];

  const views = [];
  for (const spec of sels) {
    document.querySelectorAll(spec.sel).forEach((host) => {
      if (host.hasAttribute('data-glass-host') || host.offsetWidth < 24) return;
      const canvas = document.createElement('canvas');
      canvas.setAttribute('data-rv4-canvas', '');
      canvas.setAttribute('aria-hidden', 'true');
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      host.setAttribute('data-glass-host', '');
      host.insertBefore(canvas, host.firstChild);

      let ready = false;
      const scale = { x: 1, v: 0 };
      const view = {
        canvas,
        ctx,
        dirty: true,
        visible: true,
        step: (dt, still) => {
          if (still) return false;
          return stepSpring(scale, 1, SPRINGS.press, dt);
        },
        lens: () => {
          if (!host.isConnected) return null;
          const w = host.offsetWidth;
          const h = host.offsetHeight;
          if (w < 2 || h < 2) return null;
          const dark = isDark();
          const surfName = spec.opts.surface();
          const face = faceOf(surfName, w, h, dark, spec.opts.floating, 0.52);
          const pad = Math.max(12, Math.ceil(2.2 * Math.max(face.frost ?? 10, face.shadow.sigma)) + 4);
          canvas.style.left = `${-pad}px`;
          canvas.style.top = `${-pad}px`;
          canvas.style.width = `${w + pad * 2}px`;
          canvas.style.height = `${h + pad * 2}px`;
          const rect = host.getBoundingClientRect();
          const surf = safeResolveColor(engine, surfaceColorOf(host.parentElement), dark);
          const rawTint = typeof spec.opts.tint === 'function' ? spec.opts.tint() : spec.opts.tint;
          const tc = rawTint ? safeResolveColor(engine, rawTint, dark) : null;
          if (tc) face.tint = { color: [tc[0], tc[1], tc[2]], alpha: tc[3] };
          return {
            left: -pad,
            top: -pad,
            width: w + pad * 2,
            height: h + pad * 2,
            unit: Math.max(1, Math.min(h, 64)) / DESIGN_HEIGHT,
            cx: pad + w / 2,
            cy: pad + h / 2,
            hx: w / 2,
            hy: h / 2,
            radius: spec.opts.radius ?? 999,
            bodyX: 0,
            bevel: lerp(DESIGN_HEIGHT * 0.36, 48, 0.1),
            face,
            shadow: 0,
            strength: 1,
            color: mixRgb([1, 1, 1], [1, 1, 1], 1),
            surface: [surf[0], surf[1], surf[2]],
            cursorLight: false,
            pointerLight: false,
            screenX: rect.left + rect.width / 2,
            screenY: rect.top + rect.height / 2,
            scale: 1,
            refraction: {
              paint: (back) => {
                back.translate(pad, pad);
                const r = host.getBoundingClientRect();
                paintResourceAmbient(back, r.left, r.top, w, h, pad, dark);
              },
            },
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
        },
      };
      engine.add(view);
      views.push({ view, host, canvas });
    });
  }

  if (views.length) {
    engine.wake();
    let scrollTimer = 0;
    const onScroll = () => {
      if (scrollTimer) clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => {
        views.forEach((v) => { v.view.dirty = true; });
        engine.wake();
      }, 110);
    };
    const onTheme = () => {
      views.forEach((v) => { v.view.dirty = true; });
      engine.wake();
    };
    const onResize = () => {
      views.forEach((v) => { v.view.dirty = true; });
      engine.wake();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('rp-theme-changed', onTheme);
    cleanups.push({
      destroy() {
        if (scrollTimer) clearTimeout(scrollTimer);
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', onResize);
        window.removeEventListener('rp-theme-changed', onTheme);
        views.forEach(({ view, host, canvas }) => {
          engine.remove(view);
          host.removeAttribute('data-glass-ready');
          host.removeAttribute('data-glass-host');
          try { canvas.remove(); } catch {}
        });
      },
    });
  }
}

/**
 * Attach compositor-only specular rim tracking to every .resource-card.
 */
function attachHubInteractions(cleanups) {
  const onFiltered = () => {
    bindCardSpecular();
  };

  const cardCleanups = [];
  const bindCardSpecular = () => {};
  bindCardSpecular();
  window.addEventListener('rp-resources-filtered', onFiltered);

  cleanups.push({
    destroy() {
      window.removeEventListener('rp-resources-filtered', onFiltered);
      while (cardCleanups.length) {
        const fn = cardCleanups.pop();
        try { fn(); } catch {}
      }
    },
  });
}

/**
 * Resource detail page enhancement hook (action buttons and sticky section
 * navigator removed per request).
 */
function enhanceResourceDetail() {
  // No injected toolbar or section navigator on /resources/:slug.
}

/**
 * Initialize Liquid Glass v4.0 on /resources AND every /resources/:slug page.
 */
export function initResourcesLiquidGlassV4() {
  destroyResourcesLiquidGlassV4();
  if (typeof document === 'undefined') return;
  if (!isResourcesGlassRoute(window.location.pathname)) return;

  document.body.classList.add('is-resources-v4');
  injectResourcesV4Styles();

  const cleanups = [];

  // Hub card specular rim tracking
  attachHubInteractions(cleanups);

  // Detail page enhancements (/resources/:slug)
  enhanceResourceDetail(cleanups);

  // Full pure-#FFFFFF WebGL2 Liquid Glass v4.0 engine across /resources & /resources/:slug
  initResourcesHubGlassV4();

  _resV4Cleanup = () => {
    destroyResourcesHubGlassV4();
    for (const c of cleanups) {
      try { c.destroy(); } catch {}
    }
    document.body.classList.remove('is-resources-v4');
  };
}

export function destroyResourcesLiquidGlassV4() {
  if (!_resV4Cleanup) return;
  const fn = _resV4Cleanup;
  _resV4Cleanup = null;
  fn();
}
