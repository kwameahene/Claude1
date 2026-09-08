from datetime import datetime, timezone

from jobhunter.digest.render import render_digest
from jobhunter.models import Job, MatchResult


def make_match(score: int, external_id: str, salary_max: int | None = 200000) -> MatchResult:
    job = Job(
        source="remotive",
        external_id=external_id,
        title="Business Solutions Architect",
        company="Acme",
        location="Remote",
        remote=True,
        description="desc",
        url=f"https://example.com/{external_id}",
        salary_min=150000,
        salary_max=salary_max,
        salary_currency="USD",
        posted_at=datetime.now(timezone.utc),
    )
    return MatchResult(job=job, fit_score=score, reasoning="Great match.")


def test_render_digest_sorts_best_first_and_filters_low_scores():
    matches = [make_match(40, "1"), make_match(90, "2"), make_match(70, "3")]
    output = render_digest(matches, max_jobs=25, min_fit_score=60)
    assert output.index("Fit: 90/100") < output.index("Fit: 70/100")
    assert "Fit: 40/100" not in output


def test_render_digest_respects_max_jobs():
    matches = [make_match(90, str(i)) for i in range(5)]
    output = render_digest(matches, max_jobs=2, min_fit_score=0)
    assert output.count("### ") + output.count("## ") == 2


def test_render_digest_empty_when_nothing_meets_threshold():
    matches = [make_match(10, "1")]
    output = render_digest(matches, max_jobs=25, min_fit_score=60)
    assert "No new jobs met the fit threshold" in output
