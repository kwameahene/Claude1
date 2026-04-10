# data_fetcher.py — all network I/O, no business logic

import datetime
import urllib.request
import xml.etree.ElementTree as ET
import pandas as pd
import yfinance as yf

from config import RSS_FEEDS, PRICE_HISTORY_DAYS


def fetch_multiple_tickers(tickers: list, days: int = PRICE_HISTORY_DAYS) -> dict:
    """
    Batch-download OHLCV data for all tickers in a single yfinance call.
    Returns {ticker: DataFrame} with columns Open/High/Low/Close/Volume.
    Returns empty dict on total failure; individual failed tickers are skipped.
    """
    end = datetime.date.today()
    start = end - datetime.timedelta(days=days)
    try:
        raw = yf.download(
            tickers,
            start=str(start),
            end=str(end),
            group_by="ticker",
            auto_adjust=True,
            progress=False,
            threads=True,
        )
    except Exception:
        return {}

    result = {}
    if len(tickers) == 1:
        ticker = tickers[0]
        if not raw.empty:
            df = raw.copy()
            df.index = pd.to_datetime(df.index)
            result[ticker] = df
    else:
        for ticker in tickers:
            try:
                df = raw[ticker].dropna(how="all").copy()
                if not df.empty:
                    df.index = pd.to_datetime(df.index)
                    result[ticker] = df
            except (KeyError, TypeError):
                continue

    return result


def fetch_vix(days: int = 60) -> pd.DataFrame:
    """
    Fetches VIX index data from yfinance. Returns DataFrame with Close column.
    Returns empty DataFrame on failure.
    """
    result = fetch_multiple_tickers(["^VIX"], days=days)
    return result.get("^VIX", pd.DataFrame())


def _parse_rss_url(url: str) -> list:
    """
    Fetches and parses a single RSS/Atom feed URL using stdlib only.
    Returns list of {title, summary, published, source} dicts.
    """
    headers = {"User-Agent": "Mozilla/5.0 (compatible; StockAnalyzer/1.0)"}
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=10) as resp:
        raw = resp.read()

    root = ET.fromstring(raw)

    # Detect Atom vs RSS
    ns = {"atom": "http://www.w3.org/2005/Atom"}
    is_atom = root.tag.startswith("{http://www.w3.org/2005/Atom}")

    articles = []
    if is_atom:
        feed_title = root.findtext("atom:title", default=url, namespaces=ns) or url
        for entry in root.findall("atom:entry", ns):
            title = entry.findtext("atom:title", default="", namespaces=ns) or ""
            summary = entry.findtext("atom:summary", default="", namespaces=ns) or ""
            published = entry.findtext("atom:published", default="", namespaces=ns) or ""
            articles.append({"title": title.strip(), "summary": summary.strip(),
                              "published": published, "source": feed_title})
    else:
        # RSS 2.0
        channel = root.find("channel")
        if channel is None:
            return []
        feed_title = channel.findtext("title", default=url) or url
        for item in channel.findall("item"):
            title = item.findtext("title", default="") or ""
            summary = (item.findtext("description", default="")
                       or item.findtext("summary", default="") or "")
            published = item.findtext("pubDate", default="") or ""
            articles.append({"title": title.strip(), "summary": summary.strip(),
                              "published": published, "source": feed_title})
    return articles


def fetch_news_rss(feed_urls: list = None) -> list:
    """
    Parses a list of RSS feed URLs using stdlib urllib + xml.
    Returns a flat list of {title, summary, published, source} dicts.
    Falls back gracefully if individual feeds fail.
    """
    if feed_urls is None:
        feed_urls = RSS_FEEDS

    articles = []
    for url in feed_urls:
        try:
            articles.extend(_parse_rss_url(url))
        except Exception:
            continue

    return articles


def fetch_news(query: str = "") -> list:
    """
    Public dispatcher — always uses free RSS feeds (no API key required).
    Returns list of article dicts with {title, summary, published, source}.
    """
    return fetch_news_rss()


def get_stock_info(ticker: str) -> dict:
    """
    Fetches fundamental info from yfinance .info for a single ticker.
    Returns dict with keys: pe_ratio, market_cap, beta, forward_eps, sector.
    Returns empty dict on failure (yfinance .info is unreliable — never raise).
    """
    try:
        info = yf.Ticker(ticker).info
        return {
            "pe_ratio":    info.get("trailingPE"),
            "market_cap":  info.get("marketCap"),
            "beta":        info.get("beta"),
            "forward_eps": info.get("forwardEps"),
            "sector":      info.get("sector", ""),
        }
    except Exception:
        return {}
