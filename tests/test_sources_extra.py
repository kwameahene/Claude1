from unittest.mock import patch

from jobhunter.sources.adzuna import AdzunaSource
from jobhunter.sources.ashby import AshbySource
from jobhunter.sources.lever import LeverSource
from jobhunter.sources.remoteok import RemoteOKSource
from jobhunter.sources.usajobs import USAJobsSource


class FakeResponse:
    def __init__(self, payload):
        self._payload = payload

    def raise_for_status(self):
        pass

    def json(self):
        return self._payload


LEVER_PAYLOAD = [
    {
        "id": "abc123",
        "text": "Staff Solutions Architect",
        "categories": {"location": "Remote - US"},
        "hostedUrl": "https://jobs.lever.co/acme/abc123",
        "createdAt": 1735689600000,
        "descriptionPlain": "Own our automation platform.",
    }
]

ASHBY_PAYLOAD = {
    "jobs": [
        {
            "id": "xyz789",
            "title": "Automation Consultant",
            "location": "Remote",
            "isRemote": True,
            "descriptionHtml": "<p>Ship agentic tools.</p>",
            "jobUrl": "https://jobs.ashbyhq.com/acme/xyz789",
            "publishedAt": "2026-09-01T00:00:00Z",
            "compensationTierSummary": {"minValue": 160000, "maxValue": 210000, "currency": "USD"},
        }
    ]
}

REMOTEOK_PAYLOAD = [
    {"legal": "some notice"},
    {
        "id": "999",
        "position": "Business Solutions Architect",
        "company": "RemoteOK Test Co",
        "location": "Worldwide",
        "description": "Automation work.",
        "url": "https://remoteok.com/remote-jobs/999",
        "salary_min": 140000,
        "salary_max": 180000,
        "date": "2026-09-01T00:00:00",
    },
]

ADZUNA_PAYLOAD = {
    "results": [
        {
            "id": "555",
            "title": "Digital Transformation Lead",
            "company": {"display_name": "Adzuna Test Co"},
            "location": {"display_name": "Remote"},
            "redirect_url": "https://adzuna.com/jobs/555",
            "description": "Lead transformation initiatives.",
            "salary_min": 155000,
            "salary_max": 195000,
            "created": "2026-09-01T00:00:00Z",
        }
    ]
}

USAJOBS_PAYLOAD = {
    "SearchResult": {
        "SearchResultItems": [
            {
                "MatchedObjectDescriptor": {
                    "PositionID": "USA-001",
                    "PositionTitle": "Digital Transformation Specialist",
                    "OrganizationName": "Dept. of Example",
                    "PositionLocationDisplay": "Washington, DC",
                    "PositionURI": "https://usajobs.gov/job/USA-001",
                    "PublicationStartDate": "2026-09-01",
                    "PositionRemuneration": [{"MinimumRange": "120000", "MaximumRange": "160000"}],
                    "UserArea": {"Details": {"JobSummary": "Support agency modernization."}},
                }
            }
        ]
    }
}


def test_lever_fetch_parses_fixture():
    with patch("jobhunter.sources.lever.requests.get", return_value=FakeResponse(LEVER_PAYLOAD)):
        jobs = LeverSource().fetch({"companies": ["acme"]})
    assert len(jobs) == 1
    assert jobs[0].title == "Staff Solutions Architect"
    assert jobs[0].company == "acme"


def test_ashby_fetch_parses_fixture():
    with patch("jobhunter.sources.ashby.requests.get", return_value=FakeResponse(ASHBY_PAYLOAD)):
        jobs = AshbySource().fetch({"companies": ["acme"]})
    assert len(jobs) == 1
    assert jobs[0].salary_min == 160000
    assert jobs[0].remote is True


def test_remoteok_fetch_skips_metadata_row():
    with patch("jobhunter.sources.remoteok.requests.get", return_value=FakeResponse(REMOTEOK_PAYLOAD)):
        jobs = RemoteOKSource().fetch({})
    assert len(jobs) == 1
    assert jobs[0].external_id == "999"
    assert jobs[0].salary_max == 180000


def test_adzuna_fetch_requires_api_keys(monkeypatch):
    monkeypatch.delenv("ADZUNA_APP_ID", raising=False)
    monkeypatch.delenv("ADZUNA_APP_KEY", raising=False)
    jobs = AdzunaSource().fetch({"country": "us", "what": "x", "where": "y"})
    assert jobs == []


def test_adzuna_fetch_parses_fixture(monkeypatch):
    monkeypatch.setenv("ADZUNA_APP_ID", "id")
    monkeypatch.setenv("ADZUNA_APP_KEY", "key")
    with patch("jobhunter.sources.adzuna.requests.get", return_value=FakeResponse(ADZUNA_PAYLOAD)):
        jobs = AdzunaSource().fetch({"country": "us", "what": "x", "where": "y"})
    assert len(jobs) == 1
    assert jobs[0].company == "Adzuna Test Co"
    assert jobs[0].salary_min == 155000


def test_usajobs_fetch_requires_api_key(monkeypatch):
    monkeypatch.delenv("USAJOBS_API_KEY", raising=False)
    jobs = USAJobsSource().fetch({"keyword": "x"})
    assert jobs == []


def test_usajobs_fetch_parses_fixture(monkeypatch):
    monkeypatch.setenv("USAJOBS_API_KEY", "key")
    monkeypatch.setenv("USAJOBS_USER_AGENT", "test@example.com")
    with patch("jobhunter.sources.usajobs.requests.get", return_value=FakeResponse(USAJOBS_PAYLOAD)):
        jobs = USAJobsSource().fetch({"keyword": "digital transformation"})
    assert len(jobs) == 1
    assert jobs[0].external_id == "USA-001"
    assert jobs[0].salary_min == 120000
    assert jobs[0].salary_max == 160000
