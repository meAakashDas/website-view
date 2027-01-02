// ==============================================
// risePaisa - App Router & Initialization
// Premium HTML5 History API Routing Architecture
// Clean, SEO-friendly, zero-hash paths with automatic legacy hash redirects
// Ultra-optimized route-level code splitting & zero-reflow lifecycle
// ==============================================
import { renderNavbar, renderFooter, renderWhatsAppFloat, initNavbar, updateNavbarActive, initTheme } from './components.js';
import { initAllEnhancements } from './enhancements.js';
import { updatePageSEO } from './seo.js';
import { ROUTES, resolveLegacyHash, getAppPathname, toBrowserPath } from './routes.js';
import { LiquidGlassManager } from '../glass/liquid-glass.js';

// ── On-demand CSS & Liquid Glass v4 loaders ──────
const ASSET_VERSION = 'v=8';

function revealPageNow() {
  if (typeof window !== 'undefined' && typeof window.__rpRevealPage === 'function') {
    window.__rpRevealPage();
  } else if (typeof document !== 'undefined') {
    document.documentElement.removeAttribute('data-rp-glass-pending');
  }
}

let _revealObserver = null;
let _revealTimer = 0;

function areVisibleGlassHostsReady() {
  const vh = (typeof window !== 'undefined' && window.innerHeight) ? window.innerHeight : 900;
  const hosts = document.querySelectorAll('[data-glass-host]');
  if (hosts.length === 0) return false;
  let visibleCount = 0;
  for (let i = 0; i < hosts.length; i += 1) {
    const h = hosts[i];
    const r = h.getBoundingClientRect();
    if (r.width < 12 || r.height < 12) continue;
    if (r.bottom <= 0 || r.top >= vh + 80) continue;
    visibleCount += 1;
    if (!h.hasAttribute('data-glass-ready')) return false;
  }
  return visibleCount > 0;
}

function scheduleAtomicGlassReveal() {
  if (typeof document === 'undefined') return;
  if (!document.documentElement.hasAttribute('data-rp-glass-pending')) return;
  if (areVisibleGlassHostsReady()) {
    revealPageNow();
    return;
  }
  if (_revealObserver) { _revealObserver.disconnect(); _revealObserver = null; }
  if (_revealTimer) { clearTimeout(_revealTimer); _revealTimer = 0; }

  const finish = () => {
    if (_revealObserver) { _revealObserver.disconnect(); _revealObserver = null; }
    if (_revealTimer) { clearTimeout(_revealTimer); _revealTimer = 0; }
    revealPageNow();
  };

  _revealObserver = new MutationObserver(() => {
    if (areVisibleGlassHostsReady()) finish();
  });
  _revealObserver.observe(document.body, {
    attributes: true,
    attributeFilter: ['data-glass-ready', 'data-glass-host'],
    childList: true,
    subtree: true,
  });

  // Never hold page hidden longer than 350ms once app + glass JS have booted
  _revealTimer = setTimeout(finish, 350);
}

function ensureStylesheet(href) {
  if (typeof document === 'undefined' || !href) return Promise.resolve();
  const baseHref = href.split('?')[0];
  const existing = document.querySelector(`link[rel="stylesheet"][href^="${baseHref}"]`);
  if (existing) return Promise.resolve();
  return new Promise((resolve) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href.includes('?') ? href : `${baseHref}?${ASSET_VERSION}`;
    link.onload = () => resolve();
    link.onerror = () => resolve();
    document.head.appendChild(link);
  });
}

function getRequiredStylesheetsForPath(pathname = '/') {
  const p = (pathname || '/').split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
  const sheets = [];
  if (p === '/') sheets.push('css/pages/home-v4.css');
  else if (p === '/about') sheets.push('css/pages/about-hub-v4.css');
  else if (p === '/aakash-das') sheets.push('css/pages/founder-hub-v4.css');
  else if (p === '/contact') sheets.push('css/pages/contact-hub-v4.css');
  else if (p === '/blog') sheets.push('css/pages/blog-hub-v4.css');
  else if (p.startsWith('/blog/')) sheets.push('css/pages/blog-post-v4.css');
  else if (p === '/calculators' || p.startsWith('/calculators/')) {
    sheets.push('css/features/calculators.css', 'css/pages/calculators-hub-v4.css', 'css/core/liquid-glass-v4.css', 'css/pages/calculators-controls-v4.css');
  } else if (p === '/courses' || /^\/courses\/[a-z0-9-]+$/.test(p)) {
    sheets.push('css/features/videoPlayer.css', 'css/pages/courses-v4.css');
  } else if (/^\/courses\/[a-z0-9-]+\/learn(?:\/[a-z0-9-]+)?$/.test(p)) {
    sheets.push('css/features/videoPlayer.css', 'css/pages/course-learn-v4.css');
  } else if (p === '/learn') {
    sheets.push('css/features/learn.css', 'css/pages/learn-hub-v4.css');
  } else if (p.startsWith('/learn/glossary')) {
    sheets.push('css/features/learn.css', 'css/core/liquid-glass-v4.css');
  } else if (p.startsWith('/learn/')) {
    sheets.push('css/features/learn.css', 'css/pages/learn-reading-v4.css');
  } else if (p === '/resources' || p.startsWith('/resources/')) {
    sheets.push('css/pages/resources-hub-v4.css', 'css/pages/resources-v4.css');
    if (p.startsWith('/resources/')) sheets.push('css/features/videoPlayer.css');
  } else if (p === '/search' || p.startsWith('/search/')) {
    sheets.push('css/features/search.css');
  } else if (p.startsWith('/admin') || p === '/my-courses') {
    sheets.push('css/features/auth.css');
  } else if (['/privacy', '/terms', '/refund-policy', '/disclaimer', '/editorial-policy', '/faq'].includes(p)) {
    sheets.push('css/pages/legal-hub-v4.css', 'css/core/liquid-glass-v4.css');
  }
  return sheets;
}

const MANAGED_BODY_CLASSES = [
  'is-home-page',
  'is-about-v4',
  'is-blog-v4',
  'is-blog-post-v4',
  'is-calculators-v4',
  'is-content-glass-page',
  'is-courses-v4',
  'is-courses-page',
  'is-course-learn-v4',
  'page-course-learn',
  'is-learn-page',
  'is-learn-hub-v4',
  'is-learn-reading-v4',
  'is-resources-v4',
];

function getRequiredBodyClassesForPath(pathname = '/') {
  const p = (pathname || '/').split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
  const cls = new Set();
  if (p === '/') cls.add('is-home-page');
  else if (p === '/about') cls.add('is-about-v4');
  else if (p === '/blog') cls.add('is-blog-v4');
  else if (p.startsWith('/blog/')) { cls.add('is-blog-v4'); cls.add('is-blog-post-v4'); }
  else if (p === '/calculators' || p.startsWith('/calculators/')) { cls.add('is-content-glass-page'); cls.add('is-calculators-v4'); }
  else if (p === '/courses' || /^\/courses\/[a-z0-9-]+$/.test(p)) cls.add('is-courses-v4');
  else if (/^\/courses\/[a-z0-9-]+\/learn(?:\/[a-z0-9-]+)?$/.test(p)) { cls.add('page-course-learn'); cls.add('is-course-learn-v4'); }
  else if (p === '/learn') { cls.add('is-learn-page'); cls.add('is-learn-hub-v4'); }
  else if (isLearnReadingRoute(p)) cls.add('is-learn-reading-v4');
  else if (isResourcesGlassRoute(p)) cls.add('is-resources-v4');
  else if (isContentGlassRoute(p)) cls.add('is-content-glass-page');
  return cls;
}

const _glassModules = {
  about: null,
  resources: null,
  learnReading: null,
  content: null,
};

function isResourcesGlassRoute(pathname = '') {
  const p = (pathname || '').split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
  return p === '/resources' || p.startsWith('/resources/');
}

function isLearnReadingRoute(pathname = '') {
  const p = (pathname || '').split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
  if (p === '/learn/guides') return true;
  if (/^\/learn\/guides\/[a-z0-9-]+$/.test(p)) return true;
  const lessonMatch = p.match(/^\/learn\/([a-z0-9-]+)\/([a-z0-9-]+)$/);
  return Boolean(lessonMatch && lessonMatch[1] !== 'glossary');
}

function isContentGlassRoute(pathname = '') {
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

if (typeof window !== 'undefined') {
  window._rpEnsureStylesheet = ensureStylesheet;
}

// ── Route Definitions (Dynamic Code-Split Imports) ──
const routes = [
  // 1. Home
  {
    pattern: /^\/?$/,
    load: () => import('../pages/home.js'),
    render: (m, p, mod) => mod.renderHomePage(),
    init: (m, p, mod) => mod.initHomePage(),
    nav: ROUTES.HOME
  },

  // 2. Courses Hierarchy
  {
    pattern: /^\/courses\/?$/,
    load: () => import('../pages/courses.js'),
    render: (m, p, mod) => mod.renderCoursesPage(),
    init: (m, p, mod) => mod.initCoursesPage(),
    nav: ROUTES.COURSES
  },
  {
    pattern: /^\/courses\/([a-z0-9-]+)\/learn(?:\/([a-z0-9-]+))?\/?$/,
    load: () => import('../pages/courseLearn.js'),
    render: (m, p, mod) => mod.renderCourseLearnPage(m[1], m[2] || (p ? p.get('lesson') : null)),
    init: (m, p, mod) => mod.initCourseLearnPage(m[1], m[2] || (p ? p.get('lesson') : null)),
    nav: ROUTES.MY_COURSES
  },
  {
    pattern: /^\/courses\/([a-z0-9-]+)\/?$/,
    load: () => import('../pages/courseDetail.js'),
    render: (m, p, mod) => mod.renderCourseDetailPage(m[1]),
    init: (m, p, mod) => mod.initCourseDetailPage(m ? m[1] : null),
    nav: ROUTES.COURSES
  },
  {
    pattern: /^\/my-courses\/?$/,
    redirect: () => '/courses/nepse-stock-market-basics/learn?lesson=lesson-1'
  },
  // Legacy /course/:slug redirect
  { pattern: /^\/course\/([a-z0-9-]+)\/?$/, redirect: (m) => m[1] === 'nepse-stock-market-basics' ? '/courses/nepse-stock-market-basics/learn?lesson=lesson-1' : ROUTES.COURSE_DETAIL(m[1]) },

  // 3. Resources Hierarchy
  {
    pattern: /^\/resources\/?$/,
    load: () => import('../pages/resources.js'),
    render: (m, p, mod) => mod.renderResourcesPage(),
    init: (m, p, mod) => mod.initResourcesPage(),
    nav: ROUTES.RESOURCES
  },
  {
    pattern: /^\/resources\/([a-z0-9-]+)\/?$/,
    load: () => import('../pages/resourceDetail.js'),
    render: (m, p, mod) => mod.renderResourceDetailPage(m[1]),
    init: (m, p, mod) => mod.initResourceDetailPage(m ? m[1] : ''),
    nav: ROUTES.RESOURCES
  },
  // Legacy /resource/:slug redirect
  { pattern: /^\/resource\/([a-z0-9-]+)\/?$/, redirect: (m) => ROUTES.RESOURCE_DETAIL(m[1]) },

  // 4. Blog Hierarchy
  {
    pattern: /^\/blog\/([a-z0-9-]+)\/?$/,
    load: () => import('../pages/blogPost.js'),
    render: (m, p, mod) => mod.renderBlogPostPage(m[1]),
    init: (m, p, mod) => mod.initBlogPostPage(),
    nav: ROUTES.BLOG
  },
  {
    pattern: /^\/blog\/?$/,
    load: () => import('../pages/blog.js'),
    render: (m, p, mod) => mod.renderBlogPage(p),
    init: (m, p, mod) => mod.initBlogPage(),
    nav: ROUTES.BLOG
  },

  // 5. Calculators Hub & Dedicated Calculator URLs
  {
    pattern: /^\/calculators\/?$/,
    load: () => import('../pages/calculators.js'),
    render: (m, p, mod) => mod.renderCalculatorsPage(''),
    init: (m, p, mod) => mod.initCalculatorsPage(''),
    nav: ROUTES.CALCULATORS
  },
  {
    pattern: /^\/calculators\/([a-z0-9-]+)\/?$/,
    load: () => import('../pages/calculators.js'),
    render: (m, p, mod) => mod.renderCalculatorsPage(m[1]),
    init: (m, p, mod) => mod.initCalculatorsPage(m ? m[1] : ''),
    nav: ROUTES.CALCULATORS
  },
  // Legacy /calculator aliases redirect to canonical /calculators
  { pattern: /^\/calculator\/?$/, redirect: () => ROUTES.CALCULATORS },
  { pattern: /^\/calculator\/([a-z0-9-]+)\/?$/, redirect: (m) => `/calculators/${m[1]}` },
  // Legacy consultancy redirect
  { pattern: /^\/consultancy\/?$/, redirect: () => ROUTES.CALCULATORS },

  // 6. Learn Academy (Foundation, Dedicated Guides Hub, Cornerstone Guides & Lessons)
  {
    pattern: /^\/learn\/?$/,
    load: () => import('../pages/learn.js'),
    render: (m, p, mod) => mod.renderLearnPage(),
    init: (m, p, mod) => mod.initLearnPage(),
    nav: ROUTES.LEARN
  },
  { pattern: /^\/learn\/guides\/?$/, redirect: () => ROUTES.LEARN },
  {
    pattern: /^\/learn\/guides\/([a-z0-9-]+)\/?$/,
    load: async (m) => {
      const mod = await import('../pages/learnGuideDetail.js');
      if (m && m[1] && mod.preloadGuide) {
        await mod.preloadGuide(m[1]);
      }
      return mod;
    },
    render: (m, p, mod) => mod.renderLearnGuideDetailPage(m[1]),
    init: (m, p, mod) => mod.initLearnGuideDetailPage(m ? m[1] : ''),
    nav: ROUTES.LEARN
  },
  {
    pattern: /^\/learn\/glossary\/?$/,
    load: () => import('../pages/learnGlossary.js'),
    render: (m, p, mod) => mod.renderLearnGlossaryHubPage(),
    init: (m, p, mod) => mod.initLearnGlossaryHubPage(),
    nav: ROUTES.LEARN
  },
  {
    pattern: /^\/learn\/glossary\/([a-z0-9-]+)\/?$/,
    load: () => import('../pages/learnGlossaryDetail.js'),
    render: (m, p, mod) => mod.renderLearnGlossaryDetailPage(m ? m[1] : ''),
    init: (m, p, mod) => mod.initLearnGlossaryDetailPage(m ? m[1] : ''),
    nav: ROUTES.LEARN
  },
  {
    pattern: /^\/learn\/([a-z0-9-]+)\/([a-z0-9-]+)\/?$/,
    load: async (m) => {
      const mod = await import('../pages/learnLesson.js');
      if (m && m[1] && m[2] && mod.preloadLesson) {
        await mod.preloadLesson(m[1], m[2]);
      }
      return mod;
    },
    render: (m, p, mod) => mod.renderLearnLessonPage(m[1], m[2]),
    init: (m, p, mod) => mod.initLearnLessonPage(m ? m[1] : '', m ? m[2] : ''),
    nav: ROUTES.LEARN
  },
  {
    pattern: /^\/learn\/([a-z0-9-]+)\/?$/,
    load: () => import('../pages/learn.js'),
    render: (m, p, mod) => mod.renderLearnPage(),
    init: (m, p, mod) => mod.initLearnPage(),
    nav: ROUTES.LEARN
  },

  // 7. Search
  {
    pattern: /^\/search\/?$/,
    load: () => import('../pages/search.js'),
    render: (m, p, mod) => mod.renderSearchPage(p),
    init: (m, p, mod) => mod.initSearchPage(p),
    nav: ROUTES.LEARN
  },

  // 8. Static / Company Pages
  {
    pattern: /^\/about\/?$/,
    load: () => import('../pages/about.js'),
    render: (m, p, mod) => mod.renderAboutPage(),
    init: (m, p, mod) => mod.initAboutPage(),
    nav: ROUTES.ABOUT
  },
  {
    pattern: /^\/aakash-das\/?$/,
    load: () => import('../pages/aakashDas.js'),
    render: (m, p, mod) => mod.renderAakashDasPage(),
    init: (m, p, mod) => mod.initAakashDasPage(),
    nav: ROUTES.ABOUT
  },
  // Legacy author/founder aliases -> safe direct redirects
  { pattern: /^\/(?:author|team|about)\/aakash(?:-das)?\/?$/, redirect: () => ROUTES.AAKASH_DAS },
  { pattern: /^\/aakash\/?$/, redirect: () => ROUTES.AAKASH_DAS },
  {
    pattern: /^\/contact\/?$/,
    load: () => import('../pages/contact.js'),
    render: (m, p, mod) => mod.renderContactPage(),
    init: (m, p, mod) => mod.initContactPage(),
    nav: ROUTES.CONTACT
  },

  // 9. Legal Pages
  { pattern: /^\/privacy\/?$/, load: () => import('../pages/legal.js'), render: (m, p, mod) => mod.renderLegalPage('privacy'), init: (m, p, mod) => mod.initLegalPage(), nav: null },
  { pattern: /^\/terms\/?$/, load: () => import('../pages/legal.js'), render: (m, p, mod) => mod.renderLegalPage('terms'), init: (m, p, mod) => mod.initLegalPage(), nav: null },
  { pattern: /^\/refund-policy\/?$/, load: () => import('../pages/legal.js'), render: (m, p, mod) => mod.renderLegalPage('refund'), init: (m, p, mod) => mod.initLegalPage(), nav: null },
  { pattern: /^\/refund\/?$/, redirect: () => ROUTES.REFUND },
  { pattern: /^\/disclaimer\/?$/, load: () => import('../pages/legal.js'), render: (m, p, mod) => mod.renderLegalPage('disclaimer'), init: (m, p, mod) => mod.initLegalPage(), nav: null },
  { pattern: /^\/editorial-policy\/?$/, load: () => import('../pages/editorialPolicy.js'), render: (m, p, mod) => mod.renderEditorialPolicyPage(), init: (m, p, mod) => mod.initEditorialPolicyPage(), nav: null },
  { pattern: /^\/editorial\/?$/, redirect: () => ROUTES.EDITORIAL_POLICY },
  { pattern: /^\/faq\/?$/, load: () => import('../pages/legal.js'), render: (m, p, mod) => mod.renderLegalPage('faq'), init: (m, p, mod) => mod.initLegalPage(), nav: null },

  // 10. Admin Console
  {
    pattern: /^\/admin\/resources\/?$/,
    load: () => import('../pages/adminResources.js'),
    render: (m, p, mod) => mod.renderAdminResourcesPage(),
    init: (m, p, mod) => mod.initAdminResourcesPage(),
    nav: null
  },
  {
    pattern: /^\/admin\/enrollments\/?$/,
    load: () => import('../pages/adminEnrollments.js'),
    render: (m, p, mod) => mod.renderAdminEnrollmentsPage(),
    init: (m, p, mod) => mod.initAdminEnrollmentsPage(),
    nav: null
  },
  {
    pattern: /^\/admin(?:\/courses)?\/?$/,
    load: () => import('../pages/adminCourses.js'),
    render: (m, p, mod) => mod.renderAdminCoursesPage(),
    init: (m, p, mod) => mod.initAdminCoursesPage(),
    nav: null
  },

  // 11. Retired Legacy Routes -> Safe Redirects
  { pattern: /^\/(?:login|register|forgot-password|reset-password|profile)\/?$/, redirect: () => ROUTES.COURSES },
];

// ── Programmatic Navigation ──────────────────────
/**
 * Navigate to a clean URL path without a full page refresh
 * @param {string} url - Target path (e.g. '/courses', '/calculators/sip')
 * @param {boolean} [replace=false] - Whether to replace the history entry
 */
export function navigateTo(url, replace = false) {
  if (!url || typeof url !== 'string') return;

  // Handle external or non-path URLs
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('mailto:') || url.startsWith('tel:')) {
    window.location.href = url;
    return;
  }

  // Handle clean internal paths
  let cleanUrl = url;
  if (!cleanUrl.startsWith('/')) {
    cleanUrl = '/' + cleanUrl;
  }

  if (replace) {
    window.history.replaceState({}, '', toBrowserPath(cleanUrl));
  } else {
    window.history.pushState({}, '', toBrowserPath(cleanUrl));
  }

  router();
}

// Expose globally for components
if (typeof window !== 'undefined') {
  window._rpNavigateTo = navigateTo;
  window._rpRouterReload = router;
}

// ── Router Core ──────────────────────────────────
let currentPageCleanup = null;
let currentNavRendered = false;
let currentNavRequestId = 0;
let hasCompletedInitialRoute = false;
let topProgressBar = null;
let progressTimer = null;

function normalizeRoutePath(pathname = '/') {
  return (pathname || '/').split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
}

function getPreloadedGlassModuleSpec(pathname = '/') {
  const cleanRoutePath = normalizeRoutePath(pathname);
  if (cleanRoutePath === '/about') {
    return { key: 'about', bodyClass: 'is-about-v4', load: () => import('../glass/about-liquid-glass-v4.js'), init: 'initAboutLiquidGlassV4' };
  }
  if (isResourcesGlassRoute(pathname)) {
    return { key: 'resources', bodyClass: 'is-resources-v4', load: () => import('../glass/resources-liquid-glass-v4.js'), init: 'initResourcesLiquidGlassV4' };
  }
  if (isLearnReadingRoute(pathname)) {
    return { key: 'learnReading', bodyClass: 'is-learn-reading-v4', load: () => import('../glass/learn-reading-liquid-glass-v4.js'), init: 'initLearnReadingLiquidGlassV4' };
  }
  if (isContentGlassRoute(pathname)) {
    return { key: 'content', bodyClass: 'is-content-glass-page', load: () => import('../glass/liquid-glass-v4.js'), init: 'initContentLiquidGlassV4' };
  }
  return null;
}

function canHydrateStaticHtml(pathname = '/', rawHash = '', search = '') {
  if (typeof document === 'undefined') return false;
  if (rawHash && (rawHash.startsWith('#/') || rawHash === '#')) return false;
  if (search) return false;
  const appEl = document.getElementById('app');
  if (!appEl || appEl.children.length === 0) return false;
  const canonicalEl = document.querySelector('link[rel="canonical"]');
  if (!canonicalEl) return false;
  try {
    const canonicalPath = normalizeRoutePath(new URL(canonicalEl.href, window.location.origin).pathname);
    return canonicalPath === normalizeRoutePath(pathname);
  } catch {
    return false;
  }
}

function showTopProgress() {
  if (typeof document === 'undefined') return;
  if (!topProgressBar) {
    topProgressBar = document.createElement('div');
    topProgressBar.className = 'rp-top-progress';
    topProgressBar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(topProgressBar);
  }
  clearTimeout(progressTimer);
  progressTimer = setTimeout(() => {
    if (topProgressBar) {
      topProgressBar.classList.remove('done');
      topProgressBar.classList.add('active');
    }
  }, 50);
}

function hideTopProgress() {
  clearTimeout(progressTimer);
  if (topProgressBar && topProgressBar.classList.contains('active')) {
    topProgressBar.classList.remove('active');
    topProgressBar.classList.add('done');
    setTimeout(() => {
      if (topProgressBar) {
        topProgressBar.classList.remove('done');
      }
    }, 350);
  }
}

async function router() {
  const navRequestId = ++currentNavRequestId;
  const isInitialBoot = !hasCompletedInitialRoute;

  // Check for legacy hash link (e.g. #/courses or #/calculators)
  const rawHash = window.location.hash;
  if (rawHash && (rawHash.startsWith('#/') || rawHash === '#')) {
    const cleanPath = resolveLegacyHash(rawHash);
    if (cleanPath && cleanPath !== window.location.pathname) {
      window.history.replaceState({}, '', toBrowserPath(cleanPath));
    }
  }

  document.body.classList.remove('has-mobile-cta');

  const pathname = getAppPathname();
  const searchParams = new URLSearchParams(window.location.search);
  const canHydrate = isInitialBoot && canHydrateStaticHtml(pathname, rawHash, window.location.search);

  let matchedRoute = null;
  let match = null;

  for (const route of routes) {
    const m = pathname.match(route.pattern);
    if (m) {
      matchedRoute = route;
      match = m;
      break;
    }
  }

  // Handle route redirect
  if (matchedRoute?.redirect) {
    hasCompletedInitialRoute = true;
    const dest = matchedRoute.redirect(match);
    navigateTo(dest, true);
    return;
  }

  const nextBodyClasses = getRequiredBodyClassesForPath(pathname);

  if (!matchedRoute) {
    hasCompletedInitialRoute = true;
    // Clean up previous page listeners, observers, and timers before rendering 404
    if (_glassModules.content?.destroyContentLiquidGlassV4) { try { _glassModules.content.destroyContentLiquidGlassV4(); } catch { } }
    if (_glassModules.about?.destroyAboutLiquidGlassV4) { try { _glassModules.about.destroyAboutLiquidGlassV4(); } catch { } }
    if (_glassModules.resources?.destroyResourcesLiquidGlassV4) { try { _glassModules.resources.destroyResourcesLiquidGlassV4(); } catch { } }
    if (_glassModules.learnReading?.destroyLearnReadingLiquidGlassV4) { try { _glassModules.learnReading.destroyLearnReadingLiquidGlassV4(); } catch { } }
    if (typeof document !== 'undefined') {
      document.body.classList.remove(...MANAGED_BODY_CLASSES);
      document.body.classList.add('is-content-glass-page');
    }
    if (typeof currentPageCleanup === 'function') {
      try { currentPageCleanup(); } catch (e) { console.error('Previous page cleanup error:', e); }
      currentPageCleanup = null;
    }
    LiquidGlassManager.destroyPageAndSliders();
    ensureStylesheet('css/core/liquid-glass-v4.css');
    try {
      updatePageSEO(pathname, searchParams);
    } catch (err) {
      console.error('SEO update error:', err);
    }

    // Ensure navbar/footer are shown on direct 404 entry
    const navContainer = document.getElementById('navbar-container');
    const footerContainer = document.getElementById('footer-container');
    const waContainer = document.getElementById('whatsapp-container');
    if (navContainer) {
      navContainer.style.display = '';
      if (!currentNavRendered) {
        if (!navContainer.querySelector('#navbar')) navContainer.innerHTML = renderNavbar('/');
        initNavbar();
        currentNavRendered = true;
        LiquidGlassManager.initHeaderGlass();
      }
    }
    if (footerContainer) footerContainer.style.display = '';
    if (waContainer) waContainer.style.display = '';

    // 404 Not Found - Premium Apple-inspired layout
    document.getElementById('app').innerHTML = `
      <div class="section not-found-section" style="min-height:72vh;display:flex;align-items:center;justify-content:center;padding:var(--space-16) 0">
        <div class="container" style="max-width:640px;text-align:center">
          <div class="badge badge-primary" style="margin-bottom:var(--space-4);font-weight:600">
            404 · Page Not Found
          </div>
          <h1 style="font-size:clamp(2.5rem, 5vw, 3.75rem);font-weight:600;letter-spacing:-0.035em;line-height:1.1;color:var(--color-heading);margin-bottom:var(--space-4)">
            Lost in Navigation
          </h1>
          <p style="font-size:1.125rem;color:var(--color-text-secondary);line-height:1.6;margin-bottom:var(--space-8);max-width:520px;margin-left:auto;margin-right:auto">
            The page you requested could not be found or has been moved. Explore our financial learning tracks, free calculators, or return home.
          </p>
          <div style="display:flex;gap:var(--space-3);justify-content:center;flex-wrap:wrap;margin-bottom:var(--space-10)">
            <a href="${ROUTES.HOME}" class="btn btn-primary btn-lg">Return Home</a>
            <a href="${ROUTES.LEARN}" class="btn btn-secondary btn-lg">Explore Academy</a>
            <a href="${ROUTES.CALCULATORS}" class="btn btn-secondary btn-lg">Calculators</a>
          </div>
        </div>
      </div>
    `;
    revealPageNow();
    return;
  }

  // Handle fullscreen routes
  const isFullscreen = matchedRoute.fullscreen;
  const navContainer = document.getElementById('navbar-container');
  const footerContainer = document.getElementById('footer-container');
  const waContainer = document.getElementById('whatsapp-container');

  if (isFullscreen) {
    if (navContainer) navContainer.style.display = 'none';
    if (footerContainer) footerContainer.style.display = 'none';
    if (waContainer) waContainer.style.display = 'none';
  } else {
    if (navContainer) navContainer.style.display = '';
    if (footerContainer) footerContainer.style.display = '';
    if (waContainer) waContainer.style.display = '';

    const navPath = matchedRoute.nav || pathname;
    if (!currentNavRendered) {
      if (!navContainer.querySelector('#navbar')) {
        navContainer.innerHTML = renderNavbar(navPath);
      } else {
        updateNavbarActive(navPath);
      }
      initNavbar();
      currentNavRendered = true;
      LiquidGlassManager.initHeaderGlass();
    } else {
      updateNavbarActive(navPath);
    }
  }

  // Show navigation progress indicator only during client-side transitions
  const shouldHydrate = canHydrate && !isFullscreen;
  if (!shouldHydrate) {
    showTopProgress();
  }

  // Ensure route-specific CSS + page module + glass runtime load in parallel (no waterfall)
  const routeStyles = getRequiredStylesheetsForPath(pathname);
  const glassSpec = !isFullscreen ? getPreloadedGlassModuleSpec(pathname) : null;
  let pageModule = null;
  let preloadedGlassModule = null;
  try {
    const [, loadedMod, loadedGlass] = await Promise.all([
      routeStyles.length ? Promise.all(routeStyles.map(ensureStylesheet)) : Promise.resolve(),
      typeof matchedRoute.load === 'function' ? matchedRoute.load(match, searchParams) : Promise.resolve(null),
      glassSpec
        ? (_glassModules[glassSpec.key]
            ? Promise.resolve(_glassModules[glassSpec.key])
            : glassSpec.load().then((m) => { _glassModules[glassSpec.key] = m; return m; }).catch(() => null))
        : Promise.resolve(null),
    ]);
    pageModule = loadedMod;
    preloadedGlassModule = loadedGlass;
  } catch (loadErr) {
    console.error('[risePaisa] Page module load failed:', loadErr);
    if (navRequestId === currentNavRequestId) {
      hideTopProgress();
      const appEl = document.getElementById('app');
      if (appEl) {
        appEl.innerHTML = `
          <div class="section not-found-section" style="min-height:60vh;display:flex;align-items:center;justify-content:center;padding:var(--space-12) 0">
            <div class="container" style="max-width:540px;text-align:center">
              <h2 style="font-size:var(--text-3xl);color:var(--color-heading);margin-bottom:var(--space-3)">Unable to Load Page</h2>
              <p style="color:var(--color-text-secondary);margin-bottom:var(--space-6);line-height:1.6">There was a network issue loading this section. Please check your connection and retry.</p>
              <button type="button" class="btn btn-primary" onclick="window.location.reload()">Retry Loading</button>
            </div>
          </div>
        `;
      }
      revealPageNow();
      return;
    }
  } finally {
    if (navRequestId === currentNavRequestId) {
      hideTopProgress();
    }
  }

  // Guard against race conditions from rapid consecutive clicks
  if (navRequestId !== currentNavRequestId) {
    return;
  }

  // Clean up previous page and swap body classes atomically with the new DOM (zero flash)
  hasCompletedInitialRoute = true;
  if (_glassModules.content?.destroyContentLiquidGlassV4) { try { _glassModules.content.destroyContentLiquidGlassV4(); } catch { } }
  if (_glassModules.about?.destroyAboutLiquidGlassV4) { try { _glassModules.about.destroyAboutLiquidGlassV4(); } catch { } }
  if (_glassModules.resources?.destroyResourcesLiquidGlassV4) { try { _glassModules.resources.destroyResourcesLiquidGlassV4(); } catch { } }
  if (_glassModules.learnReading?.destroyLearnReadingLiquidGlassV4) { try { _glassModules.learnReading.destroyLearnReadingLiquidGlassV4(); } catch { } }
  if (typeof currentPageCleanup === 'function') {
    try {
      currentPageCleanup();
    } catch (e) {
      console.error('Previous page cleanup error:', e);
    }
    currentPageCleanup = null;
  }
  LiquidGlassManager.destroyPageAndSliders();
  if (typeof document !== 'undefined') {
    for (const c of MANAGED_BODY_CLASSES) {
      if (!nextBodyClasses.has(c)) document.body.classList.remove(c);
    }
    for (const c of nextBodyClasses) {
      document.body.classList.add(c);
    }
  }

  // Hydrate matching pre-rendered static HTML in place (zero flash / zero DOM wipe)
  const appEl = document.getElementById('app');
  if (!shouldHydrate) {
    let content = '';
    try {
      content = matchedRoute.render(match, searchParams, pageModule);
    } catch (renderErr) {
      console.error('[risePaisa] Page render error:', renderErr);
      content = `
        <div class="section not-found-section" style="min-height:60vh;display:flex;align-items:center;justify-content:center;padding:var(--space-12) 0">
          <div class="container" style="max-width:540px;text-align:center">
            <h2 style="font-size:var(--text-3xl);color:var(--color-heading);margin-bottom:var(--space-3)">Unable to Display Section</h2>
            <p style="color:var(--color-text-secondary);margin-bottom:var(--space-6);line-height:1.6">There was a display issue with this view. Please retry or return home.</p>
            <a href="/" class="btn btn-primary">Return Home</a>
          </div>
        </div>
      `;
    }

    if (appEl && content) {
      appEl.innerHTML = content;
      appEl.classList.add('page-enter');
    }
  }

  // Initialize page interactivity safely and capture cleanup handler
  if (typeof matchedRoute.init === 'function') {
    try {
      const cleanup = matchedRoute.init(match, searchParams, pageModule);
      if (typeof cleanup === 'function') {
        currentPageCleanup = cleanup;
      }
    } catch (initErr) {
      console.error('[risePaisa] Page init error:', initErr);
    }
  }

  // Premium UI enhancements (runs immediately on next paint without artificial delay)
  if (!isFullscreen) {
    requestAnimationFrame(() => {
      initAllEnhancements();
      LiquidGlassManager.initRouteGlass(pathname, document.getElementById('app'));
    });

    // Auto-apply pure-white + black-text + Liquid Glass v4.0 immediately (already preloaded in parallel)
    const cleanRoutePath = normalizeRoutePath(pathname);
    if (glassSpec) {
      document.body.classList.add(glassSpec.bodyClass);
      if (glassSpec.key === 'content' && (cleanRoutePath === '/courses' || /^\/courses\/[a-z0-9-]+$/.test(cleanRoutePath))) {
        document.body.classList.add('is-courses-page');
      }
      const capturedPath = pathname;
      const invokeGlass = (mod) => {
        if (!mod || typeof mod[glassSpec.init] !== 'function') return;
        if (!document.body.classList.contains(glassSpec.bodyClass) || getAppPathname() !== capturedPath) return;
        mod[glassSpec.init]();
      };
      if (preloadedGlassModule) {
        invokeGlass(preloadedGlassModule);
      } else {
        glassSpec.load().then((mod) => {
          _glassModules[glassSpec.key] = mod;
          invokeGlass(mod);
        }).catch(() => {});
      }
    }
  }

  // Update page SEO metadata & Schema.org JSON-LD
  try {
    updatePageSEO(pathname, searchParams);
  } catch (err) {
    console.error('SEO update error:', err);
  }

  // Scroll to top on SPA navigation (never jerk scroll on initial static hydration)
  if (!shouldHydrate) {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  // Reveal page and WebGL2 Liquid Glass v4.0 simultaneously on first paint
  if (isFullscreen) {
    revealPageNow();
  } else {
    scheduleAtomicGlassReveal();
  }
}

// ── Intelligent Link Prefetching ─────────────────
const prefetchedUrls = new Set();

function prefetchRouteForUrl(url) {
  if (!url || typeof url !== 'string' || !url.startsWith('/') || prefetchedUrls.has(url)) return;
  prefetchedUrls.add(url);

  const cleanPath = url.split('?')[0].split('#')[0];
  for (const route of routes) {
    if (route.pattern && route.pattern.test(cleanPath) && typeof route.load === 'function') {
      route.load(); // Triggers browser fetch and module cache in background
      break;
    }
  }
}

function initLinkPrefetch() {
  // Prefetch route code chunks on brief hover intent so sweeping across the navbar never spams downloads
  let hoverTimer = 0;
  let pendingHref = '';
  document.addEventListener('mouseover', (e) => {
    const link = e.target.closest('a');
    if (!link) return;
    const href = link.getAttribute('href');
    if (!href || !href.startsWith('/') || href.startsWith('//') || href === pendingHref) return;
    pendingHref = href;
    if (hoverTimer) clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => {
      hoverTimer = 0;
      prefetchRouteForUrl(href);
    }, 90);
  }, { passive: true });
}

// ── Initialize App ───────────────────────────────
function initApp() {
  initTheme();
  const body = document.body;

  // Navbar container
  let navContainer = document.getElementById('navbar-container');
  if (!navContainer) {
    navContainer = document.createElement('div');
    navContainer.id = 'navbar-container';
    body.prepend(navContainer);
  }

  // Footer (always visible)
  let footerContainer = document.getElementById('footer-container');
  const appDiv = document.getElementById('app');
  if (!footerContainer) {
    footerContainer = document.createElement('div');
    footerContainer.id = 'footer-container';
    footerContainer.innerHTML = renderFooter();
    if (appDiv) {
      appDiv.after(footerContainer);
    } else {
      body.appendChild(footerContainer);
    }
  }

  // WhatsApp float
  let waContainer = document.getElementById('whatsapp-container');
  if (!waContainer) {
    waContainer = document.createElement('div');
    waContainer.id = 'whatsapp-container';
    waContainer.innerHTML = renderWhatsAppFloat();
    body.appendChild(waContainer);
  }

  // Mobile Footer Accordion Interaction (< 768px)
  document.addEventListener('click', (e) => {
    const toggle = e.target.closest('.footer-section-toggle');
    if (!toggle) return;
    if (window.innerWidth >= 768) return;
    e.preventDefault();
    const section = toggle.closest('.footer-section');
    if (!section) return;
    const isNowOpen = !section.classList.contains('is-open');
    section.classList.toggle('is-open', isNowOpen);
    toggle.setAttribute('aria-expanded', String(isNowOpen));
  });

  // Intercept internal link clicks and course card clicks for smooth client-side SPA transitions
  document.addEventListener('click', (e) => {
    // Handle course card clicks when not directly clicking an anchor or button
    const card = e.target.closest('.course-card, #flagship-nepse-showcase');
    if (card && !e.target.closest('a') && !e.target.closest('button') && !e.target.closest('input')) {
      const dest = card.getAttribute('data-course-url') || (card.id === 'flagship-nepse-showcase' ? '/courses/nepse-stock-market-basics/learn?lesson=lesson-1' : null);
      if (dest) {
        e.preventDefault();
        navigateTo(dest);
        return;
      }
    }

    const link = e.target.closest('a');
    if (!link) return;

    const href = link.getAttribute('href');
    if (!href) return;

    // Safely handle pure in-page fragment anchors (preventing base href="/" from redirecting to root)
    if (href.startsWith('#') && !href.startsWith('#/')) {
      e.preventDefault();
      try {
        const targetEl = document.querySelector(href);
        if (targetEl) {
          targetEl.scrollIntoView({ behavior: 'smooth' });
        }
      } catch {
        // Ignore invalid selectors
      }
      return;
    }

    // Ignore external URLs, tel, mailto, or new window links
    if (
      link.target === '_blank' ||
      href.startsWith('http://') ||
      href.startsWith('https://') ||
      href.startsWith('mailto:') ||
      href.startsWith('tel:') ||
      link.hasAttribute('download')
    ) {
      return;
    }

    // Intercept internal path navigation
    e.preventDefault();
    navigateTo(href);
  });

  // Listen for browser back / forward buttons
  window.addEventListener('popstate', router);

  // Listen for language toggles to update SEO, html lang, and JSON-LD
  window.addEventListener('rp-learn-lang-changed', (e) => {
    try {
      updatePageSEO(getAppPathname(), new URLSearchParams(window.location.search), e.detail?.lang);
    } catch (err) {
      console.error('SEO language update error:', err);
    }
  });

  // Enable smart background link prefetching
  initLinkPrefetch();

  // Initial routing
  router();
}

// Boot
if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
  } else {
    initApp();
  }
}
