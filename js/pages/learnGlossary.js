// ==============================================
// risePaisa - Comprehensive Finance Glossary Hub (/learn/glossary)
// Searchable Financial Dictionary Tailored for Nepal
// ==============================================

import {
  getLearnLanguage,
  setLearnLanguage,
  GLOSSARY_DICTIONARY,
  searchGlossaryTerms
} from '../data/learn.js';

const ICONS = {
  search: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
  arrowRight: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>`,
  x: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`
};

export function renderLearnGlossaryHubPage() {
  const lang = getLearnLanguage();
  const isEn = lang === 'en';

  return `
    <div class="learn-page-wrapper glossary-hub-page">
      <!-- 1. Glossary Hero Section -->
      <header class="glossary-hero-section">
        <div class="container">
          <!-- Top Language Switcher -->
          <div class="glossary-top-bar" style="justify-content:flex-end;">
            <div class="glossary-lang-toggle">
              <button type="button" class="lang-pill-btn ${isEn ? 'active' : ''}" data-set-lang="en" aria-label="English">English</button>
              <button type="button" class="lang-pill-btn ${!isEn ? 'active' : ''}" data-set-lang="np" aria-label="Nepali">नेपाली</button>
            </div>
          </div>

          <div class="glossary-hero-content">
            <h1 class="glossary-hero-title">${isEn ? 'Finance Glossary' : 'वित्तीय शब्दावली'}</h1>
            <p class="glossary-hero-subtitle">
              ${isEn 
                ? 'Understand financial terms in simple language with explanations designed specifically for Nepal.' 
                : 'नेपालको सन्दर्भमा तयार पारिएका सरल, भरपर्दो र व्यावहारिक व्याख्याहरूमार्फत वित्तीय अवधारणाहरू बुझ्नुहोस्।'}
            </p>
          </div>

          <!-- Prominent Search Box -->
          <div class="glossary-search-container">
            <div class="glossary-search-input-wrap">
              <span class="search-icon">${ICONS.search}</span>
              <input 
                type="text" 
                id="glossary-search-input" 
                class="glossary-search-input" 
                placeholder="${isEn ? 'Search financial terms... (e.g. SIP, FD, Inflation, Tax)' : 'वित्तीय शब्द खोज्नुहोस्... (जस्तै: SIP, FD, मुद्रास्फीति, PAN)'}"
                aria-label="Search financial terms"
                autocomplete="off"
              />
              <button type="button" class="search-clear-btn" id="glossary-search-clear" style="display:none;" aria-label="Clear search">
                ${ICONS.x}
              </button>
            </div>
          </div>
        </div>
      </header>

      <main class="container glossary-main-content">
        <!-- Dynamic Results Counter Bar (Visible when filtering) -->
        <div class="glossary-results-status" id="glossary-results-status" style="display:none;">
          <span id="glossary-results-count-text">Showing terms</span>
          <button type="button" id="glossary-reset-filters-btn" class="reset-filter-link">${isEn ? 'Reset Filters' : 'फिल्टर हटाउनुहोस्'}</button>
        </div>

        <!-- Complete Glossary Directory -->
        <section class="glossary-directory-section" id="glossary-directory-section">
          <div class="glossary-directory-stream" id="glossary-directory-stream">
            ${renderAlphabeticalDirectory(GLOSSARY_DICTIONARY, lang)}
          </div>
        </section>
      </main>
    </div>
  `;
}

// ── Directory Stream Rendering Helper ────────────────────────
function renderAlphabeticalDirectory(termsList, lang) {
  const isEn = lang === 'en';
  if (!termsList || termsList.length === 0) {
    return `
      <div class="glossary-empty-state">
        <div class="empty-state-icon">${ICONS.search}</div>
        <h3 class="empty-state-title">${isEn ? 'No financial terms found' : 'कुनै शब्द फेला परेन'}</h3>
        <p class="empty-state-desc">${isEn ? 'Try searching for an abbreviation like "FD", "SIP", or "PAN", or clear your filter.' : 'कृपया अन्य कुनै शब्द वा "FD", "SIP", "PAN" जस्ता संक्षिप्त नामहरू खोज्नुहोस्।'}</p>
      </div>
    `;
  }

  const sortedTerms = [...termsList].sort((a, b) => a.term.localeCompare(b.term));

  return `
    <div class="letter-group-cards">
      ${sortedTerms.map(term => {
        const defText = term.oneLineDef[lang] || term.oneLineDef.en;
        return `
          <article class="glossary-entry-card" data-slug="${term.slug}">
            <div class="entry-card-header">
              <div class="entry-title-wrap">
                <h3 class="entry-title">
                  <a href="/learn/glossary/${term.slug}">${term.term}</a>
                </h3>
                <span class="entry-title-np">${term.termNp}</span>
              </div>
              <div class="entry-badges-wrap">
                <span class="entry-cat-badge">${term.categoryName[lang] || term.categoryName.en}</span>
                <span class="entry-diff-badge">${term.difficulty}</span>
              </div>
            </div>
            <p class="entry-one-line-def">${defText}</p>
            <div class="entry-card-footer">
              <div class="entry-nepal-preview">
                <span class="nepal-flag-icon">🇳🇵</span>
                <span class="nepal-tagline">${term.nepalContext?.headline ? (term.nepalContext.headline[lang] || term.nepalContext.headline.en) : (term.nepalContext?.[lang] || term.nepalContext?.en || (isEn ? 'Nepal Financial Context' : 'नेपालको वित्तीय सन्दर्भ'))}</span>
              </div>
              <a href="/learn/glossary/${term.slug}" class="entry-read-link">
                <span>${isEn ? 'Read Explanation' : 'विस्तृत हेर्नुहोस्'}</span>
                ${ICONS.arrowRight}
              </a>
            </div>
          </article>
        `;
      }).join('')}
    </div>
  `;
}

// ── Interactive Controller for Glossary Hub ──────────────────
export function initLearnGlossaryHubPage() {
  const lang = getLearnLanguage();
  const isEn = lang === 'en';

  let currentQuery = '';

  const searchInput = document.getElementById('glossary-search-input');
  const searchClearBtn = document.getElementById('glossary-search-clear');
  const directoryStream = document.getElementById('glossary-directory-stream');
  const resultsStatus = document.getElementById('glossary-results-status');
  const resultsCountText = document.getElementById('glossary-results-count-text');
  const resetFiltersBtn = document.getElementById('glossary-reset-filters-btn');

  function updateView() {
    const results = searchGlossaryTerms(currentQuery, 'all', 'ALL');
    const isFiltering = currentQuery.trim().length > 0;

    // Results status message
    if (resultsStatus && resultsCountText) {
      if (isFiltering) {
        resultsStatus.style.display = 'flex';
        const label = isEn 
          ? `Found ${results.length} financial definition${results.length === 1 ? '' : 's'}`
          : `कुल ${results.length} वटा वित्तीय परिभाषा भेटियो`;
        resultsCountText.textContent = label;
      } else {
        resultsStatus.style.display = 'none';
      }
    }

    // Update directory stream
    if (directoryStream) {
      directoryStream.innerHTML = renderAlphabeticalDirectory(results, lang);
    }
  }

  // 1. Search Input Handler
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      currentQuery = searchInput.value;
      if (searchClearBtn) {
        searchClearBtn.style.display = currentQuery.length > 0 ? 'flex' : 'none';
      }
      updateView();
    });
  }

  // 2. Search Clear Button
  if (searchClearBtn) {
    searchClearBtn.addEventListener('click', () => {
      searchInput.value = '';
      currentQuery = '';
      searchClearBtn.style.display = 'none';
      searchInput.focus();
      updateView();
    });
  }

  // 3. Reset Filters Button
  if (resetFiltersBtn) {
    resetFiltersBtn.addEventListener('click', () => {
      if (searchInput) searchInput.value = '';
      currentQuery = '';
      if (searchClearBtn) searchClearBtn.style.display = 'none';
      updateView();
    });
  }

  // 4. Bilingual Toggle Buttons
  document.querySelectorAll('[data-set-lang]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const targetLang = btn.getAttribute('data-set-lang');
      if (targetLang && targetLang !== lang) {
        setLearnLanguage(targetLang);
        window.location.reload();
      }
    });
  });
}
