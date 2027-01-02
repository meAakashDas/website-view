// ============================================================================
// risePaisa: About Page Authentic Liquid Glass v4.0 Runtime (Vanilla JS)
// Powered directly by bilalgursen/liquid-glass v4.0 (MIT License)
// Source: https://github.com/bilalgursen/liquid-glass
//
// Components mounted on /about:
// - Shared WebGL2 faceOf() surfaces (Hero Badge, Hero GlassButtons,
//   Founder GlassButtonGroup, Final CTA GlassCard + GlassButtons)
// - GlassCounter 3D spinning digit reels (glass-counter.js)
// - GlassTabs + travelling spring/flex GlassLens (glass-tab-bar-motion.js)
// - Floating GlassTabBar with magnifying lens & rubber-band drag (glass-tab-bar-motion.js)
// - GlassActionButton gooey droplet morph (Copy/Share link with status region)
// - GlassAccordion for Editorial Standards & FAQ
//
// Zero frameworks, 1 shared WebGL2 context, ~7 focal canvases max, full cleanup.
// ============================================================================
import { mountLiquidGlassV4Specs, unmountLiquidGlassV4State } from './liquid-glass-v4.js';
import { createGlassCounter, COUNTER_CSS } from '../../assets/vendor/liquidglass-v4/glass-counter.js';
import { createTabBarMotion } from '../../assets/vendor/liquidglass-v4/glass-tab-bar-motion.js';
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

let _aboutV4State = null;

function isDarkTheme() {
  return document.documentElement.getAttribute('data-theme') === 'dark';
}

function prefersReducedMotion() {
  return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

function injectCounterCssOnce() {
  if (document.getElementById('rp-about-counter-css')) return;
  const style = document.createElement('style');
  style.id = 'rp-about-counter-css';
  style.textContent = COUNTER_CSS;
  document.head.appendChild(style);
}

// ── 1. GlassCounter 3D Spinning Digit Reels ─────────────────────────────────
function mountAboutCounters(cleanups) {
  injectCounterCssOnce();
  const hosts = Array.from(document.querySelectorAll('.about-v4-counter[data-target]'));
  if (!hosts.length) return;

  const reduced = prefersReducedMotion();
  const instances = [];

  for (const host of hosts) {
    const targetText = host.getAttribute('data-target') || '0';
    const targetNum = parseFloat(targetText.replace(/[^0-9.]/g, '')) || 0;
    const rawStart = host.getAttribute('data-start');
    const alreadyPlayed = host.dataset.av4Played === '1';
    const startText = (reduced || alreadyPlayed || !rawStart || rawStart === targetText) ? targetText : rawStart;
    const startNum = startText === targetText ? targetNum : (parseFloat(startText.replace(/[^0-9.]/g, '')) || 0);
    const reelHost = document.createElement('span');
    reelHost.className = 'about-v4-counter-reel';
    reelHost.setAttribute('aria-hidden', 'true');

    const sr = document.createElement('span');
    sr.className = 'about-v4-sr-only';
    sr.textContent = targetText;

    host.replaceChildren(sr, reelHost);

    const counter = createGlassCounter(reelHost, startText, startNum, { follow: true });
    instances.push({ host, counter, targetText, targetNum, played: reduced || alreadyPlayed || startText === targetText });
  }

  const playAll = () => {
    for (const item of instances) {
      if (item.played) continue;
      item.played = true;
      item.host.dataset.av4Played = '1';
      item.counter.update(item.targetText, item.targetNum);
    }
  };

  if (!reduced && instances.some((i) => !i.played)) {
    const rafTimer = requestAnimationFrame(() => setTimeout(playAll, 60));
    cleanups.push(() => cancelAnimationFrame(rafTimer));
    const fallbackTimer = setTimeout(playAll, 240);
    cleanups.push(() => clearTimeout(fallbackTimer));
  }

  cleanups.push(() => {
    for (const item of instances) {
      try { item.counter.destroy(); } catch {}
    }
  });
}

// ── 2. Shared createTabBarMotion Driver (GlassTabs & Floating GlassTabBar) ──
function mountMotionBar(barEl, itemSelector, lensEl, options = {}) {
  const {
    onSelect = () => {},
    initialIndex = 0,
    pullBar = false,
  } = options;

  const reduced = prefersReducedMotion();
  const items = () => Array.from(barEl.querySelectorAll(itemSelector));

  const measure = () => {
    const rect = barEl.getBoundingClientRect();
    const list = items();
    const slots = list.map((el) => {
      const r = el.getBoundingClientRect();
      return {
        x: r.left - rect.left + r.width / 2,
        w: r.width,
        off: el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true',
      };
    });
    return { w: Math.max(1, rect.width), h: Math.max(1, rect.height), slots };
  };

  let size = measure();
  const motion = createTabBarMotion(size, initialIndex);
  let rafId = 0;
  let lastT = 0;
  let activeIdx = initialIndex;
  let pointerId = null;
  let dragStartX = 0;
  let didDrag = false;

  const applyFrame = (frame) => {
    if (pullBar) {
      if (Math.abs(frame.bar.x) > 0.05 || Math.abs(frame.bar.y) > 0.05 || Math.abs(frame.bar.sx - 1) > 0.002 || Math.abs(frame.bar.sy - 1) > 0.002) {
        barEl.style.transform = `translate3d(${frame.bar.x.toFixed(2)}px, ${frame.bar.y.toFixed(2)}px, 0) scale(${frame.bar.sx.toFixed(4)}, ${frame.bar.sy.toFixed(4)})`;
      } else {
        barEl.style.transform = '';
      }
    }

    const baseH = Math.max(24, size.h - 8);
    const lensW = Math.max(24, frame.lens.w);
    const lensH = Math.max(24, baseH + frame.lens.grow);
    const lensLeft = frame.lens.x - lensW / 2;
    const lensTop = (size.h - lensH) / 2;

    lensEl.style.width = `${lensW.toFixed(2)}px`;
    lensEl.style.height = `${lensH.toFixed(2)}px`;
    lensEl.style.transform = `translate3d(${lensLeft.toFixed(2)}px, ${lensTop.toFixed(2)}px, 0) scaleY(${frame.lens.sy.toFixed(4)})`;
    lensEl.style.opacity = '1';

    const liftStrength = Math.max(0, Math.min(1, frame.up));
    lensEl.setAttribute('data-lifted', liftStrength > 0.08 ? '1' : '0');
    lensEl.style.setProperty('--about-lens-lift', liftStrength.toFixed(3));
    barEl.setAttribute('data-lens-active', liftStrength > 0.08 || frame.moving ? '1' : '0');

    const scaleBoost = 1 + liftStrength * 0.055;
    const list = items();
    list.forEach((el, i) => {
      const slot = size.slots[i];
      if (!slot) return;
      const dist = Math.abs(frame.lens.x - slot.x);
      const near = Math.max(0, 1 - dist / Math.max(slot.w * 0.72, 1));
      el.style.setProperty('--about-tab-near', near.toFixed(3));
      el.style.setProperty('--about-tab-scale', (1 + (scaleBoost - 1) * near).toFixed(3));
    });
  };

  const snapNow = (idx) => {
    size = measure();
    motion.layout(size);
    motion.rest(idx);
    const frame = motion.step(0.016);
    applyFrame({ ...frame, moving: false, up: 0 });
  };

  const tick = (now) => {
    const dt = Math.min(0.032, Math.max(0.001, (now - (lastT || now)) / 1000));
    lastT = now;
    const frame = motion.step(dt);
    applyFrame(frame);
    if (frame.moving) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = 0;
    }
  };

  const wake = () => {
    if (reduced) {
      snapNow(activeIdx);
      return;
    }
    if (!rafId) {
      lastT = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  };

  const setActive = (idx, trigger = false, silentMotion = false) => {
    const list = items();
    if (idx < 0 || idx >= list.length) return;
    activeIdx = idx;
    list.forEach((el, i) => {
      const selected = i === idx;
      el.classList.toggle('is-active', selected);
      if (el.getAttribute('role') === 'tab') {
        el.setAttribute('aria-selected', selected ? 'true' : 'false');
        el.setAttribute('tabindex', selected ? '0' : '-1');
      }
      if (el.hasAttribute('aria-current')) {
        if (selected) el.setAttribute('aria-current', 'true');
        else el.setAttribute('aria-current', 'false');
      }
    });
    if (silentMotion || reduced) {
      snapNow(idx);
    } else {
      size = measure();
      motion.layout(size);
      motion.select(idx);
      wake();
    }
    if (trigger) onSelect(idx, list[idx]);
  };

  const localPoint = (e) => {
    const r = barEl.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const onPointerDown = (e) => {
    if (e.button !== 0 || reduced) return;
    const target = e.target.closest(itemSelector);
    if (!target || !barEl.contains(target)) return;
    size = measure();
    motion.layout(size);
    const p = localPoint(e);
    if (!motion.press(p)) return;
    pointerId = e.pointerId;
    dragStartX = e.clientX;
    didDrag = false;
    try { barEl.setPointerCapture(e.pointerId); } catch {}
    wake();
  };

  const onPointerMove = (e) => {
    if (pointerId === null || e.pointerId !== pointerId) return;
    if (Math.abs(e.clientX - dragStartX) > 6) didDrag = true;
    motion.move(localPoint(e));
    wake();
  };

  const finishPointer = (e, choose) => {
    if (pointerId === null || (e && e.pointerId !== undefined && e.pointerId !== pointerId)) return;
    try { barEl.releasePointerCapture(pointerId); } catch {}
    pointerId = null;
    const chosen = motion.release(choose);
    wake();
    if (choose && chosen !== activeIdx) {
      setActive(chosen, true, false);
    } else if (choose && didDrag) {
      setActive(chosen, true, false);
    }
    didDrag = false;
  };

  const onClick = (e) => {
    const target = e.target.closest(itemSelector);
    if (!target || !barEl.contains(target)) return;
    const idx = items().indexOf(target);
    if (idx === -1) return;
    if (didDrag) {
      didDrag = false;
      return;
    }
    setActive(idx, true, false);
  };

  const onKeyDown = (e) => {
    const list = items();
    if (list.length < 2) return;
    const cur = list.indexOf(document.activeElement);
    if (cur === -1) return;
    let next = cur;
    if (e.key === 'ArrowRight') next = (cur + 1) % list.length;
    else if (e.key === 'ArrowLeft') next = (cur - 1 + list.length) % list.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = list.length - 1;
    else return;
    e.preventDefault();
    list[next].focus();
    setActive(next, true, false);
  };

  const onPointerUp = (e) => finishPointer(e, true);
  const onPointerCancel = (e) => finishPointer(e, false);

  barEl.addEventListener('pointerdown', onPointerDown);
  barEl.addEventListener('pointermove', onPointerMove);
  barEl.addEventListener('pointerup', onPointerUp);
  barEl.addEventListener('pointercancel', onPointerCancel);
  barEl.addEventListener('click', onClick);
  barEl.addEventListener('keydown', onKeyDown);

  const ro = new ResizeObserver(() => snapNow(activeIdx));
  ro.observe(barEl);

  requestAnimationFrame(() => snapNow(initialIndex));

  return {
    setActive,
    sync: () => snapNow(activeIdx),
    destroy() {
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      barEl.removeEventListener('pointerdown', onPointerDown);
      barEl.removeEventListener('pointermove', onPointerMove);
      barEl.removeEventListener('pointerup', onPointerUp);
      barEl.removeEventListener('pointercancel', onPointerCancel);
      barEl.removeEventListener('click', onClick);
      barEl.removeEventListener('keydown', onKeyDown);
      barEl.style.transform = '';
    },
  };
}

// ── 3. Interactive GlassTabs (Mission · Philosophy · Core Standards) ────────
function mountMissionTabs(cleanups) {
  const tablist = document.getElementById('about-mission-tabs');
  const lens = document.getElementById('about-mission-lens');
  if (!tablist || !lens) return;

  const panels = Array.from(document.querySelectorAll('.about-v4-tabpanel[data-tab-panel]'));
  const showPanel = (tabName) => {
    panels.forEach((p) => {
      const match = p.getAttribute('data-tab-panel') === tabName;
      p.hidden = !match;
      p.classList.toggle('is-active', match);
    });
  };

  const ctrl = mountMotionBar(tablist, '.about-v4-tab-btn', lens, {
    initialIndex: 0,
    pullBar: false,
    onSelect: (_idx, el) => {
      const name = el?.getAttribute('data-tab') || 'mission';
      showPanel(name);
    },
  });

  cleanups.push(() => ctrl.destroy());
}

// ── 4. Floating GlassTabBar Section Jumper (Scroll-Spy + Magnifying Lens) ───
function mountFloatingTabBar(cleanups) {
  const wrap = document.getElementById('about-tab-bar-wrap');
  const bar = document.getElementById('about-tab-bar');
  const lens = document.getElementById('about-tab-bar-lens');
  if (!wrap || !bar || !lens) return;

  const btnList = Array.from(bar.querySelectorAll('.about-v4-tbar-btn'));
  const sectionIds = btnList.map((b) => b.getAttribute('data-section'));
  const sections = sectionIds.map((id) => document.getElementById(id));

  let programmaticUntil = 0;

  const ctrl = mountMotionBar(bar, '.about-v4-tbar-btn', lens, {
    initialIndex: 0,
    pullBar: true,
    onSelect: (_idx, el) => {
      const id = el?.getAttribute('data-section');
      const target = id ? document.getElementById(id) : null;
      if (!target) return;
      programmaticUntil = Date.now() + 900;
      const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - 82);
      window.scrollTo({ top, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    },
  });

  let scrollRaf = 0;
  const updateOnScroll = () => {
    scrollRaf = 0;
    const y = window.scrollY;
    wrap.classList.toggle('is-visible', y > 160);

    if (Date.now() < programmaticUntil) return;
    const probe = y + window.innerHeight * 0.34;
    let best = 0;
    sections.forEach((sec, i) => {
      if (!sec) return;
      const top = sec.getBoundingClientRect().top + window.scrollY;
      if (top <= probe) best = i;
    });
    if (btnList[best] && !btnList[best].classList.contains('is-active')) {
      ctrl.setActive(best, false, false);
    }
  };

  const onScroll = () => {
    if (scrollRaf) return;
    scrollRaf = requestAnimationFrame(updateOnScroll);
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  updateOnScroll();

  cleanups.push(() => {
    if (scrollRaf) cancelAnimationFrame(scrollRaf);
    window.removeEventListener('scroll', onScroll);
    ctrl.destroy();
  });
}

// ── 5. GlassButtonGroup Toolbar Keyboard Navigation ─────────────────────────
function mountButtonGroupToolbar(cleanups) {
  const groups = Array.from(document.querySelectorAll('.about-v4-btn-group[role="toolbar"]'));
  for (const group of groups) {
    const items = () => Array.from(group.querySelectorAll('.about-v4-group-item')).filter((el) => !el.hasAttribute('disabled'));
    const syncTabIndex = (activeEl) => {
      const list = items();
      list.forEach((el) => el.setAttribute('tabindex', el === activeEl ? '0' : '-1'));
    };
    const list0 = items();
    if (list0.length) syncTabIndex(list0[0]);

    const onKeyDown = (e) => {
      const list = items();
      if (list.length < 2) return;
      const cur = list.indexOf(document.activeElement);
      if (cur === -1) return;
      let next = cur;
      if (e.key === 'ArrowRight') next = (cur + 1) % list.length;
      else if (e.key === 'ArrowLeft') next = (cur - 1 + list.length) % list.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = list.length - 1;
      else return;
      e.preventDefault();
      syncTabIndex(list[next]);
      list[next].focus();
    };
    const onFocusIn = (e) => {
      const it = e.target.closest('.about-v4-group-item');
      if (it && group.contains(it)) syncTabIndex(it);
    };

    group.addEventListener('keydown', onKeyDown);
    group.addEventListener('focusin', onFocusIn);
    cleanups.push(() => {
      group.removeEventListener('keydown', onKeyDown);
      group.removeEventListener('focusin', onFocusIn);
    });
  }
}

// ── 6. GlassActionButton Gooey Droplet Morph (Copy Page Link) ───────────────
function mountActionButton(cleanups) {
  const wrap = document.getElementById('about-share-action');
  if (!wrap) return;
  const btn = wrap.querySelector('.about-v4-action-btn');
  const statusEl = wrap.querySelector('[role="status"]');
  if (!btn) return;

  let busy = false;
  let resetTimer = 0;
  let settleTimer = 0;

  const setState = (state, announcement = '') => {
    wrap.setAttribute('data-state', state);
    if (state === 'pending') {
      btn.setAttribute('aria-busy', 'true');
      btn.setAttribute('aria-disabled', 'true');
    } else if (state === 'success') {
      btn.removeAttribute('aria-busy');
      btn.setAttribute('aria-disabled', 'true');
    } else {
      btn.removeAttribute('aria-busy');
      btn.removeAttribute('aria-disabled');
    }
    if (statusEl && announcement) {
      statusEl.textContent = announcement;
    }
  };

  const onClick = async () => {
    if (busy || wrap.getAttribute('data-state') === 'success') return;
    busy = true;
    setState('pending', 'Copying link…');

    const url = 'https://risepaisa.com/about';
    let ok = true;
    try {
      await new Promise((r) => setTimeout(r, prefersReducedMotion() ? 60 : 420));
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const ta = document.createElement('textarea');
        ta.value = url;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
    } catch {
      ok = false;
    }

    if (ok) {
      setState('success', 'About page link copied to clipboard.');
      settleTimer = setTimeout(() => {
        busy = false;
      }, 150);
      resetTimer = setTimeout(() => {
        setState('idle', '');
      }, 2800);
    } else {
      busy = false;
      setState('error', 'Could not copy link. Tap to retry.');
      resetTimer = setTimeout(() => {
        setState('idle', '');
      }, 2600);
    }
  };

  btn.addEventListener('click', onClick);
  cleanups.push(() => {
    btn.removeEventListener('click', onClick);
    if (resetTimer) clearTimeout(resetTimer);
    if (settleTimer) clearTimeout(settleTimer);
  });
}

// ── 7. GlassAccordion (Editorial Standards & FAQ) ───────────────────────────
function mountAccordion(cleanups) {
  const items = Array.from(document.querySelectorAll('.about-v4-faq-item'));
  for (const item of items) {
    const trigger = item.querySelector('.about-v4-faq-trigger');
    const panel = item.querySelector('.about-v4-faq-panel');
    if (!trigger || !panel) continue;

    const onClick = () => {
      const open = trigger.getAttribute('aria-expanded') === 'true';
      // Close siblings gently for crisp restraint
      if (!open) {
        items.forEach((other) => {
          if (other === item) return;
          const ot = other.querySelector('.about-v4-faq-trigger');
          const op = other.querySelector('.about-v4-faq-panel');
          if (ot && op) {
            ot.setAttribute('aria-expanded', 'false');
            other.classList.remove('is-open');
          }
        });
      }
      trigger.setAttribute('aria-expanded', open ? 'false' : 'true');
      item.classList.toggle('is-open', !open);
    };

    trigger.addEventListener('click', onClick);
    cleanups.push(() => trigger.removeEventListener('click', onClick));
  }
}

// ── 8. Safe Scroll Reveal (Zero stuck opacity:0 elements) ───────────────────
function mountReveal(cleanups) {
  const targets = Array.from(document.querySelectorAll('.about-v4-reveal'));
  if (!targets.length) return;

  if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
    targets.forEach((el) => el.classList.add('is-revealed'));
    return;
  }

  // Only stage fade-in for elements strictly below the current viewport so
  // above-the-fold and already-scrolled content can NEVER render blank white.
  const vh = window.innerHeight || 900;
  const pending = [];
  for (const el of targets) {
    const rect = el.getBoundingClientRect();
    if (rect.top > vh + 24) {
      el.classList.add('is-staged');
      pending.push(el);
    } else {
      el.classList.add('is-revealed');
    }
  }
  if (!pending.length) return;

  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.remove('is-staged');
        entry.target.classList.add('is-revealed');
        io.unobserve(entry.target);
      }
    }
  }, { threshold: 0.02, rootMargin: '0px 0px 800px 0px' });

  pending.forEach((el) => io.observe(el));

  // Failsafe so no element ever stays hidden even after abrupt jumps
  const failsafe = setTimeout(() => {
    pending.forEach((el) => {
      el.classList.remove('is-staged');
      el.classList.add('is-revealed');
    });
    io.disconnect();
  }, 1200);

  cleanups.push(() => {
    io.disconnect();
    clearTimeout(failsafe);
  });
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

function ensureAboutHubCss() {
  if (typeof document === 'undefined') return;
  const existing = document.querySelector('link[href*="about-hub-v4.css"]');
  if (!existing && !document.getElementById('rp-about-hub-v4-css-link')) {
    const link = document.createElement('link');
    link.id = 'rp-about-hub-v4-css-link';
    link.rel = 'stylesheet';
    link.href = 'css/pages/about-hub-v4.css';
    document.head.appendChild(link);
  }
  if (!document.getElementById('rp-about-v4-runtime-styles')) {
    const s = document.createElement('style');
    s.id = 'rp-about-v4-runtime-styles';
    s.textContent = TEMPO_CSS;
    document.head.appendChild(s);
  }
}

function parseAboutRadius(cs, w, h) {
  const raw = [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius]
    .map((v) => parseFloat(v) || 0);
  const maxR = Math.min(w, h) / 2;
  const clamped = raw.map((v) => Math.min(v, maxR));
  const isPill = clamped.every((v) => v >= maxR - 1);
  if (isPill) return { corner: null, corners: null };
  const same = clamped.every((v) => Math.abs(v - clamped[0]) < 0.5);
  return { corner: same ? clamped[0] : clamped[0], corners: same ? null : clamped };
}

function buildAboutLiquidFace(surface, width, height, dark, floating, amount, role = 'control') {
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

function attachAboutGlassView(engine, host, opts = {}) {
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
  let darkGlass = isDarkTheme();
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
    const rad = parseAboutRadius(cs, w, h);
    corner = rad.corner;
    corners = rad.corners;

    const dark = isDarkTheme();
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
      if (refresh || !sampled || isDarkTheme() !== darkGlass) readStyle();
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
        ? buildAboutLiquidFace(curSurface, w, h, darkGlass, floating, tintAmount, role)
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
            const darkNow = isDarkTheme();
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

// ── 9. Public Lifecycle API ─────────────────────────────────────────────────
export function initAboutLiquidGlassV4() {
  destroyAboutLiquidGlassV4();
  if (!document.getElementById('about-story')) return { success: false, mode: 'skipped', count: 0 };

  COHESION.on = true;
  ensureAboutHubCss();
  document.body.classList.add('is-about-v4');

  const cleanups = [];
  mountReveal(cleanups);
  mountAboutCounters(cleanups);
  mountMissionTabs(cleanups);
  mountFloatingTabBar(cleanups);
  mountButtonGroupToolbar(cleanups);
  mountActionButton(cleanups);
  mountAccordion(cleanups);

  let mountedCount = 0;
  const engine = canUseWebGL2() ? getGlassEngine() : null;
  if (engine) {
    const backdropRoot = document.getElementById('app') || document.body;
    const allowHoverFx = !isCoarseTouch();

    const frostedSurface = () => 'frosted';
    const hybridSurface = () => ((document.documentElement.getAttribute('data-theme') === 'dark') ? 'frosted' : 'hybrid');
    const clearSurface = () => ((document.documentElement.getAttribute('data-theme') === 'dark') ? 'frosted' : 'clear');

    const cardTintFor = () => (isDarkTheme() ? 'rgba(24, 27, 35, 0.90)' : 'rgba(255, 255, 255, 0.80)');
    const pillTintFor = () => (isDarkTheme() ? 'rgba(32, 36, 46, 0.92)' : 'rgba(255, 255, 255, 0.84)');
    const blueCtaTintFor = () => 'rgba(10, 132, 255, 0.96)';
    const iconTintFor = () => (isDarkTheme() ? 'rgba(59, 130, 246, 0.18)' : 'rgba(240, 246, 255, 0.88)');

    const specs = [
      {
        sel: '#navbar .nav-link',
        opts: {
          getSurface: hybridSurface,
          role: 'control',
          tintAmount: 0.30,
          tintColor: (el) => (el && el.classList && el.classList.contains('active') ? (isDarkTheme() ? 'rgba(10, 132, 255, 0.24)' : 'rgba(0, 102, 204, 0.12)') : pillTintFor(el)),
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
        sel: '.about-v4-page .about-v4-glass-card',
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
        sel: '.about-v4-page #about-mission-tabs, .about-v4-page .about-v4-btn-group, .advisor-capsule-float, .footer .footer-social a, .footer .footer-bottom .nepali-tag',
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
      },
      {
        sel: '.about-v4-page .about-v4-icon-tile, .about-v4-page .about-v4-eco-icon',
        opts: {
          getSurface: hybridSurface,
          role: 'control',
          tintAmount: 0.26,
          tintColor: iconTintFor,
          swell: false,
          pull: false,
          cursorLight: false,
          pointerLight: false,
          reflectionEnabled: false,
          refractBase: 50,
          dispersion: 0.22,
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
      const darkNow = isDarkTheme();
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
          const entry = attachAboutGlassView(engine, el, spec.opts);
          if (entry) {
            entry.lastDark = isDarkTheme();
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
        const darkNow = isDarkTheme();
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

    const aboutEl = document.querySelector('.about-v4-page');
    const domObs = new MutationObserver(scheduleSync);
    if (aboutEl) domObs.observe(aboutEl, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] });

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

    mountedCount = entries.length;
    cleanups.push(() => {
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
    });
  }

  _aboutV4State = { v4State: null, cleanups };
  return { success: true, mode: engine ? 'webgl2' : 'css-fallback', count: mountedCount };
}

export function hasAboutLiquidGlassV4() {
  return Boolean(_aboutV4State);
}

export function destroyAboutLiquidGlassV4() {
  if (!_aboutV4State) return;
  const s = _aboutV4State;
  _aboutV4State = null;
  for (const fn of s.cleanups) {
    try { fn(); } catch {}
  }
  try { unmountLiquidGlassV4State(s.v4State); } catch {}
}
