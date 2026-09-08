#!/usr/bin/env python3
import argparse
import logging
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent / "src"))

from jobhunter.config import load_config
from jobhunter.pipeline import run_pipeline


def main() -> None:
    parser = argparse.ArgumentParser(description="Run the daily job-match digest pipeline.")
    parser.add_argument("--config", default="config/criteria.yaml", help="Path to criteria.yaml")
    parser.add_argument("--env", default=".env", help="Path to .env file")
    parser.add_argument("--dry-run", action="store_true", help="Skip real LLM calls")
    parser.add_argument("--limit", type=int, default=None, help="Cap total fetched jobs (testing)")
    parser.add_argument(
        "--sources", default=None, help="Comma-separated list of sources to run (default: all enabled)"
    )
    parser.add_argument("-v", "--verbose", action="store_true")
    args = parser.parse_args()

    logging.basicConfig(
        level=logging.INFO if args.verbose else logging.WARNING,
        format="%(asctime)s %(levelname)s %(name)s: %(message)s",
    )

    config = load_config(args.config, env_path=args.env)
    only_sources = args.sources.split(",") if args.sources else None

    result = run_pipeline(
        config,
        dry_run=args.dry_run,
        only_sources=only_sources,
        limit=args.limit,
    )

    print(f"Fetched: {result.total_fetched}")
    print(f"After hard filters: {result.total_after_filters}")
    print(f"Scored by LLM: {result.total_scored}")
    print(f"In digest: {result.total_in_digest}")
    if result.digest_path:
        print(f"Digest written to: {result.digest_path}")
    else:
        print("No digest written (no jobs to score today).")


if __name__ == "__main__":
    main()
