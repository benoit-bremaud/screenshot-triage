import { z } from 'zod';

import { StyleRecords, stylesPath } from '../store/style-records.js';
import { StylePayloadSchema, summarise, type StyleRecord, type StyleSummary } from '../style/payload.js';
import { idOf, type CaptureRow } from '../triage/capture.js';
import type { Status } from '../triage/status.js';
import { EXIT_OK, EXIT_REJECTED, entryOf, rowForId, UsageError, type CommandContext } from './context.js';

/** The statuses whose design captures can be observed: their local copy is still under `data/` (REQ-19). */
const OBSERVABLE: ReadonlySet<Status> = new Set(['triaged', 'extracted', 'archived']);

const isObservable = (row: CaptureRow): boolean =>
  row.domain === 'design' && OBSERVABLE.has(row.status) && (row.duplicateOf ?? row.ref) === row.ref;

/**
 * `style <id> [--dry-run]` (UC8, REQ-19): writes or replaces the style record of a design capture in
 * `data/styles.jsonl`. No status change, no log line, no source call. Prints `{id, genre, dryRun}`.
 * @throws UsageError on non-JSON stdin or a payload the schema rejects (exit 2).
 */
export const style = async (context: CommandContext, id: string | undefined, stdin: string): Promise<number> => {
  const row = rowForId(context, id);
  let json: unknown;
  try {
    json = JSON.parse(stdin);
  } catch {
    throw new UsageError('stdin must hold one JSON style object');
  }
  const parsed = StylePayloadSchema.safeParse(json);
  if (!parsed.success) throw new UsageError(`invalid style payload: ${z.prettifyError(parsed.error)}`);
  if (row === undefined || !isObservable(row)) {
    context.err(`rejected: style applies to a design capture that is triaged, extracted or archived (current status: ${row?.status ?? 'none'}, domain: ${row?.domain ?? 'none'})`);
    return EXIT_REJECTED;
  }
  const record: StyleRecord = { ...parsed.data, id: idOf(row.contentHash), recordedAt: context.now().toISOString() };
  if (context.dryRun) {
    context.out(`dry-run: write style record ${record.id} in ${stylesPath(context.dataDir)}`);
    context.out(JSON.stringify(record));
  } else {
    const records = await StyleRecords.load(stylesPath(context.dataDir));
    await records.upsert(record);
  }
  context.out(JSON.stringify({ id: record.id, genre: record.genre, dryRun: context.dryRun }));
  return EXIT_OK;
};

/** A design capture without a style record: what UC8 reads next. */
export interface PendingCapture {
  readonly id: string;
  readonly path: string;
  readonly tags: readonly string[];
}

/**
 * `styles [--pending]` (UC9, REQ-21), read only. Without the flag, the records grouped by genre and palette;
 * with it, the observable design captures without a record. A record whose capture is no longer `design`, or is
 * `personal`, is left out of both.
 */
export const styles = async (context: CommandContext, pending: boolean): Promise<number> => {
  const records = await StyleRecords.load(stylesPath(context.dataDir));
  if (pending) {
    const rows = new Map<string, CaptureRow>();
    for (const row of context.index.all().filter(isObservable)) {
      const id = idOf(row.contentHash);
      if (!records.has(id) && !rows.has(id)) rows.set(id, row);
    }
    const list: PendingCapture[] = await Promise.all(
      [...rows].map(async ([id, row]) => {
        // An allowlist: the OCR text and reasoning of the row stay in the private index.
        const { path } = await entryOf(context, row);
        return { id, path, tags: row.tags ?? [] };
      }),
    );
    context.out(JSON.stringify({ pending: list }));
    return EXIT_OK;
  }
  const visible = records.all().filter((record) => {
    const row = context.index.forCommand(record.id);
    return row?.domain === 'design' && row.status !== 'personal';
  });
  const summary: StyleSummary = summarise(visible);
  context.out(JSON.stringify(summary));
  return EXIT_OK;
};
