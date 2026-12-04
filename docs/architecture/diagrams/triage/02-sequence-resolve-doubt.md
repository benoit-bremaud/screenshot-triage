# Sequence diagram — triage — resolving a doubtful capture (SEQ-resolve-doubt)

> **Feature**: epic #1, brick #2
> **Source specs**: `docs/architecture/specs/triage-requirements.md` (REQ-3 to REQ-6)
> **Related ADRs**: ADR-0001 (decision 7), ADR-0002
> **Realises**: UC2 · **See also**: `01-use-case.md`, `02-sequence-triage-batch.md`, `05-state-capture.md`, `06-data-flow.md`

## Context

The three answers of UC2. This is the only scenario of brick 2 that deletes a file. The source calls for the personal mark and the trash are real on every source: subfolders `Personnel/` and `.trash/` skipped by `listCaptures` on the local directory, the `Personnel` album and the trash on Immich (brick 3). The source, not the index, is the durable record of personal and deleted captures (ADR-0002).

## Diagram

```mermaid
sequenceDiagram
  title sd — UC2 Decide the fate of a doubtful capture (skill and CLI)
  actor Owner
  participant Skill as Skill /screenshots
  participant CLI as CLI
  participant Source as Capture source
  participant Store as Store
  Skill->>CLI: status --json
  CLI-->>Skill: doubtful captures (id, path, category), no OCR text, no reasoning
  loop for each doubtful capture
    Skill->>Owner: capture, doubt category, answers work / personal / delete
    Owner-->>Skill: answer
    alt work
      Skill->>CLI: resolve ID --as work
      CLI->>Store: upsert(status = inbox, doubtAnswer = work)
      Skill->>Skill: classify(image, domains, tags, doubt disallowed)
      Skill->>CLI: file ID, stdin {decision payload}
      CLI->>CLI: move to data/DOMAIN/ID.EXT
      CLI->>Store: append decision with answer = work, then upsert(status = triaged)
    else personal
      Skill->>CLI: resolve ID --as personal
      CLI->>CLI: remove the style record of ID from data/styles.jsonl, if any (REQ-22)
      CLI->>CLI: delete data/inbox/ID.EXT
      CLI->>Source: markPersonal(ref, target), then of every `duplicate` or `archived` row with the same content hash with its index write
      Source-->>CLI: done (local directory: moved to Personnel/ID.EXT, a duplicate removed when the name exists)
      CLI->>Store: upsert(primary, status = personal, reasoning cleared), last
    else delete
      Skill->>CLI: resolve ID --as delete
      CLI->>CLI: remove the style record of ID from data/styles.jsonl, if any (REQ-22)
      CLI->>CLI: delete data/inbox/ID.EXT
      CLI->>Source: trash(ref, target), then of every `duplicate` or `archived` row with the same content hash with its index write
      Source-->>CLI: done (local directory: moved to .trash/ID.EXT, a duplicate removed when the name exists)
      CLI->>Store: upsert(primary, status = deleted), last
    end
    CLI-->>Skill: ok
  end
  Skill-->>Owner: resolution report
```

## Notes

- **Dry run**: `resolve --as personal|delete --dry-run` prints the effects in order (style record removal, local delete, source call, index change) and returns before any of them (REQ-6); `--as work` has no destructive effect and ignores the flag. Test T-7.
- **Personal captures are never read** (REQ-5): `status` lists a doubtful capture by id, path and category only, never its OCR text or the doubt reasoning, so a suspected personal capture's text never reaches the session again (#27); the `work` answer lifts the suspicion: the skill classifies the capture from its image in the same loop; a capture answered `work` but not yet filed is listed by the next `scan` in the inbox with its OCR text (T-13). The personal branch carries no image or OCR text to the model; the doubt reasoning is cleared from the index row and never reached the versioned log; the only data that leaves the capture is its ref, sent to the source.
- **Order of effects**: the style record (ADR-0005) is removed first, then the local file is deleted before the source call so a source failure (brick 3, network) cannot leave a readable personal file on the PC. Delete and the source calls are idempotent (a source call on a ref already gone, deleted on the phone or moved before a crash, is a no-op; the CLI pins the source root in `data/source.json`, so a wrong `--source` is refused before any effect), and the primary row is written last, after its duplicates, so a crash at any point leaves it `doubtful` and running `resolve` again completes it. Retrying a failed source call is designed in brick 3; on the local directory the source call is a move inside the same file system.
- **Losing `data/` is safe**: a fresh `scan` lists neither `Personnel/` nor `.trash/`, and a personal or delete answer moved the duplicates of the capture there too, so personal captures never come back, copies included (T-14).
- The `work` branch records the owner's answer first (`Doubtful → Inbox`), then re-enters the UC1 flow with doubt disallowed, classified from its image (note above); the decision log entry carries `answer: work`, the label brick 6 values most.
- Doubtful files stay in `data/inbox/`; `status` and `resolve` select by index status, never by folder.
