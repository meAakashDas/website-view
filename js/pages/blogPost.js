// ==============================================
// risePaisa | Blog Article Experience (Liquid Glass v4.0)
// Editorial Reading Room powered by bilalgursen/liquid-glass v4.0
// ==============================================
import { getArticles, getArticleBySlug } from '../data/articles.js';
import { setPageMeta } from '../core/components.js';
import { ROUTES } from '../core/routes.js';
import {
  destroyBlogPostLiquidGlassV4,
  initBlogPostLiquidGlassV4
} from '../glass/blog-liquid-glass-v4.js';

const ICONS = {
  calculator: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="16" height="20" x="4" y="2" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><path d="M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01"/></svg>`,
  shield: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>`,
  externalLink: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>`,
  check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>`,
  clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
  link: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`,
  arrowLeft: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>`,
  arrowRight: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>`,
  arrowUpRight: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>`,
  chevronDown: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>`,
  list: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="4" cy="6" r="1" fill="currentColor"/><circle cx="4" cy="12" r="1" fill="currentColor"/><circle cx="4" cy="18" r="1" fill="currentColor"/></svg>`,
  x: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
  facebook: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>`,
  twitter: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>`,
  whatsapp: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>`,
  info: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`,
};

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function parseReadMinutes(readTime = '') {
  const m = String(readTime).match(/(\d+)/);
  return m ? parseInt(m[1], 10) : 6;
}

function getDateValue(dateStr = '') {
  const t = Date.parse(dateStr);
  return Number.isFinite(t) ? t : 0;
}

function extractSectionsAndStampIds(html = '') {
  const toc = [];
  let idx = 0;
  const enhanced = String(html).replace(/<h2([^>]*)>([\s\S]*?)<\/h2>/gi, (match, attrs, inner) => {
    idx++;
    const idMatch = attrs.match(/\bid\s*=\s*["']([^"']+)["']/i);
    const id = idMatch ? idMatch[1] : `section-${idx}`;
    const label = inner.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
    toc.push({ id, label });
    if (idMatch) return match;
    return `<h2 id="${id}"${attrs}>${inner}</h2>`;
  });
  // Wrap any table inside a horizontal scroll wrapper for safe mobile reading
  const safeHtml = enhanced.replace(/<table([\s\S]*?)<\/table>/gi, '<div class="rp-post-table-wrap"><table$1</table></div>');
  return { toc, html: safeHtml };
}

function renderRelatedCard(article) {
  const url = ROUTES.BLOG_POST(article.slug);
  const thumb = article.thumbnail || 'assets/images/risepaisa.jpg';
  const alt = escapeHtml(article.imageAlt || article.title);
  const title = escapeHtml(article.title);
  const excerpt = escapeHtml(article.excerpt);

  return `
    <article class="card article-card rp-blog-card" id="article-card-${article.id}">
      <div class="rp-blog-card-media-wrap">
        <a href="${url}" class="rp-blog-card-media" tabindex="-1" aria-hidden="true">
          <img src="${thumb}" alt="${alt}" class="article-card-thumb" width="960" height="640" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='assets/images/risepaisa.jpg';">
        </a>
      </div>
      <div class="rp-blog-card-body">
        <h3 class="rp-blog-card-title">
          <a href="${url}">${title}</a>
        </h3>
        <p class="rp-blog-card-excerpt">${excerpt}</p>
      </div>
    </article>
  `;
}

export function renderBlogPostPage(slug) {
  const article = getArticleBySlug(slug);
  if (!article) {
    setPageMeta('Article Not Found', '', ROUTES.BLOG);
    return `
      <div class="rp-blog-page rp-post-page" id="post-page-root">
        <div class="container rp-post-container">
          <div class="rp-blog-empty">
            <h1>Article Not Found</h1>
            <p>Sorry, we could not find that article. Browse our latest financial guides for Nepal.</p>
            <a href="${ROUTES.BLOG}" class="rp-blog-glass-btn rp-blog-glass-btn--primary">Browse Articles</a>
          </div>
        </div>
      </div>
    `;
  }

  setPageMeta(article.title, article.excerpt, ROUTES.BLOG_POST(article.slug));

  const allArticles = getArticles().slice().sort((a, b) => getDateValue(b.date) - getDateValue(a.date));
  const currentIdx = allArticles.findIndex(a => a.id === article.id);
  const prevArticle = currentIdx > 0 ? allArticles[currentIdx - 1] : null;
  const nextArticle = currentIdx >= 0 && currentIdx < allArticles.length - 1 ? allArticles[currentIdx + 1] : null;

  // Related articles: same category first, backfill from newest if < 3
  const sameCat = allArticles.filter(a => a.category === article.category && a.id !== article.id);
  const others = allArticles.filter(a => a.category !== article.category && a.id !== article.id);
  const related = sameCat.concat(others).slice(0, 3);

  const { toc, html: enhancedContent } = extractSectionsAndStampIds(article.content);
  const totalMin = parseReadMinutes(article.readTime);

  return `
    <div class="rp-blog-page rp-post-page" id="post-page-root" data-article-slug="${escapeHtml(article.slug)}" data-read-minutes="${totalMin}">
      <!-- Fixed top reading progress hairline (compositor scaleX) -->
      <div class="rp-post-progress-track" aria-hidden="true">
        <div class="rp-post-progress-bar" id="rp-post-progress-bar"></div>
      </div>

      <!-- 1. Editorial Hero -->
      <header class="rp-post-hero" id="post-hero">
        <div class="container rp-post-container">
          <h1 class="rp-post-title">${escapeHtml(article.title)}</h1>
          <p class="rp-post-excerpt">${escapeHtml(article.excerpt)}</p>

          <div class="rp-post-byline">
            <a href="${ROUTES.AAKASH_DAS}" class="rp-post-author-inline">
              <img src="assets/images/aakash-das-founder-risepaisa.jpg" alt="Aakash Das" width="38" height="38" loading="eager" decoding="async">
              <span class="rp-post-author-text">
                <strong>${escapeHtml(article.author)}</strong>
                <span>Founder of RisePaisa</span>
              </span>
            </a>
          </div>

          <!-- Full-bleed crisp hero photograph (zero ugly white box padding!) -->
          ${article.thumbnail ? `
            <figure class="rp-post-hero-media" id="post-featured">
              <img
                src="${article.thumbnail}"
                alt="${escapeHtml(article.imageAlt || article.title)}"
                width="1280"
                height="720"
                fetchpriority="high"
                decoding="async"
                onerror="this.onerror=null;this.src='assets/images/risepaisa.jpg';"
              >
              ${article.lastUpdated ? `
                <div class="rp-post-hero-badge" role="note" aria-label="Verified guide">
                  <span class="rp-blog-badge-track" aria-hidden="true">
                    <span>Verified</span><span class="rp-blog-badge-dot">•</span>
                    <span>Verified</span><span class="rp-blog-badge-dot">•</span>
                    <span>Verified</span><span class="rp-blog-badge-dot">•</span>
                  </span>
                  <span class="rp-blog-badge-static">Verified</span>
                </div>
              ` : ''}
            </figure>
          ` : ''}
        </div>
      </header>

      <!-- 2. Two-Column Editorial Reading Shell -->
      <section class="rp-post-layout-section">
        <div class="container rp-post-container">
          <div class="rp-post-grid">

            <!-- Left Sticky Liquid Glass Sidebar (Desktop >= 1080px) -->
            <aside class="rp-post-sidebar" aria-label="Article navigation">
              <div class="rp-post-rail-card">
                ${toc.length > 0 ? `
                  <div class="rp-post-toc-wrap">
                    <span class="rp-post-toc-heading">On this page</span>
                    <nav class="rp-post-toc" id="post-toc-desktop" aria-label="Table of contents">
                      <span class="rp-post-toc-lens" id="post-toc-lens" aria-hidden="true"></span>
                      ${toc.map((sec, i) => `
                        <a href="#${escapeHtml(sec.id)}" class="rp-post-toc-link ${i === 0 ? 'active' : ''}" data-toc-id="${escapeHtml(sec.id)}">
                          ${escapeHtml(sec.label)}
                        </a>
                      `).join('')}
                    </nav>
                  </div>
                ` : ''}

                <div class="rp-post-rail-footer">
                  <a href="${ROUTES.BLOG}" class="rp-post-rail-link">
                    ${ICONS.arrowLeft}
                    <span>All articles</span>
                  </a>
                </div>
              </div>
            </aside>

            <!-- Main Reading Column -->
            <div class="rp-post-main">
              <article class="rp-post-sheet blog-post-body" id="post-body">
                ${enhancedContent}
              </article>

              <!-- Interactive Calculator Callout (Real WebGL2 frosted GlassCard) -->
              ${article.relatedCalculator ? `
                <div class="rp-post-callout-card" id="post-calc-callout">
                  <div class="rp-post-callout-icon" aria-hidden="true">${ICONS.calculator}</div>
                  <div class="rp-post-callout-copy">
                    <span class="rp-post-callout-label">Try the calculator</span>
                    <h3>${escapeHtml(article.relatedCalculator.title)}</h3>
                    <p>${escapeHtml(article.relatedCalculator.ctaText)}</p>
                  </div>
                  <a href="${escapeHtml(article.relatedCalculator.url)}" class="rp-blog-glass-btn rp-blog-glass-btn--primary rp-post-callout-cta">
                    <span>Open tool</span>
                    ${ICONS.arrowRight}
                  </a>
                </div>
              ` : ''}

              <!-- Expandable Sources & Regulatory References (GlassAccordion, open by default for E-E-A-T) -->
              ${article.sources && article.sources.length > 0 ? `
                <section class="rp-post-sources-card" aria-label="Sources and references">
                  <button
                    type="button"
                    class="rp-post-acc-trigger"
                    id="post-sources-trigger"
                    aria-expanded="true"
                    aria-controls="post-sources-panel"
                  >
                    <span class="rp-blog-accordion-title">
                      ${ICONS.shield}
                      <span>Sources &amp; primary regulatory references (${article.sources.length})</span>
                    </span>
                    <span class="rp-blog-accordion-caret" aria-hidden="true">${ICONS.chevronDown}</span>
                  </button>
                  <div class="rp-post-acc-panel" id="post-sources-panel">
                    <ul class="rp-post-sources-list">
                      ${article.sources.map(s => {
                        let host = s.url;
                        try { host = new URL(s.url).hostname; } catch {}
                        return `
                          <li>
                            <div>
                              <strong>${escapeHtml(s.title)}</strong>
                              <span class="rp-post-source-inst">${escapeHtml(s.institution)}</span>
                            </div>
                            <a href="${escapeHtml(s.url)}" target="_blank" rel="noopener nofollow" class="rp-post-source-link">
                              <span>${escapeHtml(host)}</span>
                              ${ICONS.externalLink}
                            </a>
                          </li>
                        `;
                      }).join('')}
                    </ul>
                  </div>
                </section>
              ` : ''}

              <!-- Previous / Next Article Navigation -->
              ${(prevArticle || nextArticle) ? `
                <nav class="rp-post-prevnext" aria-label="Adjacent articles">
                  ${prevArticle ? `
                    <a href="${ROUTES.BLOG_POST(prevArticle.slug)}" class="rp-post-nav-card rp-post-nav-card--prev">
                      <span class="rp-post-nav-dir">${ICONS.arrowLeft} Newer article</span>
                      <strong>${escapeHtml(prevArticle.title)}</strong>
                    </a>
                  ` : '<span></span>'}
                  ${nextArticle ? `
                    <a href="${ROUTES.BLOG_POST(nextArticle.slug)}" class="rp-post-nav-card rp-post-nav-card--next">
                      <span class="rp-post-nav-dir">Older article ${ICONS.arrowRight}</span>
                      <strong>${escapeHtml(nextArticle.title)}</strong>
                    </a>
                  ` : '<span></span>'}
                </nav>
              ` : ''}
            </div>
          </div>
        </div>
      </section>

      <!-- 3. Related Articles -->
      ${related.length > 0 ? `
        <section class="rp-post-related" id="related-articles" aria-label="Related articles">
          <div class="container rp-post-container">
            <div class="rp-post-related-head">
              <div>
                <span class="rp-blog-eyebrow">Continue reading</span>
                <h2>Related Articles</h2>
              </div>
              <a href="${ROUTES.BLOG}" class="rp-blog-inline-link">
                Browse all guides ${ICONS.arrowRight}
              </a>
            </div>
            <div class="rp-blog-grid is-grid">
              ${related.map(a => renderRelatedCard(a)).join('')}
            </div>
          </div>
        </section>
      ` : ''}

      <!-- 4. Mobile Floating Liquid Glass Reading Dock (<= 1079px) -->
      <div class="rp-post-mobile-dock" id="post-mobile-dock" role="toolbar" aria-label="Mobile reading actions">
        <button type="button" class="rp-post-dock-btn" id="post-toc-drawer-open" aria-haspopup="dialog" aria-expanded="false" aria-controls="post-toc-dialog">
          ${ICONS.list}
          <span>Contents</span>
          <span class="rp-post-dock-pct" id="post-dock-pct">0%</span>
        </button>
        <span class="rp-post-toolsep" aria-hidden="true"></span>
        <button type="button" class="rp-post-dock-btn" id="post-dock-copy-btn" aria-label="Copy link">
          ${ICONS.link}
          <span>Copy</span>
        </button>
      </div>

      <!-- Mobile Table of Contents GlassDialog Sheet -->
      <div class="rp-post-dialog-backdrop" id="post-toc-backdrop" hidden></div>
      <div class="rp-post-dialog" id="post-toc-dialog" role="dialog" aria-modal="true" aria-labelledby="post-toc-dialog-title" hidden>
        <div class="rp-post-dialog-head">
          <div>
            <h3 id="post-toc-dialog-title">On this page</h3>
            <span class="rp-post-dialog-sub" id="post-dialog-time">${totalMin} min read</span>
          </div>
          <button type="button" class="rp-post-dialog-close" id="post-toc-drawer-close" aria-label="Close table of contents">
            ${ICONS.x}
          </button>
        </div>
        <nav class="rp-post-dialog-list" aria-label="Article sections">
          ${toc.map((sec, i) => `
            <a href="#${escapeHtml(sec.id)}" class="rp-post-dialog-link ${i === 0 ? 'active' : ''}" data-toc-id="${escapeHtml(sec.id)}">
              <span class="rp-post-dialog-idx">${i + 1}</span>
              <span>${escapeHtml(sec.label)}</span>
            </a>
          `).join('')}
        </nav>
      </div>
    </div>
  `;
}

export function initBlogPostPage() {
  const root = document.getElementById('post-page-root');
  if (!root) return undefined;

  const totalMin = parseInt(root.getAttribute('data-read-minutes') || '6', 10) || 6;
  const bodyEl = document.getElementById('post-body');
  const progressBar = document.getElementById('rp-post-progress-bar');
  const miniFill = document.getElementById('post-mini-fill');
  const dockPctEl = document.getElementById('post-dock-pct');
  const dialogTimeEl = document.getElementById('post-dialog-time');
  const tocDesktop = document.getElementById('post-toc-desktop');
  const tocLens = document.getElementById('post-toc-lens');
  const tocLinks = Array.from(document.querySelectorAll('.rp-post-toc-link'));
  const dialogLinks = Array.from(document.querySelectorAll('.rp-post-dialog-link'));
  const sourcesTrigger = document.getElementById('post-sources-trigger');
  const sourcesPanel = document.getElementById('post-sources-panel');
  const dockCopyBtn = document.getElementById('post-dock-copy-btn');
  const tocOpenBtn = document.getElementById('post-toc-drawer-open');
  const tocCloseBtn = document.getElementById('post-toc-drawer-close');
  const tocDialog = document.getElementById('post-toc-dialog');
  const tocBackdrop = document.getElementById('post-toc-backdrop');

  // Copy Link helper for mobile dock
  let actionTimer = 0;
  let actionBusy = false;
  const copyCurrentUrl = async () => {
    const url = window.location.href;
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
  };
  const onCopyAction = async () => {
    if (actionBusy) return;
    actionBusy = true;
    clearTimeout(actionTimer);
    try {
      await copyCurrentUrl();
      dockCopyBtn?.classList.add('is-copied');
    } catch {
      // Ignore clipboard failures
    }
    actionTimer = setTimeout(() => {
      actionBusy = false;
      dockCopyBtn?.classList.remove('is-copied');
    }, 2400);
  };
  dockCopyBtn?.addEventListener('click', onCopyAction);

  // Sources GlassAccordion
  const onSourcesToggle = () => {
    if (!sourcesTrigger || !sourcesPanel) return;
    const expanded = sourcesTrigger.getAttribute('aria-expanded') === 'true';
    sourcesTrigger.setAttribute('aria-expanded', expanded ? 'false' : 'true');
    sourcesPanel.hidden = expanded;
  };
  sourcesTrigger?.addEventListener('click', onSourcesToggle);

  // Vertical GlassTabs TOC Lens + Active Heading Tracker + Scroll Progress
  const headings = tocLinks
    .map(link => document.getElementById(link.dataset.tocId || ''))
    .filter(Boolean);

  const moveTocLens = (activeLink) => {
    if (!tocLens || !tocDesktop || !activeLink) return;
    const top = activeLink.offsetTop;
    const h = activeLink.offsetHeight;
    tocLens.style.transform = `translate3d(0, ${top.toFixed(1)}px, 0)`;
    tocLens.style.height = `${h.toFixed(1)}px`;
    tocLens.style.opacity = '1';
  };

  let lastActiveId = headings[0]?.id || '';
  const setActiveToc = (id) => {
    if (!id || id === lastActiveId) return;
    lastActiveId = id;
    let activeDesktopLink = null;
    tocLinks.forEach((a) => {
      const act = a.dataset.tocId === id;
      a.classList.toggle('active', act);
      if (act) activeDesktopLink = a;
    });
    dialogLinks.forEach((a) => {
      a.classList.toggle('active', a.dataset.tocId === id);
    });
    if (activeDesktopLink) moveTocLens(activeDesktopLink);
  };

  if (tocLinks[0]) {
    requestAnimationFrame(() => moveTocLens(tocLinks[0]));
  }

  let scrollRaf = 0;
  let lastPct = -1;
  const updateProgress = () => {
    scrollRaf = 0;
    if (!bodyEl) return;
    const rect = bodyEl.getBoundingClientRect();
    const viewH = window.innerHeight || 800;
    const totalScrollable = Math.max(1, rect.height - viewH * 0.45);
    const passed = Math.max(0, Math.min(totalScrollable, viewH * 0.35 - rect.top));
    const ratio = Math.max(0, Math.min(1, passed / totalScrollable));
    const pct = Math.round(ratio * 100);

    if (progressBar) progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    if (miniFill) miniFill.style.transform = `scaleX(${ratio.toFixed(4)})`;
    if (pct !== lastPct) {
      lastPct = pct;
      if (dockPctEl) dockPctEl.textContent = `${pct}%`;
      const minsLeft = Math.max(0, Math.ceil(totalMin * (1 - ratio)));
      const label = minsLeft === 0 ? 'Finished reading' : `${minsLeft} min left`;
      if (dialogTimeEl) dialogTimeEl.textContent = label;
    }

    // Active section heading tracking
    if (headings.length) {
      const triggerY = viewH * 0.28;
      let current = headings[0].id;
      for (const h of headings) {
        if (h.getBoundingClientRect().top <= triggerY) current = h.id;
        else break;
      }
      setActiveToc(current);
    }
  };

  const onScroll = () => {
    if (!scrollRaf) scrollRaf = requestAnimationFrame(updateProgress);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  updateProgress();

  // Smooth TOC jump clicks (handles base href="/" cleanly!)
  const scrollToHeading = (e, id) => {
    const target = id ? document.getElementById(id) : null;
    if (!target) return;
    e.preventDefault();
    const navOffset = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-height')) || 64) + 22;
    const y = target.getBoundingClientRect().top + window.scrollY - navOffset;
    window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
    setActiveToc(id);
  };

  const onTocClick = (e) => {
    const link = e.target.closest('[data-toc-id]');
    if (!link) return;
    scrollToHeading(e, link.dataset.tocId);
  };
  tocDesktop?.addEventListener('click', onTocClick);

  // Mobile TOC GlassDialog Sheet
  let dialogOpen = false;
  const setDialogOpen = (open) => {
    dialogOpen = open;
    if (!tocDialog || !tocBackdrop || !tocOpenBtn) return;
    tocOpenBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.body.classList.toggle('has-toc-open', open);
    if (open) {
      tocBackdrop.hidden = false;
      tocDialog.hidden = false;
      requestAnimationFrame(() => {
        tocBackdrop.classList.add('is-open');
        tocDialog.classList.add('is-open');
      });
    } else {
      tocBackdrop.classList.remove('is-open');
      tocDialog.classList.remove('is-open');
      setTimeout(() => {
        if (!dialogOpen) {
          tocBackdrop.hidden = true;
          tocDialog.hidden = true;
        }
      }, 220);
    }
  };
  const onDialogOpen = () => setDialogOpen(true);
  const onDialogClose = () => setDialogOpen(false);
  const onDialogLink = (e) => {
    const link = e.target.closest('[data-toc-id]');
    if (!link) return;
    setDialogOpen(false);
    scrollToHeading(e, link.dataset.tocId);
  };
  const onEsc = (e) => {
    if (e.key === 'Escape' && dialogOpen) {
      setDialogOpen(false);
      tocOpenBtn?.focus();
    }
  };
  tocOpenBtn?.addEventListener('click', onDialogOpen);
  tocCloseBtn?.addEventListener('click', onDialogClose);
  tocBackdrop?.addEventListener('click', onDialogClose);
  tocDialog?.addEventListener('click', onDialogLink);
  window.addEventListener('keydown', onEsc);

  // Mount WebGL2 Liquid Glass v4.0 strategic showcase views
  let cancelled = false;
  const mountGlass = () => {
    if (cancelled || !document.getElementById('post-page-root')) return;
    initBlogPostLiquidGlassV4();
  };
  mountGlass();

  return () => {
    cancelled = true;
    clearTimeout(actionTimer);
    if (scrollRaf) cancelAnimationFrame(scrollRaf);
    dockCopyBtn?.removeEventListener('click', onCopyAction);
    sourcesTrigger?.removeEventListener('click', onSourcesToggle);
    tocDesktop?.removeEventListener('click', onTocClick);
    tocOpenBtn?.removeEventListener('click', onDialogOpen);
    tocCloseBtn?.removeEventListener('click', onDialogClose);
    tocBackdrop?.removeEventListener('click', onDialogClose);
    tocDialog?.removeEventListener('click', onDialogLink);
    window.removeEventListener('keydown', onEsc);
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onScroll);
    document.body.classList.remove('has-toc-open');
    destroyBlogPostLiquidGlassV4();
  };
}
