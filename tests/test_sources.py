import json
from pathlib import Path
from unittest.mock import patch

from jobhunter.sources.greenhouse import GreenhouseSource
from jobhunter.sources.remotive import RemotiveSource

FIXTURES = Path(__file__).parent / "fixtures"


class FakeResponse:
    def __init__(self, payload):
        self._payload = payload

    def raise_for_status(self):
        pass

    def json(self):
        return self._payload


def test_remotive_fetch_parses_fixture():
    payload = json.loads((FIXTURES / "remotive_sample.json").read_text())
    with patch("jobhunter.sources.remotive.requests.get", return_value=FakeResponse(payload)):
        jobs = RemotiveSource().fetch({"categories": []})

    assert len(jobs) == 1
    job = jobs[0]
    assert job.source == "remotive"
    assert job.external_id == "111"
    assert job.title == "Senior Business Solutions Architect"
    assert job.salary_min == 150000
    assert job.salary_max == 190000
    assert "agentic" in job.description.lower()
    assert "<b>" not in job.description


def test_greenhouse_fetch_parses_fixture():
    payload = json.loads((FIXTURES / "greenhouse_sample.json").read_text())
    with patch("jobhunter.sources.greenhouse.requests.get", return_value=FakeResponse(payload)):
        jobs = GreenhouseSource().fetch({"companies": ["acme"]})

    assert len(jobs) == 1
    job = jobs[0]
    assert job.source == "greenhouse"
    assert job.external_id == "222"
    assert job.company == "acme"
    assert job.location == "Remote - US"
    assert job.remote is True
    assert "enterprise automation" in job.description.lower()


def test_source_fetch_swallows_errors_for_one_bad_company():
    with patch("jobhunter.sources.greenhouse.requests.get", side_effect=Exception("boom")):
        jobs = GreenhouseSource().fetch({"companies": ["bad-company"]})
    assert jobs == []
