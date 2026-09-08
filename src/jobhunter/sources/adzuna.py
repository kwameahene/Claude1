import logging
import os
from datetime import datetime

import requests

from jobhunter.models import Job
from jobhunter.sources.base import JobSource
from jobhunter.sources.util import strip_html

logger = logging.getLogger(__name__)

ADZUNA_URL = "https://api.adzuna.com/v1/api/jobs/{country}/search/1"


class AdzunaSource(JobSource):
    name = "adzuna"

    def fetch(self, source_config: dict) -> list[Job]:
        app_id = os.environ.get("ADZUNA_APP_ID")
        app_key = os.environ.get("ADZUNA_APP_KEY")
        if not app_id or not app_key:
            logger.warning("Adzuna enabled but ADZUNA_APP_ID/ADZUNA_APP_KEY not set, skipping")
            return []

        country = source_config.get("country", "us")
        params = {
            "app_id": app_id,
            "app_key": app_key,
            "what": source_config.get("what", ""),
            "where": source_config.get("where", ""),
            "content-type": "application/json",
        }
        try:
            resp = requests.get(ADZUNA_URL.format(country=country), params=params, timeout=10)
            resp.raise_for_status()
            payload = resp.json()
        except Exception:
            logger.exception("Adzuna fetch failed")
            return []

        jobs: list[Job] = []
        for raw_job in payload.get("results", []):
            try:
                jobs.append(self._to_job(raw_job))
            except Exception:
                logger.exception("Failed to parse Adzuna job: %r", raw_job.get("id"))
        return jobs

    def _to_job(self, raw: dict) -> Job:
        posted_at = None
        if raw.get("created"):
            try:
                posted_at = datetime.fromisoformat(raw["created"].replace("Z", "+00:00"))
            except ValueError:
                posted_at = None
        company = (raw.get("company") or {}).get("display_name", "")
        location = (raw.get("location") or {}).get("display_name")
        return Job(
            source=self.name,
            external_id=str(raw["id"]),
            title=raw.get("title", ""),
            company=company,
            location=location,
            remote=bool(location and "remote" in location.lower()),
            description=strip_html(raw.get("description", "")),
            url=raw.get("redirect_url", ""),
            salary_min=int(raw["salary_min"]) if raw.get("salary_min") else None,
            salary_max=int(raw["salary_max"]) if raw.get("salary_max") else None,
            salary_currency="USD" if raw.get("salary_min") else None,
            posted_at=posted_at,
        )
