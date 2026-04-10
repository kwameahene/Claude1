# signal_generator.py — multi-factor scoring to produce buy/sell signals

from dataclasses import dataclass, field
from datetime import datetime
from enum import Enum
from typing import Optional

import pandas as pd

from config import (
    RSI_OVERSOLD,
    RSI_OVERBOUGHT,
    VIX_FEAR_THRESHOLD,
    VIX_EXTREME_FEAR,
    SENTIMENT_NEGATIVE_THRESHOLD,
    SECTOR_MAP,
)
from technical_analysis import add_indicators, get_latest_signals
from sentiment_analysis import analyze_news_batch, detect_recovery_signal, get_sector_sentiment


class SignalStrength(Enum):
    STRONG_BUY = "STRONG BUY"
    BUY = "BUY"
    WEAK_BUY = "WEAK BUY"
    HOLD = "HOLD"
    AVOID = "AVOID"


@dataclass
class StockSignal:
    ticker: str
    signal: SignalStrength
    score: float                    # 0–100 composite
    reasons: list = field(default_factory=list)
    technical_score: float = 0.0
    sentiment_score: float = 0.0
    fundamental_score: float = 0.0
    fear_bonus: float = 0.0
    price: float = 0.0
    rsi: float = 50.0
    sector: str = ""
    volume_signal: str = "normal"
    pct_below_52w_high: float = 0.0
    timestamp: datetime = field(default_factory=datetime.now)


def _score_technical(tech: dict) -> tuple:
    """
    Scores technical indicators 0–45 points.
    Returns (score, reasons_list).
    """
    score = 0.0
    reasons = []

    rsi = tech.get("rsi", 50.0)
    if rsi < RSI_OVERSOLD:
        score += 15
        reasons.append(f"Oversold — RSI {rsi:.1f}")
    elif rsi < 40:
        score += 8
        reasons.append(f"Near oversold — RSI {rsi:.1f}")
    elif rsi > RSI_OVERBOUGHT:
        score -= 5
        reasons.append(f"Overbought — RSI {rsi:.1f}")

    if tech.get("macd_crossover"):
        score += 10
        reasons.append("MACD bullish crossover")
    elif tech.get("macd_histogram", 0) > 0:
        score += 4
        reasons.append("MACD histogram positive")

    bb_pos = tech.get("bb_position", 0.5)
    if bb_pos < 0.1:
        score += 8
        reasons.append("Price at/below lower Bollinger Band")
    elif bb_pos < 0.25:
        score += 4
        reasons.append("Price near lower Bollinger Band")

    vol_sig = tech.get("volume_signal", "normal")
    if vol_sig == "bullish_accumulation":
        score += 10
        reasons.append("Bullish volume accumulation (high vol up-day)")
    elif vol_sig == "capitulation":
        score += 8
        reasons.append("Capitulation volume — potential reversal bottom")
    elif vol_sig == "bearish_distribution":
        score -= 5
        reasons.append("Bearish distribution volume (high vol down-day)")

    below_52w = tech.get("pct_below_52w_high", 0.0)
    if below_52w > 30:
        score += 4
        reasons.append(f"Trading {below_52w:.0f}% below 52-week high")

    return max(0.0, score), reasons


def _score_sentiment(sentiment_data: dict, recovery_signal: dict, sector: str) -> tuple:
    """
    Scores sentiment 0–30 points (contrarian — fear = opportunity).
    Returns (score, reasons_list).
    """
    score = 0.0
    reasons = []

    overall = sentiment_data.get("overall_sentiment", 0.0)
    if overall < SENTIMENT_NEGATIVE_THRESHOLD:
        score += 10
        reasons.append(f"Market fear (sentiment {overall:.2f}) — contrarian buy opportunity")
    elif overall < 0:
        score += 5

    sector_sent = sentiment_data.get("sector_sentiment", {}).get(sector, 0.0)
    if sector_sent < SENTIMENT_NEGATIVE_THRESHOLD:
        score += 8
        reasons.append(f"{sector.title()} sector under news pressure — dip opportunity")

    if recovery_signal.get("recovery_detected"):
        event = recovery_signal.get("event_type", "")
        conf = recovery_signal.get("confidence", 0.0)
        score += 12
        reasons.append(f"Political resolution detected: {event.replace('_', ' ')} (confidence {conf:.0%})")

    if sentiment_data.get("political_ratio", 0) > 0.3:
        score += 5
        reasons.append("High political news ratio — event-driven dip (not fundamentals)")

    return min(30.0, score), reasons


def _score_fundamentals(stock_info: dict) -> tuple:
    """
    Scores fundamental quality 0–20 points.
    Returns (score, reasons_list).
    """
    score = 0.0
    reasons = []

    market_cap = stock_info.get("market_cap")
    if market_cap and market_cap > 10_000_000_000:
        score += 5
        reasons.append("Large-cap stability (>$10B market cap)")

    pe = stock_info.get("pe_ratio")
    if pe and 5 < pe < 30:
        score += 8
        reasons.append(f"Reasonable valuation (P/E {pe:.1f})")
    elif pe and 30 <= pe < 50:
        score += 3

    fwd_eps = stock_info.get("forward_eps")
    if fwd_eps and fwd_eps > 0:
        score += 4
        reasons.append("Positive forward earnings")

    beta = stock_info.get("beta")
    if beta and beta < 1.5:
        score += 3
        reasons.append(f"Manageable volatility (beta {beta:.2f})")

    return min(20.0, score), reasons


def _score_fear(vix_df: pd.DataFrame) -> tuple:
    """
    Scores VIX fear gauge 0–10 bonus points.
    Returns (score, reasons_list).
    """
    if vix_df is None or vix_df.empty:
        return 0.0, []

    try:
        vix_latest = float(vix_df["Close"].iloc[-1])
    except (KeyError, IndexError, ValueError):
        return 0.0, []

    if vix_latest >= VIX_EXTREME_FEAR:
        return 10.0, [f"Extreme market fear — VIX {vix_latest:.1f} (historic buy opportunity)"]
    elif vix_latest >= VIX_FEAR_THRESHOLD:
        return 6.0, [f"Elevated fear — VIX {vix_latest:.1f} (quality stocks at discount)"]
    elif vix_latest >= 20:
        return 3.0, [f"Mild fear — VIX {vix_latest:.1f}"]
    return 0.0, []


def _score_to_strength(score: float) -> SignalStrength:
    if score >= 70:
        return SignalStrength.STRONG_BUY
    elif score >= 50:
        return SignalStrength.BUY
    elif score >= 35:
        return SignalStrength.WEAK_BUY
    elif score >= 20:
        return SignalStrength.HOLD
    return SignalStrength.AVOID


def generate_signal(
    ticker: str,
    price_df: pd.DataFrame,
    news_articles: list,
    vix_df: pd.DataFrame,
    stock_info: dict,
    sector: str,
    sentiment_data: Optional[dict] = None,
    recovery_signal: Optional[dict] = None,
) -> StockSignal:
    """
    Generates a composite buy/sell signal for a single ticker.
    Pre-computed sentiment_data and recovery_signal can be passed in to
    avoid reprocessing news for every ticker.
    """
    # Run technical indicators
    enriched_df = add_indicators(price_df)
    tech = get_latest_signals(enriched_df)

    # Compute sentiment once if not provided
    if sentiment_data is None:
        sentiment_data = analyze_news_batch(news_articles)
    if recovery_signal is None:
        recovery_signal = detect_recovery_signal(news_articles)

    t_score, t_reasons = _score_technical(tech)
    s_score, s_reasons = _score_sentiment(sentiment_data, recovery_signal, sector)
    f_score, f_reasons = _score_fundamentals(stock_info)
    v_score, v_reasons = _score_fear(vix_df)

    total = t_score + s_score + f_score + v_score
    all_reasons = t_reasons + s_reasons + f_reasons + v_reasons

    return StockSignal(
        ticker=ticker,
        signal=_score_to_strength(total),
        score=round(total, 1),
        reasons=all_reasons,
        technical_score=t_score,
        sentiment_score=s_score,
        fundamental_score=f_score,
        fear_bonus=v_score,
        price=tech.get("price", 0.0),
        rsi=tech.get("rsi", 50.0),
        sector=sector,
        volume_signal=tech.get("volume_signal", "normal"),
        pct_below_52w_high=tech.get("pct_below_52w_high", 0.0),
    )


def generate_all_signals(
    tickers: list,
    price_data: dict,
    news_articles: list,
    vix_df: pd.DataFrame,
    stock_info_map: dict,
) -> list:
    """
    Generates signals for all tickers. Computes sentiment once and reuses it.
    Returns list of StockSignal sorted by score descending.
    """
    # Compute shared sentiment data once
    sentiment_data = analyze_news_batch(news_articles)
    recovery_signal = detect_recovery_signal(news_articles)

    signals = []
    for ticker in tickers:
        price_df = price_data.get(ticker)
        if price_df is None or price_df.empty:
            continue
        sector = SECTOR_MAP.get(ticker, "unknown")
        stock_info = stock_info_map.get(ticker, {})
        try:
            sig = generate_signal(
                ticker=ticker,
                price_df=price_df,
                news_articles=news_articles,
                vix_df=vix_df,
                stock_info=stock_info,
                sector=sector,
                sentiment_data=sentiment_data,
                recovery_signal=recovery_signal,
            )
            signals.append(sig)
        except Exception as e:
            print(f"  [warn] Signal generation failed for {ticker}: {e}")
            continue

    return sorted(signals, key=lambda s: s.score, reverse=True)


def get_sector_rotation_recommendations(
    signals: list,
    sentiment_data: dict,
    recovery_signal: dict,
) -> dict:
    """
    Returns sector-level weighting advice based on political context and signals.
    """
    advice = {}
    sector_sentiment = sentiment_data.get("sector_sentiment", {})
    event_types = sentiment_data.get("event_types", [])
    recovery_detected = recovery_signal.get("recovery_detected", False)
    recovery_event = recovery_signal.get("event_type", "")

    # Aggregate average signal score per sector
    sector_scores = {}
    for sig in signals:
        sector_scores.setdefault(sig.sector, []).append(sig.score)
    sector_avg = {s: sum(v) / len(v) for s, v in sector_scores.items()}

    for sector in set(list(sector_sentiment.keys()) + list(sector_avg.keys())):
        avg = sector_avg.get(sector, 50.0)
        sent = sector_sentiment.get(sector, 0.0)

        if sector == "defense":
            if "military" in event_types and not recovery_detected:
                advice[sector] = "OVERWEIGHT — active military conflict drives defense spending"
            elif recovery_detected and recovery_event == "military":
                advice[sector] = "NEUTRAL — conflict resolution may reduce defense tailwind"
            else:
                advice[sector] = "NEUTRAL"

        elif sector == "energy":
            if "trade_war" in event_types and sent < -0.1:
                advice[sector] = "UNDERWEIGHT — trade tensions pressure energy demand"
            elif recovery_detected and recovery_event == "trade_war":
                advice[sector] = "OVERWEIGHT — trade deal recovery boosts energy demand"
            else:
                advice[sector] = "NEUTRAL"

        elif sector == "tech":
            if "regulation" in event_types or "trade_war" in event_types:
                advice[sector] = "UNDERWEIGHT — regulatory/trade headwinds for tech"
            elif avg >= 50:
                advice[sector] = "OVERWEIGHT — strong technical signals"
            else:
                advice[sector] = "NEUTRAL"

        else:
            if avg >= 55:
                advice[sector] = "OVERWEIGHT — above-average signal strength"
            elif avg <= 35:
                advice[sector] = "UNDERWEIGHT — weak signals"
            else:
                advice[sector] = "NEUTRAL"

    return advice
