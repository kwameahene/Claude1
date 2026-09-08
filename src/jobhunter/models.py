from dataclasses import dataclass
from datetime import datetime


@dataclass
class Job:
    source: str
    external_id: str
    title: str
    company: str
    location: str | None
    remote: bool | None
    description: str
    url: str
    salary_min: int | None = None
    salary_max: int | None = None
    salary_currency: str | None = None
    posted_at: datetime | None = None

    @property
    def job_id(self) -> str:
        """Stable dedup key across all sources."""
        return f"{self.source}:{self.external_id}"


@dataclass
class MatchResult:
    job: Job
    fit_score: int
    reasoning: str
