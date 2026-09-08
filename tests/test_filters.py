from datetime import datetime, timezone

from jobhunter.matching.filters import (
    apply_hard_filters,
    filter_excluded_companies,
    filter_location,
    filter_salary,
    filter_seen,
    filter_titles,
)
from jobhunter.models import Job
from jobhunter.storage.seen_store import SeenStore


def make_job(**overrides) -> Job:
    defaults = dict(
        source="remotive",
        external_id="1",
        title="Business Solutions Architect",
        company="Acme",
        location="Remote",
        remote=True,
        description="desc",
        url="https://example.com/1",
        salary_min=150000,
        salary_max=200000,
        salary_currency="USD",
        posted_at=datetime.now(timezone.utc),
    )
    defaults.update(overrides)
    return Job(**defaults)


def test_filter_seen(tmp_path):
    store = SeenStore(str(tmp_path / "seen.db"))
    job = make_job()
    store.record(job, fit_score=80, surfaced_in_digest=True)
    assert filter_seen([job], store) == []


def test_filter_excluded_companies():
    job = make_job(company="BadCo")
    assert filter_excluded_companies([job], ["badco"]) == []
    assert filter_excluded_companies([job], ["othercorp"]) == [job]


def test_filter_location_remote_only():
    remote_job = make_job(remote=True)
    onsite_job = make_job(external_id="2", remote=False, location="Nowhere")
    result = filter_location([remote_job, onsite_job], [], remote_only=True)
    assert result == [remote_job]


def test_filter_location_by_keyword():
    match = make_job(remote=False, location="Alameda, CA")
    no_match = make_job(external_id="2", remote=False, location="Nowhere, TX")
    result = filter_location([match, no_match], ["Alameda"], remote_only=False)
    assert result == [match]


def test_filter_titles_include_and_exclude():
    good = make_job(title="Business Solutions Architect")
    excluded = make_job(external_id="2", title="Business Solutions Architect Intern")
    unrelated = make_job(external_id="3", title="Pastry Chef")
    result = filter_titles(
        [good, excluded, unrelated],
        titles=["Business Solutions Architect"],
        exclude_titles=["Intern"],
    )
    assert result == [good]


def test_filter_salary_drops_only_when_known_and_too_low():
    too_low = make_job(salary_max=100000)
    unknown = make_job(external_id="2", salary_min=None, salary_max=None)
    high_enough = make_job(external_id="3", salary_max=200000)
    result = filter_salary([too_low, unknown, high_enough], min_salary=150000)
    assert result == [unknown, high_enough]


def test_apply_hard_filters_end_to_end(tmp_path):
    store = SeenStore(str(tmp_path / "seen.db"))
    criteria = {
        "titles": ["Business Solutions Architect"],
        "exclude_titles": [],
        "min_salary": 150000,
        "locations": ["Remote"],
        "remote_only": True,
        "companies_exclude": ["BadCo"],
    }
    survivor = make_job()
    wrong_title = make_job(external_id="2", title="Pastry Chef")
    excluded_company = make_job(external_id="3", company="BadCo")
    result = apply_hard_filters([survivor, wrong_title, excluded_company], criteria, store)
    assert result == [survivor]
