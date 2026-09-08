import json
import logging

from jobhunter.models import Job, MatchResult

logger = logging.getLogger(__name__)

DESCRIPTION_TRUNCATE_CHARS = 2000

SCORING_INSTRUCTIONS = """You are helping a job seeker triage job postings.
You will receive the candidate's resume, their search criteria, and a batch
of job postings. For each job, score how well it fits the candidate on a
scale of 0-100 (100 = excellent fit) and give a one-to-two sentence reason,
referencing specific overlaps or gaps between the resume/criteria and the
posting. Use the submit_scores tool to return your results for every job
in the batch, in the same order they were given, one entry per job_id."""

SUBMIT_SCORES_TOOL = {
    "name": "submit_scores",
    "description": "Submit fit scores and reasoning for a batch of jobs.",
    "input_schema": {
        "type": "object",
        "properties": {
            "results": {
                "type": "array",
                "items": {
                    "type": "object",
                    "properties": {
                        "job_id": {"type": "string"},
                        "fit_score": {"type": "integer", "minimum": 0, "maximum": 100},
                        "reasoning": {"type": "string"},
                    },
                    "required": ["job_id", "fit_score", "reasoning"],
                },
            }
        },
        "required": ["results"],
    },
}


def _chunk(items: list, size: int) -> list[list]:
    return [items[i : i + size] for i in range(0, len(items), size)]


def _job_payload(job: Job) -> dict:
    return {
        "job_id": job.job_id,
        "title": job.title,
        "company": job.company,
        "location": job.location,
        "remote": job.remote,
        "salary_min": job.salary_min,
        "salary_max": job.salary_max,
        "description": job.description[:DESCRIPTION_TRUNCATE_CHARS],
    }


def _criteria_summary(criteria: dict) -> str:
    return json.dumps(criteria, indent=2)


def score_jobs(
    jobs: list[Job],
    resume_text: str,
    criteria: dict,
    model: str,
    batch_size: int,
    dry_run: bool = False,
) -> list[MatchResult]:
    if not jobs:
        return []

    if dry_run:
        return [
            MatchResult(job=job, fit_score=50, reasoning="Dry run - not scored by the LLM.")
            for job in jobs
        ]

    import anthropic

    client = anthropic.Anthropic()
    system_blocks = [
        {
            "type": "text",
            "text": f"Resume:\n{resume_text}\n\nCriteria:\n{_criteria_summary(criteria)}",
            "cache_control": {"type": "ephemeral"},
        },
        {"type": "text", "text": SCORING_INSTRUCTIONS},
    ]

    results: list[MatchResult] = []
    jobs_by_id = {job.job_id: job for job in jobs}

    for batch in _chunk(jobs, batch_size):
        payload = [_job_payload(job) for job in batch]
        try:
            response = client.messages.create(
                model=model,
                max_tokens=4096,
                system=system_blocks,
                messages=[{"role": "user", "content": json.dumps(payload)}],
                tools=[SUBMIT_SCORES_TOOL],
                tool_choice={"type": "tool", "name": "submit_scores"},
            )
        except Exception:
            logger.exception("LLM scoring call failed for a batch of %d jobs", len(batch))
            continue

        tool_use = next(
            (block for block in response.content if block.type == "tool_use"), None
        )
        if tool_use is None:
            logger.error("No tool_use block in scoring response")
            continue

        for item in tool_use.input.get("results", []):
            job = jobs_by_id.get(item.get("job_id"))
            if job is None:
                continue
            results.append(
                MatchResult(
                    job=job,
                    fit_score=int(item.get("fit_score", 0)),
                    reasoning=item.get("reasoning", ""),
                )
            )

    return results
