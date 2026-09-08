import logging
import os
from datetime import datetime

import requests

from jobhunter.models import Job
from jobhunter.sources.base import JobSource

logger = logging.getLogger(__name__)

USAJOBS_URL = "https://data.usajobs.gov/api/search"


class USAJobsSource(JobSource):
    name = "usajobs"

    def fetch(self, source_config: dict) -> list[Job]:
        api_key = os.environ.get("USAJOBS_API_KEY")
        user_agent = os.environ.get("USAJOBS_USER_AGENT")
        if not api_key or not user_agent:
            logger.warning(
                "USAJobs enabled but USAJOBS_API_KEY/USAJOBS_USER_AGENT not set, skipping"
            )
            return []

        headers = {
            "Authorization-Key": api_key,
            "User-Agent": user_agent,
            "Host": "data.usajobs.gov",
        }
        params = {"Keyword": source_config.get("keyword", "")}
        try:
            resp = requests.get(USAJOBS_URL, headers=headers, params=params, timeout=10)
            resp.raise_for_status()
            payload = resp.json()
        except Exception:
            logger.exception("USAJobs fetch failed")
            return []

        jobs: list[Job] = []
        items = payload.get("SearchResult", {}).get("SearchResultItems", [])
        for raw_item in items:
            try:
                jobs.append(self._to_job(raw_item.get("MatchedObjectDescriptor", {})))
            except Exception:
                logger.exception("Failed to parse USAJobs job")
        return jobs

    def _to_job(self, raw: dict) -> Job:
        posted_at = None
        if raw.get("PublicationStartDate"):
            try:
                posted_at = datetime.fromisoformat(raw["PublicationStartDate"])
            except ValueError:
                posted_at = None

        salary_min = salary_max = None
        remuneration = raw.get("PositionRemuneration") or []
        if remuneration:
            try:
                salary_min = int(float(remuneration[0].get("MinimumRange", 0))) or None
                salary_max = int(float(remuneration[0].get("MaximumRange", 0))) or None
            except (ValueError, TypeError):
                pass

        summary = (raw.get("UserArea", {}).get("Details", {}) or {}).get("JobSummary", "")
        return Job(
            source=self.name,
            external_id=str(raw.get("PositionID", "")),
            title=raw.get("PositionTitle", ""),
            company=raw.get("OrganizationName", ""),
            location=raw.get("PositionLocationDisplay"),
            remote=False,
            description=summary or "",
            url=raw.get("PositionURI", ""),
            salary_min=salary_min,
            salary_max=salary_max,
            salary_currency="USD" if salary_min else None,
            posted_at=posted_at,
        )
