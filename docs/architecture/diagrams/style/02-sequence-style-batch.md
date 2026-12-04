# Sequence diagram — style — one style batch and its fold into the catalogue (SEQ-style-batch)

> **Feature**: epic #1, issue #37
> **Source specs**: `docs/architecture/specs/style-requirements.md` (REQ-19 to REQ-22)
> **Related ADRs**: ADR-0005
> **Realises**: UC8, UC9 · **See also**: `01-use-case.md`, `03-component.md`, `06-data-flow.md`

## Context

UC8 in this repository, then UC9 in a worktree of `~/.claude`. The skill runs in the Claude Code session, which is also the vision model (self-messages of the Skill lifeline).

## Diagram

```mermaid
sequenceDiagram
  title sd — UC8 Record the visual styles, UC9 Grow the catalogue
  actor Owner
  participant Skill as Skill /screenshots
  participant CLI as CLI
  participant Store as data/styles.jsonl
  participant Conf as ~/.claude worktree
  Owner->>Skill: style batch
  Skill->>CLI: styles --pending
  CLI-->>Skill: design captures without a record (id, path, tags)
  Skill->>CLI: styles
  CLI-->>Skill: genres and palettes already recorded
  loop for each capture of the batch, style tags first
    Skill->>Skill: read image, draft style payload
    alt personal or private text suspected
      Skill->>Skill: stop reading, list the id for the owner
    else style or none
      Skill->>CLI: style ID, stdin style payload
      alt rejected (payload, domain or status)
        CLI-->>Skill: reason, nothing written
      else valid
        CLI->>Store: write or replace the record of ID
        CLI-->>Skill: ok
      end
    end
  end
  Skill->>CLI: styles
  CLI-->>Skill: records grouped by genre and palette
  Skill-->>Owner: batch report, set-aside ids
  Owner->>Skill: fold genre G and palette P
  Skill->>Conf: write styles/G/style.md, tokens.json, palettes/P.json, catalogue row
  Skill->>Conf: just check (sections, tokens, contrast)
  Conf-->>Skill: green or the failing pair
  Skill-->>Owner: client card, palettes, diff
  Owner->>Skill: approve
  Skill->>Conf: commit, gate, PR
```

## Notes

- `style` has a single effect, the record write; a crash before it leaves no record, and a re-run writes it (idempotent).
- The fold rewrites values: no record is copied verbatim, no id or handle reaches `~/.claude` (ADR-0005).
- Bound of the loop: the pending list; the skill may stop after any capture, the rest stays pending.
