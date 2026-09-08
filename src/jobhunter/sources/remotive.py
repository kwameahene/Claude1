import logging
import re
from datetime import datetime

import requests

from jobhunter.models import Job
from jobhunter.sources.base import JobSource
from jobhunter.sources.util import strip_html

logger = logging.getLogger(__name__)

REMOTIVE_URL = "https://remotive.com/api/remote-jobs"
_SALARY_RE = re.compile(r"\$?([\d,]{4,})\s*(?:-|to)\s*\$?([\d,]{4,})")


def _parse_salary(raw: str | None) -> tuple[int | None, int | None]:
    if not raw:
        return None, None
    match = _SALARY_RE.search(raw)
    if not match:
        return None, None
    try:
        return int(match.group(1).replace(",", "")), int(match.group(2).replace(",", ""))
    except ValueError:
        return None, None


class RemotiveSource(JobSource):
    name = "remotive"

    def fetch(self, source_config: dict) -> list[Job]:
        params = {}
        categories = source_config.get("categories") or []
        jobs: list[Job] = []
        category_list = categories or [None]
        for category in category_list:
            try:
                req_params = dict(params)
                if category:
                    req_params["category"] = category
                resp = requests.get(REMOTIVE_URL, params=req_params, timeout=10)
                resp.raise_for_status()
                payload = resp.json()
            except Exception:
                logger.exception("Remotive fetch failed for category=%s", category)
                continue

            for raw_job in payload.get("jobs", []):
                try:
                    jobs.append(self._to_job(raw_job))
                except Exception:
                    logger.exception("Failed to parse Remotive job: %r", raw_job.get("id"))
        return jobs

    def _to_job(self, raw: dict) -> Job:
        salary_min, salary_max = _parse_salary(raw.get("salary"))
        posted_at = None
        if raw.get("publication_date"):
            try:
                posted_at = datetime.fromisoformat(raw["publication_date"].replace("Z", "+00:00"))
            except ValueError:
                posted_at = None
        return Job(
            source=self.name,
            external_id=str(raw["id"]),
            title=raw.get("title", ""),
            company=raw.get("company_name", ""),
            location=raw.get("candidate_required_location"),
            remote=True,
            description=strip_html(raw.get("description", "")),
            url=raw.get("url", ""),
            salary_min=salary_min,
            salary_max=salary_max,
            salary_currency="USD" if salary_min else None,
            posted_at=posted_at,
        )
