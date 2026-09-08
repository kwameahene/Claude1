import logging
from dataclasses import dataclass
from pathlib import Path

from jobhunter.config import Config
from jobhunter.matching.filters import apply_hard_filters
from jobhunter.matching.scorer import score_jobs
from jobhunter.profile.resume_parser import extract_text
from jobhunter.sources import SOURCE_REGISTRY
from jobhunter.storage.seen_store import SeenStore
from jobhunter.digest.render import write_digest

logger = logging.getLogger(__name__)


@dataclass
class RunResult:
    digest_path: Path | None
    total_fetched: int
    total_after_filters: int
    total_scored: int
    total_in_digest: int


def run_pipeline(
    config: Config,
    db_path: str = "data/seen_jobs.db",
    output_dir: str = "output",
    dry_run: bool = False,
    only_sources: list[str] | None = None,
    limit: int | None = None,
) -> RunResult:
    seen_store = SeenStore(str(config.config_dir / db_path))

    all_jobs = []
    for name, source_config in config.sources.items():
        if only_sources and name not in only_sources:
            continue
        if not source_config.get("enabled", False):
            continue
        source = SOURCE_REGISTRY.get(name)
        if source is None:
            logger.warning("No adapter registered for source %r, skipping", name)
            continue
        jobs = source.fetch(source_config)
        logger.info("Fetched %d jobs from %s", len(jobs), name)
        all_jobs.extend(jobs)

    if limit:
        all_jobs = all_jobs[:limit]

    filtered_jobs = apply_hard_filters(all_jobs, config.criteria, seen_store)
    logger.info(
        "%d/%d jobs survived hard filters", len(filtered_jobs), len(all_jobs)
    )

    resume_text = ""
    if filtered_jobs:
        resume_text = extract_text(config.resume_path)

    matches = score_jobs(
        filtered_jobs,
        resume_text=resume_text,
        criteria=config.criteria,
        model=config.llm.get("model", "claude-sonnet-5"),
        batch_size=config.llm.get("batch_size", 8),
        dry_run=dry_run,
    )

    min_fit_score = config.digest.get("min_fit_score", 60)
    for match in matches:
        seen_store.record(
            match.job,
            fit_score=match.fit_score,
            surfaced_in_digest=match.fit_score >= min_fit_score,
        )

    digest_path = None
    if matches:
        digest_path = write_digest(
            matches,
            output_dir=str(config.config_dir / output_dir),
            max_jobs=config.digest.get("max_jobs", 25),
            min_fit_score=min_fit_score,
        )

    total_in_digest = sum(1 for m in matches if m.fit_score >= min_fit_score)
    return RunResult(
        digest_path=digest_path,
        total_fetched=len(all_jobs),
        total_after_filters=len(filtered_jobs),
        total_scored=len(matches),
        total_in_digest=total_in_digest,
    )
