from datetime import datetime, timezone

from jobhunter.models import Job
from jobhunter.storage.seen_store import SeenStore


def make_job(external_id="1", source="remotive") -> Job:
    return Job(
        source=source,
        external_id=external_id,
        title="Business Solutions Architect",
        company="Acme",
        location="Remote",
        remote=True,
        description="Great job",
        url="https://example.com/jobs/1",
        salary_min=150000,
        salary_max=200000,
        salary_currency="USD",
        posted_at=datetime.now(timezone.utc),
    )


def test_new_job_is_unseen(tmp_path):
    store = SeenStore(str(tmp_path / "seen.db"))
    job = make_job()
    assert store.is_seen(job.job_id) is False
    assert store.filter_unseen([job]) == [job]


def test_recorded_job_is_seen_and_filtered_out(tmp_path):
    store = SeenStore(str(tmp_path / "seen.db"))
    job = make_job()
    store.record(job, fit_score=85, surfaced_in_digest=True)
    assert store.is_seen(job.job_id) is True
    assert store.filter_unseen([job]) == []


def test_recording_twice_does_not_error(tmp_path):
    store = SeenStore(str(tmp_path / "seen.db"))
    job = make_job()
    store.record(job, fit_score=85, surfaced_in_digest=True)
    store.record(job, fit_score=85, surfaced_in_digest=True)
    assert store.is_seen(job.job_id) is True


def test_store_persists_across_instances(tmp_path):
    db_path = str(tmp_path / "seen.db")
    job = make_job()
    SeenStore(db_path).record(job, fit_score=70, surfaced_in_digest=False)
    reopened = SeenStore(db_path)
    assert reopened.is_seen(job.job_id) is True
