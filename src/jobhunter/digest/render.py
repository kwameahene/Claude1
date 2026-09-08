from datetime import date
from pathlib import Path

from jobhunter.models import MatchResult


def _salary_line(match: MatchResult) -> str | None:
    job = match.job
    if job.salary_min is None and job.salary_max is None:
        return None
    currency = job.salary_currency or ""
    if job.salary_min and job.salary_max:
        return f"{currency} {job.salary_min:,} - {job.salary_max:,}".strip()
    value = job.salary_min or job.salary_max
    return f"{currency} {value:,}".strip()


def render_digest(matches: list[MatchResult], max_jobs: int, min_fit_score: int) -> str:
    filtered = [m for m in matches if m.fit_score >= min_fit_score]
    filtered.sort(key=lambda m: m.fit_score, reverse=True)
    filtered = filtered[:max_jobs]

    lines = [f"# Job Digest — {date.today().isoformat()}", ""]
    if not filtered:
        lines.append("No new jobs met the fit threshold today.")
        return "\n".join(lines) + "\n"

    for i, match in enumerate(filtered, start=1):
        job = match.job
        lines.append(f"## {i}. {job.title} — {job.company} (Fit: {match.fit_score}/100)")
        if job.location:
            lines.append(f"- Location: {job.location}")
        salary_line = _salary_line(match)
        if salary_line:
            lines.append(f"- Salary: {salary_line}")
        lines.append(f"- Why it fits: {match.reasoning}")
        lines.append(f"- Apply: {job.url}")
        lines.append("")

    return "\n".join(lines)


def write_digest(matches: list[MatchResult], output_dir: str, max_jobs: int, min_fit_score: int) -> Path:
    content = render_digest(matches, max_jobs, min_fit_score)
    out_path = Path(output_dir) / f"digest-{date.today().isoformat()}.md"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(content, encoding="utf-8")
    return out_path
