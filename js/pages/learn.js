// ==============================================
// risePaisa - Learn Academy Landing Page (/learn)
// Redesigned: 5-Tab Platform Architecture
// Progressive Disclosure | Accordion Categories | Goal Journeys
// Apple-Inspired Minimalist | Bilingual (EN / NP)
// ==============================================

import {
  LEARN_CATEGORIES,
  LEARN_UI,
  GLOSSARY_PREVIEW
} from '../data/learn.js';
import { ROUTES } from '../core/routes.js';
import { ICONS, setPageMeta } from '../core/components.js';
import { initLearnHubLiquidGlassV4, refreshLearnHubLiquidGlassV4, destroyLearnHubLiquidGlassV4 } from '../glass/learn-hub-liquid-glass-v4.js';
import { initFloatingSystem, refreshFloatingContext } from '../core/floatingControls.js';

// ── SVG Helpers ─────────────────────────────────
const CALC_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="16" height="20" x="4" y="2" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><path d="M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01"/></svg>`;
const CHEVRON_DOWN = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>`;
const BOOK_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`;
const GLOSSARY_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>`;

// ── Category Group Map ───────────────────────────
const CATEGORY_GROUPS = {
  en: [
    { id: 'foundation', label: 'Foundation', emoji: '🏗️', slugs: ['personal-finance', 'economics'] },
    { id: 'markets', label: 'Markets & Investing', emoji: '📈', slugs: ['nepse', 'investing', 'mutual-funds', 'ipo'] },
    { id: 'banking', label: 'Banking & Debt', emoji: '🏦', slugs: ['banking', 'loans'] },
    { id: 'tax', label: 'Tax & Protection', emoji: '🛡️', slugs: ['taxation', 'insurance'] },
    { id: 'advanced', label: 'Specialized Topics', emoji: '🚀', slugs: ['retirement-planning', 'digital-payments', 'business'] }
  ],
  np: [
    { id: 'foundation', label: 'जग (Foundation)', emoji: '🏗️', slugs: ['personal-finance', 'economics'] },
    { id: 'markets', label: 'बजार र लगानी', emoji: '📈', slugs: ['nepse', 'investing', 'mutual-funds', 'ipo'] },
    { id: 'banking', label: 'बैंकिङ र ऋण', emoji: '🏦', slugs: ['banking', 'loans'] },
    { id: 'tax', label: 'कर र सुरक्षा', emoji: '🛡️', slugs: ['taxation', 'insurance'] },
    { id: 'advanced', label: 'उन्नत विषयहरू', emoji: '🚀', slugs: ['retirement-planning', 'digital-payments', 'business'] }
  ]
};

function getCategoryIcon(iconKey) {
  const iconMap = {
    wallet: ICONS.wallet || ICONS.target,
    trending: ICONS.trendingUp || ICONS.target,
    'trending-up': ICONS.trendingUp || ICONS.target,
    trendingUp: ICONS.trendingUp || ICONS.target,
    chart: ICONS.chartBar || ICONS.target,
    'chart-bar': ICONS.chartBar || ICONS.target,
    chartBar: ICONS.chartBar || ICONS.target,
    building: ICONS.building || `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21h18M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16M9 9h1M9 13h1M9 17h1M14 9h1M14 13h1M14 17h1"/></svg>`,
    receipt: ICONS.receipt || `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M8 7h8M8 11h8M8 15h4"/></svg>`,
    shield: ICONS.shield,
    'shield-check': ICONS.shieldCheck || ICONS.shield,
    shieldCheck: ICONS.shieldCheck || ICONS.shield,
    handCoins: ICONS.handCoins || `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 15h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 17"/><path d="m7 21 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.8-2.8L16 13"/><circle cx="18" cy="6" r="3"/></svg>`,
    smartphone: ICONS.smartphone || `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/></svg>`,
    briefcase: ICONS.briefcase || `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect width="20" height="14" x="2" y="7" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>`,
    globe: ICONS.globe || ICONS.compass,
    checkCircle: ICONS.checkCircle || ICONS.check,
    umbrella: ICONS.umbrella || ICONS.shield,
    book: ICONS.book,
    calculator: CALC_ICON,
    target: ICONS.target,
  };
  return iconMap[iconKey] || ICONS.bookOpen;
}

// ── Language Toggle ──────────────────────────────
export function renderLanguageToggle(lang) {
  return `
    <div class="learn-lang-switch" role="group" aria-label="Select academy language">
      <button type="button"
              class="learn-lang-btn ${lang === 'en' ? 'active' : ''}"
              data-lang="en"
              aria-pressed="${lang === 'en'}"
              title="Switch to English">
        EN
      </button>
      <button type="button"
              class="learn-lang-btn ${lang === 'np' ? 'active' : ''}"
              data-lang="np"
              aria-pressed="${lang === 'np'}"
              title="नेपाली भाषामा पढ्नुहोस्">
        नेपाली
      </button>
    </div>
  `;
}

// ═══════════════════════════════════════════════
// TAB 1 - BROWSE TOPICS (Grouped Accordions)
// ═══════════════════════════════════════════════
function renderBrowseTab(lang, ui) {
  const groups = CATEGORY_GROUPS[lang] || CATEGORY_GROUPS.en;

  // Build a slug→category map for quick lookup
  const catMap = {};
  (LEARN_CATEGORIES || []).forEach(cat => { catMap[cat.slug] = cat; });

  // Render category accordion content
  function renderCategoryLessons(cat) {
    const lessons = [];
    (cat.roadmap || []).forEach(module => {
      (module.lessons || []).forEach(lesson => {
        lessons.push({ lesson });
      });
    });

    return `
      <div class="learn-accordion-lessons-grid">
        ${lessons.map(({ lesson }) => {
          const lessonData = lesson[lang] || lesson.en;
          const lessonHref = ROUTES.LEARN_LESSON ? ROUTES.LEARN_LESSON(cat.slug, lesson.slug) : `/learn/${cat.slug}/${lesson.slug}`;
          return `
            <a href="${lessonHref}" class="learn-accordion-lesson-card">
              <div class="learn-accordion-lesson-title">${lessonData?.title || ''}</div>
              <div class="learn-accordion-lesson-summary">${lessonData?.summary || ''}</div>
            </a>
          `;
        }).join('')}
      </div>
    `;
  }

  // Accordions (clean unified list without sidebar or numbered group headers)
  const accordionGroupsHtml = groups.map((group) => {
    const groupCats = group.slugs.map(slug => catMap[slug]).filter(Boolean);
    if (groupCats.length === 0) return '';
    return `
      <div class="learn-category-group" id="group-${group.id}">
        ${groupCats.map(cat => {
          const catData = cat[lang] || cat.en;
          return `
              <div class="learn-accordion"
                 id="accordion-${cat.slug}"
                 data-slug="${cat.slug}">
              <button type="button"
                      class="learn-accordion-header"
                      aria-expanded="false"
                      aria-controls="accordion-body-${cat.slug}">
                <div class="learn-accordion-header-left">
                  <div class="learn-accordion-cat-icon" aria-hidden="true">
                    ${getCategoryIcon(cat.icon)}
                  </div>
                  <div class="learn-accordion-header-text">
                    <span class="learn-accordion-cat-name">${catData.name || ''}</span>
                    <span class="learn-accordion-cat-tagline">${catData.tagline || catData.shortDesc || ''}</span>
                  </div>
                </div>
                <div class="learn-accordion-header-right">
                  <span class="learn-accordion-lesson-count">
                    ${cat.lessonCount || 0} ${lang === 'np' ? 'पाठ' : 'lessons'}
                  </span>
                  <span class="learn-accordion-chevron" aria-hidden="true">${CHEVRON_DOWN}</span>
                </div>
              </button>
              <div class="learn-accordion-body"
                   id="accordion-body-${cat.slug}"
                   hidden>
                <div class="learn-accordion-body-inner">
                  ${renderCategoryLessons(cat)}
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }).join('');

  return `
    <div class="learn-tab-panel" id="tab-browse" role="tabpanel" aria-labelledby="tab-btn-browse">

      <!-- Centered Single-Column Topics Layout -->
      <div class="learn-browse-layout">

        <!-- Main Content -->
        <div class="learn-browse-main" id="learn-browse-main">

          <!-- No results message (hidden by default) -->
          <div class="learn-no-results" id="learn-browse-no-results" hidden>
            <div class="learn-no-results-icon" aria-hidden="true">${ICONS.search}</div>
            <p>${lang === 'np' ? 'कुनै नतिजा भेटिएन। कृपया अन्य कीवर्ड प्रयोग गर्नुहोस्।' : 'No results found. Try a different keyword.'}</p>
          </div>

          <!-- Grouped Accordions -->
          <div id="learn-accordions-container">
            ${accordionGroupsHtml}
          </div>

        </div>
      </div>
    </div>
  `;
}

// ═══════════════════════════════════════════════
// TAB 2 - GLOSSARY
// ═══════════════════════════════════════════════
function renderGlossaryTab(lang, ui) {
  return `
    <div class="learn-tab-panel" id="tab-glossary" role="tabpanel" aria-labelledby="tab-btn-glossary">

      <!-- Terms Grid -->
      <div class="learn-glossary-grid" id="glossary-preview-grid" role="list">
        ${(GLOSSARY_PREVIEW || []).map(item => {
          const def = item.def[lang] || item.def.en;
          return `
            <div class="learn-glossary-card" data-letter="${item.letter}" role="listitem">
              <div class="learn-glossary-char" aria-hidden="true">${item.letter}</div>
              <div class="learn-glossary-content">
                <h4 class="learn-glossary-term">${item.term}</h4>
                <p class="learn-glossary-def">${def}</p>
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <div class="learn-glossary-footer">
        <a href="/learn/glossary" class="btn btn-secondary">
          ${ui.viewAllGlossary || 'View Complete Glossary'} ${ICONS.arrowRight}
        </a>
      </div>

    </div>
  `;
}

// ═══════════════════════════════════════════════
// MAIN RENDER - LEARN PAGE
// ═══════════════════════════════════════════════
export function renderLearnPage() {
  const lang = 'en';
  const ui = LEARN_UI.en;

  // SEO & Meta
  setPageMeta(
    lang === 'np'
      ? 'वित्तीय शिक्षा एकेडेमी | risePaisa Nepal'
      : 'Learn Finance with Confidence | risePaisa Academy Nepal',
    lang === 'np'
      ? 'नेपालको लागि विशेष रूपमा तयार पारिएको व्यावहारिक वित्तीय शिक्षा। NEPSE, व्यक्तिगत वित्त, कर र लगानीका चरणबद्ध पाठहरू।'
      : 'Practical financial education designed for Nepal. Learn step by step through structured lessons, real-world examples, trusted guides, and practical financial tools.'
  );

  const tabs = [
    { id: 'browse', icon: BOOK_ICON, label: lang === 'np' ? 'विषयहरू' : 'Browse Topics' },
    { id: 'glossary', icon: GLOSSARY_ICON, label: lang === 'np' ? 'शब्दावली' : 'Glossary' },
  ];

  return `
    <div class="learn-page learn-page-v2">

      <!-- ── HERO SECTION ── -->
      <section class="learn-hero" id="learn-hero">
        <div class="container">
          <div class="learn-hero-inner">
            <div class="learn-hero-top">
              <span class="learn-pill-badge">
                <span class="dot" aria-hidden="true"></span>
                ${ui.badge}
              </span>
            </div>

            <h1 class="learn-hero-title">${ui.heroTitle}</h1>
            <p class="learn-hero-subtitle">${ui.heroSubtitle}</p>

            <!-- Global Search Box -->
            <div class="learn-search-wrap">
              <div class="learn-search-box">
                <span class="learn-search-icon" aria-hidden="true">${ICONS.search}</span>
                <input type="text"
                       id="learn-search-input"
                       class="learn-search-input"
                       placeholder="${ui.searchPlaceholder}"
                       aria-label="${ui.searchPlaceholder}"
                       autocomplete="off" />
                <kbd class="learn-search-shortcut" title="${ui.searchShortcut}">/</kbd>
              </div>
            </div>

          </div>
        </div>
      </section>

      <!-- ── FLOATING OVAL TAB SWITCHER ── -->
      <div class="learn-tabs-bar" id="learn-tabs-bar">
        <div class="learn-tabs-bar-inner" data-active-tab="browse" role="tablist" aria-label="${lang === 'np' ? 'सिकाइ क्षेत्रहरू' : 'Learning sections'}">
          <span class="learn-tab-indicator" aria-hidden="true"></span>
          ${tabs.map((tab, idx) => `
            <button type="button"
                    class="learn-tab-btn${idx === 0 ? ' active' : ''}"
                    id="tab-btn-${tab.id}"
                    data-tab="${tab.id}"
                    role="tab"
                    aria-selected="${idx === 0}"
                    aria-controls="tab-${tab.id}">
              <span class="learn-tab-btn-icon" aria-hidden="true">${tab.icon}</span>
              <span class="learn-tab-btn-label">${tab.label}</span>
            </button>
          `).join('')}
        </div>
      </div>

      <!-- ── TAB CONTENT ── -->
      <div class="learn-tabs-content" id="learn-tabs-content">
        <div class="container">
          ${renderBrowseTab(lang, ui)}
          ${renderGlossaryTab(lang, ui)}
        </div>
      </div>

    </div>
  `;
}

// ═══════════════════════════════════════════════
// INIT - Attach All Interactive Behaviors
// ═══════════════════════════════════════════════
export function initLearnPage() {
  const activeTabStorageKey = 'rp_learn_active_tab';
  let learnGlassTimer = null;
  let isDisposed = false;

  if (typeof document !== 'undefined') {
    document.body.classList.add('is-learn-page');
    initFloatingSystem();
    refreshFloatingContext();
  }

  const runLearnGlass = () => {
    if (isDisposed || !document.body.classList.contains('is-learn-page')) return;
    initLearnHubLiquidGlassV4();
  };
  if (typeof window !== 'undefined') {
    runLearnGlass();
  }

  // ── 1. Tab Switching ────────────────────────
  const tabBtns = document.querySelectorAll('.learn-tab-btn');
  const tabPanels = document.querySelectorAll('.learn-tab-panel');
  const accordionStateKey = 'rp_learn_expanded_categories';

  function getExpandedCategories() {
    try {
      return JSON.parse(localStorage.getItem(accordionStateKey) || '[]');
    } catch (error) {
      return [];
    }
  }

  function saveExpandedCategories() {
    const expanded = Array.from(document.querySelectorAll('.learn-accordion.open'))
      .map(accordion => accordion.dataset.slug)
      .filter(Boolean);
    localStorage.setItem(accordionStateKey, JSON.stringify(expanded));
  }

  function syncTabsIndicator(tabId) {
    const inner = document.querySelector('#learn-tabs-bar .learn-tabs-bar-inner');
    if (inner) inner.dataset.activeTab = tabId;
  }

  function activateTab(tabId) {
    syncTabsIndicator(tabId);
    document.querySelectorAll('.learn-tab-btn').forEach(btn => {
      const isActive = btn.dataset.tab === tabId;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', isActive);
    });
    document.querySelectorAll('.learn-tab-panel').forEach(panel => {
      const isActive = panel.id === `tab-${tabId}`;
      panel.classList.toggle('active', isActive);
      panel.setAttribute('aria-hidden', !isActive);
      panel.hidden = !isActive;
    });
    localStorage.setItem(activeTabStorageKey, tabId);
    refreshLearnHubLiquidGlassV4();
  }

  // Initialize: restore the last section, defaulting to Browse Topics
  const savedTab = localStorage.getItem(activeTabStorageKey);
  const initialTab = Array.from(tabBtns).some(btn => btn.dataset.tab === savedTab) ? savedTab : 'browse';
  syncTabsIndicator(initialTab);
  tabPanels.forEach((panel) => {
    const isActive = panel.id === `tab-${initialTab}`;
    panel.classList.toggle('active', isActive);
    panel.hidden = !isActive;
    panel.setAttribute('aria-hidden', !isActive);
  });
  tabBtns.forEach(btn => {
    const isActive = btn.dataset.tab === initialTab;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-selected', isActive);
  });

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      activateTab(btn.dataset.tab);
      // On mobile, scroll to top of tab content
      const tabsBar = document.getElementById('learn-tabs-bar');
      if (tabsBar && window.innerWidth < 768) {
        tabsBar.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  tabBtns.forEach((btn, index) => {
    btn.addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const nextIndex = event.key === 'Home' ? 0
        : event.key === 'End' ? tabBtns.length - 1
          : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabBtns.length) % tabBtns.length;
      tabBtns[nextIndex].focus();
      activateTab(tabBtns[nextIndex].dataset.tab);
    });
  });

  // ── 3. Hero Search → Jump to Browse Tab ────
  const heroSearch = document.getElementById('learn-search-input');
  let handleSlashKey = null;
  let browseSearchTimer = null;
  if (heroSearch) {
    // Keyboard shortcut "/"
    handleSlashKey = (e) => {
      if (e.key === '/' && document.activeElement !== heroSearch && !['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) {
        e.preventDefault();
        heroSearch.focus();
        heroSearch.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    };
    window.addEventListener('keydown', handleSlashKey);

    heroSearch.addEventListener('input', (e) => {
      const q = e.target.value.toLowerCase().trim();
      clearTimeout(browseSearchTimer);
      browseSearchTimer = setTimeout(() => {
        if (q.length > 0) activateTab('browse');
        filterBrowseContent(q);
      }, 150);
    });
  }

  // ── 4. Accordion Expand/Collapse ───────────
  const expandedCategories = getExpandedCategories();
  document.querySelectorAll('.learn-accordion').forEach(accordion => {
    if (!expandedCategories.includes(accordion.dataset.slug)) return;
    const body = accordion.querySelector('.learn-accordion-body');
    const header = accordion.querySelector('.learn-accordion-header');
    accordion.classList.add('open');
    header.setAttribute('aria-expanded', 'true');
    body.hidden = false;
    body.style.maxHeight = 'none';
  });

  document.querySelectorAll('.learn-accordion-header').forEach(header => {
    header.addEventListener('click', () => {
      const accordion = header.closest('.learn-accordion');
      const body = accordion.querySelector('.learn-accordion-body');
      const isOpen = accordion.classList.contains('open');

      // Close all other accordions in the same group
      const group = accordion.closest('.learn-category-group');
      if (group) {
        group.querySelectorAll('.learn-accordion.open').forEach(openAcc => {
          if (openAcc !== accordion) {
            openAcc.classList.remove('open');
            openAcc.querySelector('.learn-accordion-header').setAttribute('aria-expanded', 'false');
            const openBody = openAcc.querySelector('.learn-accordion-body');
            openBody.hidden = true;
            openBody.style.maxHeight = '0';
          }
        });
      }

      if (isOpen) {
        accordion.classList.remove('open');
        header.setAttribute('aria-expanded', 'false');
        body.style.maxHeight = body.scrollHeight + 'px';
        requestAnimationFrame(() => { body.style.maxHeight = '0'; });
        body.addEventListener('transitionend', () => { body.hidden = true; }, { once: true });
      } else {
        accordion.classList.add('open');
        header.setAttribute('aria-expanded', 'true');
        body.hidden = false;
        body.style.maxHeight = '0';
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            body.style.maxHeight = body.scrollHeight + 'px';
            body.addEventListener('transitionend', () => { body.style.maxHeight = 'none'; }, { once: true });
          });
        });
      }
      saveExpandedCategories();
    });
  });

  // ── 5. Browse Tab - Search Filtering ───────
  function filterBrowseContent(query) {
    const lessonCards = document.querySelectorAll('.learn-accordion-lesson-card');
    const noResults = document.getElementById('learn-browse-no-results');
    let anyVisible = false;

    highlightBrowseMatches(query);

    // Filter accordion lesson cards
    lessonCards.forEach(card => {
      const text = card.textContent.toLowerCase();
      const matchesQuery = !query || text.includes(query);
      const visible = matchesQuery;
      card.style.display = visible ? '' : 'none';
      if (visible) anyVisible = true;
    });

    // Show/hide accordion groups based on whether their children are visible
    document.querySelectorAll('.learn-accordion').forEach(accordion => {
      const visibleCards = accordion.querySelectorAll('.learn-accordion-lesson-card:not([style*="display: none"])');
      if (query) {
        if (visibleCards.length === 0) {
          accordion.style.display = 'none';
        } else {
          accordion.style.display = '';
          // Auto-open accordion if it has matches
          if (!accordion.classList.contains('open')) {
            const header = accordion.querySelector('.learn-accordion-header');
            const body = accordion.querySelector('.learn-accordion-body');
            accordion.classList.add('open');
            header.setAttribute('aria-expanded', 'true');
            body.hidden = false;
            body.style.maxHeight = 'none';
          }
        }
      } else {
        accordion.style.display = '';
      }
    });

    if (noResults) {
      noResults.hidden = anyVisible || !query;
    }
  }

  function highlightBrowseMatches(query) {
    const cards = document.querySelectorAll('.learn-accordion-lesson-card');
    cards.forEach(card => {
      card.querySelectorAll('mark.learn-search-match').forEach(mark => {
        mark.replaceWith(document.createTextNode(mark.textContent));
      });
      if (!query) return;

      const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const matcher = new RegExp(escapedQuery, 'gi');
      const walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
      const textNodes = [];
      let node;
      while ((node = walker.nextNode())) textNodes.push(node);

      textNodes.forEach(textNode => {
        if (!matcher.test(textNode.nodeValue)) {
          matcher.lastIndex = 0;
          return;
        }
        matcher.lastIndex = 0;
        const fragment = document.createDocumentFragment();
        let lastIndex = 0;
        textNode.nodeValue.replace(matcher, (match, offset) => {
          fragment.append(document.createTextNode(textNode.nodeValue.slice(lastIndex, offset)));
          const mark = document.createElement('mark');
          mark.className = 'learn-search-match';
          mark.textContent = match;
          fragment.append(mark);
          lastIndex = offset + match.length;
          return match;
        });
        fragment.append(document.createTextNode(textNode.nodeValue.slice(lastIndex)));
        textNode.replaceWith(fragment);
      });
    });
  }

  // ── 7. Glossary Letter Filter ───────────────
  const glossaryBtns = document.querySelectorAll('.learn-glossary-letter-btn');
  const glossaryCards = document.querySelectorAll('.learn-glossary-card');

  glossaryBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const letter = btn.dataset.letter;
      glossaryBtns.forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');

      glossaryCards.forEach(card => {
        card.style.display = (letter === 'ALL' || card.dataset.letter === letter) ? '' : 'none';
      });
    });
  });

  // ── 9. Newsletter Submission ───────────────
  const newsForm = document.getElementById('learn-newsletter-form');
  const newsSuccess = document.getElementById('learn-newsletter-success');
  if (newsForm && newsSuccess) {
    newsForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const emailInput = document.getElementById('learn-newsletter-email');
      if (emailInput && emailInput.value) {
        newsForm.style.display = 'none';
        newsSuccess.style.display = 'inline-flex';
      }
    });
  }

  // ── 11. Sticky Tab Bar - Scroll Behavior ───
  const learnTabsBar = document.getElementById('learn-tabs-bar');
  const learnHero = document.getElementById('learn-hero');
  if (learnTabsBar && learnHero) {
    const observer = new IntersectionObserver(
      ([entry]) => {
        learnTabsBar.classList.toggle('scrolled', !entry.isIntersecting);
      },
      { threshold: 0, rootMargin: '-60px 0px 0px 0px' }
    );
    observer.observe(learnHero);
  }

  // ── 12. Sidebar Nav & Mobile Category Active Highlighting ────
  const sideNavLinks = document.querySelectorAll('.learn-side-nav-link');
  const mobileCatChips = document.querySelectorAll('.learn-mobile-cat-chip');
  if (sideNavLinks.length > 0 || mobileCatChips.length > 0) {
    const groupObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          const id = entry.target.id;
          const groupId = id.replace('group-', '');
          sideNavLinks.forEach(l => l.classList.remove('active'));
          const link = document.querySelector(`.learn-side-nav-link[href="#${id}"]`);
          if (link) link.classList.add('active');

          mobileCatChips.forEach(c => c.classList.remove('active'));
          const chip = document.querySelector(`.learn-mobile-cat-chip[data-group="${groupId}"]`);
          if (chip) {
            chip.classList.add('active');
            chip.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
          }
        });
      },
      { rootMargin: '-20% 0px -60% 0px' }
    );

    document.querySelectorAll('.learn-category-group').forEach(section => {
      if (section.id) groupObserver.observe(section);
    });

    sideNavLinks.forEach(link => {
      link.addEventListener('click', (e) => {
        const targetId = link.getAttribute('href')?.replace('#', '');
        if (targetId) {
          e.preventDefault();
          const target = document.getElementById(targetId);
          if (target) {
            const offset = 120; // Account for sticky nav + tab bar
            const top = target.getBoundingClientRect().top + window.scrollY - offset;
            window.scrollTo({ top, behavior: 'smooth' });
          }
        }
      });
    });

    mobileCatChips.forEach(chip => {
      chip.addEventListener('click', (e) => {
        e.preventDefault();
        const groupId = chip.dataset.group;
        const target = document.getElementById(`group-${groupId}`);
        if (target) {
          mobileCatChips.forEach(c => c.classList.remove('active'));
          chip.classList.add('active');
          const offset = 140; // Account for sticky nav + tabs + mobile strip
          const top = target.getBoundingClientRect().top + window.scrollY - offset;
          window.scrollTo({ top, behavior: 'smooth' });
        }
      });
    });
  }


  // Return unmount cleanup function
  return () => {
    isDisposed = true;
    if (learnGlassTimer) clearTimeout(learnGlassTimer);
    if (typeof window !== 'undefined' && typeof window._rpLearnCleanupListeners === 'function') {
      try { window._rpLearnCleanupListeners(); } catch {}
      window._rpLearnCleanupListeners = null;
    }
    if (typeof document !== 'undefined') {
      document.body.classList.remove('is-learn-page');
    }
    try { destroyLearnHubLiquidGlassV4(); } catch {}
    if (handleSlashKey) window.removeEventListener('keydown', handleSlashKey);
    if (browseSearchTimer) clearTimeout(browseSearchTimer);
  };
}

