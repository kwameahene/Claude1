import logging
from datetime import datetime

import requests

from jobhunter.models import Job
from jobhunter.sources.base import JobSource
from jobhunter.sources.util import strip_html

logger = logging.getLogger(__name__)

ASHBY_URL = "https://api.ashbyhq.com/posting-api/job-board/{company}"


class AshbySource(JobSource):
    name = "ashby"

    def fetch(self, source_config: dict) -> list[Job]:
        companies = source_config.get("companies") or []
        jobs: list[Job] = []
        for company in companies:
            try:
                resp = requests.get(
                    ASHBY_URL.format(company=company),
                    params={"includeCompensation": "true"},
                    timeout=10,
                )
                resp.raise_for_status()
                payload = resp.json()
            except Exception:
                logger.exception("Ashby fetch failed for company=%s", company)
                continue

            for raw_job in payload.get("jobs", []):
                try:
                    jobs.append(self._to_job(raw_job, company))
                except Exception:
                    logger.exception("Failed to parse Ashby job: %r", raw_job.get("id"))
        return jobs

    def _to_job(self, raw: dict, company: str) -> Job:
        posted_at = None
        if raw.get("publishedAt"):
            try:
                posted_at = datetime.fromisoformat(raw["publishedAt"].replace("Z", "+00:00"))
            except ValueError:
                posted_at = None

        salary_min = salary_max = salary_currency = None
        comp = raw.get("compensationTierSummary")
        if isinstance(comp, dict):
            salary_min = comp.get("minValue")
            salary_max = comp.get("maxValue")
            salary_currency = comp.get("currency")

        return Job(
            source=self.name,
            external_id=str(raw["id"]),
            title=raw.get("title", ""),
            company=company,
            location=raw.get("location"),
            remote=bool(raw.get("isRemote")),
            description=strip_html(raw.get("descriptionHtml", "")),
            url=raw.get("jobUrl", ""),
            salary_min=salary_min,
            salary_max=salary_max,
            salary_currency=salary_currency,
            posted_at=posted_at,
        )
