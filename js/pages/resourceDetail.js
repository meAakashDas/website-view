// ==============================================
// risePaisa - Resource Detail Page
// Refined Apple-Inspired Architecture & Layout
// ==============================================
import { getResourceBySlug } from '../data/resources.js';
import { getSettings } from '../data/settings.js';
import { ICONS, setPageMeta } from '../core/components.js';
import { ROUTES } from '../core/routes.js';
import {
  createBrandedVideoPlayer,
  initBrandedVideoPlayer
} from '../components/videoPlayer.js';
import {
  checkUserResourceAccess,
  verifyAndRedeemAccessCode
} from '../firebase/resources.js';
import { getCurrentUser } from '../firebase/auth.js';

function renderResourceDownloadButtons(resource) {
  const buttons = [];
  if (Array.isArray(resource.downloadableFiles) && resource.downloadableFiles.length > 0) {
    resource.downloadableFiles.forEach((file, idx) => {
      const title = file.title || `Download File ${idx + 1}`;
      const size = file.size ? ` (${file.size})` : '';
      buttons.push(`
        <a href="${file.url}" download="${title}" target="_blank" rel="noopener" class="btn btn-primary rp-download-btn" style="display:flex;align-items:center;justify-content:center;gap:8px;width:100%;padding:12px 16px;border-radius:var(--radius-md, 12px);font-size:14px;font-weight:600;text-decoration:none;background:var(--color-primary);color:#fff;">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          <span>${title}${size}</span>
        </a>
      `);
    });
  }
  if (resource.notionTemplateUrl) {
    buttons.push(`
      <a href="${resource.notionTemplateUrl}" target="_blank" rel="noopener" class="btn btn-primary rp-notion-btn" style="display:flex;align-items:center;justify-content:center;gap:8px;width:100%;padding:12px 16px;border-radius:var(--radius-md, 12px);font-size:14px;font-weight:600;text-decoration:none;background:#111;color:#fff;">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M4.459 4.208c.746.606 1.026.56 2.428.466l13.215-.793c.28 0 .047-.28-.046-.326L17.86 1.968c-.42-.326-.981-.7-2.055-.607L3.01 2.387c-.466.046-.56.28-.373.466l1.822 1.355zm.84 3.034v13.017c0 .653.373 1.027 1.168.98l14.195-.84c.794-.047.934-.513.934-1.073V5.981c0-.56-.374-.886-.934-.84l-14.429.84c-.653.047-.934.373-.934.981zm13.447.887v10.873c0 .28-.187.373-.42.373-.234 0-.467-.14-.654-.373l-6.44-8.82v8.587c0 .327-.14.467-.467.467h-1.027c-.327 0-.467-.14-.467-.467V7.848c0-.28.187-.373.42-.373.28 0 .514.14.7.42l6.44 8.774V8.128c0-.327.14-.467.467-.467h1.028c.327 0 .42.14.42.468z"/></svg>
        <span>Duplicate to Notion Workspace &rarr;</span>
      </a>
    `);
  }
  if (buttons.length === 0) {
    buttons.push(`
      <a href="https://risepaisa.notion.site" target="_blank" rel="noopener" class="btn btn-primary rp-notion-btn" style="display:flex;align-items:center;justify-content:center;gap:8px;width:100%;padding:12px 16px;border-radius:var(--radius-md, 12px);font-size:14px;font-weight:600;text-decoration:none;background:#111;color:#fff;">
        <span>Access Master System &rarr;</span>
      </a>
    `);
  }
  return buttons.join('');
}

export function renderResourceDetailPage(slug) {
  const resource = getResourceBySlug(slug);
  if (!resource) {
    setPageMeta('Resource Not Found', '', ROUTES.RESOURCES);
    return `<div class="section"><div class="container" style="text-align:center"><h1>Resource Not Found</h1><p>Sorry, we couldn't find that resource.</p><a href="${ROUTES.RESOURCES}" class="btn btn-primary" style="margin-top:var(--space-6)">Browse Resources</a></div></div>`;
  }

  setPageMeta(resource.title, resource.shortDescription, ROUTES.RESOURCE_DETAIL(resource.slug));
  const WHATSAPP_NUMBER = getSettings().whatsapp;
  const waLink = resource.whatsappUrl || `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('I want to buy the ' + resource.title + '.')}`;
  const waAskLink = resource.contactUrl || `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('I want to ask about the ' + resource.title + '.')}`;

  const isBudget = String(resource.slug || '').toLowerCase().includes('budget')
    || String(resource.title || '').toLowerCase().includes('budget')
    || String(resource.id) === '2';
  const fallbackThumb = isBudget
    ? 'assets/images/resource-budget-preview.webp'
    : 'assets/images/resource-notion-preview.webp';
  const mainThumb = String(resource.thumbnail || resource.imageUrl || fallbackThumb).replace(
    /(assets\/images\/resource-(?:notion|budget)(?:-preview)?)\.png(\?.*)?$/i,
    '$1.webp$2'
  );

  // Anchor price & discount calculation
  const hasOriginalPrice = resource.originalPrice && Number(resource.originalPrice) > Number(resource.price);
  const anchorPrice = hasOriginalPrice ? Number(resource.originalPrice) : null;
  const discountPercent = hasOriginalPrice ? Math.round(((resource.originalPrice - resource.price) / resource.originalPrice) * 100) : 0;
  const isFree = Number(resource.price) === 0 || resource.accessType === 'free';

  // Parse fullDescription into paragraphs
  const descParagraphs = (resource.fullDescription || resource.shortDescription || '')
    .split('\n')
    .map(p => p.trim())
    .filter(Boolean);

  const creatorName = resource.creator || 'Aakash Das';

  return `
    <div class="cd-page resource-detail-page">
      <div class="cd-container container">
        <div class="cd-layout-grid cd-grid">

          <!-- ── LEFT COLUMN: Main Resource Content (~68%) ─────────────── -->
          <div class="cd-main-column cd-main">

            <!-- 1. Introductory Resource Information Block -->
            <div class="cd-intro-block" id="resource-intro-block">
              <!-- Resource Title -->
              <h1 class="cd-hero-title cd-course-title">${resource.title}</h1>

              <!-- Short Resource Description -->
              ${resource.shortDescription ? `<p class="cd-hero-subtitle cd-course-desc">${resource.shortDescription}</p>` : ''}

              <!-- Compact Creator Information -->
              <div class="cd-instructor-row">
                <div class="cd-instructor-avatar-wrap">
                  <img src="assets/images/aakash-das-founder-risepaisa.jpg" alt="${creatorName}, founder of RisePaisa" loading="lazy" decoding="async" width="40" height="40" class="cd-instructor-avatar" />
                </div>
                <div class="cd-instructor-text">
                  <span class="cd-inst-label">Created by</span>
                  <div class="cd-instructor-primary">
                    ${creatorName === 'Aakash Das' ? `<a href="${ROUTES.AAKASH_DAS}" class="cd-instructor-link">Aakash Das</a>` : `<strong>${creatorName}</strong>`}
                    <span class="cd-inst-role">· Founder of RisePaisa</span>
                  </div>
                </div>
              </div>
            </div>

            <!-- 2. Product Preview & Demonstration (Render only if video, image, or screenshots present) -->
            ${(resource.previewVideoUrl || resource.imageUrl || (resource.screenshots && resource.screenshots.length > 0)) ? `
            <section class="cd-section cd-demo-section" id="resource-preview">
              ${resource.previewVideoUrl
                ? `
                  <div class="cd-video-wrap" id="resource-preview-container">
                    ${createBrandedVideoPlayer({
                      embedUrl: resource.previewVideoUrl,
                      title: `${resource.title} Preview`,
                      playerId: 'resource-preview-player',
                      containerId: 'resource-preview-iframe',
                      extraClass: 'cd-video-iframe'
                    })}
                  </div>
                `
                : (resource.imageUrl ? `
                  <div class="resource-preview-window" aria-label="${resource.title} live interface preview">
                    <div class="resource-window-bar">
                      <div class="resource-window-dots" aria-hidden="true">
                        <span class="window-dot dot-red"></span>
                        <span class="window-dot dot-yellow"></span>
                        <span class="window-dot dot-green"></span>
                      </div>
                      <div class="resource-window-title">${resource.title} — System Architecture & Dashboard</div>
                      <div class="resource-window-action">
                        <span class="resource-window-badge">Live System</span>
                      </div>
                    </div>
                    <div class="resource-window-viewport">
                      <img src="${resource.imageUrl}" alt="${resource.title} preview" width="1024" height="1024" loading="lazy" decoding="async">
                    </div>
                  </div>
                ` : '')
              }

              ${resource.screenshots && resource.screenshots.length > 0 ? `
              <div class="resource-screenshots-grid" style="display:grid;grid-template-columns:repeat(auto-fit, minmax(200px, 1fr));gap:12px;margin-top:16px;">
                ${resource.screenshots.map(s => `
                  <div style="border-radius:var(--radius-md, 12px);overflow:hidden;border:1px solid var(--color-border);background:var(--color-surface);">
                    <img src="${s}" alt="${resource.title} screenshot" loading="lazy" decoding="async" style="width:100%;height:auto;display:block;" />
                  </div>
                `).join('')}
              </div>
              ` : ''}
            </section>
            ` : ''}

            <!-- 3. Product Overview -->
            ${descParagraphs.length > 0 ? `
            <section class="cd-section" id="resource-description">
              <div class="cd-section-header">
                <span class="cd-section-eyebrow">Overview</span>
                <h2 class="cd-section-title cd-section-heading">About This Resource</h2>
              </div>
              <div class="cd-about-text">
                ${descParagraphs.map(p => `<p>${p}</p>`).join('')}
              </div>
            </section>
            ` : ''}

          </div>

          <!-- ── RIGHT COLUMN: Sticky Purchase Card (~32%) ─────────────── -->
          <aside class="cd-sidebar-column cd-sidebar">
            <div class="cd-purchase-card cd-pricing-card" id="resource-pricing-card">
              <div class="cd-card-thumb-container">
                <img src="${mainThumb}" alt="${resource.title}" class="cd-card-thumb-img cd-pricing-thumb" width="1024" height="1024" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='${fallbackThumb}';">
              </div>

              <div class="cd-card-price-section cd-price-block">
                <div class="cd-card-price-label">Lifetime Resource Access</div>
                <div class="cd-card-price-row cd-price-row">
                  ${hasOriginalPrice ? `<span class="cd-price-anchor">NPR ${anchorPrice.toLocaleString()}</span>` : ''}
                  ${isFree ? `
                    <span class="cd-card-price-number cd-price-current" style="color:var(--color-success,#16a34a)">FREE</span>
                  ` : `
                    <span class="cd-card-price-number cd-price-current"><span class="cd-card-currency cd-price-currency">NPR </span>${Number(resource.price).toLocaleString()}</span>
                  `}
                  ${hasOriginalPrice ? `<span class="cd-discount-badge">${discountPercent}% OFF</span>` : ''}
                </div>
                ${isFree ? `<div class="cd-card-price-sub">Free digital download</div>` : ''}
              </div>

              <div class="cd-price-labels">
                <span class="cd-label-item">Lifetime access</span>
                <span class="cd-label-item">Mobile + Desktop</span>
              </div>

              ${!isFree ? `
              <a href="${waLink}" target="_blank" rel="noopener" class="btn btn-whatsapp cd-primary-buy-cta cd-cta-primary" id="buy-whatsapp-btn">
                <span class="cd-cta-whatsapp-icon">${ICONS.whatsapp}</span>
                <span class="cd-cta-whatsapp-text">Buy Now via WhatsApp</span>
              </a>
              <a href="${waAskLink}" target="_blank" rel="noopener" class="btn btn-ghost cd-secondary-ask-cta cd-cta-secondary" id="ask-question-btn">
                <span class="cd-cta-ask-icon">${ICONS.mail}</span>
                <span>Ask a Question</span>
              </a>
              ` : ''}

              <!-- Access Code Unlock / Download Area -->
              <div class="cd-access-unlock-box" id="resource-access-unlock-box" style="margin: 16px 0;">
                ${isFree ? `
                  <div class="rp-access-card rp-access-unlocked" style="background:var(--color-surface, #fff);border:1px solid var(--color-success, #16a34a);border-radius:var(--radius-lg, 16px);padding:18px;box-shadow:0 4px 16px rgba(22,163,74,0.08);">
                    <div style="display:flex;align-items:center;gap:8px;margin-bottom:12px;color:var(--color-success,#16a34a);font-weight:600;font-size:14px;">
                      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                      <span>Free Resource · Direct Download</span>
                    </div>
                    <div style="display:flex;flex-direction:column;gap:10px;">
                      ${renderResourceDownloadButtons(resource)}
                    </div>
                  </div>
                ` : `
                  <div class="rp-access-card rp-access-locked" id="rp-access-locked-panel" style="background:var(--color-surface, #fff);border:1px solid var(--color-border);border-radius:var(--radius-lg, 16px);padding:18px;box-shadow:0 4px 16px rgba(0,0,0,0.04);">
                    <div style="display:flex;gap:8px;margin-bottom:8px;">
                      <input type="text" id="rp-access-code-input" aria-label="Access code" placeholder="RISE-XXXX-XXXX" maxlength="19" autocomplete="off" spellcheck="false" style="flex:1;padding:10px 12px;border:1px solid var(--color-border);border-radius:var(--radius-md, 8px);font-family:monospace;font-size:13px;font-weight:600;text-transform:uppercase;background:var(--color-bg);color:var(--color-text);" />
                      <button type="button" id="rp-unlock-btn" class="btn btn-primary btn-sm" style="padding:10px 16px;border-radius:var(--radius-md, 8px);font-weight:600;white-space:nowrap;">Unlock</button>
                    </div>
                    <div id="rp-access-feedback" style="font-size:12px;min-height:16px;line-height:1.3;"></div>
                  </div>
                `}
              </div>
            </div>
          </aside>

        </div>
      </div>
    </div>

    <!-- Mobile Sticky CTA Bar (Fades in when in-flow card scrolled out) -->
    <div class="cd-mobile-sticky-bar cd-mobile-cta" id="resource-mobile-cta" aria-label="Mobile Resource Purchase Bar">
      <div class="cd-mobile-sticky-inner cd-mobile-cta-inner">
        <div class="cd-mobile-sticky-price cd-mobile-price">
          ${hasOriginalPrice ? `<span class="cd-sticky-price-label cd-mobile-anchor">NPR ${anchorPrice.toLocaleString()}</span>` : ''}
          ${isFree ? `
            <span class="cd-sticky-price-val cd-mobile-current" style="color:var(--color-success,#16a34a)">FREE</span>
          ` : `
            <span class="cd-sticky-price-val cd-mobile-current">NPR ${Number(resource.price).toLocaleString()}</span>
          `}
        </div>
        ${!isFree ? `
        <a href="${waLink}" target="_blank" rel="noopener" class="btn btn-whatsapp cd-sticky-buy-btn cd-mobile-buy" id="mobile-bar-whatsapp-btn">
          ${ICONS.whatsapp} Buy via WhatsApp
        </a>
        ` : `
        <a href="#resource-access-unlock-box" class="btn btn-primary cd-sticky-buy-btn cd-mobile-buy" style="border-radius:9999px;">
          Download Free
        </a>
        `}
      </div>
    </div>
  `;
}

export function initResourceDetailPage(slugFromRouter = '') {
  // Resolve target resource
  const cleanSlug = slugFromRouter || (typeof window !== 'undefined' ? window.location.pathname.split('/').filter(Boolean).pop() : '');
  const resource = getResourceBySlug(cleanSlug);

  // Initialize Video.js custom video player if element present
  const playerEl = document.getElementById('resource-preview-player');
  if (playerEl) {
    initBrandedVideoPlayer(playerEl).catch(() => {});
  }

  // Mobile sticky CTA bar
  const mobileBar = document.getElementById('resource-mobile-cta');
  const purchaseCard = document.getElementById('resource-pricing-card');
  let updateMobileBar = null;
  let cardObserver = null;

  if (mobileBar && purchaseCard) {
    let isCurrentlyShown = false;
    let isCardInView = true;

    const syncVisibility = () => {
      if (window.innerWidth >= 1024) {
        if (isCurrentlyShown) {
          isCurrentlyShown = false;
          mobileBar.classList.remove('visible');
          document.body.classList.remove('has-mobile-cta');
        }
        return;
      }
      const scrollY = window.scrollY || window.pageYOffset;
      const shouldShow = !isCardInView && scrollY > 200;
      if (shouldShow !== isCurrentlyShown) {
        isCurrentlyShown = shouldShow;
        mobileBar.classList.toggle('visible', shouldShow);
        document.body.classList.toggle('has-mobile-cta', shouldShow);
      }
    };

    if (typeof IntersectionObserver !== 'undefined') {
      cardObserver = new IntersectionObserver((entries) => {
        isCardInView = Boolean(entries[0]?.isIntersecting);
        syncVisibility();
      }, {
        rootMargin: '0px 0px -40px 0px',
        threshold: 0
      });
      cardObserver.observe(purchaseCard);
    }

    let ticking = false;
    updateMobileBar = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          syncVisibility();
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', updateMobileBar, { passive: true });
    window.addEventListener('resize', updateMobileBar, { passive: true });
    syncVisibility();
  }

  // Wire Access Code and Download Unlocking
  const accessBox = document.getElementById('resource-access-unlock-box');
  if (accessBox && resource) {
    const isFree = Number(resource.price) === 0 || resource.accessType === 'free';

    const renderUnlockedState = () => {
      accessBox.innerHTML = `
        <div class="rp-access-card rp-access-unlocked" style="background:var(--color-surface, #fff);border:1px solid var(--color-success, #16a34a);border-radius:var(--radius-lg, 16px);padding:18px;box-shadow:0 4px 16px rgba(22,163,74,0.08);animation:fadeInUp 0.3s ease;">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:12px;color:var(--color-success,#16a34a);font-weight:600;font-size:14px;">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
            <span>Access Unlocked · Ready to Download</span>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            ${renderResourceDownloadButtons(resource)}
          </div>
        </div>
      `;
    };

    if (isFree) {
      renderUnlockedState();
    } else {
      // Check stored access (localStorage token or Firestore user record)
      const user = getCurrentUser ? getCurrentUser() : null;
      checkUserResourceAccess(user ? user.uid : null, resource.slug).then(res => {
        if (res.hasAccess) {
          renderUnlockedState();
        }
      }).catch(() => {});

      const unlockBtn = document.getElementById('rp-unlock-btn');
      const inputEl = document.getElementById('rp-access-code-input');
      const feedbackEl = document.getElementById('rp-access-feedback');

      const handleRedeem = async () => {
        if (!inputEl) return;
        const code = inputEl.value.trim().toUpperCase();
        if (!code) {
          if (feedbackEl) {
            feedbackEl.textContent = 'Please enter your access code.';
            feedbackEl.style.color = 'var(--color-danger, #ef4444)';
          }
          return;
        }

        if (unlockBtn) {
          unlockBtn.disabled = true;
          unlockBtn.textContent = 'Verifying...';
        }
        if (feedbackEl) {
          feedbackEl.textContent = 'Verifying access code...';
          feedbackEl.style.color = 'var(--color-text-secondary)';
        }

        try {
          const currentUser = getCurrentUser ? getCurrentUser() : null;
          const result = await verifyAndRedeemAccessCode(code, resource.slug, {
            userUid: currentUser ? currentUser.uid : null
          });

          if (result.success) {
            if (feedbackEl) {
              feedbackEl.textContent = result.message || 'Access granted! Unlocking download...';
              feedbackEl.style.color = 'var(--color-success, #16a34a)';
            }
            setTimeout(() => {
              renderUnlockedState();
            }, 500);
          } else {
            if (feedbackEl) {
              feedbackEl.textContent = result.message || 'Invalid or exhausted access code.';
              feedbackEl.style.color = 'var(--color-danger, #ef4444)';
            }
          }
        } catch (err) {
          if (feedbackEl) {
            feedbackEl.textContent = err.message || 'Verification failed. Please try again.';
            feedbackEl.style.color = 'var(--color-danger, #ef4444)';
          }
        } finally {
          if (unlockBtn) {
            unlockBtn.disabled = false;
            unlockBtn.textContent = 'Unlock';
          }
        }
      };

      if (unlockBtn) {
        unlockBtn.addEventListener('click', handleRedeem);
      }
      if (inputEl) {
        inputEl.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            handleRedeem();
          }
        });
        inputEl.addEventListener('input', () => {
          inputEl.value = inputEl.value.toUpperCase();
          if (feedbackEl) feedbackEl.textContent = '';
        });
      }
    }
  }

  return () => {
    if (cardObserver) {
      cardObserver.disconnect();
      cardObserver = null;
    }
    if (updateMobileBar) {
      window.removeEventListener('scroll', updateMobileBar);
      window.removeEventListener('resize', updateMobileBar);
    }
    document.body.classList.remove('has-mobile-cta');
  };
}

