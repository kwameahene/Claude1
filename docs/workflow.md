# MVP Workflow

## Pipeline Stages

```
Upload Source
→ Section Source
→ Extract Requirement      [AI Stage 1]
→ Map to Capabilities      [AI Stage 2]
→ Map to Teams             [AI Stage 3]
→ Detect Cross-Functional Coordination  [AI Stage 4]
→ Generate Solution Draft  [AI Stage 5]
→ Generate Execution Tasks [AI Stage 6]
→ Human Review
→ Export to Jira
```

## Human Review Checkpoints

### Checkpoint 1 — Requirement Extraction
- Confirm correct normalization
- Confirm correct scope

### Checkpoint 2 — Impact Mapping
- Confirm correct teams
- Confirm correct capabilities
- Add or remove stakeholders

### Checkpoint 3 — Coordination Detection
- Confirm cross-functional involvement
- Confirm coordination level

### Checkpoint 4 — Solution + Tasks
- Confirm solution viability
- Confirm task usefulness
- Edit tasks before export

## Recalculation Rules

| Change | Recalculates |
|--------|-------------|
| Requirement changes | Impact → Coordination → Solution → Tasks |
| Teams/Capabilities change | Coordination → Solution → Tasks |
| Solution changes | Tasks only |
| Tasks change | Nothing upstream |

## UI Screens

1. **Source Upload** — upload document, view parsed sections
2. **Requirement Review** — show extracted requirement, allow edits, approve
3. **Impact + Coordination** — show impacted teams/capabilities/systems/coordination level
4. **Solution + Tasks** — show solution draft and generated tasks, edit and export to Jira
