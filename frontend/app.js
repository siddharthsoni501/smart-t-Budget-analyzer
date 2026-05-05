/* ================================================
   SMARTBUDGET AI — Frontend JavaScript
   Handles: API calls, Chart.js, UI state, animations
   ================================================ */

const API_BASE = "http://127.0.0.1:5000/api";

// ── State ──────────────────────────────────────
let selectedRisk   = "moderate";
let selectedModel  = "rule";
let donutChart     = null;
let barChart       = null;
let economicData   = null;

// ── Init ───────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  setupNavScroll();
  setupRiskSelector();
  setupCurrencySync();
  checkBackendStatus();
  fetchEconomicData();

  // Auto-refresh every 60 seconds
  setInterval(fetchEconomicData, 60_000);
});

// ── Navbar Scroll Effect ───────────────────────
function setupNavScroll() {
  const navbar = document.getElementById("navbar");
  window.addEventListener("scroll", () => {
    navbar.classList.toggle("scrolled", window.scrollY > 30);

    // Update active nav link based on scroll
    const sections = ["dashboard", "indicators", "advisor"];
    let current = "";
    sections.forEach(id => {
      const el = document.getElementById(id);
      if (el && window.scrollY >= el.offsetTop - 100) current = id;
    });
    document.querySelectorAll(".nav-link").forEach(link => {
      link.classList.toggle("active", link.getAttribute("href") === "#" + current);
    });
  });
}

// ── Risk Selector ──────────────────────────────
function setupRiskSelector() {
  document.querySelectorAll(".risk-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".risk-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      selectedRisk = btn.dataset.risk;
    });
  });
}

// ── Currency Prefix Sync ───────────────────────
function setupCurrencySync() {
  const sel = document.getElementById("currencySelect");
  sel.addEventListener("change", () => {
    document.getElementById("currencyPrefix").textContent = sel.value;
  });
}

// ── Model Selection ────────────────────────────
function setModel(mode) {
  selectedModel = mode;
  document.getElementById("modelRule").classList.toggle("active", mode === "rule");
  document.getElementById("modelML").classList.toggle("active", mode === "ml");
}

// ── Backend Health Check ───────────────────────
async function checkBackendStatus() {
  const dot  = document.getElementById("apiStatusDot");
  const text = document.getElementById("apiStatusText");
  try {
    const res = await fetch(`${API_BASE}/health`, { signal: AbortSignal.timeout(4000) });
    if (res.ok) {
      dot.classList.add("online");
      dot.classList.remove("offline");
      text.textContent = "Backend Online";
      return;
    }
  } catch (_) {}
  dot.classList.add("offline");
  text.textContent = "Backend Offline";
}

// ── Fetch Economic Data ────────────────────────
async function fetchEconomicData() {
  try {
    const res  = await fetch(`${API_BASE}/economic-data`, { signal: AbortSignal.timeout(6000) });
    const data = await res.json();
    economicData = data;
    renderEconomicIndicators(data);
  } catch (err) {
    // Show fallback values
    renderEconomicIndicators({
      inflation: 4.9, interest_rate: 5.3, gdp_growth: 2.8,
      source: "Demo Mode (backend offline)",
      last_updated: new Date().toUTCString(),
    });
  }
}

// ── Render Economic Indicators ─────────────────
function renderEconomicIndicators(data) {
  // Inflation
  const inflation = data.inflation;
  document.getElementById("inflationVal").textContent = `${inflation}%`;
  const inflBar = document.getElementById("inflationBar");
  inflBar.style.width = `${Math.min(inflation * 8, 100)}%`;
  inflBar.style.background = inflation > 6 ? "var(--accent-red)" : inflation > 4 ? "var(--accent-orange)" : "var(--accent-green)";

  const inflBadge = document.getElementById("inflationBadge");
  if (inflation > 6) { inflBadge.textContent = "HIGH ↑"; inflBadge.className = "indicator-badge badge-danger"; }
  else if (inflation > 3) { inflBadge.textContent = "MODERATE"; inflBadge.className = "indicator-badge badge-warning"; }
  else { inflBadge.textContent = "LOW ↓"; inflBadge.className = "indicator-badge badge-success"; }
  document.getElementById("inflationVal").style.color = inflation > 6 ? "var(--accent-red)" : inflation > 4 ? "var(--accent-orange)" : "var(--accent-green)";

  // Interest Rate
  const interest = data.interest_rate;
  document.getElementById("interestVal").textContent = `${interest}%`;
  const intBar = document.getElementById("interestBar");
  intBar.style.width = `${Math.min(interest * 10, 100)}%`;
  intBar.style.background = interest > 6 ? "var(--accent-red)" : interest > 4 ? "var(--accent-orange)" : "var(--accent-green)";

  const intBadge = document.getElementById("interestBadge");
  if (interest > 6) { intBadge.textContent = "HIGH ↑"; intBadge.className = "indicator-badge badge-danger"; }
  else if (interest > 3) { intBadge.textContent = "MODERATE"; intBadge.className = "indicator-badge badge-warning"; }
  else { intBadge.textContent = "LOW ↓"; intBadge.className = "indicator-badge badge-success"; }
  document.getElementById("interestVal").style.color = interest > 6 ? "var(--accent-red)" : interest > 4 ? "var(--accent-orange)" : "var(--accent-green)";

  // GDP
  const gdp = data.gdp_growth;
  document.getElementById("gdpVal").textContent = `${gdp}%`;
  const gdpBar = document.getElementById("gdpBar");
  gdpBar.style.width = `${Math.min(gdp * 10, 100)}%`;
  gdpBar.style.background = gdp > 4 ? "var(--accent-green)" : gdp > 2 ? "var(--accent-orange)" : "var(--accent-red)";

  const gdpBadge = document.getElementById("gdpBadge");
  if (gdp > 4) { gdpBadge.textContent = "STRONG ↑"; gdpBadge.className = "indicator-badge badge-success"; }
  else if (gdp > 2) { gdpBadge.textContent = "STABLE"; gdpBadge.className = "indicator-badge badge-warning"; }
  else { gdpBadge.textContent = "SLOW ↓"; gdpBadge.className = "indicator-badge badge-danger"; }
  document.getElementById("gdpVal").style.color = gdp > 4 ? "var(--accent-green)" : gdp > 2 ? "var(--accent-orange)" : "var(--accent-red)";

  // Source
  document.getElementById("dataSource").textContent = data.source || "—";
  document.getElementById("dataUpdated").textContent = "Updated: " + (data.last_updated || "—");

  // Remove shimmer
  document.querySelectorAll(".indicator-card.shimmer").forEach(c => c.classList.add("loaded"));
}

// ── Format Currency ────────────────────────────
function fmtCurrency(amount, symbol) {
  if (amount >= 100_000) return `${symbol}${(amount / 100_000).toFixed(2)}L`;
  if (amount >= 1_000)   return `${symbol}${(amount / 1_000).toFixed(1)}K`;
  return `${symbol}${amount.toFixed(0)}`;
}

// ── Main Calculate Function ────────────────────
async function calculateBudget() {
  const income = parseFloat(document.getElementById("incomeInput").value);
  const currency = document.getElementById("currencySelect").value;

  if (!income || income <= 0) {
    shakeElement("incomeInput");
    return;
  }

  // Get selected goals
  const goals = [...document.querySelectorAll(".goal-chip input:checked")]
    .map(el => el.value);

  // Show loading
  setCalcLoading(true);

  try {
    const res = await fetch(`${API_BASE}/allocate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        income,
        risk:     selectedRisk,
        mode:     selectedModel,
        goals,
        currency,
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Server error");
    }

    const data = await res.json();
    renderResults(data, currency);
    renderSuggestions(data.suggestions || []);

    // Scroll to results
    setTimeout(() => {
      document.getElementById("resultsContent").scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 300);

  } catch (err) {
    // Fallback: run client-side allocation if backend is offline
    const fallback = clientSideAllocate(income, selectedRisk, economicData);
    renderResults({ ...fallback, income, currency, emergency_fund_target: fallback.expenses * 6 }, currency);
    renderSuggestions(fallback.suggestions);
  } finally {
    setCalcLoading(false);
  }
}

// ── Client-Side Fallback Allocation ───────────
function clientSideAllocate(income, risk, econ) {
  const data = econ || { inflation: 4.9, interest_rate: 5.3, gdp_growth: 2.8 };
  const base = {
    conservative: { savings: 0.35, investment: 0.15, expenses: 0.50 },
    moderate:     { savings: 0.25, investment: 0.30, expenses: 0.45 },
    aggressive:   { savings: 0.15, investment: 0.50, expenses: 0.35 },
  };
  let { savings: s, investment: i, expenses: e } = base[risk] || base.moderate;
  const suggestions = [];

  if (data.inflation > 6) { s += 0.1; e -= 0.1; suggestions.push({ icon:"🔴", title:"High Inflation Alert", body:`Inflation at ${data.inflation}%. Boost savings to protect purchasing power.`, severity:"high" }); }
  if (data.interest_rate < 4) { i += 0.1; s -= 0.05; suggestions.push({ icon:"📈", title:"Low Interest Rate", body:`Rates at ${data.interest_rate}%. Great time to invest.`, severity:"medium" }); }
  if (data.gdp_growth > 5) { e += 0.05; suggestions.push({ icon:"📊", title:"Strong GDP Growth", body:`Economy growing at ${data.gdp_growth}%. Conducive for spending.`, severity:"low" }); }

  const total = s + i + e;
  s /= total; i /= total; e /= total;

  return {
    savings: income * s, savings_pct: +(s*100).toFixed(1),
    investment: income * i, investment_pct: +(i*100).toFixed(1),
    expenses: income * e, expenses_pct: +(e*100).toFixed(1),
    suggestions,
    model: "Rule-Based Engine (Offline)",
  };
}

// ── Render Results ─────────────────────────────
function renderResults(data, currency) {
  const sym = currency || data.currency || "₹";

  document.getElementById("resultsEmpty").style.display   = "none";
  document.getElementById("resultsContent").style.display = "flex";

  // Summary cards
  animateCount("resSavings",    data.savings,    sym);
  animateCount("resInvestment", data.investment, sym);
  animateCount("resExpenses",   data.expenses,   sym);
  document.getElementById("resSavingsPct").textContent    = `${data.savings_pct}%`;
  document.getElementById("resInvestmentPct").textContent = `${data.investment_pct}%`;
  document.getElementById("resExpensesPct").textContent   = `${data.expenses_pct}%`;

  // Emergency fund
  animateCount("resEmergency", data.emergency_fund_target, sym);

  // Model badge
  document.getElementById("modelBadge").textContent = `⚙️ ${data.model || "Rule-Based Engine"}`;

  // Center amount of donut
  document.getElementById("chartCenterAmount").textContent = fmtCurrency(data.income || (data.savings + data.investment + data.expenses), sym);

  // Charts
  buildDonutChart(data, sym);
  buildBarChart(data, sym);
}

// ── Animated Count ─────────────────────────────
function animateCount(id, target, sym) {
  const el = document.getElementById(id);
  const start = 0;
  const duration = 900;
  const startTime = performance.now();

  function update(ts) {
    const progress = Math.min((ts - startTime) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = start + (target - start) * eased;
    el.textContent = fmtCurrency(current, sym);
    if (progress < 1) requestAnimationFrame(update);
    else el.textContent = fmtCurrency(target, sym);
  }
  requestAnimationFrame(update);
}

// ── Donut Chart ────────────────────────────────
function buildDonutChart(data, sym) {
  const ctx = document.getElementById("donutChart").getContext("2d");

  if (donutChart) donutChart.destroy();

  const colors = ["#10b981", "#3b82f6", "#f59e0b"];
  const labels = ["Savings", "Investment", "Expenses"];
  const values = [data.savings, data.investment, data.expenses];

  donutChart = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels,
      datasets: [{
        data: values,
        backgroundColor: colors.map(c => c + "cc"),
        borderColor: colors,
        borderWidth: 2,
        hoverOffset: 8,
      }],
    },
    options: {
      cutout: "72%",
      responsive: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: ctx => ` ${ctx.label}: ${fmtCurrency(ctx.raw, sym)} (${((ctx.raw / values.reduce((a,b)=>a+b)) * 100).toFixed(1)}%)`,
          },
          backgroundColor: "#0a1628",
          titleColor: "#f0f6ff",
          bodyColor: "#8ba3c7",
          borderColor: "rgba(99,179,237,0.2)",
          borderWidth: 1,
          padding: 12,
        },
      },
      animation: { animateRotate: true, duration: 900, easing: "easeOutQuart" },
    },
  });

  // Legend
  const legend = document.getElementById("chartLegend");
  legend.innerHTML = labels.map((l, i) =>
    `<div class="legend-item">
       <div class="legend-dot" style="background:${colors[i]}"></div>
       ${l}
     </div>`
  ).join("");
}

// ── Bar Chart ──────────────────────────────────
function buildBarChart(data, sym) {
  const ctx = document.getElementById("barChart").getContext("2d");

  if (barChart) barChart.destroy();

  const chartData = [
    { label: "💰 Savings",    value: data.savings,    color: "#10b981" },
    { label: "📈 Investment", value: data.investment, color: "#3b82f6" },
    { label: "🏠 Expenses",   value: data.expenses,   color: "#f59e0b" },
  ];

  barChart = new Chart(ctx, {
    type: "bar",
    data: {
      labels: chartData.map(d => d.label),
      datasets: [{
        label: "Amount",
        data: chartData.map(d => d.value),
        backgroundColor: chartData.map(d => d.color + "33"),
        borderColor: chartData.map(d => d.color),
        borderWidth: 2,
        borderRadius: 8,
        borderSkipped: false,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: { label: ctx => ` ${fmtCurrency(ctx.raw, sym)}` },
          backgroundColor: "#0a1628",
          titleColor: "#f0f6ff",
          bodyColor: "#8ba3c7",
          borderColor: "rgba(99,179,237,0.2)",
          borderWidth: 1,
          padding: 12,
        },
      },
      scales: {
        x: {
          ticks: { color: "#8ba3c7", font: { family: "'Inter', sans-serif", size: 12 } },
          grid: { color: "rgba(255,255,255,0.04)" },
        },
        y: {
          ticks: { color: "#8ba3c7", callback: v => fmtCurrency(v, sym), font: { family: "'Inter', sans-serif", size: 11 } },
          grid: { color: "rgba(255,255,255,0.06)" },
        },
      },
      animation: { duration: 900, easing: "easeOutQuart" },
    },
  });
}

// ── Render AI Suggestions ──────────────────────
function renderSuggestions(suggestions) {
  const container = document.getElementById("suggestionsList");

  if (!suggestions || suggestions.length === 0) {
    container.innerHTML = `
      <div class="suggestions-placeholder">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>
        <p>No specific alerts for current economic conditions. Your budget looks well balanced!</p>
      </div>`;
    return;
  }

  container.innerHTML = suggestions.map((s, i) => `
    <div class="suggestion-card ${s.severity || 'medium'}" style="animation-delay: ${i * 0.1}s">
      <div class="suggestion-icon">${s.icon || "💡"}</div>
      <div>
        <div class="suggestion-title">${s.title}</div>
        <div class="suggestion-body">${s.body}</div>
      </div>
    </div>
  `).join("");

  // Auto-scroll to advisor section
  setTimeout(() => {
    document.getElementById("advisor").scrollIntoView({ behavior: "smooth", block: "start" });
  }, 800);
}

// ── Loading State ──────────────────────────────
function setCalcLoading(loading) {
  const btn     = document.getElementById("calculateBtn");
  const text    = document.getElementById("calcBtnText");
  const spinner = document.getElementById("calcSpinner");
  btn.disabled   = loading;
  spinner.style.display = loading ? "block" : "none";
  text.textContent = loading ? "Analysing…" : "Calculate Allocation";
}

// ── Shake Animation ────────────────────────────
function shakeElement(id) {
  const el = document.getElementById(id);
  el.style.animation = "none";
  el.style.border = "1px solid var(--accent-red)";
  setTimeout(() => {
    el.style.animation = "shake 0.4s ease";
    setTimeout(() => {
      el.style.border = "";
      el.style.animation = "";
    }, 600);
  }, 10);
}

// Shake keyframe added dynamically
const style = document.createElement("style");
style.textContent = `
@keyframes shake {
  0%,100% { transform: translateX(0); }
  20%,60% { transform: translateX(-6px); }
  40%,80% { transform: translateX(6px); }
}`;
document.head.appendChild(style);
