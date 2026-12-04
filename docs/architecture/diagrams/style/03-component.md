# Component diagram — style — where the style records plug into the CLI

> **Feature**: epic #1, issue #37
> **Related ADRs**: ADR-0005
> **Realises**: UC8, UC9 · **See also**: `../triage/03-component.md`, `../extract/03-component.md`

## Context

One new pure package, `src/style/`, one command module and one store; `resolve` gains one effect. Only the new and the touched components are drawn.

## Diagram

```mermaid
---
title: cmp — Style (component level)
---
flowchart LR
  subgraph Claude ["Claude Code (owner configuration)"]
    Skill["/screenshots skill"]
  end
  subgraph Repo ["screenshot-triage (Node CLI)"]
    Cmd["src/commands/style.ts<br/>style · styles"]
    Decide["src/commands/decide.ts<br/>resolve"]
    Style["src/style/<br/>style payload schema, group(records)"]
    Line["src/extract/payload.ts<br/>bounded visible line"]
    Triage["src/triage/<br/>effect remove-style"]
    Effects["src/effects.ts"]
    Records["src/store/style-records.ts"]
    Index["src/store/capture-index.ts"]
    Cmd --> Style
    Style --> Line
    Cmd --> Records
    Cmd --> Index
    Decide --> Triage
    Decide --> Effects
    Effects --> Records
  end
  Skill -.->|"runtime: child process, JSON on stdin and stdout"| Cmd
  Records -.->|"runtime: read, write"| Store[("data/styles.jsonl")]
```

## Notes

- `src/style/` is pure and imports neither `src/sources/`, `src/store/` nor `node:fs` (NFR-7); it reuses the bounded visible line of `src/extract/payload.ts` (NFR-4).
- `resolve personal|delete` puts a `remove-style` effect first, before the local delete and the source calls; `src/effects.ts` runs it through `StyleRecords.remove`, which drops a damaged line too, so a broken store never blocks a personal answer.
- No source call and no transition: `style` changes no status, so `src/triage/transition.ts` only gains the `remove-style` effect on `resolve`.
