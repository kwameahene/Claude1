#!/usr/bin/env python3
# main.py — Stock Portfolio Analyzer entry point

import argparse
import sys
import time

from config import DEFAULT_WATCHLIST, SECTOR_MAP
from data_fetcher import fetch_multiple_tickers, fetch_news, fetch_vix, get_stock_info
from portfolio import Portfolio
from signal_generator import generate_all_signals, get_sector_rotation_recommendations
from sentiment_analysis import analyze_news_batch, detect_recovery_signal
import dashboard


def _print(msg: str) -> None:
    print(msg, flush=True)


def run_analysis(args: argparse.Namespace) -> None:
    t0 = time.time()
    watchlist = DEFAULT_WATCHLIST[:]

    # ------------------------------------------------------------------ #
    # Portfolio management commands (mutate state, then exit)             #
    # ------------------------------------------------------------------ #
    portfolio = Portfolio()

    if args.add_position:
        ticker, shares_str, cost_str = args.add_position
        try:
            shares = float(shares_str)
            cost = float(cost_str)
        except ValueError:
            _print(f"[error] Invalid shares or cost: {shares_str}, {cost_str}")
            sys.exit(1)
        sector = SECTOR_MAP.get(ticker.upper(), "")
        portfolio.add_position(ticker, shares, cost, sector=sector)
        _print(f"[ok] Added {shares} shares of {ticker.upper()} @ ${cost:.2f}")
        return

    if args.remove_position:
        ticker = args.remove_position.upper()
        try:
            portfolio.remove_position(ticker)
            _print(f"[ok] Removed {ticker} from portfolio.")
        except KeyError:
            _print(f"[error] {ticker} not found in portfolio.")
        return

    # ------------------------------------------------------------------ #
    # Step 1: VIX                                                         #
    # ------------------------------------------------------------------ #
    _print("Fetching VIX...")
    vix_df = fetch_vix()

    # ------------------------------------------------------------------ #
    # Step 2: News + sentiment                                            #
    # ------------------------------------------------------------------ #
    _print("Fetching news headlines...")
    articles = fetch_news()
    _print(f"  {len(articles)} articles loaded.")

    _print("Analyzing sentiment...")
    sentiment_data = analyze_news_batch(articles)
    recovery_signal = detect_recovery_signal(articles)

    if recovery_signal["recovery_detected"]:
        event = recovery_signal["event_type"].replace("_", " ")
        conf = recovery_signal["confidence"]
        _print(f"  *** RECOVERY SIGNAL: {event} (confidence {conf:.0%}) ***")

    # ------------------------------------------------------------------ #
    # Step 3: Price data                                                  #
    # ------------------------------------------------------------------ #
    _print(f"Downloading price data for {len(watchlist)} tickers...")
    price_data = fetch_multiple_tickers(watchlist)
    _print(f"  {len(price_data)} tickers loaded.")

    # ------------------------------------------------------------------ #
    # Step 4: Fundamental info                                            #
    # ------------------------------------------------------------------ #
    _print("Fetching fundamental data...")
    stock_info_map = {}
    for ticker in price_data:
        stock_info_map[ticker] = get_stock_info(ticker)

    # ------------------------------------------------------------------ #
    # Step 5: Signal generation                                           #
    # ------------------------------------------------------------------ #
    _print("Generating signals...")
    signals = generate_all_signals(
        tickers=list(price_data.keys()),
        price_data=price_data,
        news_articles=articles,
        vix_df=vix_df,
        stock_info_map=stock_info_map,
    )

    # ------------------------------------------------------------------ #
    # Step 6: Sector rotation advice                                      #
    # ------------------------------------------------------------------ #
    sector_advice = get_sector_rotation_recommendations(
        signals, sentiment_data, recovery_signal
    )

    # ------------------------------------------------------------------ #
    # Step 7: Portfolio valuation                                         #
    # ------------------------------------------------------------------ #
    portfolio_summary = {}
    if not args.no_portfolio and not portfolio.is_empty():
        port_tickers = portfolio.get_tickers()
        # Fetch any portfolio tickers not already in watchlist
        missing = [t for t in port_tickers if t not in price_data]
        if missing:
            extra = fetch_multiple_tickers(missing)
            price_data.update(extra)
        portfolio_summary = portfolio.get_current_values(price_data)

    # ------------------------------------------------------------------ #
    # Step 8: Generate HTML dashboard                                     #
    # ------------------------------------------------------------------ #
    _print("Generating HTML dashboard...")
    output_path = dashboard.generate_and_open(
        signals=signals,
        sentiment_data=sentiment_data,
        recovery_signal=recovery_signal,
        vix_df=vix_df,
        portfolio_summary=portfolio_summary,
        sector_advice=sector_advice,
        open_browser=not args.no_browser,
        top_n=args.top,
        sector_filter=args.sector,
    )

    elapsed = time.time() - t0
    _print(f"\nDone in {elapsed:.1f}s — report saved to: {output_path}")
    if args.no_browser:
        _print("Open the file in your browser to view the dashboard.")


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Stock Portfolio Analyzer — buy signals driven by technical + political sentiment",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  python main.py                            # full analysis, open dashboard
  python main.py --top 5 --sector tech     # top 5 tech signals only
  python main.py --no-browser              # generate HTML without opening browser
  python main.py --add-position AAPL 10 175.00
  python main.py --remove-position AAPL
""",
    )
    parser.add_argument(
        "--top", type=int, default=10, metavar="N",
        help="Show top N signals in dashboard (default: 10)",
    )
    parser.add_argument(
        "--sector", type=str, default=None, metavar="SECTOR",
        help="Filter signals by sector: tech, defense, energy, index",
    )
    parser.add_argument(
        "--no-browser", action="store_true",
        help="Generate report.html without auto-opening in browser",
    )
    parser.add_argument(
        "--no-portfolio", action="store_true",
        help="Skip portfolio valuation section",
    )
    parser.add_argument(
        "--add-position", nargs=3, metavar=("TICKER", "SHARES", "COST"),
        help="Add a position to the portfolio: TICKER SHARES COST_PER_SHARE",
    )
    parser.add_argument(
        "--remove-position", metavar="TICKER",
        help="Remove a position from the portfolio",
    )

    args = parser.parse_args()
    run_analysis(args)


if __name__ == "__main__":
    main()
