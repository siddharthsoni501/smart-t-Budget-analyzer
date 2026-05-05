from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import requests
import numpy as np
import os
from sklearn.linear_model import LinearRegression
import json
from datetime import datetime

# Serve the frontend folder as static files
FRONTEND_DIR = os.path.join(os.path.dirname(__file__), "..", "frontend")
app = Flask(__name__, static_folder=FRONTEND_DIR, static_url_path="")
CORS(app)

@app.route("/")
def serve_index():
    return send_from_directory(FRONTEND_DIR, "index.html")

@app.route("/<path:path>")
def serve_static(path):
    return send_from_directory(FRONTEND_DIR, path)

# ─────────────────────────────────────────────
#  Simple ML Model (trained on synthetic data)
# ─────────────────────────────────────────────
# Features: [inflation, interest_rate, gdp_growth]
# Labels:   [savings_ratio, investment_ratio, expenses_ratio]
X_train = np.array([
    [8.0, 2.0, 2.0],
    [6.5, 4.0, 5.5],
    [3.0, 6.0, 4.0],
    [7.0, 3.5, 6.0],
    [2.0, 7.0, 3.5],
    [5.0, 5.0, 5.0],
    [9.0, 1.5, 1.5],
    [4.0, 4.5, 6.5],
    [1.5, 8.0, 7.0],
    [10.0, 1.0, 1.0],
    [3.5, 5.5, 5.5],
    [6.0, 3.0, 4.5],
])

y_train = np.array([
    [0.40, 0.20, 0.40],
    [0.30, 0.30, 0.40],
    [0.20, 0.40, 0.40],
    [0.35, 0.25, 0.40],
    [0.15, 0.50, 0.35],
    [0.25, 0.35, 0.40],
    [0.45, 0.15, 0.40],
    [0.22, 0.43, 0.35],
    [0.12, 0.53, 0.35],
    [0.50, 0.10, 0.40],
    [0.20, 0.42, 0.38],
    [0.32, 0.28, 0.40],
])

ml_model = LinearRegression()
ml_model.fit(X_train, y_train)

# ─────────────────────────────────────────────
#  Economic Data  (fallback to realistic mock)
# ─────────────────────────────────────────────
FRED_API_KEY = os.environ.get("FRED_API_KEY", "")

def fetch_fred_series(series_id: str, default: float) -> float:
    """Fetch latest observation from FRED API, fall back to default."""
    if not FRED_API_KEY:
        return default
    try:
        url = (
            f"https://api.stlouisfed.org/fred/series/observations"
            f"?series_id={series_id}&api_key={FRED_API_KEY}"
            f"&file_type=json&sort_order=desc&limit=1"
        )
        r = requests.get(url, timeout=5)
        r.raise_for_status()
        obs = r.json()["observations"]
        val = float(obs[0]["value"])
        return val
    except Exception:
        return default

def get_economic_data():
    inflation    = fetch_fred_series("CPIAUCSL", 4.9)   # CPI YoY ~ latest
    interest     = fetch_fred_series("FEDFUNDS",  5.3)  # Fed Funds Rate
    gdp_growth   = fetch_fred_series("A191RL1Q225SBEA", 2.8)  # Real GDP growth

    return {
        "inflation":     round(inflation, 2),
        "interest_rate": round(interest, 2),
        "gdp_growth":    round(gdp_growth, 2),
        "source":        "FRED / World Bank (live)" if FRED_API_KEY else "Simulated (realistic defaults)",
        "last_updated":  datetime.utcnow().strftime("%Y-%m-%d %H:%M UTC"),
    }

# ─────────────────────────────────────────────
#  Core Allocation Logic
# ─────────────────────────────────────────────
def rule_based_allocation(income: float, risk: str, data: dict) -> dict:
    inflation    = data["inflation"]
    interest     = data["interest_rate"]
    gdp          = data["gdp_growth"]

    # Base ratios depend on risk profile
    base = {
        "conservative": {"savings": 0.35, "investment": 0.15, "expenses": 0.50},
        "moderate":     {"savings": 0.25, "investment": 0.30, "expenses": 0.45},
        "aggressive":   {"savings": 0.15, "investment": 0.50, "expenses": 0.35},
    }
    s = base.get(risk, base["moderate"])
    savings_r    = s["savings"]
    investment_r = s["investment"]
    expenses_r   = s["expenses"]

    suggestions = []

    # Rule 1 – Inflation
    if inflation > 6:
        savings_r    += 0.10
        expenses_r   -= 0.10
        suggestions.append({
            "icon": "🔴",
            "title": "High Inflation Alert",
            "body": f"Inflation is high at {inflation}%. Boost savings to protect purchasing power.",
            "severity": "high",
        })
    elif inflation < 3:
        expenses_r   += 0.05
        savings_r    -= 0.05
        suggestions.append({
            "icon": "🟢",
            "title": "Low Inflation",
            "body": f"Inflation is low at {inflation}%. You can spend more comfortably.",
            "severity": "low",
        })

    # Rule 2 – Interest Rate
    if interest < 4:
        investment_r += 0.10
        savings_r    -= 0.05
        suggestions.append({
            "icon": "📈",
            "title": "Low Interest Rate",
            "body": f"Rates are low at {interest}%. Great time to invest — borrow cost is cheap.",
            "severity": "medium",
        })
    elif interest > 6:
        savings_r    += 0.05
        investment_r -= 0.05
        suggestions.append({
            "icon": "🏦",
            "title": "High Interest Rate",
            "body": f"Rates are high at {interest}%. Consider high-yield savings accounts.",
            "severity": "medium",
        })

    # Rule 3 – GDP Growth
    if gdp > 5:
        expenses_r   += 0.05
        investment_r += 0.03
        savings_r    -= 0.08
        suggestions.append({
            "icon": "📊",
            "title": "Strong GDP Growth",
            "body": f"Economy is growing at {gdp}%. Good climate for spending and investing.",
            "severity": "low",
        })
    elif gdp < 2:
        savings_r    += 0.05
        expenses_r   -= 0.05
        suggestions.append({
            "icon": "⚠️",
            "title": "Slow GDP Growth",
            "body": f"Economy is sluggish ({gdp}%). Build an emergency fund and cut discretionary spend.",
            "severity": "high",
        })

    # Clamp to [0, 1]
    total = savings_r + investment_r + expenses_r
    savings_r    = max(0.05, savings_r    / total)
    investment_r = max(0.05, investment_r / total)
    expenses_r   = max(0.10, expenses_r   / total)

    # Normalise again after clamping
    total = savings_r + investment_r + expenses_r
    savings_r    /= total
    investment_r /= total
    expenses_r   /= total

    return {
        "savings_pct":    round(savings_r * 100, 1),
        "investment_pct": round(investment_r * 100, 1),
        "expenses_pct":   round(expenses_r * 100, 1),
        "savings":        round(income * savings_r, 2),
        "investment":     round(income * investment_r, 2),
        "expenses":       round(income * expenses_r, 2),
        "suggestions":    suggestions,
        "model":          "Rule-Based Engine",
    }


def ml_based_allocation(income: float, data: dict) -> dict:
    X = np.array([[data["inflation"], data["interest_rate"], data["gdp_growth"]]])
    ratios = ml_model.predict(X)[0]

    # Clamp & normalise
    ratios = np.clip(ratios, 0.05, 0.85)
    ratios /= ratios.sum()

    s_r, i_r, e_r = ratios[0], ratios[1], ratios[2]

    return {
        "savings_pct":    round(s_r * 100, 1),
        "investment_pct": round(i_r * 100, 1),
        "expenses_pct":   round(e_r * 100, 1),
        "savings":        round(income * s_r, 2),
        "investment":     round(income * i_r, 2),
        "expenses":       round(income * e_r, 2),
        "suggestions":    [],
        "model":          "ML Linear Regression",
    }


# ─────────────────────────────────────────────
#  API Endpoints
# ─────────────────────────────────────────────
@app.route("/api/economic-data", methods=["GET"])
def economic_data():
    return jsonify(get_economic_data())


@app.route("/api/allocate", methods=["POST"])
def allocate():
    body = request.get_json(force=True)
    income  = float(body.get("income", 0))
    risk    = body.get("risk", "moderate").lower()
    mode    = body.get("mode", "rule").lower()   # "rule" or "ml"
    goals   = body.get("goals", [])

    if income <= 0:
        return jsonify({"error": "Income must be a positive number"}), 400

    econ = get_economic_data()

    if mode == "ml":
        allocation = ml_based_allocation(income, econ)
    else:
        allocation = rule_based_allocation(income, risk, econ)

    # Emergency fund check
    monthly_expenses = allocation["expenses"]
    emergency_fund_target = monthly_expenses * 6
    allocation["emergency_fund_target"] = round(emergency_fund_target, 2)

    # Goal breakdown (simple split)
    allocation["goals"] = goals
    allocation["economic_data"] = econ
    allocation["income"] = income
    allocation["risk"] = risk
    allocation["currency"] = body.get("currency", "₹")

    return jsonify(allocation)


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "timestamp": datetime.utcnow().isoformat()})


if __name__ == "__main__":
    app.run(debug=True, port=5000)
