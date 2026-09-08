from jobhunter.models import Job
from jobhunter.storage.seen_store import SeenStore


def _matches_any(haystack: str, needles: list[str]) -> bool:
    haystack_lower = haystack.lower()
    return any(needle.lower() in haystack_lower for needle in needles)


def filter_seen(jobs: list[Job], seen_store: SeenStore) -> list[Job]:
    return seen_store.filter_unseen(jobs)


def filter_excluded_companies(jobs: list[Job], excluded: list[str]) -> list[Job]:
    if not excluded:
        return jobs
    excluded_lower = {c.lower() for c in excluded}
    return [job for job in jobs if job.company.lower() not in excluded_lower]


def filter_location(jobs: list[Job], locations: list[str], remote_only: bool) -> list[Job]:
    result = []
    for job in jobs:
        if remote_only and not job.remote:
            continue
        if locations and not remote_only:
            location_text = job.location or ("Remote" if job.remote else "")
            if not _matches_any(location_text, locations) and not job.remote:
                continue
        result.append(job)
    return result


def filter_titles(jobs: list[Job], titles: list[str], exclude_titles: list[str]) -> list[Job]:
    result = []
    for job in jobs:
        if exclude_titles and _matches_any(job.title, exclude_titles):
            continue
        if titles and not _matches_any(job.title, titles):
            continue
        result.append(job)
    return result


def filter_salary(jobs: list[Job], min_salary: int | None) -> list[Job]:
    if not min_salary:
        return jobs
    result = []
    for job in jobs:
        if job.salary_max is not None and job.salary_max < min_salary:
            continue
        result.append(job)
    return result


def apply_hard_filters(jobs: list[Job], criteria: dict, seen_store: SeenStore) -> list[Job]:
    jobs = filter_seen(jobs, seen_store)
    jobs = filter_excluded_companies(jobs, criteria.get("companies_exclude", []))
    jobs = filter_location(
        jobs, criteria.get("locations", []), criteria.get("remote_only", False)
    )
    jobs = filter_titles(jobs, criteria.get("titles", []), criteria.get("exclude_titles", []))
    jobs = filter_salary(jobs, criteria.get("min_salary"))
    return jobs
