import logging
from datetime import datetime, timezone

import requests

from jobhunter.models import Job
from jobhunter.sources.base import JobSource
from jobhunter.sources.util import strip_html

logger = logging.getLogger(__name__)

REMOTEOK_URL = "https://remoteok.com/api"


class RemoteOKSource(JobSource):
    name = "remoteok"

    def fetch(self, source_config: dict) -> list[Job]:
        try:
            resp = requests.get(
                REMOTEOK_URL,
                headers={"User-Agent": "jobhunter-digest/1.0"},
                timeout=10,
            )
            resp.raise_for_status()
            payload = resp.json()
        except Exception:
            logger.exception("RemoteOK fetch failed")
            return []

        jobs: list[Job] = []
        for raw_job in payload:
            if "id" not in raw_job:
                continue  # first element is a legal/metadata notice, not a job
            try:
                jobs.append(self._to_job(raw_job))
            except Exception:
                logger.exception("Failed to parse RemoteOK job: %r", raw_job.get("id"))
        return jobs

    def _to_job(self, raw: dict) -> Job:
        posted_at = None
        if raw.get("date"):
            try:
                posted_at = datetime.fromisoformat(raw["date"].replace("Z", "+00:00"))
            except ValueError:
                posted_at = None
        return Job(
            source=self.name,
            external_id=str(raw["id"]),
            title=raw.get("position", ""),
            company=raw.get("company", ""),
            location=raw.get("location") or "Remote",
            remote=True,
            description=strip_html(raw.get("description", "")),
            url=raw.get("url", ""),
            salary_min=raw.get("salary_min"),
            salary_max=raw.get("salary_max"),
            salary_currency="USD" if raw.get("salary_min") else None,
            posted_at=posted_at,
        )
