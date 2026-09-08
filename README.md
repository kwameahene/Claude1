# Job-Match Digest

A personal tool that searches job postings daily, filters them against your
criteria and resume, and writes a ranked digest for you to review and apply
to manually.

**This tool does not submit applications.** Most job boards and ATS
platforms prohibit automated application submission in their terms of
service and actively detect bot submissions. This tool only finds and
ranks jobs — you decide what to apply to and do the applying yourself.

## How it works

1. Fetches postings from a set of legitimate, keyless-or-free-API job
   sources (Greenhouse, Lever, Ashby, RemoteOK, Remotive, Adzuna, USAJobs).
2. Applies cheap hard filters first (already-seen jobs, excluded companies,
   location/remote preference, title keywords, salary floor).
3. Sends the survivors to Claude along with your resume and criteria to
   score fit (0-100) with a short explanation, batched to control cost.
4. Writes `output/digest-YYYY-MM-DD.md`, sorted best match first.
5. Records every scored job in `data/seen_jobs.db` so it's never rescored
   or repeated in a future digest.

## Setup

```bash
pip install -r requirements.txt
cp .env.example .env
# edit .env: set ANTHROPIC_API_KEY (required); ADZUNA_*/USAJOBS_* are optional
```

Put your resume at `resume/resume.docx` (or `.pdf`/`.txt`) — a copy of the
resume you provided is already in place. Edit `config/criteria.yaml` to set
your target titles, salary floor, locations, and which sources/companies to
track. Greenhouse/Lever/Ashby require you to list the specific company
board tokens you want to watch (e.g. the `acme` in
`boards.greenhouse.io/acme`) — they don't do open-ended search.

## Running

```bash
# Exercise the full pipeline without spending on LLM calls:
python run.py --dry-run

# Small real run against two sources, a few jobs, real LLM scoring:
python run.py --sources remotive,greenhouse --limit 5 -v

# Full run, all enabled sources:
python run.py -v
```

Run the same command twice in a row to confirm the second run's digest
excludes jobs already recorded from the first (the dedup store working).

## Tests

```bash
pytest
```

All source adapters are tested against recorded JSON fixtures — no live
network access required for the test suite.

## Scheduling

This is meant to run once a day via a Claude Code Remote Routine bound to
a persistent session, so installed dependencies and your `.env` secrets
persist across firings instead of being reprovisioned daily. Ask Claude to
set this up once you've confirmed a manual run works end-to-end.

**Network note:** live fetches need outbound access to each source's API
domain (e.g. `remotive.com`, `boards-api.greenhouse.io`, `api.lever.co`,
`api.ashbyhq.com`, `remoteok.com`, `api.adzuna.com`, `data.usajobs.gov`).
Some Claude Code Remote environment network policies restrict general
internet access — if a run reports 0 fetched jobs with proxy/403 errors in
verbose logs, the environment's network policy needs to allow these hosts
(configurable when setting up the environment).

## Project layout

- `src/jobhunter/sources/` — one adapter per job source, registered in
  `sources/__init__.py`. Add a new source by writing a `fetch()` method
  and registering it there.
- `src/jobhunter/matching/filters.py` — hard pre-LLM filters.
- `src/jobhunter/matching/scorer.py` — batched LLM fit scoring.
- `src/jobhunter/storage/seen_store.py` — SQLite dedup store.
- `src/jobhunter/digest/render.py` — digest markdown writer.
- `src/jobhunter/pipeline.py` — orchestrates one full run.
- `config/criteria.yaml` — your editable search criteria.
