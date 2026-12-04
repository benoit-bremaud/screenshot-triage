# Style — requirements

Requirements of the style observation feature (#37, ADR-0005): design captures feed the style and palette catalogue of agents-skills through a private store.

## Functional

| ID | Requirement | Source |
|---|---|---|
| REQ-19 | `style <id> [--dry-run]` accepts only a capture whose domain is `design` and whose status is `triaged`, `extracted` or `archived`, and one style payload on stdin; it writes or replaces the capture's record in `data/styles.jsonl` (one line per id), changes no status, writes no decision-log line and touches neither the source nor `knowledge/`; any other capture is rejected (exit 1); an invalid payload writes nothing (exit 2); `--dry-run` prints the planned write and the record, and writes nothing. | ADR-0005 |
| REQ-20 | The style payload is one strict schema: prompt version, model, `genre` (kebab-case, ≤ 40 characters); either `genre` `none` and nothing else, or `palette` (kebab-case, ≤ 40), `mood` (1 to 3 single words), `sectors` (1 to 4), `colours` (1 to 24: a role among the catalogue roles or `decorative`, a theme `light` or `dark`, a hex `#rrggbb`), optional one-line fields `typography`, `shapes`, `components`, `imagery`, `motion`, `usage` (≤ 300 characters each) and `tells` (0 to 6 lines, ≤ 120 characters); items of each list unique; no author handle, no URL, no other key, and every text field, prompt version and model refuse the detectable forms of a handle, URL, domain or media filename (NFKC form; a bare name cannot be detected); list items unique regardless of case. | ADR-0005, template of agents-skills |
| REQ-21 | `styles` writes nothing and prints the records grouped by genre and by palette, each group with its count, ids and observations, and the count of `none` records (left out of the groups); a damaged line of the store is reported with its number (exit 3); `styles --pending` prints the design captures in `triaged`, `extracted` or `archived` without a record, with id, local path and tags. A record whose capture is no longer `design`, or is `personal`, is left out of both. | ADR-0005 |
| REQ-22 | `resolve personal` and `resolve delete` remove the capture's style record first in their effect list, before the local delete and the source calls, dropping any damaged line of the store with it and warning on stderr with the number dropped; `--dry-run` prints the removal. A capture deleted by `purge` keeps its record. | ADR-0005, CLAUDE.md invariant |

## Non-functional

| ID | Requirement | Source |
|---|---|---|
| NFR-7 | `src/style/` imports neither `src/sources/`, `src/store/` nor `node:fs`, enforced by a `no-restricted-imports` block; style text obeys NFR-4 (bounded lines, control and invisible characters refused). | ADR-0005 |
| NFR-8 | Tests cover REQ-19 to REQ-22 (T-26 to T-29). | global testing rule |
