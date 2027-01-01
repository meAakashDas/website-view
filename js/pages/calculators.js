// ==============================================
// risePaisa | Financial Calculators Hub Page
// Navigation tabs between SIP, EMI, SWP, Tax, NEPSE Share, FD & RD, Retirement & Goal Planner
// ==============================================
import { setPageMeta } from '../core/components.js';
import { CALCULATOR_REGISTRY } from '../calculators/registry.js';
import { renderSIPCalculator, initSIPCalculator } from '../calculators/sip.js';
import { renderLoanCalculators, initLoanCalculators } from '../calculators/loans.js';
import { renderSWPCalculator, initSWPCalculator } from '../calculators/swp.js';
import { renderTaxCalculator, initTaxCalculator } from '../calculators/tax.js';
import { renderShareCalculator, initShareCalculator } from '../calculators/share.js';
import { renderFDRDCalculator, initFDRDCalculator } from '../calculators/fdrd.js';
import { renderRetirementGoalCalculator, initRetirementGoalCalculator } from '../calculators/retirement.js';
import { renderCAGRCalculator, initCAGRCalculator } from '../calculators/cagr.js';
import { renderInflationCalculator, initInflationCalculator } from '../calculators/inflation.js';
import { ROUTES, CALCULATOR_SLUG_TO_ID, getAppPathname, toBrowserPath } from '../core/routes.js';

function renderPaneContent(key, initialLoanSubtab = 'home') {
  switch (key) {
    case 'sip': return renderSIPCalculator();
    case 'emi': return renderLoanCalculators(initialLoanSubtab);
    case 'swp': return renderSWPCalculator();
    case 'tax': return renderTaxCalculator();
    case 'share': return renderShareCalculator();
    case 'fdrd': return renderFDRDCalculator();
    case 'retirement': return renderRetirementGoalCalculator();
    case 'cagr': return renderCAGRCalculator();
    case 'inflation': return renderInflationCalculator();
    default: return '';
  }
}

export async function preloadCalculator(calcSlug = '') {
  return true;
}

export async function preloadAllCalculators() {
  return true;
}

export const CALC_METAS = {
  sip: {
    title: 'Nepal SIP Calculator: Systematic Investment Plan Compounding | risePaisa',
    desc: 'Estimate mutual fund and equity SIP wealth growth with monthly compounding in Nepal.',
    path: ROUTES.CALCULATOR_SIP,
  },
  emi: {
    title: 'Nepal Loan Calculators: Home, Personal & Vehicle Loan EMI | risePaisa',
    desc: 'Calculate monthly loan EMI, total interest, LTV health ratio, and amortization schedules for Home, Personal, and Vehicle loans in Nepal.',
    path: ROUTES.CALCULATOR_EMI,
  },
  'home-loan': {
    title: 'Nepal Home Loan Calculator: Housing Mortgage EMI & LTV Health | risePaisa',
    desc: 'Estimate Nepal home loan monthly EMI, down payment, Loan-to-Value (LTV) ratio, NRB limits, and full amortization schedule.',
    path: ROUTES.CALCULATOR_HOME_LOAN,
  },
  'personal-loan': {
    title: 'Nepal Personal Loan Calculator: EMI & Tenure Comparison | risePaisa',
    desc: 'Calculate unsecured personal loan monthly EMIs, effective borrowing costs, and compare 5, 7, and 10 year repayment terms.',
    path: ROUTES.CALCULATOR_PERSONAL_LOAN,
  },
  'vehicle-loan': {
    title: 'Nepal Vehicle Loan Calculator: Two-Wheeler & Auto Financing | risePaisa',
    desc: 'Calculate vehicle loan monthly EMIs, down payments, and LTV ratios for cars, SUVs, motorcycles, and electric vehicles (EVs) in Nepal.',
    path: ROUTES.CALCULATOR_VEHICLE_LOAN,
  },
  swp: {
    title: 'Nepal SWP Calculator: Systematic Withdrawal Plan Longevity | risePaisa',
    desc: 'Simulate monthly regular income withdrawals and estimate corpus longevity for retirement in Nepal.',
    path: ROUTES.CALCULATOR_SWP,
  },
  tax: {
    title: 'Nepal Personal Income Tax Calculator (FY 2082/83) | risePaisa',
    desc: 'Calculate resident natural person income tax under Nepal FY 2082/83 with official progressive slabs, Single/Married status, and statutory deductions.',
    path: ROUTES.CALCULATOR_TAX,
  },
  share: {
    title: 'NEPSE Share Calculator: Buy, Sell, CGT, Broker Fee & WACC | risePaisa',
    desc: 'Accurately calculate NEPSE share trading costs, broker commissions (0.27%-0.40%), SEBON fees, DP charges, capital gains tax, and multi-lot WACC.',
    path: ROUTES.CALCULATOR_SHARE,
  },
  fdrd: {
    title: 'Nepal Fixed Deposit (FD) & RD Calculator with 5% TDS | risePaisa',
    desc: 'Compare commercial bank Fixed Deposit and Recurring Deposit maturity returns in Nepal with quarterly compounding and statutory 5% TDS.',
    path: ROUTES.CALCULATOR_FD,
  },
  retirement: {
    title: 'Nepal Retirement & Financial Goal Planner: Inflation Adjusted | risePaisa',
    desc: 'Plan for early retirement and major financial milestones in Nepal with 6% inflation-adjusted living expense modeling and reverse SIP requirements.',
    path: ROUTES.CALCULATOR_RETIREMENT,
  },
  cagr: {
    title: 'Nepal CAGR Calculator: Compound Annual Growth Rate | risePaisa',
    desc: 'Measure annualized compound returns for NEPSE stocks, mutual funds, gold, fixed deposits, and real estate in Nepal with 5-20 year projections.',
    path: ROUTES.CALCULATOR_CAGR,
  },
  inflation: {
    title: 'Nepal Inflation Calculator: Purchasing Power & Future Cost | risePaisa',
    desc: 'Estimate future purchasing costs and money purchasing power decay over time based on configurable inflation in Nepal.',
    path: ROUTES.CALCULATOR_INFLATION,
  },
};

/**
 * Render Financial Calculators Hub Page
 * @param {string} [calcSlug] - Optional active calculator slug from URL path
 * @returns {string} HTML markup
 */
export function renderCalculatorsPage(calcSlug = '') {
  // Determine active loan subtab
  let initialLoanSubtab = 'home';
  if (calcSlug === 'personal-loan') initialLoanSubtab = 'personal';
  else if (calcSlug === 'vehicle-loan') initialLoanSubtab = 'vehicle';
  else if (typeof window !== 'undefined') {
    const p = getAppPathname();
    if (p.includes('/personal-loan')) initialLoanSubtab = 'personal';
    else if (p.includes('/vehicle-loan')) initialLoanSubtab = 'vehicle';
  }

  // Determine active tab from direct param or URL path
  let activeTab = 'sip';
  if (calcSlug && CALCULATOR_SLUG_TO_ID[calcSlug]) {
    activeTab = CALCULATOR_SLUG_TO_ID[calcSlug];
  } else {
    const path = typeof window !== 'undefined' ? getAppPathname() : '';
    if (path.includes('/sip')) activeTab = 'sip';
    else if (path.includes('/emi') || path.includes('/loan') || path.includes('/home-loan') || path.includes('/personal-loan') || path.includes('/vehicle-loan')) activeTab = 'emi';
    else if (path.includes('/swp')) activeTab = 'swp';
    else if (path.includes('/nepal-income-tax') || path.includes('/tax')) activeTab = 'tax';
    else if (path.includes('/nepse-share') || path.includes('/share') || path.includes('/dividend-yield') || path.includes('/bonus-share') || path.includes('/rights-share')) activeTab = 'share';
    else if (path.includes('/fixed-deposit') || path.includes('/fd') || path.includes('/emergency-fund')) activeTab = 'fdrd';
    else if (path.includes('/retirement') || path.includes('/goal') || path.includes('/hlv') || path.includes('/net-worth')) activeTab = 'retirement';
    else if (path.includes('/cagr')) activeTab = 'cagr';
    else if (path.includes('/inflation')) activeTab = 'inflation';
  }

  if (['home-loan', 'personal-loan', 'vehicle-loan'].includes(calcSlug)) {
    activeTab = 'emi';
  }

  const metaKey = ['home-loan', 'personal-loan', 'vehicle-loan'].includes(calcSlug)
    ? calcSlug
    : activeTab;
  const meta = CALC_METAS[metaKey] || {
    title: 'Financial Calculators for Nepal: Loans, SIP, Tax, NEPSE, FD & Retirement | risePaisa',
    desc: 'Free financial calculators designed for Nepal: Home/Personal/Vehicle Loans, Retirement corpus, Fixed Deposit, NEPSE share profit, Personal Income Tax FY 2082/83, SIP compounding, and SWP.',
    path: ROUTES.CALCULATORS,
  };
  setPageMeta(meta.title, meta.desc, meta.path);

  const activeCalculators = CALCULATOR_REGISTRY.filter(c => c.status === 'active');

  const isIndividual = Boolean(calcSlug);
  const activeCalcObj = isIndividual
    ? (CALCULATOR_REGISTRY.find(c => c.id === calcSlug || (CALCULATOR_SLUG_TO_ID && CALCULATOR_SLUG_TO_ID[calcSlug] === c.id))
       || CALCULATOR_REGISTRY.find(c => c.id === activeTab))
    : null;

  const heroHeading = isIndividual && activeCalcObj
    ? activeCalcObj.title
    : 'Financial Calculators for Nepal';

  const heroDescription = isIndividual && activeCalcObj
    ? activeCalcObj.shortDesc
    : 'Estimate loans, taxes, SIP returns, NEPSE trades, and retirement goals for Nepal.';

  return `
    <!-- Calculator Hub Hero -->
    <section class="rp-hub-hero" id="calculators-hero">
      <div class="container">
        <div class="rp-hub-badge">
          <span class="rp-hub-badge-dot" aria-hidden="true"></span>
          <span>${isIndividual && activeCalcObj ? 'Financial Calculator · Nepal' : 'Financial Tools · Nepal'}</span>
        </div>
        <h1 class="rp-hub-title">${heroHeading}</h1>
        <p class="rp-hub-desc">
          ${heroDescription}
        </p>
      </div>
    </section>

    <!-- Calculator Navigation Tabs (Floating Liquid Glass Capsule Bar) -->
    <nav class="rp-calc-nav-bar" id="calculator-tabs-bar" aria-label="Financial Calculators Navigation">
      <div class="container">
        <div class="rp-calc-nav-shell" data-scroll-left="0" data-scroll-right="0">
          <button type="button" class="rp-calc-scroll-btn prev" id="calc-tabs-prev" aria-label="Scroll calculators left" hidden>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>
          </button>
          <div class="rp-calc-tabs-wrapper" id="calc-tabs-scroll" role="tablist">
          <!-- SIP Tab -->
          <button
            type="button"
            class="rp-calc-tab-btn ${activeTab === 'sip' ? 'active' : ''}"
            id="tab-btn-sip"
            role="tab"
            aria-selected="${activeTab === 'sip'}"
            aria-controls="calc-pane-sip"
            data-target="sip"
          >
            <span class="rp-tab-bullet">•</span> SIP Calculator
          </button>

          <!-- Loan Calculators Tab -->
          <button
            type="button"
            class="rp-calc-tab-btn ${activeTab === 'emi' ? 'active' : ''}"
            id="tab-btn-emi"
            role="tab"
            aria-selected="${activeTab === 'emi'}"
            aria-controls="calc-pane-emi"
            data-target="emi"
          >
            <span class="rp-tab-bullet">•</span> Loan Calculators
          </button>

          <!-- SWP Tab -->
          <button
            type="button"
            class="rp-calc-tab-btn ${activeTab === 'swp' ? 'active' : ''}"
            id="tab-btn-swp"
            role="tab"
            aria-selected="${activeTab === 'swp'}"
            aria-controls="calc-pane-swp"
            data-target="swp"
          >
            <span class="rp-tab-bullet">•</span> SWP Calculator
          </button>

          <!-- Tax Tab -->
          <button
            type="button"
            class="rp-calc-tab-btn ${activeTab === 'tax' ? 'active' : ''}"
            id="tab-btn-tax"
            role="tab"
            aria-selected="${activeTab === 'tax'}"
            aria-controls="calc-pane-tax"
            data-target="tax"
          >
            <span class="rp-tab-bullet">•</span> Tax Calculator
          </button>

          <!-- Share Tab -->
          <button
            type="button"
            class="rp-calc-tab-btn ${activeTab === 'share' ? 'active' : ''}"
            id="tab-btn-share"
            role="tab"
            aria-selected="${activeTab === 'share'}"
            aria-controls="calc-pane-share"
            data-target="share"
          >
            <span class="rp-tab-bullet">•</span> NEPSE Share Calculator
          </button>

          <!-- FD & RD Tab -->
          <button
            type="button"
            class="rp-calc-tab-btn ${activeTab === 'fdrd' ? 'active' : ''}"
            id="tab-btn-fdrd"
            role="tab"
            aria-selected="${activeTab === 'fdrd'}"
            aria-controls="calc-pane-fdrd"
            data-target="fdrd"
          >
            <span class="rp-tab-bullet">•</span> FD & RD Calculator
          </button>

          <!-- Retirement & Goal Planner Tab (ACTIVE) -->
          <button
            type="button"
            class="rp-calc-tab-btn ${activeTab === 'retirement' ? 'active' : ''}"
            id="tab-btn-retirement"
            role="tab"
            aria-selected="${activeTab === 'retirement'}"
            aria-controls="calc-pane-retirement"
            data-target="retirement"
          >
            <span class="rp-tab-bullet">•</span> Retirement & Goal Planner
          </button>

          <!-- Inflation Tab -->
          <button
            type="button"
            class="rp-calc-tab-btn ${activeTab === 'inflation' ? 'active' : ''}"
            id="tab-btn-inflation"
            role="tab"
            aria-selected="${activeTab === 'inflation'}"
            aria-controls="calc-pane-inflation"
            data-target="inflation"
          >
            <span class="rp-tab-bullet">•</span> Inflation Calculator
          </button>

          <!-- CAGR Tab -->
          <button
            type="button"
            class="rp-calc-tab-btn ${activeTab === 'cagr' ? 'active' : ''}"
            id="tab-btn-cagr"
            role="tab"
            aria-selected="${activeTab === 'cagr'}"
            aria-controls="calc-pane-cagr"
            data-target="cagr"
          >
            <span class="rp-tab-bullet">•</span> CAGR Calculator
          </button>
          </div>
          <button type="button" class="rp-calc-scroll-btn next" id="calc-tabs-next" aria-label="Scroll calculators right" hidden>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>
          </button>
        </div>
      </div>
    </nav>

    <!-- Active Calculator Display Panes -->
    <section class="rp-calc-section-active" id="calculator-display-section">
      <div class="container">
        
        <!-- PANE 1: SIP Calculator -->
        <div
          class="rp-calc-pane ${activeTab === 'sip' ? 'active' : ''}"
          id="calc-pane-sip"
          role="tabpanel"
          aria-labelledby="tab-btn-sip"
          style="${activeTab === 'sip' ? '' : 'display:none;'}"
        >
          <div class="rp-calc-pane-header">
            <div>
              <h2 class="rp-pane-title">
                SIP Calculator
              </h2>
              <p class="rp-pane-desc">
                Monthly compounding return estimator.
              </p>
            </div>
          </div>

          <div data-pane-body="sip">${activeTab === 'sip' ? renderPaneContent('sip') : ''}</div>
        </div>

        <!-- PANE 2: Loan Calculators -->
        <div
          class="rp-calc-pane ${activeTab === 'emi' ? 'active' : ''}"
          id="calc-pane-emi"
          role="tabpanel"
          aria-labelledby="tab-btn-emi"
          style="${activeTab === 'emi' ? '' : 'display:none;'}"
        >
          <div class="rp-calc-pane-header">
            <div>
              <h2 class="rp-pane-title">
                Loan Calculators
              </h2>
              <p class="rp-pane-desc">
                Home, Personal, and Vehicle loan EMIs with amortization.
              </p>
            </div>
          </div>

          <div data-pane-body="emi">${activeTab === 'emi' ? renderPaneContent('emi', initialLoanSubtab) : ''}</div>
        </div>

        <!-- PANE 3: SWP Calculator -->
        <div
          class="rp-calc-pane ${activeTab === 'swp' ? 'active' : ''}"
          id="calc-pane-swp"
          role="tabpanel"
          aria-labelledby="tab-btn-swp"
          style="${activeTab === 'swp' ? '' : 'display:none;'}"
        >
          <div class="rp-calc-pane-header">
            <div>
              <h2 class="rp-pane-title">
                SWP Calculator
              </h2>
              <p class="rp-pane-desc">
                Regular withdrawal income and corpus longevity.
              </p>
            </div>
          </div>

          <div data-pane-body="swp">${activeTab === 'swp' ? renderPaneContent('swp') : ''}</div>
        </div>

        <!-- PANE 4: Nepal Income Tax Calculator -->
        <div
          class="rp-calc-pane ${activeTab === 'tax' ? 'active' : ''}"
          id="calc-pane-tax"
          role="tabpanel"
          aria-labelledby="tab-btn-tax"
          style="${activeTab === 'tax' ? '' : 'display:none;'}"
        >
          <div class="rp-calc-pane-header">
            <div>
              <h2 class="rp-pane-title">
                Nepal Personal Income Tax Calculator (FY 2082/83)
              </h2>
              <p class="rp-pane-desc">
                Progressive income tax and take-home pay estimator.
              </p>
            </div>
          </div>

          <div data-pane-body="tax">${activeTab === 'tax' ? renderPaneContent('tax') : ''}</div>
        </div>

        <!-- PANE 5: NEPSE Share Calculator -->
        <div
          class="rp-calc-pane ${activeTab === 'share' ? 'active' : ''}"
          id="calc-pane-share"
          role="tabpanel"
          aria-labelledby="tab-btn-share"
          style="${activeTab === 'share' ? '' : 'display:none;'}"
        >
          <div class="rp-calc-pane-header">
            <div>
              <h2 class="rp-pane-title">
                NEPSE Share Calculator
              </h2>
              <p class="rp-pane-desc">
                Buy cost, sell profit, CGT, WACC, and break-even.
              </p>
            </div>
          </div>

          <div data-pane-body="share">${activeTab === 'share' ? renderPaneContent('share') : ''}</div>
        </div>

        <!-- PANE 6: Fixed Deposit & RD Calculator -->
        <div
          class="rp-calc-pane ${activeTab === 'fdrd' ? 'active' : ''}"
          id="calc-pane-fdrd"
          role="tabpanel"
          aria-labelledby="tab-btn-fdrd"
          style="${activeTab === 'fdrd' ? '' : 'display:none;'}"
        >
          <div class="rp-calc-pane-header">
            <div>
              <h2 class="rp-pane-title">
                Fixed Deposit (FD) & Recurring Deposit (RD) Calculator
              </h2>
              <p class="rp-pane-desc">
                Quarterly compounding, 5% TDS, and maturity value.
              </p>
            </div>
          </div>

          <div data-pane-body="fdrd">${activeTab === 'fdrd' ? renderPaneContent('fdrd') : ''}</div>
        </div>

        <!-- PANE 7: Retirement & Goal Planner -->
        <div
          class="rp-calc-pane ${activeTab === 'retirement' ? 'active' : ''}"
          id="calc-pane-retirement"
          role="tabpanel"
          aria-labelledby="tab-btn-retirement"
          style="${activeTab === 'retirement' ? '' : 'display:none;'}"
        >
          <div class="rp-calc-pane-header">
            <div>
              <h2 class="rp-pane-title">
                Retirement & Financial Goal Planner
              </h2>
              <p class="rp-pane-desc">
                Inflation-adjusted retirement corpus and goal SIPs.
              </p>
            </div>
          </div>

          <div data-pane-body="retirement">${activeTab === 'retirement' ? renderPaneContent('retirement') : ''}</div>
        </div>

        <!-- PANE 8: CAGR Calculator -->
        <div
          class="rp-calc-pane ${activeTab === 'cagr' ? 'active' : ''}"
          id="calc-pane-cagr"
          role="tabpanel"
          aria-labelledby="tab-btn-cagr"
          style="${activeTab === 'cagr' ? '' : 'display:none;'}"
        >
          <div class="rp-calc-pane-header">
            <div>
              <h2 class="rp-pane-title">
                CAGR & Investment Growth Calculator
              </h2>
              <p class="rp-pane-desc">
                Annualized compound growth rate for investments.
              </p>
            </div>
          </div>

          <div data-pane-body="cagr">${activeTab === 'cagr' ? renderPaneContent('cagr') : ''}</div>
        </div>

        <!-- PANE 9: Inflation Calculator -->
        <div
          class="rp-calc-pane ${activeTab === 'inflation' ? 'active' : ''}"
          id="calc-pane-inflation"
          role="tabpanel"
          aria-labelledby="tab-btn-inflation"
          style="${activeTab === 'inflation' ? '' : 'display:none;'}"
        >
          <div class="rp-calc-pane-header">
            <div>
              <h2 class="rp-pane-title">
                Nepal Inflation & Purchasing Power Calculator
              </h2>
              <p class="rp-pane-desc">
                Future cost and purchasing power estimator.
              </p>
            </div>
          </div>

          <div data-pane-body="inflation">${activeTab === 'inflation' ? renderPaneContent('inflation') : ''}</div>
        </div>

      </div>
    </section>

    <!-- Financial Calculators Directory -->
    <section class="rp-future-section" id="future-calculators">
      <div class="container">
        <div class="rp-future-header">
          <span class="rp-hub-badge rp-dir-badge">All 12 Tools</span>
          <h2>Financial Calculators</h2>
        </div>

        <!-- Liquid Glass Search & Category Filter Controls -->
        <div class="rp-directory-controls">
          <div class="rp-dir-search-wrap" role="search">
            <svg class="rp-dir-search-icon" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input
              type="search"
              id="rp-calc-dir-search"
              class="rp-dir-search-input"
              placeholder="Search SIP, EMI, tax, NEPSE, FD…"
              aria-label="Search financial calculators"
              autocomplete="off"
              spellcheck="false"
            >
            <button type="button" id="rp-calc-dir-clear" class="rp-dir-search-clear" aria-label="Clear search" hidden>
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
            <kbd class="rp-dir-search-kbd" id="rp-calc-dir-kbd" aria-hidden="true">/</kbd>
          </div>
          <p class="rp-dir-result-status" id="rp-calc-dir-status" role="status" aria-live="polite" hidden></p>
        </div>

        <div class="rp-dir-empty" id="rp-calc-dir-empty" hidden>
          <p>No calculators match your search.</p>
          <button type="button" class="rp-dir-reset-btn" id="rp-calc-dir-reset">Show all calculators</button>
        </div>

        <div class="rp-calc-grid">
          <!-- Active Cards -->
          ${activeCalculators.map(c => `
            <div
              class="rp-calc-card active-card"
              id="card-${c.id}"
              data-target="${c.id}"
              role="button"
              tabindex="0"
              aria-label="Open ${c.title}"
            >
              <h3 class="rp-calc-card-title">${c.title}</h3>
              <p class="rp-calc-card-desc">${c.shortDesc}</p>
            </div>
          `).join('')}
        </div>
      </div>
    </section>
  `;
}

/**
 * Initialize Calculators Hub interactivity & tab switching
 * @param {string} [calcSlug='']
 */
export function initCalculatorsPage(calcSlug = '') {
  const paneSIP = document.getElementById('calc-pane-sip');
  const paneEMI = document.getElementById('calc-pane-emi');
  const paneSWP = document.getElementById('calc-pane-swp');
  const paneTax = document.getElementById('calc-pane-tax');
  const paneShare = document.getElementById('calc-pane-share');
  const paneFDRD = document.getElementById('calc-pane-fdrd');
  const paneRetirement = document.getElementById('calc-pane-retirement');
  const paneCAGR = document.getElementById('calc-pane-cagr');
  const paneInflation = document.getElementById('calc-pane-inflation');

  const tabBtnSIP = document.getElementById('tab-btn-sip');
  const tabBtnEMI = document.getElementById('tab-btn-emi');
  const tabBtnSWP = document.getElementById('tab-btn-swp');
  const tabBtnTax = document.getElementById('tab-btn-tax');
  const tabBtnShare = document.getElementById('tab-btn-share');
  const tabBtnFDRD = document.getElementById('tab-btn-fdrd');
  const tabBtnRetirement = document.getElementById('tab-btn-retirement');
  const tabBtnCAGR = document.getElementById('tab-btn-cagr');
  const tabBtnInflation = document.getElementById('tab-btn-inflation');

  // Determine active loan subtab
  let initialLoanSubtab = 'home';
  if (calcSlug === 'personal-loan') initialLoanSubtab = 'personal';
  else if (calcSlug === 'vehicle-loan') initialLoanSubtab = 'vehicle';
  else if (typeof window !== 'undefined') {
    const p = window.location.pathname;
    if (p.includes('/personal-loan')) initialLoanSubtab = 'personal';
    else if (p.includes('/vehicle-loan')) initialLoanSubtab = 'vehicle';
  }

  // Cleanup any lingering loading elements
  document.querySelectorAll('.rp-calc-loading-container').forEach(el => el.remove());

  const calcInitializers = {
    sip: () => initSIPCalculator(),
    emi: () => initLoanCalculators(initialLoanSubtab),
    swp: () => initSWPCalculator(),
    tax: () => initTaxCalculator(),
    share: () => initShareCalculator(),
    fdrd: () => initFDRDCalculator(),
    retirement: () => initRetirementGoalCalculator(),
    cagr: () => initCAGRCalculator(),
    inflation: () => initInflationCalculator(),
  };

  const initialized = new Set();
  function ensureInit(tabKey) {
    if (initialized.has(tabKey)) return;
    initialized.add(tabKey);

    // Lazily render inactive calculator pane HTML on first activation
    const paneEl = panes[tabKey];
    const bodySlot = paneEl?.querySelector(`[data-pane-body="${tabKey}"]`);
    if (bodySlot && !bodySlot.innerHTML.trim()) {
      bodySlot.innerHTML = renderPaneContent(tabKey, initialLoanSubtab);
    }

    const initFn = calcInitializers[tabKey];
    if (typeof initFn === 'function') {
      try {
        initFn();
      } catch (err) {
        console.error(`[risePaisa] Error initializing calculator ${tabKey}:`, err);
        const pane = panes[tabKey];
        if (pane) {
          const existingErr = pane.querySelector('.rp-calc-error-container');
          if (!existingErr) {
            const errDiv = document.createElement('div');
            errDiv.className = 'rp-calc-error-container';
            errDiv.style.cssText = 'padding:var(--space-6);margin:var(--space-4) 0;background:var(--color-bg-alt);border:1px solid var(--color-border);border-radius:var(--radius-lg);text-align:center;';
            errDiv.innerHTML = `
              <p style="color:var(--color-text-secondary);margin-bottom:var(--space-3);font-size:var(--text-sm);">There was an issue initializing this calculator.</p>
              <button type="button" class="btn btn-secondary btn-sm" id="retry-init-${tabKey}">Retry</button>
            `;
            pane.prepend(errDiv);
            errDiv.querySelector(`#retry-init-${tabKey}`)?.addEventListener('click', () => {
              errDiv.remove();
              initialized.delete(tabKey);
              ensureInit(tabKey);
            });
          }
        }
      }
    }
  }

  const panes = {
    sip: paneSIP,
    emi: paneEMI,
    swp: paneSWP,
    tax: paneTax,
    share: paneShare,
    fdrd: paneFDRD,
    retirement: paneRetirement,
    cagr: paneCAGR,
    inflation: paneInflation,
  };

  const tabButtons = {
    sip: tabBtnSIP,
    emi: tabBtnEMI,
    swp: tabBtnSWP,
    tax: tabBtnTax,
    share: tabBtnShare,
    fdrd: tabBtnFDRD,
    retirement: tabBtnRetirement,
    cagr: tabBtnCAGR,
    inflation: tabBtnInflation,
  };

  const heroTitleEl = document.querySelector('#calculators-hero .rp-hub-title');
  const heroDescEl = document.querySelector('#calculators-hero .rp-hub-desc');
  const heroBadgeTextEl = document.querySelector('#calculators-hero .rp-hub-badge span:last-child');
  const hubDefaultTitle = 'Financial Calculators for Nepal';
  const hubDefaultDesc = 'Estimate loans, taxes, SIP returns, NEPSE trades, and retirement goals for Nepal.';

  function syncHeroForTab(target, isUserSwitch) {
    if (!heroTitleEl || !heroDescEl) return;
    if (!isUserSwitch) return;
    const regEntry = CALCULATOR_REGISTRY.find(c => c.id === target);
    if (calcSlug && regEntry) {
      heroTitleEl.textContent = regEntry.title;
      heroDescEl.textContent = regEntry.shortDesc;
      if (heroBadgeTextEl) heroBadgeTextEl.textContent = 'Financial Calculator · Nepal';
    } else if (!calcSlug) {
      heroTitleEl.textContent = hubDefaultTitle;
      heroDescEl.textContent = hubDefaultDesc;
      if (heroBadgeTextEl) heroBadgeTextEl.textContent = 'Financial Tools · Nepal';
    }
  }

  /**
   * Switch active calculator tab
   * @param {'sip' | 'emi' | 'swp' | 'tax' | 'share' | 'fdrd' | 'retirement' | 'cagr' | 'inflation'} target
   * @param {boolean} [updateUrl=true]
   */
  function switchTab(target, updateUrl = true) {
    ensureInit(target);

    const tabsContainer = document.getElementById('calc-tabs-scroll');

    Object.keys(panes).forEach(key => {
      const pane = panes[key];
      const btn = tabButtons[key];
      if (key === target) {
        if (pane) {
          pane.style.display = 'block';
          pane.classList.add('active');
        }
        if (btn) {
          btn.classList.add('active');
          btn.setAttribute('aria-selected', 'true');
          // Scroll ONLY the horizontal tab strip (never jump the page vertically)
          if (tabsContainer && tabsContainer.scrollWidth > tabsContainer.clientWidth) {
            const targetLeft = btn.offsetLeft - (tabsContainer.clientWidth - btn.offsetWidth) / 2;
            tabsContainer.scrollTo({ left: Math.max(0, targetLeft), behavior: updateUrl ? 'smooth' : 'auto' });
          }
        }
      } else {
        if (pane) {
          pane.style.display = 'none';
          pane.classList.remove('active');
        }
        if (btn) {
          btn.classList.remove('active');
          btn.setAttribute('aria-selected', 'false');
        }
      }
    });

    syncHeroForTab(target, updateUrl);

    const meta = CALC_METAS[target];
    if (meta) {
      setPageMeta(meta.title, meta.desc, meta.path);
      if (updateUrl && getAppPathname() !== meta.path) {
        window.history.pushState({}, '', toBrowserPath(meta.path));
      }
    }

    // If user switched tabs from below (e.g., scrolled inside table/directory),
    // smoothly glide back up so the new calculator header is immediately visible.
    if (updateUrl) {
      const displaySection = document.getElementById('calculator-display-section');
      if (displaySection) {
        const rect = displaySection.getBoundingClientRect();
        const stickyOffset = 116;
        if (rect.top < -80 || rect.top > window.innerHeight * 0.6) {
          const targetY = Math.max(0, window.scrollY + rect.top - stickyOffset);
          window.scrollTo({ top: targetY, behavior: 'smooth' });
        }
      }
    }

    try {
      import('../glass/liquid-glass.js').then(({ LiquidGlassManager, syncAllRangeSliders }) => {
        if (panes[target]) {
          LiquidGlassManager.initSliderGlass(panes[target]);
          LiquidGlassManager.initControlsGlass(panes[target]);
          if (syncAllRangeSliders) syncAllRangeSliders(panes[target]);
        }
      }).catch(() => {});
    } catch {}
  }

  // Tab click listeners
  tabBtnSIP?.addEventListener('click', () => switchTab('sip', true));
  tabBtnEMI?.addEventListener('click', () => switchTab('emi', true));
  tabBtnSWP?.addEventListener('click', () => switchTab('swp', true));
  tabBtnTax?.addEventListener('click', () => switchTab('tax', true));
  tabBtnShare?.addEventListener('click', () => switchTab('share', true));
  tabBtnFDRD?.addEventListener('click', () => switchTab('fdrd', true));
  tabBtnRetirement?.addEventListener('click', () => switchTab('retirement', true));
  tabBtnCAGR?.addEventListener('click', () => switchTab('cagr', true));
  tabBtnInflation?.addEventListener('click', () => switchTab('inflation', true));

  // Directory calculator card click & keyboard handler (entire card is clickable)
  const openDirectoryCard = (rawTarget) => {
    let target = rawTarget;
    if (target === 'income-tax') target = 'tax';
    if (['share-average', 'share-profit-loss'].includes(target)) target = 'share';
    if (['fd', 'recurring-deposit', 'fdrd'].includes(target)) target = 'fdrd';
    if (['retirement', 'goal', 'retirement-goal'].includes(target)) target = 'retirement';

    // Specific loan calculators routing
    if (['home-loan', 'personal-loan', 'vehicle-loan'].includes(target)) {
      switchTab('emi', true);
      const sub = target === 'home-loan' ? 'home' : target === 'personal-loan' ? 'personal' : 'vehicle';
      if (window._rpSwitchLoanSubTab) {
        window._rpSwitchLoanSubTab(sub);
      }
      const displaySection = document.getElementById('calculator-display-section');
      if (displaySection) {
        displaySection.scrollIntoView({ behavior: 'smooth' });
      }
      return;
    }

    if (['sip', 'emi', 'swp', 'tax', 'share', 'fdrd', 'retirement', 'cagr', 'inflation'].includes(target)) {
      switchTab(target, true);
      const displaySection = document.getElementById('calculator-display-section');
      if (displaySection) {
        displaySection.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  document.querySelectorAll('.rp-calc-card.active-card').forEach(card => {
    card.addEventListener('click', () => openDirectoryCard(card.dataset.target));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openDirectoryCard(card.dataset.target);
      }
    });
  });

  // Floating Tab Bar Scroll Affordances & Edge Fades
  const tabsScroll = document.getElementById('calc-tabs-scroll');
  const tabsShell = tabsScroll?.closest('.rp-calc-nav-shell');
  const btnPrev = document.getElementById('calc-tabs-prev');
  const btnNext = document.getElementById('calc-tabs-next');

  const updateTabScrollState = () => {
    if (!tabsScroll || !tabsShell) return;
    const maxScroll = Math.max(0, tabsScroll.scrollWidth - tabsScroll.clientWidth);
    const hasLeft = tabsScroll.scrollLeft > 4;
    const hasRight = tabsScroll.scrollLeft < maxScroll - 4;
    tabsShell.setAttribute('data-scroll-left', hasLeft ? '1' : '0');
    tabsShell.setAttribute('data-scroll-right', hasRight ? '1' : '0');
    if (btnPrev) btnPrev.hidden = !hasLeft;
    if (btnNext) btnNext.hidden = !hasRight;
  };

  if (tabsScroll) {
    tabsScroll.addEventListener('scroll', updateTabScrollState, { passive: true });
    window.addEventListener('resize', updateTabScrollState, { passive: true });
    btnPrev?.addEventListener('click', () => {
      tabsScroll.scrollBy({ left: -240, behavior: 'smooth' });
    });
    btnNext?.addEventListener('click', () => {
      tabsScroll.scrollBy({ left: 240, behavior: 'smooth' });
    });
    requestAnimationFrame(updateTabScrollState);
    setTimeout(updateTabScrollState, 180);
  }

  // Directory Instant Glass Search
  const calcCards = document.querySelectorAll('.rp-calc-card.active-card');
  const dirSearchInput = document.getElementById('rp-calc-dir-search');
  const dirClearBtn = document.getElementById('rp-calc-dir-clear');
  const dirKbd = document.getElementById('rp-calc-dir-kbd');
  const dirStatus = document.getElementById('rp-calc-dir-status');
  const dirEmptyState = document.getElementById('rp-calc-dir-empty');
  const dirResetBtn = document.getElementById('rp-calc-dir-reset');

  const applyDirectoryFilters = () => {
    const query = (dirSearchInput?.value || '').trim().toLowerCase();
    if (dirClearBtn) dirClearBtn.hidden = query.length === 0;
    if (dirKbd) dirKbd.hidden = query.length > 0;
    let visibleCount = 0;

    calcCards.forEach(card => {
      const text = (card.textContent || '').toLowerCase() + ' ' + (card.dataset.target || '').toLowerCase();
      const queryMatch = !query || text.includes(query);
      card.style.display = queryMatch ? 'flex' : 'none';
      if (queryMatch) visibleCount++;
    });

    if (dirStatus) {
      const isFiltered = Boolean(query);
      dirStatus.hidden = !isFiltered;
      if (isFiltered) {
        dirStatus.textContent = `Showing ${visibleCount} of ${calcCards.length} calculators`;
      }
    }

    if (dirEmptyState) {
      dirEmptyState.hidden = visibleCount > 0;
    }
  };

  // '/' shortcut focuses Glass Search, 'Escape' clears & blurs it
  const onGlobalKey = (e) => {
    if (!dirSearchInput || !dirSearchInput.isConnected) return;
    if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || document.activeElement?.isContentEditable) return;
      e.preventDefault();
      dirSearchInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => dirSearchInput.focus({ preventScroll: true }), 180);
    } else if (e.key === 'Escape' && document.activeElement === dirSearchInput) {
      if (dirSearchInput.value) {
        dirSearchInput.value = '';
        applyDirectoryFilters();
      }
      dirSearchInput.blur();
    }
  };
  document.addEventListener('keydown', onGlobalKey);

  dirSearchInput?.addEventListener('input', applyDirectoryFilters);
  dirClearBtn?.addEventListener('click', () => {
    if (dirSearchInput) {
      dirSearchInput.value = '';
      dirSearchInput.focus();
    }
    applyDirectoryFilters();
  });
  dirResetBtn?.addEventListener('click', () => {
    if (dirSearchInput) dirSearchInput.value = '';
    applyDirectoryFilters();
  });

  // Initial tab selection
  let initialTab = 'sip';
  if (calcSlug && CALCULATOR_SLUG_TO_ID[calcSlug]) {
    initialTab = CALCULATOR_SLUG_TO_ID[calcSlug];
  } else {
    const path = getAppPathname();
    if (path.includes('/sip')) initialTab = 'sip';
    else if (path.includes('/emi') || path.includes('/loan') || path.includes('/home-loan') || path.includes('/personal-loan') || path.includes('/vehicle-loan')) initialTab = 'emi';
    else if (path.includes('/swp')) initialTab = 'swp';
    else if (path.includes('/nepal-income-tax') || path.includes('/tax')) initialTab = 'tax';
    else if (path.includes('/nepse-share') || path.includes('/share')) initialTab = 'share';
    else if (path.includes('/fixed-deposit') || path.includes('/fd')) initialTab = 'fdrd';
    else if (path.includes('/retirement') || path.includes('/goal')) initialTab = 'retirement';
    else if (path.includes('/cagr')) initialTab = 'cagr';
    else if (path.includes('/inflation')) initialTab = 'inflation';
  }

  if (['home-loan', 'personal-loan', 'vehicle-loan'].includes(calcSlug)) {
    initialTab = 'emi';
  }

  switchTab(initialTab, false);

  // Idle warmup of remaining calculator tabs in background
  if (typeof window !== 'undefined') {
    const idleFn = window.requestIdleCallback || ((cb) => setTimeout(cb, 600));
    idleFn(() => {
      Object.keys(calcInitializers).forEach(k => {
        if (!initialized.has(k)) {
          ensureInit(k);
        }
      });
    });
  }

  return () => {
    document.removeEventListener('keydown', onGlobalKey);
  };
}

