# config.py — centralized configuration and watchlist

# --- Signal thresholds ---
RSI_OVERSOLD = 30
RSI_OVERBOUGHT = 70
VIX_FEAR_THRESHOLD = 25.0
VIX_EXTREME_FEAR = 35.0

SENTIMENT_NEGATIVE_THRESHOLD = -0.15
SENTIMENT_POSITIVE_THRESHOLD = 0.15

# --- Data fetch parameters ---
PRICE_HISTORY_DAYS = 90
NEWS_LOOKBACK_HOURS = 48

# --- Volume signal thresholds ---
VOLUME_SPIKE_MULTIPLIER = 1.5      # 1.5x avg = spike
VOLUME_CAPITULATION_MULTIPLIER = 2.0  # 2x avg = capitulation candidate
CAPITULATION_RSI_MAX = 35
CAPITULATION_DECLINE_DAYS = 5
CAPITULATION_DECLINE_PCT = 5.0     # must be down >5% over last 5 days

# --- Sector map: ticker -> sector label ---
SECTOR_MAP = {
    # Tech
    "AAPL":  "tech",
    "MSFT":  "tech",
    "NVDA":  "tech",
    "GOOGL": "tech",
    "AMZN":  "tech",
    "META":  "tech",
    # Defense
    "LMT":   "defense",
    "RTX":   "defense",
    "NOC":   "defense",
    "GD":    "defense",
    # Energy
    "XOM":   "energy",
    "CVX":   "energy",
    "COP":   "energy",
    "XLE":   "energy",
    # Broad market reference
    "SPY":   "index",
    "QQQ":   "index",
}

DEFAULT_WATCHLIST = list(SECTOR_MAP.keys())

# --- RSS feed URLs (free, no key required) ---
RSS_FEEDS = [
    "https://feeds.finance.yahoo.com/rss/2.0/headline?s=^GSPC&region=US&lang=en-US",
    "https://feeds.reuters.com/reuters/businessNews",
    "https://feeds.reuters.com/reuters/technologyNews",
    "https://www.cnbc.com/id/100003114/device/rss/rss.html",
    "https://www.cnbc.com/id/10000664/device/rss/rss.html",
    "https://rss.nytimes.com/services/xml/rss/nyt/Business.xml",
]

# --- HTML report output path ---
REPORT_PATH = "report.html"
