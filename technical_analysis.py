# technical_analysis.py — pure computation, no I/O
# Uses only pandas + numpy (no pandas-ta or TA-Lib dependency)

import numpy as np
import pandas as pd

from config import (
    RSI_OVERSOLD,
    VOLUME_SPIKE_MULTIPLIER,
    VOLUME_CAPITULATION_MULTIPLIER,
    CAPITULATION_RSI_MAX,
    CAPITULATION_DECLINE_DAYS,
    CAPITULATION_DECLINE_PCT,
)


# ---------------------------------------------------------------------------
# Individual indicator functions
# ---------------------------------------------------------------------------

def _rsi(close: pd.Series, period: int = 14) -> pd.Series:
    delta = close.diff()
    gain = delta.clip(lower=0)
    loss = -delta.clip(upper=0)
    avg_gain = gain.ewm(com=period - 1, min_periods=period).mean()
    avg_loss = loss.ewm(com=period - 1, min_periods=period).mean()
    rs = avg_gain / avg_loss.replace(0, np.nan)
    return 100 - (100 / (1 + rs))


def _macd(close: pd.Series, fast: int = 12, slow: int = 26, signal: int = 9):
    ema_fast = close.ewm(span=fast, adjust=False).mean()
    ema_slow = close.ewm(span=slow, adjust=False).mean()
    macd_line = ema_fast - ema_slow
    signal_line = macd_line.ewm(span=signal, adjust=False).mean()
    histogram = macd_line - signal_line
    return macd_line, signal_line, histogram


def _bollinger(close: pd.Series, period: int = 20, std_dev: float = 2.0):
    mid = close.rolling(period).mean()
    std = close.rolling(period).std()
    upper = mid + std_dev * std
    lower = mid - std_dev * std
    return upper, mid, lower


def _sma(close: pd.Series, period: int) -> pd.Series:
    return close.rolling(period).mean()


def _ema(close: pd.Series, period: int) -> pd.Series:
    return close.ewm(span=period, adjust=False).mean()


def _atr(high: pd.Series, low: pd.Series, close: pd.Series, period: int = 14) -> pd.Series:
    prev_close = close.shift(1)
    tr = pd.concat([
        high - low,
        (high - prev_close).abs(),
        (low - prev_close).abs(),
    ], axis=1).max(axis=1)
    return tr.ewm(com=period - 1, min_periods=period).mean()


# ---------------------------------------------------------------------------
# Main interface
# ---------------------------------------------------------------------------

def add_indicators(df: pd.DataFrame) -> pd.DataFrame:
    """
    Appends technical indicator columns to a price DataFrame.
    Requires columns: Open, High, Low, Close, Volume.
    Returns a copy with added columns.
    """
    if df.empty or len(df) < 20:
        return df

    df = df.copy()
    close = df["Close"]
    high = df["High"]
    low = df["Low"]

    # RSI
    df["RSI_14"] = _rsi(close)

    # MACD
    df["MACD_12_26_9"], df["MACDs_12_26_9"], df["MACDh_12_26_9"] = _macd(close)

    # Bollinger Bands
    df["BBU_20_2"], df["BBM_20_2"], df["BBL_20_2"] = _bollinger(close)

    # Moving averages
    df["SMA_20"]  = _sma(close, 20)
    df["SMA_50"]  = _sma(close, 50)
    df["SMA_200"] = _sma(close, 200)
    df["EMA_9"]   = _ema(close, 9)

    # ATR
    df["ATR_14"] = _atr(high, low, close)

    # Volume SMA
    df["Volume_SMA_20"] = df["Volume"].rolling(20).mean()

    return df


def get_latest_signals(df: pd.DataFrame) -> dict:
    """
    Extracts the most recent row of indicators into a clean summary dict.
    Returns empty dict if data is insufficient.
    """
    if df.empty or len(df) < 20:
        return {}

    row = df.iloc[-1]
    prev = df.iloc[-2] if len(df) >= 2 else row

    # --- RSI ---
    rsi = float(row["RSI_14"]) if "RSI_14" in df.columns and pd.notna(row["RSI_14"]) else 50.0

    # --- MACD crossover ---
    macd_crossover = False
    macd_histogram = 0.0
    if "MACD_12_26_9" in df.columns and "MACDs_12_26_9" in df.columns:
        m = row["MACD_12_26_9"]
        s = row["MACDs_12_26_9"]
        pm = prev["MACD_12_26_9"]
        ps = prev["MACDs_12_26_9"]
        if all(pd.notna(v) for v in [m, s, pm, ps]):
            macd_crossover = bool(m > s and pm <= ps)
    if "MACDh_12_26_9" in df.columns and pd.notna(row["MACDh_12_26_9"]):
        macd_histogram = float(row["MACDh_12_26_9"])

    # --- Bollinger Band position (0 = at lower band, 1 = at upper band) ---
    bb_position = 0.5
    if "BBL_20_2" in df.columns and "BBU_20_2" in df.columns:
        lo = row["BBL_20_2"]
        hi = row["BBU_20_2"]
        price = row["Close"]
        if pd.notna(lo) and pd.notna(hi) and (hi - lo) > 0:
            bb_position = float((price - lo) / (hi - lo))

    # --- Moving average context ---
    above_sma200 = False
    above_sma50 = False
    if "SMA_200" in df.columns and pd.notna(row["SMA_200"]):
        above_sma200 = float(row["Close"]) > float(row["SMA_200"])
    if "SMA_50" in df.columns and pd.notna(row["SMA_50"]):
        above_sma50 = float(row["Close"]) > float(row["SMA_50"])

    # --- 52-week high distance ---
    high_52w = df["Close"].tail(252).max()
    pct_below_52w_high = float((high_52w - row["Close"]) / high_52w * 100) if high_52w > 0 else 0.0

    # --- Trend direction (based on SMA_50 slope over 10 bars) ---
    trend = "sideways"
    if "SMA_50" in df.columns and len(df) >= 10:
        sma50_now = float(row["SMA_50"]) if pd.notna(row["SMA_50"]) else None
        sma50_10 = df["SMA_50"].iloc[-10]
        sma50_10 = float(sma50_10) if pd.notna(sma50_10) else None
        if sma50_now and sma50_10 and sma50_10 != 0:
            slope = (sma50_now - sma50_10) / sma50_10 * 100
            if slope > 0.5:
                trend = "up"
            elif slope < -0.5:
                trend = "down"

    # --- Directional volume signal ---
    volume_signal = _classify_volume_signal(df, row, rsi)

    return {
        "rsi": rsi,
        "macd_crossover": macd_crossover,
        "macd_histogram": macd_histogram,
        "price": float(row["Close"]),
        "bb_position": bb_position,
        "above_sma200": above_sma200,
        "above_sma50": above_sma50,
        "trend_direction": trend,
        "pct_below_52w_high": pct_below_52w_high,
        "volume_signal": volume_signal,
    }


def _classify_volume_signal(df: pd.DataFrame, row: pd.Series, rsi: float) -> str:
    """
    Returns one of: 'bullish_accumulation', 'bearish_distribution',
    'capitulation', 'normal'.

    Bullish accumulation: volume > 1.5x avg AND close > open (up day)
    Bearish distribution: volume > 1.5x avg AND close < open (down day)
    Capitulation:         volume > 2x avg AND close < open AND RSI < 35
                          AND stock down >5% over last CAPITULATION_DECLINE_DAYS sessions
    """
    vol = row.get("Volume") if hasattr(row, "get") else row["Volume"]
    avg_vol = row.get("Volume_SMA_20") if hasattr(row, "get") else row["Volume_SMA_20"]

    if pd.isna(vol) or pd.isna(avg_vol) or avg_vol == 0:
        return "normal"

    vol_ratio = float(vol) / float(avg_vol)
    is_up_day = float(row["Close"]) > float(row["Open"])

    if vol_ratio >= VOLUME_CAPITULATION_MULTIPLIER and not is_up_day and rsi < CAPITULATION_RSI_MAX:
        if len(df) >= CAPITULATION_DECLINE_DAYS + 1:
            past_close = df["Close"].iloc[-(CAPITULATION_DECLINE_DAYS + 1)]
            recent_decline = (float(past_close) - float(row["Close"])) / float(past_close) * 100
            if recent_decline >= CAPITULATION_DECLINE_PCT:
                return "capitulation"

    if vol_ratio >= VOLUME_SPIKE_MULTIPLIER:
        return "bullish_accumulation" if is_up_day else "bearish_distribution"

    return "normal"
