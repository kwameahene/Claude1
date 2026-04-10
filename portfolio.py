# portfolio.py — position tracking backed by portfolio_data.json

import json
import os
from dataclasses import asdict, dataclass
from datetime import date
from typing import Optional

import pandas as pd

PORTFOLIO_FILE = "portfolio_data.json"


@dataclass
class Position:
    ticker: str
    shares: float
    avg_cost: float
    purchase_date: str
    sector: str
    notes: str = ""


class Portfolio:
    def __init__(self, data_file: str = PORTFOLIO_FILE):
        self._file = data_file
        self._positions: dict[str, Position] = {}
        if os.path.exists(self._file):
            self.load()

    # ------------------------------------------------------------------
    # Mutation
    # ------------------------------------------------------------------

    def add_position(
        self,
        ticker: str,
        shares: float,
        cost_per_share: float,
        sector: str = "",
        notes: str = "",
    ) -> None:
        """Adds a new position or dollar-cost-averages into an existing one."""
        ticker = ticker.upper()
        if ticker in self._positions:
            existing = self._positions[ticker]
            total_shares = existing.shares + shares
            avg_cost = (existing.shares * existing.avg_cost + shares * cost_per_share) / total_shares
            self._positions[ticker] = Position(
                ticker=ticker,
                shares=round(total_shares, 6),
                avg_cost=round(avg_cost, 4),
                purchase_date=existing.purchase_date,
                sector=sector or existing.sector,
                notes=notes or existing.notes,
            )
        else:
            self._positions[ticker] = Position(
                ticker=ticker,
                shares=round(shares, 6),
                avg_cost=round(cost_per_share, 4),
                purchase_date=str(date.today()),
                sector=sector,
                notes=notes,
            )
        self.save()

    def remove_position(self, ticker: str) -> None:
        ticker = ticker.upper()
        if ticker not in self._positions:
            raise KeyError(f"{ticker} not in portfolio")
        del self._positions[ticker]
        self.save()

    # ------------------------------------------------------------------
    # Queries
    # ------------------------------------------------------------------

    def get_tickers(self) -> list:
        return list(self._positions.keys())

    def is_empty(self) -> bool:
        return len(self._positions) == 0

    def get_current_values(self, price_data: dict) -> dict:
        """
        Calculates current portfolio P&L.
        price_data: {ticker: DataFrame} from data_fetcher.fetch_multiple_tickers()
        """
        if self.is_empty():
            return {}

        positions_detail = []
        total_cost = 0.0
        total_value = 0.0
        sector_values: dict[str, float] = {}

        for ticker, pos in self._positions.items():
            df = price_data.get(ticker)
            current_price = None
            if df is not None and not df.empty:
                try:
                    current_price = float(df["Close"].iloc[-1])
                except (KeyError, IndexError):
                    pass

            cost_basis = pos.shares * pos.avg_cost
            current_val = pos.shares * current_price if current_price else cost_basis
            gain_loss = current_val - cost_basis
            return_pct = (gain_loss / cost_basis * 100) if cost_basis > 0 else 0.0

            total_cost += cost_basis
            total_value += current_val
            sector_values[pos.sector] = sector_values.get(pos.sector, 0.0) + current_val

            positions_detail.append({
                "ticker": ticker,
                "shares": pos.shares,
                "avg_cost": pos.avg_cost,
                "current_price": current_price,
                "cost_basis": round(cost_basis, 2),
                "current_value": round(current_val, 2),
                "gain_loss": round(gain_loss, 2),
                "return_pct": round(return_pct, 2),
                "sector": pos.sector,
                "notes": pos.notes,
            })

        total_return_pct = ((total_value - total_cost) / total_cost * 100) if total_cost > 0 else 0.0

        # Sector allocation as % of total portfolio value
        sector_allocation = {
            s: round(v / total_value * 100, 1) if total_value > 0 else 0.0
            for s, v in sector_values.items()
        }

        sorted_by_return = sorted(positions_detail, key=lambda x: x["return_pct"])
        best = sorted_by_return[-1]["ticker"] if sorted_by_return else ""
        worst = sorted_by_return[0]["ticker"] if sorted_by_return else ""

        return {
            "positions": positions_detail,
            "total_cost": round(total_cost, 2),
            "total_value": round(total_value, 2),
            "total_gain_loss": round(total_value - total_cost, 2),
            "total_return_pct": round(total_return_pct, 2),
            "sector_allocation": sector_allocation,
            "best_performer": best,
            "worst_performer": worst,
        }

    # ------------------------------------------------------------------
    # Persistence
    # ------------------------------------------------------------------

    def save(self) -> None:
        data = {ticker: asdict(pos) for ticker, pos in self._positions.items()}
        with open(self._file, "w") as f:
            json.dump(data, f, indent=2)

    def load(self) -> None:
        try:
            with open(self._file) as f:
                data = json.load(f)
            self._positions = {
                ticker: Position(**pos_data)
                for ticker, pos_data in data.items()
            }
        except (json.JSONDecodeError, TypeError, KeyError):
            self._positions = {}
