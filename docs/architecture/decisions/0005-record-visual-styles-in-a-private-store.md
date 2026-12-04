# ADR-0005 — Record the visual style of design captures in a private store through the CLI

Status: accepted · Date: 2026-12-04 · Deciders: Benoît Bremaud (MCDA matrix, scores /500).
Settles how design captures feed the style and palette catalogue of agents-skills (`skills/ui-design/catalogue.md`, frozen template `styles/template.md`, agents-skills#613); issue #37.

## Context

The owner offers website clients a catalogue of visual styles: one `styles/<style>/style.md` (13 sections) and `tokens.json` per genre, plus palette files with light and dark themes. Design captures show styles worth adding (glassmorphism, glow, dark product UIs, palettes). On 2026-12-04 all 874 design captures are `archived` (ADR-0004), with their local copies under `data/design/`; `extract` only accepts `triaged` or `extracted` captures. Text read from a capture is untrusted (ADR-0003): what a session writes from it is read again by the session that writes the style files.

## Decision — where style observations are recorded

Drivers: consistency with ADR-0002 and ADR-0003 (the CLI validates, the session never writes derived files) 25, privacy and injection safety 25, works on archived captures 20, simplicity 20, reuse batch after batch 10.

| Criterion (weight) | A — a `style <id>` command: JSON on stdin, one strict schema shaped on the template, stored privately in `data/styles.jsonl`, status unchanged; `styles` groups the records | B — the skill only: the session writes a private Markdown file per batch | C — an optional `style` block in the `extract` payload |
|---|---|---|---|
| Consistency (25) | 5 — same contract as `file` and `extract` | 2 — the session writes unchecked text | 4 |
| Privacy and injection (25) | 5 — schema, bounded lines, control characters refused, no handle, no URL | 3 — nothing checks it | 4 |
| Archived captures (20) | 5 | 5 | 1 — `extract` needs `triaged` |
| Simplicity (20) | 3 — one command, one schema, tests | 5 — no code | 3 |
| Reuse (10) | 5 — reproducible summary | 3 | 4 |
| **Total /500** | **460** | 355 | 320 |

Sensitivity: B overtakes A only when simplicity weighs about 45 or more. **Outcome: A** (owner, 2026-12-04).

## Consequences

- **`style <id> [--dry-run]`** accepts a capture whose domain is `design` and whose status is `triaged`, `extracted` or `archived`, reads one style payload on stdin and writes or replaces that capture's record in `data/styles.jsonl` (git-ignored, one line per id). It changes no status, writes no line in the decision log (a style is not a label) and touches neither the source nor `knowledge/`. Every other capture is rejected (exit 1); duplicates are never observed, their original is.
- **The payload follows the template, not a creator.** Fields: prompt version, model, `genre` (kebab-case, reused from the `styles` list before a new one is created, like tags), `palette` (kebab-case name of the colour set), mood words, sectors, colours with a catalogue role, a theme and an sRGB hex, and one bounded line each for typography, shapes and texture, components, imagery, motion and usage, plus the tells the style brings back. There is no author handle, no URL and no free key: the catalogue holds genres, never a copied identity. A capture with no recognisable style gets the reserved genre `none` with no other field, so it leaves the pending list.
- **`styles [--pending]`** writes nothing. Without the flag it prints the records grouped by genre and by palette (counts, ids, observations), for the agents-skills session that folds them into `ui-design/styles/` and `palettes/`; with it, the design captures without a record (id, local path, tags). Records whose capture is no longer `design` or is `personal` are left out.
- **Personal wins.** `resolve personal|delete` removes the capture's record first in its effect list, before the local delete and the source calls, so a capture answered personal leaves no description under `data/` (CLAUDE.md invariant); a damaged line of the store is dropped with it rather than blocking the answer. A capture deleted by `purge` keeps its record: it was work content with a sheet.
- **No identity in a text field.** Every text field, the prompt version and the model refuse the detectable forms of a handle, a URL, a domain or a media filename, on top of NFR-4; a bare name cannot be detected, which is why only rewritten values reach the catalogue.
- **Nothing reaches Git from this repository.** The records stay under `data/`; only values rewritten by an agents-skills session (Opus, owner review, `just check` with its contrast checks) reach the catalogue, never a record verbatim, a capture id or a handle.
- `src/style/` holds the pure schema and grouping and imports neither `src/sources/`, `src/store/` nor `node:fs`, enforced by a `no-restricted-imports` block like `src/extract/`.
- The `/screenshots` skill gains a `style` mode and its prompt, in `~/.claude` under its own issue, once this contract is merged.
