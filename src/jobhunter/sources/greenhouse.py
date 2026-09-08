import logging
from datetime import datetime

import requests

from jobhunter.models import Job
from jobhunter.sources.base import JobSource
from jobhunter.sources.util import strip_html

logger = logging.getLogger(__name__)

GREENHOUSE_URL = "https://boards-api.greenhouse.io/v1/boards/{company}/jobs"


class GreenhouseSource(JobSource):
    name = "greenhouse"

    def fetch(self, source_config: dict) -> list[Job]:
        companies = source_config.get("companies") or []
        jobs: list[Job] = []
        for company in companies:
            try:
                resp = requests.get(
                    GREENHOUSE_URL.format(company=company),
                    params={"content": "true"},
                    timeout=10,
                )
                resp.raise_for_status()
                payload = resp.json()
            except Exception:
                logger.exception("Greenhouse fetch failed for company=%s", company)
                continue

            for raw_job in payload.get("jobs", []):
                try:
                    jobs.append(self._to_job(raw_job, company))
                except Exception:
                    logger.exception("Failed to parse Greenhouse job: %r", raw_job.get("id"))
        return jobs

    def _to_job(self, raw: dict, company: str) -> Job:
        posted_at = None
        if raw.get("updated_at"):
            try:
                posted_at = datetime.fromisoformat(raw["updated_at"].replace("Z", "+00:00"))
            except ValueError:
                posted_at = None
        location = None
        if isinstance(raw.get("location"), dict):
            location = raw["location"].get("name")
        return Job(
            source=self.name,
            external_id=str(raw["id"]),
            title=raw.get("title", ""),
            company=company,
            location=location,
            remote="remote" in (location or "").lower(),
            description=strip_html(raw.get("content", "")),
            url=raw.get("absolute_url", ""),
            posted_at=posted_at,
        )
