# sentiment_analysis.py — political event detection and news sentiment

from textblob import TextBlob

# --- Keyword taxonomies ---

POLITICAL_KEYWORDS = {
    "trade_war": [
        "tariff", "tariffs", "trade war", "trade deal", "trade dispute",
        "sanctions", "import tax", "export ban", "trade deficit", "trade surplus",
        "trade agreement", "trade policy", "trade negotiation",
    ],
    "military": [
        "ceasefire", "cease-fire", "military conflict", "war", "invasion",
        "nato", "defense spending", "missile", "airstrike", "troops",
        "armed forces", "geopolitical", "escalation",
    ],
    "fed_policy": [
        "federal reserve", "fed reserve", "interest rate", "rate hike",
        "rate cut", "powell", "fomc", "monetary policy", "inflation",
        "quantitative easing", "quantitative tightening", "basis points",
    ],
    "fiscal": [
        "stimulus", "government spending", "debt ceiling", "budget",
        "deficit", "fiscal policy", "tax cut", "tax hike", "spending bill",
    ],
    "regulation": [
        "antitrust", "sec investigation", "regulation", "legislation",
        "regulatory", "compliance", "ban", "probe", "scrutiny",
    ],
}

# Resolution keywords that turn conflict → recovery opportunity
RESOLUTION_KEYWORDS = [
    "pause", "deal", "ceasefire", "cease-fire", "agreement", "lifted",
    "exemption", "truce", "suspended", "rollback", "relief", "negotiation",
    "progress", "breakthrough", "resolved", "eased", "resumed talks",
]

SECTOR_KEYWORD_MAP = {
    "defense": [
        "military", "war", "ceasefire", "nato", "defense budget",
        "pentagon", "missile", "troops", "armed forces", "defense spending",
        "lockheed", "raytheon", "northrop", "general dynamics",
    ],
    "energy": [
        "oil", "opec", "sanctions", "pipeline", "energy policy",
        "crude", "gas prices", "lng", "petroleum", "refinery",
        "exxon", "chevron", "conoco",
    ],
    "tech": [
        "antitrust", "chip ban", "semiconductor", "china tech",
        "ai regulation", "big tech", "export control", "nvidia",
        "apple", "microsoft", "google", "amazon", "meta",
    ],
    "index": [
        "s&p 500", "nasdaq", "dow jones", "market rally", "market selloff",
        "bull market", "bear market", "stock market",
    ],
}

# Amplification factor applied to politically-sensitive headlines
POLITICAL_AMPLIFIER = 1.5


def analyze_headline_sentiment(text: str) -> float:
    """
    Returns polarity score -1.0 (very negative) to +1.0 (very positive).
    TextBlob base score is amplified when political keywords are present.
    """
    if not text:
        return 0.0
    blob = TextBlob(text)
    score = blob.sentiment.polarity

    text_lower = text.lower()
    for keywords in POLITICAL_KEYWORDS.values():
        if any(kw in text_lower for kw in keywords):
            score *= POLITICAL_AMPLIFIER
            break

    return max(-1.0, min(1.0, score))


def classify_event_type(text: str) -> list:
    """
    Returns list of political event categories found in the text.
    E.g. "tariff pause on China" -> ['trade_war']
    """
    found = []
    text_lower = text.lower()
    for event_type, keywords in POLITICAL_KEYWORDS.items():
        if any(kw in text_lower for kw in keywords):
            found.append(event_type)
    return found


def detect_recovery_signal(articles: list) -> dict:
    """
    Looks for the pattern: recent articles contain BOTH a conflict keyword
    AND a resolution keyword — the signature of a political dip reversing.

    Returns:
        recovery_detected (bool)
        event_type (str): which type of conflict is resolving
        confidence (float): 0.0–1.0 based on keyword match density
        relevant_headlines (list[str])
    """
    conflict_hits = {}  # event_type -> list of headlines
    resolution_hits = []

    for article in articles:
        text = f"{article.get('title', '')} {article.get('summary', '')}".lower()
        has_resolution = any(rk in text for rk in RESOLUTION_KEYWORDS)

        for event_type, keywords in POLITICAL_KEYWORDS.items():
            if event_type == "fed_policy":
                continue  # Fed announcements aren't "dip reversals" in same sense
            if any(kw in text for kw in keywords):
                conflict_hits.setdefault(event_type, []).append(
                    article.get("title", "")[:120]
                )
                if has_resolution:
                    resolution_hits.append((event_type, article.get("title", "")[:120]))

    if not resolution_hits:
        return {"recovery_detected": False, "event_type": "", "confidence": 0.0, "relevant_headlines": []}

    # Pick the event type with the most resolution signals
    from collections import Counter
    event_counter = Counter(et for et, _ in resolution_hits)
    top_event, top_count = event_counter.most_common(1)[0]

    total_conflict_count = len(conflict_hits.get(top_event, []))
    confidence = min(1.0, top_count / max(total_conflict_count, 1))

    relevant = [hl for et, hl in resolution_hits if et == top_event][:5]

    return {
        "recovery_detected": True,
        "event_type": top_event,
        "confidence": round(confidence, 2),
        "relevant_headlines": relevant,
    }


def get_sector_sentiment(articles: list, sector: str) -> float:
    """
    Filters articles relevant to a sector and returns mean sentiment.
    Returns 0.0 if no relevant articles found.
    """
    keywords = SECTOR_KEYWORD_MAP.get(sector, [])
    relevant_scores = []

    for article in articles:
        text = f"{article.get('title', '')} {article.get('summary', '')}".lower()
        if any(kw in text for kw in keywords):
            score = analyze_headline_sentiment(
                f"{article.get('title', '')} {article.get('summary', '')}"
            )
            relevant_scores.append(score)

    return round(sum(relevant_scores) / len(relevant_scores), 3) if relevant_scores else 0.0


def analyze_news_batch(articles: list) -> dict:
    """
    Processes a batch of news articles and returns a comprehensive sentiment summary.
    """
    if not articles:
        return {
            "overall_sentiment": 0.0,
            "political_articles": 0,
            "political_ratio": 0.0,
            "event_types": [],
            "sector_sentiment": {},
            "top_negative_headlines": [],
            "top_positive_headlines": [],
            "market_mood": "neutral",
            "article_count": 0,
        }

    scores = []
    political_count = 0
    all_event_types = []
    scored_articles = []

    for article in articles:
        text = f"{article.get('title', '')} {article.get('summary', '')}"
        score = analyze_headline_sentiment(text)
        scores.append(score)
        scored_articles.append((score, article.get("title", "")[:120]))

        event_types = classify_event_type(text)
        if event_types:
            political_count += 1
            all_event_types.extend(event_types)

    overall = round(sum(scores) / len(scores), 3)
    political_ratio = round(political_count / len(articles), 2)

    sorted_scored = sorted(scored_articles, key=lambda x: x[0])
    top_negative = [hl for _, hl in sorted_scored[:3] if _ < 0]
    top_positive = [hl for _, hl in sorted_scored[-3:] if _ > 0][::-1]

    sector_sentiment = {
        sector: get_sector_sentiment(articles, sector)
        for sector in SECTOR_KEYWORD_MAP
    }

    if overall < -0.15:
        mood = "fearful"
    elif overall > 0.15:
        mood = "optimistic"
    else:
        mood = "neutral"

    from collections import Counter
    unique_events = list(Counter(all_event_types).keys())

    return {
        "overall_sentiment": overall,
        "political_articles": political_count,
        "political_ratio": political_ratio,
        "event_types": unique_events,
        "sector_sentiment": sector_sentiment,
        "top_negative_headlines": top_negative,
        "top_positive_headlines": top_positive,
        "market_mood": mood,
        "article_count": len(articles),
    }
