// ==============================================
// risePaisa - Nepal Inflation & Purchasing Power Calculator
// Compound Price Escalation, Purchasing Power Decay & Real-Life Presets
// ==============================================
import {
  formatNPR,
  calculateInflation,
  generateInflationCurves,
  validateInflationInputs,
  INFLATION_DEFAULTS,
} from './engine.js';
import { renderInflationBarChart, renderPurchasingPowerChart, positionChartTooltip } from './charts.js';

/**
 * State for Inflation Calculator
 */
const state = {
  mode: 'cost', // 'cost' (Future Cost Calculator) | 'power' (Purchasing Power Calculator)
  presentValue: INFLATION_DEFAULTS.presentValue,
  annualInflationRate: INFLATION_DEFAULTS.annualInflationRate,
  years: INFLATION_DEFAULTS.years,
  months: 0,
  activePresetId: null,
};

/**
 * Render Inflation Calculator HTML markup
 * @returns {string} HTML markup
 */
export function renderInflationCalculator() {
  const isCostMode = state.mode === 'cost';

  const res = calculateInflation({
    presentValue: state.presentValue,
    annualInflationRate: state.annualInflationRate,
    years: state.years,
    months: state.months,
  });

  const curvePoints = generateInflationCurves({
    presentValue: state.presentValue,
    annualInflationRate: state.annualInflationRate,
    timeInYears: res.timeYears,
    pointsCount: 10,
  });

  return `
    <div class="rp-calc-wrapper" id="inflation-calculator">

      <!-- Mode Switcher Tabs -->
      <div class="rp-cagr-mode-nav">
        <div class="rp-cagr-mode-switch" role="tablist" aria-label="Inflation Calculation Mode">
          <button
            type="button"
            class="rp-cagr-mode-btn ${isCostMode ? 'active' : ''}"
            id="inf-mode-btn-cost"
            role="tab"
            aria-selected="${isCostMode}"
            data-mode="cost"
          >
            Future Cost <span class="rp-mode-sub">(Price escalation)</span>
          </button>
          <button
            type="button"
            class="rp-cagr-mode-btn ${!isCostMode ? 'active' : ''}"
            id="inf-mode-btn-power"
            role="tab"
            aria-selected="${!isCostMode}"
            data-mode="power"
          >
            Purchasing Power <span class="rp-mode-sub">(Value over time)</span>
          </button>
        </div>
      </div>

      <!-- Main Layout Grid -->
      <div class="rp-calc-layout">

        <!-- Controls Column -->
        <div class="rp-calc-controls-card">
          <div class="rp-calc-card-header">
            <div>
              <h3 style="margin:0">${isCostMode ? 'Future Cost Parameters' : 'Purchasing Power Parameters'}</h3>
              <span style="font-size:var(--text-xs);color:var(--color-text-secondary)">
                ${isCostMode ? 'Project future price escalation' : 'Measure the real erosion of uninvested savings'}
              </span>
            </div>
            <span class="rp-badge rp-badge-accent">Inflation Model</span>
          </div>

          <!-- Input 1: Current Amount / Savings -->
          <div class="rp-field-group">
            <div class="rp-field-top">
              <label for="inf-input-pv" class="rp-field-label">
                ${isCostMode ? 'Current Item / Goal Cost (Today)' : 'Current Savings Amount (Today)'}
              </label>
              <div class="rp-input-affix-wrap">
                <span class="rp-affix">NPR</span>
                <input
                  type="number"
                  id="inf-input-pv"
                  class="rp-number-input"
                  value="${state.presentValue}"
                  min="1000"
                  max="100000000"
                  step="10000"
                  inputmode="numeric"
                  pattern="[0-9]*"
                  autocomplete="off"
                  aria-label="Current Amount in NPR"
                >
              </div>
            </div>
            <input
              type="range"
              id="inf-range-pv"
              class="rp-range-slider"
              value="${state.presentValue}"
              min="10000"
              max="5000000"
              step="10000"
              aria-label="Current Amount Slider"
            >
            <div class="rp-range-ticks">
              <span>NPR 10,000</span>
              <span>NPR 1 Lakh (Default)</span>
              <span>NPR 50 Lakhs</span>
            </div>
            <div class="rp-field-error" id="err-inf-pv"></div>
          </div>

          <!-- Input 2: Expected Annual Inflation Rate (%) -->
          <div class="rp-field-group">
            <div class="rp-field-top">
              <label for="inf-input-rate" class="rp-field-label">Expected Annual Inflation Rate</label>
              <div class="rp-input-affix-wrap">
                <input
                  type="number"
                  id="inf-input-rate"
                  class="rp-number-input text-right"
                  value="${state.annualInflationRate}"
                  min="0"
                  max="30"
                  step="0.25"
                  inputmode="decimal"
                  autocomplete="off"
                  aria-label="Expected Annual Inflation Rate"
                >
                <span class="rp-affix">%</span>
              </div>
            </div>
            <input
              type="range"
              id="inf-range-rate"
              class="rp-range-slider"
              value="${state.annualInflationRate}"
              min="1"
              max="15"
              step="0.25"
              aria-label="Inflation Rate Slider"
            >
            <div class="rp-range-ticks">
              <span>3% (Low)</span>
              <span>6% (Default)</span>
              <span>12% (High)</span>
            </div>
            <div class="rp-field-error" id="err-inf-rate"></div>
          </div>

          <!-- Input 3: Time Period (Years & Months) -->
          <div class="rp-field-group">
            <div class="rp-field-top">
              <label class="rp-field-label">Time Period</label>
              <span class="rp-field-hint" id="inf-duration-hint">${res.durationLabel}</span>
            </div>

            <div class="rp-cagr-duration-row" style="grid-template-columns: 1fr 1fr;">
              <div class="rp-cagr-dur-col">
                <div class="rp-input-affix-wrap">
                  <input
                    type="number"
                    id="inf-input-years"
                    class="rp-number-input text-right"
                    value="${state.years}"
                    min="0"
                    max="50"
                    step="1"
                    inputmode="numeric"
                    pattern="[0-9]*"
                    autocomplete="off"
                    aria-label="Duration Years"
                  >
                  <span class="rp-affix">Yrs</span>
                </div>
              </div>

              <div class="rp-cagr-dur-col">
                <div class="rp-input-affix-wrap">
                  <input
                    type="number"
                    id="inf-input-months"
                    class="rp-number-input text-right"
                    value="${state.months}"
                    min="0"
                    max="11"
                    step="1"
                    inputmode="numeric"
                    pattern="[0-9]*"
                    autocomplete="off"
                    aria-label="Duration Months"
                  >
                  <span class="rp-affix">Mo</span>
                </div>
              </div>
            </div>
            <div class="rp-field-error" id="err-inf-duration"></div>
          </div>

        </div>

        <!-- Results Column -->
        <div class="rp-calc-results-card">
          <div class="rp-results-grid">

            <!-- Primary Metric Highlight Card -->
            <div class="rp-stat-card maturity span-2">
              <div class="rp-maturity-header">
                <span class="rp-stat-label" id="inf-primary-label">
                  ${isCostMode ? 'Estimated Future Purchasing Cost' : 'Real Future Purchasing Power'}
                </span>
                <span class="rp-badge rp-badge-pulse" id="inf-primary-badge" style="background:${isCostMode ? 'rgba(215,0,21,0.1)' : 'rgba(178,80,0,0.1)'};color:${isCostMode ? 'var(--color-error)' : 'var(--color-warning)'}">
                  ${isCostMode ? 'Price Inflation' : 'Real Value Retention'}
                </span>
              </div>
              <div class="rp-stat-value maturity-large accent" id="inf-res-primary">
                ${isCostMode ? formatNPR(res.futureCost) : formatNPR(res.purchasingPower)}
              </div>
              <div class="rp-stat-caption" id="inf-res-caption">
                ${isCostMode
                  ? `What costs ${formatNPR(state.presentValue)} today will cost in ${res.durationLabel} at ${res.annualInflationRate}% inflation`
                  : `What ${formatNPR(state.presentValue)} today will buy in ${res.durationLabel} at ${res.annualInflationRate}% inflation`}
              </div>
            </div>

            <!-- Stat 2: Increase or Loss Amount -->
            <div class="rp-stat-card">
              <span class="rp-stat-label" id="inf-sec-label">
                ${isCostMode ? 'Increase Due to Inflation' : 'Loss of Purchasing Power'}
              </span>
              <div class="rp-stat-value" style="color:var(--color-error)" id="inf-res-sec">
                ${isCostMode ? `+${formatNPR(res.inflationIncrease)}` : `-${formatNPR(res.purchasingPowerLoss)}`}
              </div>
              <span class="rp-stat-sub" id="inf-sec-sub">
                ${isCostMode ? 'Added cost over current price' : 'Eroded monetary value'}
              </span>
            </div>

            <!-- Stat 3: Percentage Impact -->
            <div class="rp-stat-card">
              <span class="rp-stat-label" id="inf-pct-label">
                ${isCostMode ? 'Cumulative Price Surge' : 'Purchasing Power Loss'}
              </span>
              <div class="rp-stat-value" style="color:var(--color-warning)" id="inf-res-pct">
                ${isCostMode ? `+${res.percentageIncrease}%` : `-${res.purchasingPowerLossPct}%`}
              </div>
              <span class="rp-stat-sub">
                ${isCostMode ? 'Total price escalation' : 'Net decline in real value'}
              </span>
            </div>

            <!-- Stat 4: Remaining Purchasing Power (Mode 1) / Future Cost (Mode 2) -->
            <div class="rp-stat-card">
              <span class="rp-stat-label">
                ${isCostMode ? 'Real Purchasing Power' : 'Future Cost to Buy Same Basket'}
              </span>
              <div class="rp-stat-value" id="inf-res-alt" style="color:${isCostMode ? 'var(--color-primary-text)' : 'var(--color-error)'}">
                ${isCostMode ? formatNPR(res.purchasingPower) : formatNPR(res.futureCost)}
              </div>
              <span class="rp-stat-sub">
                ${isCostMode ? `(${res.purchasingPowerRatio}% of original value)` : `(+${res.percentageIncrease}% increase)`}
              </span>
            </div>

            <!-- Stat 5: Inflation Rate & Duration -->
            <div class="rp-stat-card">
              <span class="rp-stat-label">Compounding Profile</span>
              <div class="rp-stat-value accent" id="inf-res-profile">
                ${res.annualInflationRate}% / yr
              </div>
              <span class="rp-stat-sub">${res.durationLabel} compounding horizon</span>
            </div>

          </div>

          <!-- Chart 1: Current vs Future Cost Bar Chart -->
          <div id="inflation-bar-chart-container">
            ${renderInflationBarChart({
              presentValue: state.presentValue,
              inflationIncrease: res.inflationIncrease,
              futureCost: res.futureCost,
            })}
          </div>

        </div>

      </div>

      <!-- Chart 2: Purchasing Power Erosion Over Time (Line Chart) -->
      <div class="rp-calc-section" id="purchasing-power-chart-container">
        ${renderPurchasingPowerChart({
          curvePoints,
          presentValue: state.presentValue,
          futurePurchasingPower: res.purchasingPower,
          totalYears: res.timeYears,
        })}
      </div>

      <!-- Inflation Estimate Notice -->
      <div class="rp-calc-section rp-nepal-context-box">
        <p class="rp-context-desc" style="margin:0">
          <em>Estimate only:</em> Actual inflation varies over time with economic conditions.
        </p>
      </div>

    </div>
  `;
}

// ─────────────────────────────────────────────────────────────
// INITIALIZATION & EVENT BINDINGS
// ─────────────────────────────────────────────────────────────
export function initInflationCalculator() {
  const container = document.getElementById('inflation-calculator');
  if (!container) return;

  // Mode Buttons
  const btnModeCost = document.getElementById('inf-mode-btn-cost');
  const btnModePower = document.getElementById('inf-mode-btn-power');

  // Input Elements
  const inputPV = document.getElementById('inf-input-pv');
  const rangePV = document.getElementById('inf-range-pv');
  const inputRate = document.getElementById('inf-input-rate');
  const rangeRate = document.getElementById('inf-range-rate');
  const inputYears = document.getElementById('inf-input-years');
  const inputMonths = document.getElementById('inf-input-months');
  const durationHint = document.getElementById('inf-duration-hint');

  // Error spans
  const errPV = document.getElementById('err-inf-pv');
  const errRate = document.getElementById('err-inf-rate');
  const errDuration = document.getElementById('err-inf-duration');

  // Results elements
  const resPrimary = document.getElementById('inf-res-primary');
  const primaryLabel = document.getElementById('inf-primary-label');
  const primaryBadge = document.getElementById('inf-primary-badge');
  const resCaption = document.getElementById('inf-res-caption');

  const secLabel = document.getElementById('inf-sec-label');
  const resSec = document.getElementById('inf-res-sec');
  const secSub = document.getElementById('inf-sec-sub');

  const pctLabel = document.getElementById('inf-pct-label');
  const resPct = document.getElementById('inf-res-pct');

  const resAlt = document.getElementById('inf-res-alt');
  const resProfile = document.getElementById('inf-res-profile');

  // Charts
  const barChartWrap = document.getElementById('inflation-bar-chart-container');
  const lineChartWrap = document.getElementById('purchasing-power-chart-container');

  function update() {
    const isCostMode = state.mode === 'cost';

    const validation = validateInflationInputs({
      presentValue: inputPV?.value,
      annualInflationRate: inputRate?.value,
      years: inputYears?.value,
      months: inputMonths?.value,
    }, state.mode);

    if (errPV) errPV.textContent = validation.errors.presentValue || '';
    if (errRate) errRate.textContent = validation.errors.annualInflationRate || '';
    if (errDuration) errDuration.textContent = validation.errors.duration || '';

    state.presentValue = validation.sanitized.presentValue;
    state.annualInflationRate = validation.sanitized.annualInflationRate;
    state.years = validation.sanitized.years;
    state.months = validation.sanitized.months;

    const res = calculateInflation({
      presentValue: state.presentValue,
      annualInflationRate: state.annualInflationRate,
      years: state.years,
      months: state.months,
    });

    if (durationHint) {
      durationHint.textContent = res.durationLabel;
    }

    // Update Primary Result
    if (resPrimary) {
      resPrimary.textContent = isCostMode ? formatNPR(res.futureCost) : formatNPR(res.purchasingPower);
    }
    if (primaryLabel) {
      primaryLabel.textContent = isCostMode ? 'Estimated Future Purchasing Cost' : 'Real Future Purchasing Power';
    }
    if (primaryBadge) {
      primaryBadge.textContent = isCostMode ? 'Price Inflation' : 'Real Value Retention';
      primaryBadge.style.color = isCostMode ? 'var(--color-error)' : 'var(--color-warning)';
      primaryBadge.style.background = isCostMode ? 'rgba(215,0,21,0.1)' : 'rgba(178,80,0,0.1)';
    }
    if (resCaption) {
      resCaption.textContent = isCostMode
        ? `What costs ${formatNPR(state.presentValue)} today will cost in ${res.durationLabel} at ${res.annualInflationRate}% inflation`
        : `What ${formatNPR(state.presentValue)} today will buy in ${res.durationLabel} at ${res.annualInflationRate}% inflation`;
    }

    // Update Secondary Result
    if (secLabel) {
      secLabel.textContent = isCostMode ? 'Increase Due to Inflation' : 'Loss of Purchasing Power';
    }
    if (resSec) {
      resSec.textContent = isCostMode ? `+${formatNPR(res.inflationIncrease)}` : `-${formatNPR(res.purchasingPowerLoss)}`;
    }
    if (secSub) {
      secSub.textContent = isCostMode ? 'Added cost over current price' : 'Eroded monetary value';
    }

    // Update Percentage Result
    if (pctLabel) {
      pctLabel.textContent = isCostMode ? 'Cumulative Price Surge' : 'Purchasing Power Loss';
    }
    if (resPct) {
      resPct.textContent = isCostMode ? `+${res.percentageIncrease}%` : `-${res.purchasingPowerLossPct}%`;
    }

    // Alternate Stat
    if (resAlt) {
      resAlt.textContent = isCostMode ? formatNPR(res.purchasingPower) : formatNPR(res.futureCost);
      const sub = resAlt.nextElementSibling;
      if (sub) {
        sub.textContent = isCostMode
          ? `(${res.purchasingPowerRatio}% of original value)`
          : `(+${res.percentageIncrease}% increase)`;
      }
    }

    if (resProfile) {
      resProfile.textContent = `${res.annualInflationRate}% / yr`;
    }

    // Update Bar Chart
    if (barChartWrap) {
      barChartWrap.innerHTML = renderInflationBarChart({
        presentValue: state.presentValue,
        inflationIncrease: res.inflationIncrease,
        futureCost: res.futureCost,
      });
    }

    // Update Line Chart
    const curvePoints = generateInflationCurves({
      presentValue: state.presentValue,
      annualInflationRate: state.annualInflationRate,
      timeInYears: res.timeYears,
      pointsCount: 10,
    });

    if (lineChartWrap) {
      lineChartWrap.innerHTML = renderPurchasingPowerChart({
        curvePoints,
        presentValue: state.presentValue,
        futurePurchasingPower: res.purchasingPower,
        totalYears: res.timeYears,
      });
    }
  }

  let infRaf = null;
  function scheduleUpdate() {
    if (infRaf) return;
    infRaf = requestAnimationFrame(() => {
      infRaf = null;
      update();
    });
  }

  // Delegated interactive tooltip for purchasing power line curve
  function renderInfTooltipContent(tooltip, pt) {
    const time = pt.dataset.time;
    const power = Number(pt.dataset.power);
    const pct = pt.dataset.pct;
    const futureCost = Number(pt.dataset.futurecost);
    tooltip.innerHTML = `
      <div class="rp-tt-title">Year ${time}</div>
      <div class="rp-tt-row"><span class="rp-tt-label">Real Purchasing Power:</span> <span class="rp-tt-val" style="color:var(--color-warning)">${formatNPR(power)} (${pct}%)</span></div>
      <div class="rp-tt-row"><span class="rp-tt-label">Future Basket Cost:</span> <span class="rp-tt-val" style="color:var(--color-error)">${formatNPR(futureCost)}</span></div>
    `;

    positionChartTooltip(tooltip, pt, lineChartWrap, { desktopTop: '15px' });
  }

  function handleChartTooltip(e) {
    const pt = e.target.closest('.rp-inf-point');
    const tooltip = document.getElementById('rp-inf-chart-tooltip');
    if (!tooltip) return;

    if (!pt) {
      tooltip.style.display = 'none';
      return;
    }

    renderInfTooltipContent(tooltip, pt);
  }

  function handleChartTouch(e) {
    const tooltip = document.getElementById('rp-inf-chart-tooltip');
    if (!tooltip || !lineChartWrap) return;

    const points = Array.from(lineChartWrap.querySelectorAll('.rp-inf-point'));
    if (!points.length) return;

    const clientX = e.touches && e.touches[0] ? e.touches[0].clientX : e.clientX;
    if (clientX === undefined) return;

    let nearestPt = null;
    let minDist = Infinity;
    points.forEach(pt => {
      const r = pt.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const dist = Math.abs(cx - clientX);
      if (dist < minDist) {
        minDist = dist;
        nearestPt = pt;
      }
    });

    if (nearestPt) {
      renderInfTooltipContent(tooltip, nearestPt);
    }
  }

  lineChartWrap?.addEventListener('pointerover', handleChartTooltip);
  lineChartWrap?.addEventListener('focusin', handleChartTooltip);
  lineChartWrap?.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || e.pointerType === 'pen') {
      handleChartTouch(e);
    } else {
      handleChartTooltip(e);
    }
  });
  lineChartWrap?.addEventListener('touchstart', handleChartTouch, { passive: true });
  lineChartWrap?.addEventListener('touchmove', handleChartTouch, { passive: true });
  lineChartWrap?.addEventListener('pointerleave', () => {
    const tooltip = document.getElementById('rp-inf-chart-tooltip');
    if (tooltip) tooltip.style.display = 'none';
  });
  lineChartWrap?.addEventListener('focusout', () => {
    const tooltip = document.getElementById('rp-inf-chart-tooltip');
    if (tooltip) tooltip.style.display = 'none';
  });

  // Switch Mode
  function switchMode(newMode) {
    if (state.mode === newMode) return;
    state.mode = newMode;

    const isCostMode = newMode === 'cost';
    btnModeCost?.classList.toggle('active', isCostMode);
    btnModeCost?.setAttribute('aria-selected', isCostMode ? 'true' : 'false');
    btnModePower?.classList.toggle('active', !isCostMode);
    btnModePower?.setAttribute('aria-selected', !isCostMode ? 'true' : 'false');

    scheduleUpdate();
  }

  btnModeCost?.addEventListener('click', () => switchMode('cost'));
  btnModePower?.addEventListener('click', () => switchMode('power'));

  // Synced Inputs
  inputPV?.addEventListener('input', () => {
    if (rangePV) rangePV.value = inputPV.value;
    scheduleUpdate();
  });
  rangePV?.addEventListener('input', () => {
    if (inputPV) inputPV.value = rangePV.value;
    scheduleUpdate();
  });

  inputRate?.addEventListener('input', () => {
    if (rangeRate) rangeRate.value = inputRate.value;
    scheduleUpdate();
  });
  rangeRate?.addEventListener('input', () => {
    if (inputRate) inputRate.value = rangeRate.value;
    scheduleUpdate();
  });

  inputYears?.addEventListener('input', scheduleUpdate);
  inputMonths?.addEventListener('input', scheduleUpdate);
}
