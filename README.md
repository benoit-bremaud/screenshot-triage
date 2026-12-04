# screenshot-triage

Turns the Instagram screenshots taken on a phone into knowledge that enriches or creates Claude Code skills, frontend design first.

## How it works

1. **Collect**: the Immich app on the phone backs up the Screenshots album to the self-hosted Immich server, which deduplicates and runs OCR.
2. **Triage, on demand**: the `/screenshots` skill pulls new assets through the Immich API and files each one, by vision with the OCR text in context, into one of eight fixed domains plus free tags.
3. **Guard rail**: on any doubt (personal, unreadable, off-topic) the capture is held and, after the batch, the owner answers: work / personal / delete. Personal captures are never read; confidential work content is answered delete, because a work filing is published as derived text.
4. **Archive**: right after the filings, `archive` moves every triaged capture (work and `other`) and its duplicates out of the camera roll into a private archive (`.archive/` locally); nothing is deleted, and the owner can still answer personal or delete on an archived capture. Doubts are then answered from one grouped table with a default per category.
5. **Extract**: one sheet per capture (actionable rules, source, tags, target skill), written by the session and rendered by the CLI; technical rules verified against official docs, design rules confronted with the target skill. Design gems keep an 800 px thumbnail, outside Git.
6. **Purge**: once the owner has read the batch's sheets, `purge` deletes the local files and trashes the Immich assets.
7. **Enrich**: once the sheets are on `main`, one pull request per batch into the target skill's `references/field-notes.md`; a tag reaching five captures with no covering skill becomes a new-skill candidate.
8. **Style**: a design capture's visual style (colours with roles, type, shapes, components, motion, usage) is recorded privately with `style`; `styles` groups the records by genre and palette for the style and palette catalogue of `~/.claude` (`ui-design`), rewritten as genres, never copied.

Decisions and their scores: [ADR-0001](docs/architecture/decisions/0001-pipeline-decisions.md), [ADR-0002](docs/architecture/decisions/0002-classify-in-the-claude-code-session.md), [ADR-0003](docs/architecture/decisions/0003-extract-in-the-session-render-in-the-cli.md), [ADR-0004](docs/architecture/decisions/0004-archive-work-captures-out-of-the-camera-roll.md), [ADR-0005](docs/architecture/decisions/0005-record-visual-styles-in-a-private-store.md).

## Domains

`frontend`, `design`, `backend`, `devops`, `ai-tooling`, `product`, `career`, `other`.
Boundary test between design and frontend: "if the code is removed, does the advice still hold?" Yes → `design`.

## Layout (target)

```
src/cli.ts      TypeScript CLI: scan | file | doubt | resolve | status | tags (bricks 2-3), --dry-run;
                extract | purge | notes from brick 4; archive (#15); style | styles (#37)
  main.ts       bin entry point (stdin, exit code)
  commands/     one module per command
  sources/      CaptureSource port, local-directory adapter, Immich adapter (@immich/sdk, brick 3)
  triage/       domains, tag rules, decision schema, status transitions and their effects
  effects.ts    runs the effects in order, or prints them with --dry-run
  store/        CaptureIndex (data/index.jsonl), DecisionLog (knowledge/decisions.jsonl), StyleRecords (data/styles.jsonl)
  extract/      sheet schema, renderer and uncited-rule filter (brick 4); verification runs in the session
  style/        style payload schema and grouping by genre and palette (#37)
knowledge/      decisions.jsonl and, from brick 4, one Markdown sheet per capture (versioned, derived text only)
data/           inbox, domain folders, thumbnails, index.jsonl, styles.jsonl, source.json (pinned source root) (git-ignored)
docs/           architecture: ADRs, UML diagrams, requirements, QA
tests/          vitest, Immich mocked at the boundary
```

## Usage (brick 2, local directory)

```bash
npm install && npm run build
node dist/main.js scan --source ~/Screenshots            # copy new captures into data/inbox, JSON report
echo '{"promptVersion":"triage-v1","model":"claude-sonnet-5-5","domain":"frontend","tags":["react"],"consideredTags":[],"confidence":0.9,"reasoning":"..."}' \
  | node dist/main.js file <id>                           # Inbox -> Triaged, labels appended to knowledge/decisions.jsonl
echo '{"promptVersion":"triage-v1","model":"claude-sonnet-5-5","category":"personal-suspected","reasoning":"..."}' \
  | node dist/main.js doubt <id>                          # held, asked after the batch
node dist/main.js archive --source ~/Screenshots --dry-run   # plan: triaged captures and duplicates to .archive/
node dist/main.js archive --source ~/Screenshots             # {archived, failed, dryRun}
node dist/main.js resolve <id> --as personal --source ~/Screenshots --dry-run
node dist/main.js status --json
node dist/main.js tags
```

## Usage (brick 4, extraction)

```bash
node dist/main.js extract <id> < sheet.json             # Triaged -> Extracted, knowledge/<domain>/<id>.md (+ thumbnail for a design gem)
node dist/main.js purge --source ~/Screenshots --dry-run # read the plan first: duplicates, then the original
node dist/main.js purge --source ~/Screenshots           # local delete and source trash, only once the sheet exists
node dist/main.js notes --skills-dir ~/.claude/skills    # uncited rules per target skill, read from origin/main
```

## Usage (#37, style records)

```bash
node dist/main.js styles --pending                      # design captures (triaged, extracted, archived) without a record
node dist/main.js style <id> < style.json               # write or replace the private record in data/styles.jsonl
node dist/main.js styles                                # records grouped by genre and palette, for the ui-design catalogue
```

`status` lists the triaged captures still to extract, and `resolve <id> --as personal|delete` also works on a triaged capture: its style record goes first, then its sheet, if a crashed extract left one.

`<id>` is the first 12 hex characters of the capture's SHA-256; a filename never reaches argv. Exit codes: 0 done, 1 transition rejected, 2 usage error, 3 unexpected error. `npm run check` runs typecheck, lint and the tests; with `gitleaks git` (8.30.1) it is the whole CI, run locally; GitHub Actions are not used.

## Status

Brick 0: repository created, decisions recorded. Brick 2 (triage CLI with a local-directory source): conception and code done. Brick 4 (extraction, purge, field-notes report): conception and CLI done; the `/screenshots` skill is pending, under its own issue in `~/.claude`. Archive (#15, ADR-0004): `archive` and the final status `archived` done. Style records (#37, ADR-0005): `style` and `styles` done; the `/screenshots` style mode is written in `~/.claude`. Brick 1 (Immich on the homelab) in `bb-homelab`. Planned: 3 Immich adapter, 5 Google Photos backlog, 6 local model in shadow mode.

## Licence

MIT, see [LICENSE](LICENSE). Sheets contain derived text and the author's handle only; screenshots and thumbnails are never committed.
