# dashboard.py — generates a self-contained HTML report and opens it in the browser

import webbrowser
from datetime import datetime
from pathlib import Path

from jinja2 import Template

from config import REPORT_PATH
from signal_generator import SignalStrength

# ---------------------------------------------------------------------------
# HTML Template
# ---------------------------------------------------------------------------

_TEMPLATE = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Stock Portfolio Analyzer — {{ run_time }}</title>
<script src="https://cdn.jsdelivr.net/npm/chart.js@4/dist/chart.umd.min.js"></script>
<style>
  :root {
    --bg: #0f1117; --card: #1a1d27; --border: #2a2d3a;
    --text: #e2e8f0; --muted: #8892a4;
    --green: #22c55e; --red: #ef4444; --yellow: #eab308;
    --blue: #3b82f6; --purple: #a855f7; --orange: #f97316;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: var(--bg); color: var(--text); font-family: 'Segoe UI', system-ui, sans-serif;
         font-size: 14px; line-height: 1.6; padding: 24px; }
  h1 { font-size: 1.6rem; margin-bottom: 4px; }
  h2 { font-size: 1.1rem; margin-bottom: 12px; color: var(--muted); font-weight: 500; }
  h3 { font-size: 0.95rem; margin-bottom: 8px; color: var(--muted); text-transform: uppercase;
       letter-spacing: 0.05em; }
  .header { margin-bottom: 24px; }
  .timestamp { color: var(--muted); font-size: 0.85rem; }
  .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 20px; }
  .grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-bottom: 20px; }
  .grid-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 20px; }
  @media (max-width: 900px) { .grid-2, .grid-3, .grid-4 { grid-template-columns: 1fr; } }
  .card { background: var(--card); border: 1px solid var(--border); border-radius: 10px;
          padding: 16px; }
  .card-title { font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.08em;
                color: var(--muted); margin-bottom: 6px; }
  .card-value { font-size: 1.8rem; font-weight: 700; }
  .green { color: var(--green); }
  .red { color: var(--red); }
  .yellow { color: var(--yellow); }
  .blue { color: var(--blue); }
  .muted { color: var(--muted); }

  /* Alert banner */
  .recovery-alert { background: linear-gradient(135deg, #14532d, #166534);
    border: 1px solid #22c55e; border-radius: 10px; padding: 16px 20px; margin-bottom: 20px; }
  .recovery-alert h3 { color: var(--green); font-size: 1rem; text-transform: none;
                        letter-spacing: 0; margin-bottom: 6px; }
  .recovery-alert .conf { font-size: 0.85rem; color: #86efac; margin-bottom: 8px; }
  .recovery-alert ul { padding-left: 18px; }
  .recovery-alert li { font-size: 0.85rem; color: #bbf7d0; margin-bottom: 3px; }

  /* Signal badges */
  .badge { display: inline-block; padding: 2px 10px; border-radius: 20px;
           font-size: 0.75rem; font-weight: 700; letter-spacing: 0.04em; white-space: nowrap; }
  .badge-strong-buy { background: #14532d; color: #4ade80; border: 1px solid #22c55e; }
  .badge-buy        { background: #052e16; color: #86efac; border: 1px solid #16a34a; }
  .badge-weak-buy   { background: #1c2e4a; color: #93c5fd; border: 1px solid #3b82f6; }
  .badge-hold       { background: #292524; color: #d6d3d1; border: 1px solid #78716c; }
  .badge-avoid      { background: #450a0a; color: #fca5a5; border: 1px solid #ef4444; }

  /* Table */
  .table-wrap { overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; }
  th { text-align: left; padding: 8px 10px; color: var(--muted); font-size: 0.75rem;
       text-transform: uppercase; letter-spacing: 0.05em; border-bottom: 1px solid var(--border); }
  td { padding: 9px 10px; border-bottom: 1px solid var(--border); vertical-align: top; }
  tr:last-child td { border-bottom: none; }
  tr:hover td { background: rgba(255,255,255,0.02); }
  .score-bar-wrap { display: flex; align-items: center; gap: 8px; }
  .score-bar { height: 6px; border-radius: 3px; background: var(--border); flex: 1; min-width: 60px; }
  .score-bar-fill { height: 100%; border-radius: 3px; }
  .score-num { font-size: 0.8rem; font-weight: 700; min-width: 28px; }
  .reasons { font-size: 0.78rem; color: var(--muted); margin-top: 3px; }
  .reasons li { margin-bottom: 1px; }

  /* Sector cards */
  .sector-card { background: var(--card); border: 1px solid var(--border); border-radius: 10px;
                 padding: 14px; }
  .sector-name { font-weight: 700; text-transform: uppercase; font-size: 0.85rem;
                 letter-spacing: 0.06em; margin-bottom: 4px; }
  .sector-advice { font-size: 0.82rem; color: var(--muted); margin-top: 4px; }
  .ow  { color: var(--green); } .uw { color: var(--red); } .nt { color: var(--yellow); }

  /* Mood pill */
  .mood-fearful { color: var(--red); font-weight: 700; }
  .mood-optimistic { color: var(--green); font-weight: 700; }
  .mood-neutral { color: var(--yellow); font-weight: 700; }

  /* Headlines */
  .headline-list { list-style: none; }
  .headline-list li { padding: 6px 0; border-bottom: 1px solid var(--border);
                       font-size: 0.85rem; color: var(--muted); }
  .headline-list li:last-child { border-bottom: none; }

  /* No-data notice */
  .no-data { color: var(--muted); font-size: 0.88rem; padding: 16px 0; }

  /* Chart container */
  .chart-container { position: relative; height: 220px; }

  section { margin-bottom: 28px; }
</style>
</head>
<body>

<div class="header">
  <h1>📈 Stock Portfolio Analyzer</h1>
  <div class="timestamp">Generated {{ run_time }} &nbsp;|&nbsp; {{ tickers_analyzed }} tickers analyzed</div>
</div>

<!-- ============================================================ RECOVERY ALERT -->
{% if recovery.recovery_detected %}
<div class="recovery-alert">
  <h3>🚨 Political Recovery Signal Detected</h3>
  <div class="conf">Event type: <strong>{{ recovery.event_type | replace('_', ' ') | title }}</strong>
    &nbsp;|&nbsp; Confidence: <strong>{{ (recovery.confidence * 100) | int }}%</strong></div>
  {% if recovery.relevant_headlines %}
  <ul>
    {% for hl in recovery.relevant_headlines %}
    <li>{{ hl }}</li>
    {% endfor %}
  </ul>
  {% endif %}
</div>
{% endif %}

<!-- ============================================================ MARKET OVERVIEW -->
<section>
  <h2>Market Overview</h2>
  <div class="grid-4">
    <div class="card">
      <div class="card-title">VIX (Fear Index)</div>
      <div class="card-value {% if vix >= 35 %}red{% elif vix >= 25 %}yellow{% else %}green{% endif %}">
        {{ "%.1f"|format(vix) }}</div>
      <div class="muted" style="font-size:0.8rem;margin-top:4px">
        {% if vix >= 35 %}Extreme Fear{% elif vix >= 25 %}Elevated Fear{% elif vix >= 20 %}Mild Concern{% else %}Low Volatility{% endif %}
      </div>
    </div>
    <div class="card">
      <div class="card-title">Market Mood</div>
      <div class="card-value" style="font-size:1.3rem;padding-top:6px">
        <span class="mood-{{ sentiment.market_mood }}">{{ sentiment.market_mood | title }}</span>
      </div>
      <div class="muted" style="font-size:0.8rem;margin-top:4px">
        Sentiment score: {{ "%.2f"|format(sentiment.overall_sentiment) }}</div>
    </div>
    <div class="card">
      <div class="card-title">Political News Ratio</div>
      <div class="card-value {% if sentiment.political_ratio > 0.3 %}yellow{% else %}muted{% endif %}">
        {{ (sentiment.political_ratio * 100) | int }}%</div>
      <div class="muted" style="font-size:0.8rem;margin-top:4px">
        {{ sentiment.political_articles }} of {{ sentiment.article_count }} articles</div>
    </div>
    <div class="card">
      <div class="card-title">Active Events</div>
      <div style="margin-top:6px">
        {% if sentiment.event_types %}
          {% for et in sentiment.event_types %}
          <span class="badge badge-hold" style="margin:2px">{{ et | replace('_',' ') | title }}</span>
          {% endfor %}
        {% else %}
          <span class="muted">None detected</span>
        {% endif %}
      </div>
    </div>
  </div>
</section>

<!-- ============================================================ BUY SIGNALS -->
<section>
  <h2>Top Buy Signals</h2>
  {% if signals %}
  <div class="card table-wrap">
    <table>
      <thead>
        <tr>
          <th>#</th><th>Ticker</th><th>Sector</th><th>Signal</th>
          <th>Score</th><th>Price</th><th>RSI</th><th>Volume</th><th>Key Reasons</th>
        </tr>
      </thead>
      <tbody>
        {% for sig in signals %}
        <tr>
          <td class="muted">{{ loop.index }}</td>
          <td><strong>{{ sig.ticker }}</strong></td>
          <td><span class="muted">{{ sig.sector | title }}</span></td>
          <td>
            {% if sig.signal == 'STRONG BUY' %}
              <span class="badge badge-strong-buy">STRONG BUY</span>
            {% elif sig.signal == 'BUY' %}
              <span class="badge badge-buy">BUY</span>
            {% elif sig.signal == 'WEAK BUY' %}
              <span class="badge badge-weak-buy">WEAK BUY</span>
            {% elif sig.signal == 'HOLD' %}
              <span class="badge badge-hold">HOLD</span>
            {% else %}
              <span class="badge badge-avoid">AVOID</span>
            {% endif %}
          </td>
          <td>
            <div class="score-bar-wrap">
              <div class="score-bar">
                <div class="score-bar-fill" style="width:{{ sig.score }}%;
                  background:{% if sig.score >= 70 %}#22c55e{% elif sig.score >= 50 %}#86efac
                  {% elif sig.score >= 35 %}#3b82f6{% else %}#6b7280{% endif %}"></div>
              </div>
              <span class="score-num {% if sig.score >= 70 %}green{% elif sig.score >= 50 %}green
                {% elif sig.score >= 35 %}blue{% else %}muted{% endif %}">{{ sig.score }}</span>
            </div>
          </td>
          <td>${{ "%.2f"|format(sig.price) }}</td>
          <td class="{% if sig.rsi < 30 %}green{% elif sig.rsi > 70 %}red{% else %}muted{% endif %}">
            {{ "%.1f"|format(sig.rsi) }}</td>
          <td>
            {% if sig.volume_signal == 'bullish_accumulation' %}
              <span style="color:var(--green);font-size:0.78rem">▲ Accumulation</span>
            {% elif sig.volume_signal == 'capitulation' %}
              <span style="color:var(--yellow);font-size:0.78rem">⚡ Capitulation</span>
            {% elif sig.volume_signal == 'bearish_distribution' %}
              <span style="color:var(--red);font-size:0.78rem">▼ Distribution</span>
            {% else %}
              <span class="muted" style="font-size:0.78rem">Normal</span>
            {% endif %}
          </td>
          <td>
            {% if sig.reasons %}
            <ul class="reasons">
              {% for r in sig.reasons[:3] %}
              <li>{{ r }}</li>
              {% endfor %}
            </ul>
            {% endif %}
          </td>
        </tr>
        {% endfor %}
      </tbody>
    </table>
  </div>
  {% else %}
  <p class="no-data">No signals generated — check that price data loaded correctly.</p>
  {% endif %}
</section>

<!-- ============================================================ SECTOR ROTATION -->
<section>
  <h2>Sector Rotation Guide</h2>
  {% if sector_advice %}
  <div class="grid-3">
    {% for sector, advice in sector_advice.items() %}
    <div class="sector-card">
      <div class="sector-name">{{ sector | title }}</div>
      <div class="sector-advice">
        {% if 'OVERWEIGHT' in advice %}
          <span class="ow">▲ {{ advice }}</span>
        {% elif 'UNDERWEIGHT' in advice %}
          <span class="uw">▼ {{ advice }}</span>
        {% else %}
          <span class="nt">→ {{ advice }}</span>
        {% endif %}
      </div>
    </div>
    {% endfor %}
  </div>
  {% else %}
  <p class="no-data">No sector rotation data available.</p>
  {% endif %}
</section>

<!-- ============================================================ PORTFOLIO -->
{% if portfolio %}
<section>
  <h2>Portfolio Status</h2>
  <div class="grid-4" style="margin-bottom:16px">
    <div class="card">
      <div class="card-title">Total Value</div>
      <div class="card-value">${{ "{:,.2f}".format(portfolio.total_value) }}</div>
    </div>
    <div class="card">
      <div class="card-title">Total Cost</div>
      <div class="card-value muted">${{ "{:,.2f}".format(portfolio.total_cost) }}</div>
    </div>
    <div class="card">
      <div class="card-title">Total Return</div>
      <div class="card-value {% if portfolio.total_return_pct >= 0 %}green{% else %}red{% endif %}">
        {{ "%+.2f"|format(portfolio.total_return_pct) }}%
      </div>
    </div>
    <div class="card">
      <div class="card-title">Gain / Loss</div>
      <div class="card-value {% if portfolio.total_gain_loss >= 0 %}green{% else %}red{% endif %}">
        ${{ "%+,.2f"|format(portfolio.total_gain_loss) }}
      </div>
    </div>
  </div>

  <div class="grid-2">
    <div class="card table-wrap">
      <h3>Positions</h3>
      <table>
        <thead>
          <tr><th>Ticker</th><th>Shares</th><th>Avg Cost</th><th>Price</th><th>Value</th><th>Return</th></tr>
        </thead>
        <tbody>
          {% for pos in portfolio.positions %}
          <tr>
            <td><strong>{{ pos.ticker }}</strong></td>
            <td class="muted">{{ pos.shares }}</td>
            <td class="muted">${{ "%.2f"|format(pos.avg_cost) }}</td>
            <td>{% if pos.current_price %}${{ "%.2f"|format(pos.current_price) }}{% else %}<span class="muted">N/A</span>{% endif %}</td>
            <td>${{ "{:,.2f}".format(pos.current_value) }}</td>
            <td class="{% if pos.return_pct >= 0 %}green{% else %}red{% endif %}">
              {{ "%+.2f"|format(pos.return_pct) }}%</td>
          </tr>
          {% endfor %}
        </tbody>
      </table>
    </div>

    <div class="card">
      <h3>Sector Allocation</h3>
      {% if portfolio.sector_allocation %}
      <div class="chart-container">
        <canvas id="sectorChart"></canvas>
      </div>
      {% else %}
      <p class="no-data">No allocation data.</p>
      {% endif %}
    </div>
  </div>
</section>

<script>
(function() {
  var ctx = document.getElementById('sectorChart');
  if (!ctx) return;
  var data = {{ sector_chart_data | tojson }};
  new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: data.labels,
      datasets: [{
        data: data.values,
        backgroundColor: ['#22c55e','#3b82f6','#f97316','#a855f7','#eab308','#ef4444','#06b6d4'],
        borderColor: '#1a1d27',
        borderWidth: 2,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { position: 'bottom', labels: { color: '#8892a4', font: { size: 11 }, padding: 12 } }
      }
    }
  });
})();
</script>
{% endif %}

<!-- ============================================================ NEWS HEADLINES -->
<section>
  <h2>News Headlines Driving Sentiment</h2>
  <div class="grid-2">
    <div class="card">
      <h3 style="color:var(--red)">Most Negative</h3>
      {% if sentiment.top_negative_headlines %}
      <ul class="headline-list">
        {% for hl in sentiment.top_negative_headlines %}
        <li>{{ hl }}</li>
        {% endfor %}
      </ul>
      {% else %}
      <p class="no-data">None found.</p>
      {% endif %}
    </div>
    <div class="card">
      <h3 style="color:var(--green)">Most Positive</h3>
      {% if sentiment.top_positive_headlines %}
      <ul class="headline-list">
        {% for hl in sentiment.top_positive_headlines %}
        <li>{{ hl }}</li>
        {% endfor %}
      </ul>
      {% else %}
      <p class="no-data">None found.</p>
      {% endif %}
    </div>
  </div>
</section>

<footer style="color:var(--muted);font-size:0.78rem;text-align:center;padding-top:12px;
  border-top:1px solid var(--border)">
  Stock Portfolio Analyzer &mdash; For informational purposes only. Not financial advice.
  Data via Yahoo Finance &amp; public RSS feeds.
</footer>

</body>
</html>
"""


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

def generate_and_open(
    signals: list,
    sentiment_data: dict,
    recovery_signal: dict,
    vix_df,
    portfolio_summary: dict,
    sector_advice: dict,
    open_browser: bool = True,
    top_n: int = 10,
    sector_filter: str = None,
) -> str:
    """
    Renders the HTML dashboard, writes it to REPORT_PATH, and optionally
    opens it in the default browser. Returns the output file path.
    """
    # Filter and limit signals
    display_signals = signals
    if sector_filter:
        display_signals = [s for s in display_signals if s.sector == sector_filter.lower()]
    display_signals = display_signals[:top_n]

    # VIX latest value
    vix_value = 0.0
    if vix_df is not None and not vix_df.empty:
        try:
            vix_value = float(vix_df["Close"].iloc[-1])
        except (KeyError, IndexError):
            pass

    # Serialize signals for template
    serialized_signals = []
    for sig in display_signals:
        serialized_signals.append({
            "ticker": sig.ticker,
            "sector": sig.sector,
            "signal": sig.signal.value,
            "score": sig.score,
            "price": sig.price,
            "rsi": sig.rsi,
            "volume_signal": sig.volume_signal,
            "reasons": sig.reasons,
            "pct_below_52w_high": sig.pct_below_52w_high,
        })

    # Sector allocation chart data
    sector_chart_data = {"labels": [], "values": []}
    if portfolio_summary:
        alloc = portfolio_summary.get("sector_allocation", {})
        sector_chart_data["labels"] = list(alloc.keys())
        sector_chart_data["values"] = list(alloc.values())

    template = Template(_TEMPLATE)
    html = template.render(
        run_time=datetime.now().strftime("%Y-%m-%d %H:%M"),
        tickers_analyzed=len(signals),
        signals=serialized_signals,
        sentiment=sentiment_data,
        recovery=recovery_signal,
        vix=vix_value,
        portfolio=portfolio_summary if portfolio_summary else None,
        sector_advice=sector_advice,
        sector_chart_data=sector_chart_data,
    )

    output_path = Path(REPORT_PATH)
    output_path.write_text(html, encoding="utf-8")

    if open_browser:
        webbrowser.open(output_path.resolve().as_uri())

    return str(output_path.resolve())
