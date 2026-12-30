// ==============================================
// RisePaisa | About Page (Liquid Glass v4.0 — bilalgursen/liquid-glass)
// Exact optical language, GlassCounter reels, GlassTabs lens, GlassTabBar,
// GlassButton, GlassButtonGroup, GlassActionButton droplet, and GlassAccordion.
// ==============================================
import { ICONS, setPageMeta, getWhatsApp } from '../core/components.js';
import { ROUTES } from '../core/routes.js';

const ICON_SPARK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v18"/><path d="M3 12h18"/><path d="m18.36 5.64-12.72 12.72"/><path d="m5.64 5.64 12.72 12.72"/></svg>`;
const ICON_CALC = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="16" height="20" x="4" y="2" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><path d="M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01"/></svg>`;

export function renderAboutPage() {
  setPageMeta(
    'About RisePaisa: Financial Education for Nepal',
    'RisePaisa is an independent financial education platform founded by Aakash Das, providing structured masterclasses, free calculators, and practical guides for Nepal.',
    ROUTES.ABOUT
  );

  const waNumber = getWhatsApp();
  const waFounderUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent('Hi Aakash, I would like to connect and learn more about RisePaisa.')}`;

  return `
    <div class="about-v4-page">
      <!-- 1. Our Story (Editorial Asymmetric Split) -->
      <section class="about-v4-section" id="about-story">
        <div class="container">
          <div class="about-v4-story-grid">
            <aside class="about-v4-story-aside about-v4-reveal">
              <h1 class="about-v4-heading">Why We Founded RisePaisa</h1>
              <blockquote class="about-v4-quote about-v4-glass-card">
                <p>
                  &ldquo;Financial education in Nepal should not be fragmented across social media rumors, speculative trading tips, or dense statutory gazettes.&rdquo;
                </p>
                <footer>
                  <span class="about-v4-quote-name">Aakash Das</span>
                  <span class="about-v4-quote-role">Founder, RisePaisa · Kathmandu</span>
                </footer>
              </blockquote>
            </aside>

            <div class="about-v4-narrative about-v4-glass-card about-v4-reveal">
              <p class="about-v4-narrative-lead">
                RisePaisa is a Nepal-focused financial education platform founded by Aakash Das in Kathmandu.
              </p>
              <p>
                The platform was created to address a clear, everyday challenge: individuals across Nepal and in the diaspora want to build savings, understand the share market, and plan for their financial future, but often encounter fragmented explanations, speculative social media tips, and dense legal text.
              </p>
              <p>
                RisePaisa brings structure and clarity to personal finance in Nepal. We explain how money works under Nepalese regulations, covering personal budgeting, NEPSE stock investing, progressive income tax slabs, and banking products. Our goal is to translate financial concepts into practical, step-by-step systems.
              </p>
              <p>
                We believe financial literacy is not an elite luxury or a get-rich-quick formula. It is an essential life skill that equips every Nepali earner to make confident, sovereign, and well-researched financial choices.
              </p>
            </div>
          </div>
        </div>
      </section>

      <!-- 3. Interactive Mission, Philosophy & Core Standards (Exact GlassTabs / GlassLens v4.0) -->
      <section class="about-v4-section" id="about-mission">
        <div class="container">
          <div class="about-v4-section-head about-v4-reveal">
            <div class="about-v4-tabs-wrap">
              <div class="about-v4-tabs" id="about-mission-tabs" role="tablist" aria-label="About RisePaisa principles">
                <span class="about-v4-tabs-lens" id="about-mission-lens" aria-hidden="true"></span>
                <button type="button" class="about-v4-tab-btn is-active" role="tab" id="tab-mission" aria-selected="true" aria-controls="panel-mission" tabindex="0" data-tab="mission">
                  ${ICONS.target}
                  <span>Mission</span>
                </button>
                <button type="button" class="about-v4-tab-btn" role="tab" id="tab-philosophy" aria-selected="false" aria-controls="panel-philosophy" tabindex="-1" data-tab="philosophy">
                  ${ICONS.eye}
                  <span>Philosophy</span>
                </button>
                <button type="button" class="about-v4-tab-btn" role="tab" id="tab-standards" aria-selected="false" aria-controls="panel-standards" tabindex="-1" data-tab="standards">
                  ${ICONS.shield}
                  <span>Core Standards</span>
                </button>
              </div>
            </div>
          </div>

          <!-- Panel 1: Mission -->
          <div class="about-v4-tabpanel is-active" id="panel-mission" role="tabpanel" aria-labelledby="tab-mission" data-tab-panel="mission">
            <div class="about-v4-split-cards">
              <article class="about-v4-pillar about-v4-glass-card">
                <div class="about-v4-card-top">
                  <div class="about-v4-icon-tile">${ICONS.target}</div>
                </div>
                <h3 class="about-v4-card-title">Democratize Practical Financial Knowledge</h3>
                <p class="about-v4-card-text">
                  To make financial knowledge in Nepal clear, practical, and accessible so every Nepali earner can make informed, independent money decisions.
                </p>
              </article>
              <article class="about-v4-pillar about-v4-glass-card">
                <ul class="about-v4-checklist">
                  <li>
                    <span class="about-v4-check">${ICONS.check}</span>
                    <div><strong>Plain-Language Statutory Clarity:</strong> Explain complex statutory rules in straightforward, accessible language.</div>
                  </li>
                  <li>
                    <span class="about-v4-check">${ICONS.check}</span>
                    <div><strong>100% Nepal-Centric Architecture:</strong> Focus completely on Nepal&rsquo;s regulatory and financial framework.</div>
                  </li>
                  <li>
                    <span class="about-v4-check">${ICONS.check}</span>
                    <div><strong>Objective Analytical Tools:</strong> Equip learners with objective mathematical tools rather than speculative tips.</div>
                  </li>
                </ul>
              </article>
            </div>
          </div>

          <!-- Panel 2: Philosophy -->
          <div class="about-v4-tabpanel" id="panel-philosophy" role="tabpanel" aria-labelledby="tab-philosophy" data-tab-panel="philosophy" hidden>
            <div class="about-v4-split-cards">
              <article class="about-v4-pillar about-v4-glass-card">
                <div class="about-v4-card-top">
                  <div class="about-v4-icon-tile">${ICONS.eye}</div>
                </div>
                <h3 class="about-v4-card-title">Research-Backed, Independent Rigor</h3>
                <p class="about-v4-card-text">
                  To establish dependable, high-quality financial education where financial literacy is treated as an essential practical life skill.
                </p>
              </article>
              <article class="about-v4-pillar about-v4-glass-card">
                <ul class="about-v4-checklist">
                  <li>
                    <span class="about-v4-check">${ICONS.check}</span>
                    <div><strong>Primary Statutory Sources:</strong> Base all research on primary statutory sources (NRB, SEBON, IRD, CDSC).</div>
                  </li>
                  <li>
                    <span class="about-v4-check">${ICONS.check}</span>
                    <div><strong>Public Mathematical Engines:</strong> Provide 12 verified mathematical calculators free for public use.</div>
                  </li>
                  <li>
                    <span class="about-v4-check">${ICONS.check}</span>
                    <div><strong>Long-Term Financial Discipline:</strong> Foster steady financial discipline rather than get-rich-quick speculation.</div>
                  </li>
                </ul>
              </article>
            </div>
          </div>

          <!-- Panel 3: Core Standards (4 Bento Tiles) -->
          <div class="about-v4-tabpanel" id="panel-standards" role="tabpanel" aria-labelledby="tab-standards" data-tab-panel="standards" hidden>
            <div class="about-v4-values-bento">
              <article class="about-v4-value about-v4-glass-card">
                <div class="about-v4-icon-tile">${ICONS.book}</div>
                <h3 class="about-v4-value-title">Practical Over Theoretical</h3>
                <p class="about-v4-value-text">Every concept uses realistic Nepalese Rupee figures, current fiscal year tax rules, and local market case studies.</p>
              </article>
              <article class="about-v4-value about-v4-glass-card">
                <div class="about-v4-icon-tile">${ICONS.shield}</div>
                <h3 class="about-v4-value-title">Honest &amp; Unbiased</h3>
                <p class="about-v4-value-text">No speculative trading calls, stock tips, or paid affiliate recommendations. Only verified financial principles.</p>
              </article>
              <article class="about-v4-value about-v4-glass-card">
                <div class="about-v4-icon-tile">${ICONS.compass}</div>
                <h3 class="about-v4-value-title">Tailored for Nepal</h3>
                <p class="about-v4-value-text">From NEPSE settlement by-laws and MeroShare to IRD tax brackets and NRB Base Rates, everything is built for Nepal.</p>
              </article>
              <article class="about-v4-value about-v4-glass-card">
                <div class="about-v4-icon-tile">${ICONS.users}</div>
                <h3 class="about-v4-value-title">Transparent Authorship</h3>
                <p class="about-v4-value-text">All guides, masterclasses, and calculation tools disclose their creators, review dates, and primary source documents.</p>
              </article>
            </div>
          </div>
        </div>
      </section>

      <!-- 4. Platform Ecosystem (3-Column Liquid Glass Bento) -->
      <section class="about-v4-section" id="about-offerings">
        <div class="container">
          <div class="about-v4-section-head about-v4-reveal">
            <h2 class="about-v4-heading">How RisePaisa Empowers You</h2>
          </div>

          <div class="about-v4-eco-grid">
            <article class="about-v4-eco-card about-v4-glass-card about-v4-reveal">
              <div class="about-v4-eco-top">
                <span class="about-v4-eco-num">01</span>
                <span class="about-v4-eco-icon">${ICONS.play}</span>
              </div>
              <h3 class="about-v4-eco-title">Structured Masterclasses</h3>
              <p class="about-v4-eco-text">
                In-depth video masterclasses covering share market fundamentals, personal wealth management, and capital market strategies in Nepali.
              </p>
              <a href="${ROUTES.COURSES}" class="about-v4-eco-link">
                <span>Explore Courses</span>
                ${ICONS.arrowRight}
              </a>
            </article>

            <article class="about-v4-eco-card about-v4-glass-card about-v4-eco-card-featured about-v4-reveal">
              <div class="about-v4-eco-top">
                <span class="about-v4-eco-num">02</span>
                <span class="about-v4-eco-icon">${ICON_CALC}</span>
              </div>
              <h3 class="about-v4-eco-title">12 Free Calculators</h3>
              <p class="about-v4-eco-text">
                Verified financial engines for SIP, Nepal Income Tax (FY 2082/83), EMI, NEPSE Share transactions, SWP, and Retirement planning.
              </p>
              <a href="${ROUTES.CALCULATORS}" class="about-v4-eco-link">
                <span>Open Calculators</span>
                ${ICONS.arrowRight}
              </a>
            </article>

            <article class="about-v4-eco-card about-v4-glass-card about-v4-reveal">
              <div class="about-v4-eco-top">
                <span class="about-v4-eco-num">03</span>
                <span class="about-v4-eco-icon">${ICONS.bookOpen}</span>
              </div>
              <h3 class="about-v4-eco-title">Research Guides &amp; Academy</h3>
              <p class="about-v4-eco-text">
                Comprehensive step-by-step guides, statutory explainers, and financial glossary entries covering banking, demat, and investing.
              </p>
              <a href="${ROUTES.LEARN}" class="about-v4-eco-link">
                <span>Visit Learn Academy</span>
                ${ICONS.arrowRight}
              </a>
            </article>
          </div>
        </div>
      </section>

      <!-- 5. Founder Spotlight (GlassButtonGroup + GlassActionButton Gooey Droplet) -->
      <section class="about-v4-section" id="about-founder">
        <div class="container">
          <div class="about-v4-founder-card about-v4-glass-card about-v4-reveal">
            <div class="about-v4-founder-grid">
              <div class="about-v4-founder-media">
                <div class="about-v4-founder-frame">
                  <img
                    src="assets/images/aakash-das-founder-risepaisa.jpg"
                    alt="Aakash Das, founder of RisePaisa"
                    class="about-v4-founder-img"
                    loading="lazy"
                    decoding="async"
                    width="1563"
                    height="1563"
                  >
                </div>
              </div>

              <div class="about-v4-founder-body">
                <div class="about-v4-founder-head">
                  <h2 class="about-v4-founder-name">
                    <a href="${ROUTES.AAKASH_DAS}">Aakash Das</a>
                  </h2>
                  <p class="about-v4-founder-role">
                    Founder of RisePaisa &middot; Finance Educator &middot; Content Creator
                  </p>
                </div>

                <div class="about-v4-founder-bio">
                  <p>
                    Aakash Das is the founder of RisePaisa and a finance educator and content creator focused on making personal finance and capital markets accessible for Nepali learners.
                  </p>
                  <p>
                    He created RisePaisa to replace market speculation with structured, research-backed financial education. Combining foundational financial analysis with modern web software engineering, he authored the platform&rsquo;s learning curriculum and designed its 12 interactive financial engines.
                  </p>
                </div>

                <div class="about-v4-founder-controls">
                  <!-- Official GlassButtonGroup: shared WebGL2 glass body with separators -->
                  <div class="about-v4-btn-group" role="toolbar" aria-label="Founder links and contact">
                    <a href="${ROUTES.AAKASH_DAS}" class="about-v4-group-item">
                      <span>View Profile</span>
                      ${ICONS.arrowRight}
                    </a>
                    <span class="about-v4-group-sep" role="separator" aria-orientation="vertical"></span>
                    <a href="${waFounderUrl}" target="_blank" rel="noopener" class="about-v4-group-item about-v4-group-wa">
                      ${ICONS.whatsapp}
                      <span>WhatsApp</span>
                    </a>
                    <span class="about-v4-group-sep" role="separator" aria-orientation="vertical"></span>
                    <a href="${ROUTES.CONTACT}" class="about-v4-group-item">
                      ${ICONS.mail}
                      <span>Contact</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  `;
}

export function initAboutPage() {
  // Lifecycle is managed centrally by js/app.js -> initAboutLiquidGlassV4().
  // Fallback only if mounted outside the standard SPA post-render hook.
  import('../glass/about-liquid-glass-v4.js')
    .then(({ initAboutLiquidGlassV4, hasAboutLiquidGlassV4 }) => {
      if (document.getElementById('about-story') && !hasAboutLiquidGlassV4()) {
        initAboutLiquidGlassV4();
      }
    })
    .catch(() => {});
}

// Keep unused icon reference trimmed safely if needed
export { ICON_SPARK as _aboutSparkIcon };
