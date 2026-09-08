import sqlite3
from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path

from jobhunter.models import Job

SCHEMA = """
CREATE TABLE IF NOT EXISTS seen_jobs (
    job_id TEXT PRIMARY KEY,
    source TEXT NOT NULL,
    title TEXT,
    company TEXT,
    url TEXT,
    fit_score INTEGER,
    first_seen_at TEXT NOT NULL,
    surfaced_in_digest INTEGER NOT NULL DEFAULT 0
);
"""


class SeenStore:
    def __init__(self, db_path: str):
        Path(db_path).parent.mkdir(parents=True, exist_ok=True)
        self._db_path = db_path
        with closing(sqlite3.connect(self._db_path)) as conn:
            conn.execute(SCHEMA)
            conn.commit()

    def is_seen(self, job_id: str) -> bool:
        with closing(sqlite3.connect(self._db_path)) as conn:
            row = conn.execute(
                "SELECT 1 FROM seen_jobs WHERE job_id = ?", (job_id,)
            ).fetchone()
            return row is not None

    def filter_unseen(self, jobs: list[Job]) -> list[Job]:
        return [job for job in jobs if not self.is_seen(job.job_id)]

    def record(self, job: Job, fit_score: int, surfaced_in_digest: bool) -> None:
        with closing(sqlite3.connect(self._db_path)) as conn:
            conn.execute(
                """
                INSERT INTO seen_jobs
                    (job_id, source, title, company, url, fit_score, first_seen_at, surfaced_in_digest)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(job_id) DO NOTHING
                """,
                (
                    job.job_id,
                    job.source,
                    job.title,
                    job.company,
                    job.url,
                    fit_score,
                    datetime.now(timezone.utc).isoformat(),
                    int(surfaced_in_digest),
                ),
            )
            conn.commit()
