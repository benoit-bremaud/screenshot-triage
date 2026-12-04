import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import { isMissing } from '../fs.js';
import type { StyleRecord } from '../style/payload.js';

/** Where the style records live, under `data/` (git-ignored, ADR-0005). */
export const stylesPath = (dataDir: string): string => join(dataDir, 'styles.jsonl');

/**
 * The private store `data/styles.jsonl`, one record per capture id (REQ-19). Loaded whole, rewritten whole
 * through a temporary file, like the capture index.
 */
export class StyleRecords {
  private readonly records = new Map<string, StyleRecord>();

  private constructor(private readonly path: string) {}

  /** A missing file is an empty store; a malformed line throws. */
  static async load(path: string): Promise<StyleRecords> {
    const store = new StyleRecords(path);
    let text: string;
    try {
      text = await readFile(path, 'utf8');
    } catch (error) {
      if (isMissing(error)) return store;
      throw error;
    }
    for (const line of text.split('\n')) {
      if (line.trim() === '') continue;
      const record = JSON.parse(line) as StyleRecord;
      store.records.set(record.id, record);
    }
    return store;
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
    await this.save();
  }

  /** Removes the record of an id; a no-op, file untouched, when there is none. */
  async remove(id: string): Promise<void> {
    if (!this.records.delete(id)) return;
    await this.save();
  }

  private async save(): Promise<void> {
    await mkdir(dirname(this.path), { recursive: true });
    const lines = this.all().map((record) => JSON.stringify(record));
    const tmp = `${this.path}.tmp`;
    await writeFile(tmp, lines.length === 0 ? '' : `${lines.join('\n')}\n`, 'utf8');
    await rename(tmp, this.path);
  }
}
