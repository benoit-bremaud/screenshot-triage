# Architecture

Index of the conception documents. Every implementation brick follows a validated study here; code conforms to the conception, not the reverse. Method: a light Unified Process, use case driven, Mermaid diagrams named per the owner's `conception-naming` convention.

## Scope and context

One container: a Node CLI in this repository, driven by the `/screenshots` skill of the owner's Claude Code configuration. External systems: the capture source (a local directory, then the Immich server on the homelab) and the Claude Code session acting as vision model. The repository is public, so the data-flow diagram says what is published.

## ADRs

| ID | Title | Status |
|---|---|---|
| [ADR-0001](decisions/0001-pipeline-decisions.md) | Screenshot triage pipeline decisions (13 MCDA choices) | accepted, § Bricks amended by ADR-0002, § Sheet format and decision 8 amended by ADR-0003, § Lifecycle amended by ADR-0004 |
| [ADR-0002](decisions/0002-classify-in-the-claude-code-session.md) | Classify captures in the Claude Code session and log every filing decision | accepted |
| [ADR-0003](decisions/0003-extract-in-the-session-render-in-the-cli.md) | Extract in the session, render and purge in the CLI, derive the enrichment batch from the target skills | accepted, decision 2 amended by ADR-0004 |
| [ADR-0004](decisions/0004-archive-work-captures-out-of-the-camera-roll.md) | Archive work and other captures out of the camera roll | accepted |
| [ADR-0005](decisions/0005-record-visual-styles-in-a-private-store.md) | Record the visual style of design captures in a private store through the CLI | accepted |

## Diagrams

| Feature | Files |
|---|---|
| triage (brick #2, archive #15) | [01-use-case](diagrams/triage/01-use-case.md), [02-sequence-triage-batch](diagrams/triage/02-sequence-triage-batch.md), [02-sequence-resolve-doubt](diagrams/triage/02-sequence-resolve-doubt.md), [02-sequence-archive](diagrams/triage/02-sequence-archive.md), [03-component](diagrams/triage/03-component.md), [05-state-capture](diagrams/triage/05-state-capture.md), [06-data-flow](diagrams/triage/06-data-flow.md) |
| extract (brick #4) | [01-use-case](diagrams/extract/01-use-case.md), [02-sequence-extract-batch](diagrams/extract/02-sequence-extract-batch.md), [02-sequence-enrichment-pr](diagrams/extract/02-sequence-enrichment-pr.md), [03-component](diagrams/extract/03-component.md), [06-data-flow](diagrams/extract/06-data-flow.md); states in [triage/05-state-capture](diagrams/triage/05-state-capture.md) |
| style (#37) | [01-use-case](diagrams/style/01-use-case.md), [02-sequence-style-batch](diagrams/style/02-sequence-style-batch.md), [03-component](diagrams/style/03-component.md), [06-data-flow](diagrams/style/06-data-flow.md) |

Skipped for triage, and why: class diagram (two records, `Capture` and `Decision`, described in the state machine and ADR-0002), activity (the sequences carry the branching), deployment (one machine, one process until brick 3). Skipped for extract: class (the sheet payload schema is the class), state (the capture machine of triage carries the new transitions), activity. Skipped for style: class (the style payload schema is the class), state (`style` changes no status), activity.

## Specs, glossary, matrix

- [triage-requirements](specs/triage-requirements.md) — REQ-1 to REQ-9 and REQ-18, NFR-1 to NFR-3.
- [extract-requirements](specs/extract-requirements.md) — REQ-10 to REQ-17, NFR-4 to NFR-6.
- [style-requirements](specs/style-requirements.md) — REQ-19 to REQ-22, NFR-7 and NFR-8.
- [glossary](glossary.md) — every term used in the diagrams.
- [traceability-matrix](traceability-matrix.md) — use cases → requirements → realisations → components → tests.
- [review-local](review-local.md) — the latest local review report.
