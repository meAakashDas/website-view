// ==============================================
// risePaisa | Blog Listing Page (Liquid Glass v4.0)
// Editorial Reading Lounge powered by bilalgursen/liquid-glass v4.0
// ==============================================
import { getArticles } from '../data/articles.js';
import { setPageMeta } from '../core/components.js';
import { ROUTES } from '../core/routes.js';
import {
  destroyBlogLiquidGlassV4,
  initBlogLiquidGlassV4
} from '../glass/blog-liquid-glass-v4.js';

function getDateValue(dateStr = '') {
  const t = Date.parse(dateStr);
  return Number.isFinite(t) ? t : 0;
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getSortedArticles(list) {
  return list.slice().sort((a, b) => getDateValue(b.date) - getDateValue(a.date));
}

function renderBlogCard(article) {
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

export function renderBlogPage() {
  setPageMeta(
    'Financial Insights & Market Analysis for Nepal | RisePaisa Blog',
    'Free finance articles about NEPSE, personal finance, taxation, and fintech, all written for Nepal.',
    ROUTES.BLOG
  );

  const gridArticles = getSortedArticles(getArticles());

  // Return clean pure #FFFFFF canvas (zero ambient color pools)
  return `
    <div class="rp-blog-page" id="blog-page-root">
      <!-- 1. Editorial Masthead -->
      <header class="rp-blog-masthead" id="blog-header">
        <div class="container rp-blog-container">
          <div class="rp-blog-masthead-inner">
            <div class="rp-blog-masthead-copy">
              <h1 class="rp-blog-title">Blog &amp; Articles</h1>
            </div>
          </div>
        </div>
      </header>

      <!-- 2. Articles Grid -->
      <section class="rp-blog-listing" id="blog-listing" aria-label="Browse articles">
        <div class="container rp-blog-container">
          <div class="rp-blog-grid is-grid" id="blog-grid">
            ${gridArticles.map(a => renderBlogCard(a)).join('')}
          </div>
        </div>
      </section>
    </div>
  `;
}

export function initBlogPage() {
  const root = document.getElementById('blog-page-root');
  if (!root) return undefined;

  // Mount WebGL2 Liquid Glass v4.0 strategic showcase views after fonts settle
  let initCancelled = false;
  const mountGlass = () => {
    if (initCancelled || !document.getElementById('blog-page-root')) return;
    initBlogLiquidGlassV4();
  };
  mountGlass();

  // Return cleanup for SPA navigation
  return () => {
    initCancelled = true;
    destroyBlogLiquidGlassV4();
  };
}
