# Data flow diagram — style — what leaves the PC from a style observation

> **Feature**: epic #1, issue #37
> **Related ADRs**: ADR-0005
> **Realises**: REQ-19, REQ-21, NFR-4, NFR-7 · **See also**: `../extract/06-data-flow.md`

## Context

Style records are derived from third-party images and stay private; only values rewritten by a session reach the private `~/.claude` repository, read by later sessions and shown to clients. Store numbers continue `../extract/06-data-flow.md`. Not native UML; drawn as a flowchart.

## Diagram

```mermaid
---
title: DFD — Style (level 1)
---
flowchart LR
  subgraph PC ["Trust zone: owner's PC"]
    P5(("5 Style (CLI)"))
    P6(("6 Styles (CLI)"))
    Images[("D1 data/design images")]
    Index[("D2 data/index.jsonl")]
    Records[("D7 data/styles.jsonl<br/>genre, palette, colours, bounded lines")]
  end
  subgraph Provider ["Trust zone: Claude Code session and model provider"]
    Session[/"Vision model, then catalogue author (Opus)"/]
  end
  subgraph Conf ["Trust zone: private ~/.claude, read by later sessions, shown to clients"]
    Catalogue[("D8 ui-design styles, palettes, catalogue.md")]
  end
  Images -->|"design image"| Session
  Index -->|"design rows, status"| P5
  Session -->|"style payload: no handle, no URL"| P5
  P5 -->|"record"| Records
  Records -->|"records"| P6
  Index -->|"domain, status, path, tags"| P6
  P6 -->|"grouped records, pending list"| Session
  Session -->|"owner-approved PR, values rewritten as a genre"| Catalogue
```

## Notes

- **D7 is git-ignored** like D1 and D2; it never holds a handle, a URL or a filename, and a personal answer removes the record (REQ-22).
- **D8 holds rewritten values only**: no record verbatim, no capture id, no creator identity; `just check` of `~/.claude` proves the contrast pairs.
- Residual risk: an instruction hidden in a capture reaching a style file; mitigated by the schema (bounded single lines, control characters refused, no free key, detectable handles, URLs, domains and filenames refused in text fields), by the fold rewriting values, and by owner review of the PR.
