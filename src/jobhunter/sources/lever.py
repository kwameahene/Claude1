import logging
from datetime import datetime, timezone

import requests

from jobhunter.models import Job
from jobhunter.sources.base import JobSource
from jobhunter.sources.util import strip_html

logger = logging.getLogger(__name__)

LEVER_URL = "https://api.lever.co/v0/postings/{company}"


class LeverSource(JobSource):
    name = "lever"

    def fetch(self, source_config: dict) -> list[Job]:
        companies = source_config.get("companies") or []
        jobs: list[Job] = []
        for company in companies:
            try:
                resp = requests.get(
                    LEVER_URL.format(company=company), params={"mode": "json"}, timeout=10
                )
                resp.raise_for_status()
                payload = resp.json()
            except Exception:
                logger.exception("Lever fetch failed for company=%s", company)
                continue

            for raw_job in payload:
                try:
                    jobs.append(self._to_job(raw_job, company))
                except Exception:
                    logger.exception("Failed to parse Lever job: %r", raw_job.get("id"))
        return jobs

    def _to_job(self, raw: dict, company: str) -> Job:
        posted_at = None
        if raw.get("createdAt"):
            try:
                posted_at = datetime.fromtimestamp(raw["createdAt"] / 1000, tz=timezone.utc)
            except (ValueError, OSError, TypeError):
                posted_at = None
        categories = raw.get("categories", {}) or {}
        location = categories.get("location")
        description = raw.get("descriptionPlain") or strip_html(raw.get("description", ""))
        return Job(
            source=self.name,
            external_id=str(raw["id"]),
            title=raw.get("text", ""),
            company=company,
            location=location,
            remote=bool(location and "remote" in location.lower()),
            description=description,
            url=raw.get("hostedUrl", ""),
            posted_at=posted_at,
        )
