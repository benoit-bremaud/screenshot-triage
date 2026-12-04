# Project log — screenshot-triage

Chronological logbook of decisions and events, complementing `git log`. Newest entry first.

## 2026-12-04 — Visual style records of design captures (#37)

- [ADR-0005](docs/architecture/decisions/0005-record-visual-styles-in-a-private-store.md): the style of a design capture is recorded through the CLI in the private `data/styles.jsonl` (A 460 vs B 355 skill-only Markdown, C 320 a block in the `extract` payload).
- `style <id>`:
  - accepts design captures in `triaged`, `extracted` or `archived`;
  - reads a strict payload on stdin that follows the frozen catalogue template: genre, palette, mood, sectors, colours with catalogue roles and themes, and optional lines for typography, shapes, components, imagery, motion, usage and tells;
  - leaves the status unchanged.
- `styles` groups the records by genre and palette for the `ui-design` catalogue of agents-skills; `styles --pending` lists the design captures without a record.
- `resolve personal|delete` removes the record first and drops damaged lines with a stderr warning.
- The conception (use case, sequence, component and data-flow diagrams, REQ-19 to REQ-22, T-26 to T-29) was validated by the owner before any code.
- Review:
  - 3 adversarial rounds: 6 Must, all fixed (identity text inside text fields, dry-run record, removal order in the docs, README, AI trace in the deciders line);
  - 1 PR review finding fixed (bare domains on link TLDs) and answered inline;
  - checks: 256 tests, coverage 96.8 %, SonarQube passed, gitleaks clean.
- PR #38 merged as `ba59246` with the owner's `MERGE_GATE_WAIVER`: no readable check (#36), E2E and doc coverage not run.
- First real batch: 3 glassmorphism records (palettes `smoked-ember-glass`, `crimson-liquid-glass`) and 1 `none`; 870 design captures still pending.
- Follow-ups:
  - #39 (ADR-0001 to ADR-0004 deciders lines);
  - #40 (domains in the decision-log model and prompt version);
  - #41 (validate index rows on load);
  - #13 (resolve on an extracted capture, already open);
  - benoit-bremaud/agents-skills#624 (`/screenshots` style mode, glassmorphism into `ui-design`).

## 2026-11-27 — Camera roll emptied in 12 batches (#32)

- First real run of `/screenshots` over the local-directory source, 2026-11-23 → 2026-11-27: 12 batches of up to 300 captures (newest `takenAt` first from batch 7), each with one answers table, one confirmation of the dry runs and one confirmation of the phone cleanup.
- Final status: 788 personal (left on the phone, never read), 807 deleted (off-topic: ads, home screens and other non-watch content), 1 424 archived (mostly design, ai-tooling and frontend), inbox 0. No failed command, no rejected transition.
- Phone cleanup over USB (`adb`, outside the CLI): only `deleted` and `archived` files, each checked by name and size against the index after a dry run and the owner's yes; the folder ends with 791 files: 788 personal captures and 3 screen recordings (`.mp4`) that `scan` does not take (#34).
- `knowledge/decisions.jsonl` committed: 1 424 filing decisions, labels only (keys checked: no ref, filename or free text).
- 40 hardware captures were filed `other` with tags `electronics`, `3d-printing`, `robotics`, `home-automation` and `telemetry` until the CLI has matching domains (#33).
- Next: fold the design and tooling ideas from the run into the `ui-design` skills and the non-design skills (benoit-bremaud/agents-skills#587).

## 2026-11-20 — Doubtful captures leave `status` without their text (#27)

- `status --json` printed the doubt reasoning of a doubtful capture, and would have printed its OCR text once an OCR-capable source exists (Immich, #3), so the text of a suspected personal capture could reach the session again (REQ-5). MCDA: drop both fields (A 490 vs B 400 keep the reasoning of off-topic and unreadable, C 360 filter personal-suspected only). A doubtful entry is now built from an allowlist: id, local path, category. `scan` was not affected: it lists inbox captures only and keeps their OCR text, also after a `work` answer.
- Conception first: REQ-7, UC2, the resolve-doubt sequence, the data flow, the UC3 row and the T-13 definition of the traceability matrix state the rule; two T-13 tests pin it (243 tests, coverage 96.5 %, SonarQube passed, gitleaks clean).
- PR #28 merged as `54bd608` with the owner's `MERGE_GATE_WAIVER`: doc coverage not measured, no attestation script.
- Follow-ups: #29 (a malformed index line is reported with the parser message, which can quote the line), benoit-bremaud/agents-skills#559 (hard rule 8 of `/screenshots` still names `reasoning` as a CLI field).

## 2026-11-13 — Archive review follow-up: docs and edge-case tests (#22)

- PR #23 merged as `663f6f2` with the owner's `MERGE_GATE_WAIVER` (no attestation script): ADR-0004 sensitivity on all three axes, resolve takes the `duplicate` or `archived` rows of a hash (ADR-0002, `02-sequence-resolve-doubt`), T-22/T-25 trace aligned, tests for the `invalid local name` guard and resolve after a failed archive whose copy ref was replaced (241 tests, 96.5 %, SonarQube passed, Codex no finding).
- A re-key-only-originals fix (517f130) was reverted after review: it left a personal capture in `.archive/`. #22 stays open (labels lost when an original and its copy are both replaced); #24 files four pre-existing archive edge cases (purge after a failed archive, re-key collisions, stale `duplicateOf`).

## 2026-11-13 — Archive work and other captures out of the camera roll (#15)

- Reframe of 2026-11-13: the main goal is to empty the camera roll in one `/screenshots` pass; extraction runs later. [ADR-0004](docs/architecture/decisions/0004-archive-work-captures-out-of-the-camera-roll.md): `archived` is a third final status (A 460 vs B 365, C 295), one batch command over every `triaged` row (A 440, tie with C broken by YAGNI), `resolve personal|delete` still settles an archived capture (A 440 vs B 360), local folder `.archive/` (A 410 vs B 380). The 90-day reminder of `other` (T-9) is dropped; the CLAUDE.md deletion invariant is amended.
- `archive --source <dir> [--dry-run]`: duplicates first, then the original, local copy kept, nothing logged; prints `{archived, failed, dryRun}`, exit 3 on a failure (row flagged, a re-run completes it). `scan` re-archives a returning copy while `.archive/` holds its id. Copies follow their original by content hash; an archived row whose ref gets other bytes is re-keyed `archived:<id>.<ext>`.
- Five adversarial rounds found eight Must (among them a personal capture left in `.archive/` after a failed archive, and another capture's answer trashing an archived one); all fixed. Codex PR review: one P2 (archived row kept on re-sync only for the same bytes), fixed.
- First SonarQube scan (`sonar-project.properties` added): passed; 2 S9382 "await in loop" in `archive` accepted by the owner (sequential on purpose).
- Merged as `c4dfa86` (PR #16) with the owner's `MERGE_GATE_WAIVER`: doc coverage not measured, no attestation script. Tests T-24, T-25 (239 in all, coverage 96.4 %).
- Missed earlier: brick 4 code (#4) was merged as `8adfa4d` (PR #12) on 2026-11-07.

## 2026-11-07 — Brick 4 code: extract, purge and notes (#4)

- `src/extract/` (pure, NFR-6 lint block): the sheet payload schema (REQ-10, REQ-11, NFR-4: lengths, control and invisible characters, `https` evidence, handle), the renderer that escapes the Markdown punctuation able to open a link, image, heading, block, table, autolink or math span, and HTML, and the parser that reads rules back from their `[<id>#<rank>]` token.
- Commands `extract <id>` (sheet, thumbnail, row, in that order), `purge` (duplicates first, the original's row last; a failed capture is reported and stays `extracted`) and `notes --skills-dir` (fetch, then `git show origin/main:`, a rule counts as cited when a field-notes line opens with its item token, new-skill candidates = target skills without `SKILL.md` on `origin/main`). `resolve personal|delete` accepted on a triaged capture (REQ-16), `status` lists the triaged captures (REQ-17).
- `sharp` 0.34 for the 800 px JPEG thumbnail of a design gem in png, jpg or webp.
- Tests T-16 to T-23 (195 in all, coverage 96 %); TSDoc added on every export (doc coverage ~99 %).
- The `/screenshots` skill in `~/.claude` stays to write under its own issue.

## 2026-11-07 — Brick 4 conception merged (#10, `acb297e`)

- ADR-0003: the session extracts and verifies, the CLI validates and renders; a separate `purge`; `notes` derives the uncited rules from the target skills' field notes. Four adversarial rounds; Codex quota exhausted, Copilot unavailable.

## 2026-11-07 — Brick 2 code merged (#9, `84a4a4f`)

- GitHub Actions dropped (owner rule 2026-11-07, billed): local CI only, `npm run check` and `gitleaks git`.

## 2026-11-06 — Brick 2 code: triage CLI on a local-directory source (#2)

- The CLI of the validated conception lands in `src/`: `scan · file · doubt · resolve · status · tags`, the pure `transition(capture, event)` of `05-state-capture.md` in `src/triage/`, the effect runner with `--dry-run`, the private index and the labels-only decision log in `src/store/`, the `CaptureSource` port and the local-directory adapter (`Personnel/`, `.trash/`, copies named `<id>.<ext>` from the magic bytes).
- Dependencies (MCDA, 465 vs 400 zero-dependency and 335 commander + zod + file-type): `zod` for the one stdin schema, `node:util` parseArgs, magic bytes in-house. TypeScript 6 because typescript-eslint does not accept TypeScript 7 yet.
- Tests T-1 to T-15 of the traceability matrix on vitest, driving the CLI in process over a temporary directory, plus one spawn of the entry point; coverage 97 %. Local CI (GitHub Actions dropped on 2026-11-07, billed): typecheck, eslint (the `no-restricted-imports` dependency rule, probed with forbidden imports), vitest with an 80 % threshold, gitleaks.
- Port refinement recorded in `03-component.md`: `markPersonal` and `trash` take a target (`<id>.<ext>`, size, time), `finalIds()` lists the ids in `Personnel/` and `.trash/` for the two `scan` guards.
- Local review before the push (adversarial round 1 closed on four Must): free text could reach the public log through `model` or `promptVersion` (now tokens), a source call re-run after a crash failed and the primary row was written before its duplicates, a file changed after the scan could be moved under a stale name (size and time now checked), and `--dry-run` was ignored by `file` and `doubt`. Fixed with a table-driven transition matrix, adapter tests, exit code 3 for unexpected errors, an atomic index write, and CI actions pinned by SHA (workflow later dropped, 2026-11-07).

## 2026-11-06 — Triage UML study and ADR-0002

- Brick 2 (#2) starts with its conception: use case, two sequences, component, capture state machine and data flow under `docs/architecture/diagrams/triage/`, requirements REQ-1 to REQ-8, glossary and traceability matrix.
- [ADR-0002](docs/architecture/decisions/0002-classify-in-the-claude-code-session.md): the Claude Code session classifies the captures (MCDA 395 vs 380 for a classifier port and 320 for an API call from the CLI); the index stays private in `data/` and `knowledge/decisions.jsonl` (versioned, public) logs filing decisions only, keyed by content hash (MCDA 440 vs 390 and 370).
- Local review (adversarial, design, docs) before the push found eight Must: a doubt's reasoning would have been published before the owner's answer, the content hash as row key overwrote originals on duplicates, the `work` answer was modelled two ways; all fixed in the same PR. The doubt now holds the capture instead of stopping the batch; a duplicate follows its original's answer or purge.
- PR #7 opens the study for review. Copilot code review is not available on this repository; the owner waived it for this docs-only PR after 11 adversarial rounds (gate open on `fd4c512`).
- Codex review on PR #7 (three findings, all applied): the model's reasoning leaves the versioned log and stays in the private index (ADR-0002 decision 3: MCDA B 435 vs C 385 and A 365), `scan` revisits refs whose row is `deleted` so a restored Immich asset is triaged again, and the log append is skipped only on an identical payload.
- New brick 6 (#6): a local model learns the triage from the decision log and runs in shadow mode, OCR text first.
- `docs/architecture/adr/` renamed `decisions/` to follow the conception naming convention.

## 2026-11-05 — Project created

- Brainstorm closed in Claude Code: 13 MCDA decisions recorded in [ADR-0001](docs/architecture/decisions/0001-pipeline-decisions.md).
- Repository created locally and on GitHub (public, ADR-0005 of the global rules: public by default). Screenshots and thumbnails are git-ignored because they reproduce third-party content.
- Stack: TypeScript, `@immich/sdk` (official), `sharp`, vitest. The `/screenshots` skill in `~/.claude` drives the conversation and calls this CLI.
- Bricks: 1 Immich on the homelab (`bb-homelab` issue) in parallel with 2 triage CLI on a local-directory source; then 3 Immich adapter, 4 extraction and enrichment PR, 5 Google Photos backlog.
