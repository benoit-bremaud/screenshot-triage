# Use case diagram — style — from design captures to the style catalogue

> **Feature**: epic #1 — [Screenshot triage pipeline](https://github.com/benoit-bremaud/screenshot-triage/issues/1), issue #37
> **Source specs**: `docs/architecture/specs/style-requirements.md`
> **Related ADRs**: ADR-0003, ADR-0004, ADR-0005
> **See also**: `02-sequence-style-batch.md` (SEQ-style-batch), `03-component.md`, `06-data-flow.md`

## Context

The owner wants the visual styles seen in design captures to grow the style and palette catalogue of agents-skills (`skills/ui-design/`), shown to website clients. The subject is the product, CLI and `/screenshots` skill together. `~/.claude` is a supporting actor: the subject proposes the catalogue PR and does not control its merge.

## Diagram

```mermaid
---
title: uc — Style
---
flowchart LR
  Owner["👤 Owner"]
  Model["«actor» Vision model"]
  Skills["«actor» Claude Code configuration (~/.claude)"]
  subgraph SUBJECT ["screenshot-triage"]
    subgraph Style ["Style domain"]
      UC8(["UC8 Record the visual styles of design captures"])
      UC9(["UC9 Grow the style catalogue from the records"])
    end
  end
  Owner --- UC8
  Owner --- UC9
  UC8 --- Model
  UC9 --- Skills
```

## Actors

| Id | Label | Kind | Goals |
|---|---|---|---|
| `Owner` | Owner | primary, human | UC8, UC9 |
| `Model` | Vision model, the Claude Code session (ADR-0002) | supporting, system | reads a design capture and writes the style payload |
| `Skills` | The owner's Claude Code configuration | supporting, system | holds `ui-design/catalogue.md`, the template, styles and palettes, and receives the catalogue PR |

## Use cases

### UC8 — Record the visual styles of design captures (status: CLI implemented, skill pending)

- **Level**: user goal
- **Primary actor**: Owner
- **Stakeholders & interests**: Owner — each style seen is described well enough to rebuild it; nothing private leaves `data/`; no creator identity is copied.
- **Preconditions**: at least one `design` capture is `triaged`, `extracted` or `archived` without a style record.
- **Minimal guarantee**: no status changes, nothing is deleted, nothing is written outside `data/styles.jsonl`; a rejected payload writes nothing; with `--dry-run` nothing is written.
- **Success guarantee**: each processed capture has one record in `data/styles.jsonl`, with a genre or `none`.
- **Trigger**: the owner asks `/screenshots style`.

**Main success scenario**

1. Owner asks for a style batch.
2. System lists the design captures without a record, with local path and tags (`styles --pending`), and the genres and palettes already recorded (`styles`).
3. Skill picks a batch, style tags first (`ui-styles`, `color-palette`, `glassmorphism`, `dark-mode`…).
4. Vision model reads one capture and drafts the style payload: genre (reused before created), palette, mood, sectors, colours with roles, type, shapes, components, imagery, motion, usage, tells brought back.
5. System validates the payload and writes the record.
6. Steps 4–5 repeat for each capture of the batch.
7. System reports the records per genre and palette (`styles`).

**Extensions**

- 4a. The capture shows no recognisable style (a tip, a tool list): the record holds genre `none`, so the capture leaves the pending list.
- 4b. The capture looks personal or holds private text: the skill stops reading it, writes no record and lists its id for the owner, who may answer `personal` or `delete` with `resolve` (ADR-0004 decision 3).
- 5a. The payload is invalid (schema, length, control character, unknown key such as a handle or a URL, a detectable handle, URL, domain or filename inside a text field): system rejects it with the reason and writes nothing; the skill may retry once.
- 5b. The capture is not `design`, or not `triaged`, `extracted` or `archived`: system rejects it (exit 1).
- 5c. The capture already has a record: system replaces it (correction).

**Business rules**: REQ-19, REQ-20, REQ-21, NFR-4, NFR-7.

### UC9 — Grow the style catalogue from the records (status: planned, runs in agents-skills)

- **Level**: user goal
- **Primary actor**: Owner
- **Preconditions**: `styles` shows a genre or a palette with records that the catalogue does not hold yet, or holds with gaps.
- **Success guarantee**: one PR in `~/.claude` adds or completes `ui-design/styles/<style>/style.md` and `tokens.json` (template sections) and `palettes/<palette>.json` (light and dark), indexed in `catalogue.md`, with `just check` green (tokens, sections, contrast); values rewritten as a genre, never a record verbatim, an id or a handle.
- **Trigger**: the owner asks to fold a style batch, after UC8.

**Main success scenario**

1. System prints the records grouped by genre and palette (`styles`).
2. Skill (on Opus, in a worktree of `~/.claude`) drafts the style and palette files from the groups, completing what captures do not show (page layouts, copy tone, Expo) from `ui-design`.
3. Skill runs the catalogue checks and shows the client card and the palettes to the owner.
4. Owner approves; skill opens the PR through the procedures of `~/.claude`.

**Extensions**

- 2a. A genre is already in the catalogue: the records complete or challenge the existing style; changes go in the same PR.
- 3a. A palette fails a contrast pair: the skill adjusts the value, never the check.

**Business rules**: REQ-21, NFR-4.

## Notes

- UC8 never deletes; `resolve personal|delete` removes a record with the capture (REQ-22).
- Folding is a session of agents-skills under its own issue; this repository only provides the grouped records.
