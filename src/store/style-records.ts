import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import { isMissing } from '../fs.js';
import { StyleRecordSchema, type StyleRecord } from '../style/payload.js';

/** Where the style records live, under `data/` (git-ignored, ADR-0005). */
export const stylesPath = (dataDir: string): string => join(dataDir, 'styles.jsonl');

const readLines = async (path: string): Promise<string[]> => {
  try {
    return (await readFile(path, 'utf8')).split('\n').filter((line) => line.trim() !== '');
  } catch (error) {
    if (isMissing(error)) return [];
    throw error;
  }
};

const writeLines = async (path: string, lines: readonly string[]): Promise<void> => {
  await mkdir(dirname(path), { recursive: true });
  const tmp = `${path}.tmp`;
  await writeFile(tmp, lines.length === 0 ? '' : `${lines.join('\n')}\n`, 'utf8');
  await rename(tmp, path);
};

const parseRecord = (line: string): StyleRecord | undefined => {
  try {
    const parsed = StyleRecordSchema.safeParse(JSON.parse(line));
    return parsed.success ? parsed.data : undefined;
  } catch {
    return undefined;
  }
};

/**
 * The private store `data/styles.jsonl`, one record per capture id (REQ-19). Loaded whole, rewritten whole
 * through a temporary file, like the capture index.
 */
export class StyleRecords {
  private readonly records = new Map<string, StyleRecord>();

  private constructor(private readonly path: string) {}

  /** A missing file is an empty store; a line that is not a valid record throws with its number. */
  static async load(path: string): Promise<StyleRecords> {
    const store = new StyleRecords(path);
    for (const [number, line] of (await readLines(path)).entries()) {
      const record = parseRecord(line);
      if (record === undefined) throw new Error(`${path} line ${String(number + 1)} is not a valid style record`);
      store.records.set(record.id, record);
    }
    return store;
  }

  /**
   * Removes the record of an id without trusting the file (REQ-22): a line that is not a valid record is dropped
   * too, since it may be that id's record, so a damaged file never blocks a personal answer. A no-op, file
   * untouched, when every line is a valid record of another id. Returns the number of damaged lines dropped.
   */
  static async remove(path: string, id: string): Promise<number> {
    const lines = await readLines(path);
    const records = lines.map(parseRecord);
    const kept = lines.filter((_, at) => records[at] !== undefined && records[at].id !== id);
    if (kept.length !== lines.length) await writeLines(path, kept);
    return records.filter((record) => record === undefined).length;
  }

  all(): readonly StyleRecord[] {
    return [...this.records.values()];
  }

  has(id: string): boolean {
    return this.records.has(id);
  }

  /** Writes or replaces the record of its id. */
  async upsert(record: StyleRecord): Promise<void> {
    this.records.set(record.id, record);
    await writeLines(this.path, this.all().map((entry) => JSON.stringify(entry)));
  }
}
