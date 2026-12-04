import { z } from 'zod';

import { line } from '../extract/payload.js';
import { token } from '../triage/decision.js';
import { isKebabCase } from '../triage/tags.js';

/** The colour roles of a catalogue palette (agents-skills `ui-design/catalogue.md`), plus `decorative` for the rest. */
export const COLOUR_ROLES = [
  'ground',
  'surface',
  'surface-raised',
  'ink',
  'ink-muted',
  'border',
  'accent',
  'accent-hover',
  'on-accent',
  'link',
  'link-visited',
  'focus',
  'decorative',
] as const;

/** The two themes every catalogue palette holds. */
export const THEMES = ['light', 'dark'] as const;

/** The reserved genre of a capture that shows no recognisable style: it leaves the pending list. */
export const NO_STYLE = 'none';

const kebab = z.string().max(40).refine(isKebabCase, 'kebab-case');

/**
 * The detectable forms of a handle, a URL, a domain or a media filename (ADR-0005), tested on the NFKC form so a
 * fullwidth `＠` or `．` is caught too. A bare name such as `by janedoe` cannot be detected.
 */
const IDENTITY: readonly RegExp[] = [
  /https?:\/\/|www\./i,
  /(?:^|[^\w.])@[\w.]{2,}/,
  /\.(?:png|jpe?g|heic|heif|webp|gif|avif|svg|bmp|tiff?|mp4|mov)\b/i,
  /\b[\w-]+\.(?!(?:js|ts|css|html?)\/)[a-z]{2,}\//i,
];

/** Top-level domains common in creator links; a bare `name.<tld>` with one of them is a domain. */
const LINK_TLDS: ReadonlySet<string> = new Set(
  'com net org io fr co dev app in ai me design studio art agency xyz so ee ly gg to tv sh cc ca de uk eu link site page website online store shop'.split(' '),
);

const namesBareDomain = (text: string): boolean =>
  [...text.matchAll(/\b[\w-]+\.([a-z]{2,})\b/gi)].some((match) => LINK_TLDS.has((match[1] ?? '').toLowerCase()));

const namesIdentity = (text: string): boolean => {
  const normal = text.normalize('NFKC');
  return IDENTITY.some((pattern) => pattern.test(normal)) || namesBareDomain(normal);
};

/** A bounded visible line (NFR-4) with no detectable handle, link or file. */
const styleLine = (max: number) => line(max).refine((text) => !namesIdentity(text), 'No handle, URL or filename');

/** `token` (prompt version, model) with no detectable domain either. */
const styleToken = token.refine((text) => !namesIdentity(text), 'No handle, URL or filename');

/** One word, no space. */
const word = styleLine(30).refine((text) => !/\s/.test(text), 'One word');

/** Items compared case-insensitively, so `calm` and `Calm` count once. */
const unique = (items: readonly unknown[]): boolean =>
  new Set(items.map((item) => JSON.stringify(item).toLowerCase())).size === items.length;

const ColourSchema = z.strictObject({
  role: z.enum(COLOUR_ROLES),
  theme: z.enum(THEMES),
  hex: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, 'An sRGB hex: # then 6 hex digits')
    .transform((hex) => hex.toLowerCase()),
});

const NoStyleSchema = z.strictObject({
  promptVersion: styleToken,
  model: styleToken,
  genre: z.literal(NO_STYLE),
});

const ObservedStyleSchema = z.strictObject({
  promptVersion: styleToken,
  model: styleToken,
  genre: kebab.refine((genre) => genre !== NO_STYLE, `${NO_STYLE} takes no other field`),
  palette: kebab,
  mood: z.array(word).min(1).max(3).refine(unique, 'Unique items'),
  sectors: z.array(styleLine(40)).min(1).max(4).refine(unique, 'Unique items'),
  colours: z.array(ColourSchema).min(1).max(24).refine(unique, 'Unique items'),
  typography: styleLine(300).optional(),
  shapes: styleLine(300).optional(),
  components: styleLine(300).optional(),
  imagery: styleLine(300).optional(),
  motion: styleLine(300).optional(),
  usage: styleLine(300).optional(),
  tells: z.array(styleLine(120)).max(6).refine(unique, 'Unique items').optional(),
});

/**
 * Schema of the `style <id>` stdin payload (REQ-20, ADR-0005). Strict: no author handle, no URL, no other key, and no
 * handle, URL or filename inside a text field; the catalogue holds genres, never a creator's identity.
 */
export const StylePayloadSchema = z.union([NoStyleSchema, ObservedStyleSchema]);

/** A validated `style` payload. */
export type StylePayload = z.infer<typeof StylePayloadSchema>;
/** A payload that describes a style. */
export type ObservedStyle = z.infer<typeof ObservedStyleSchema>;
/** One observed colour. */
export type Colour = z.infer<typeof ColourSchema>;

/** One line of `data/styles.jsonl`: the capture id, when it was recorded, and its payload. */
const recordMeta = { id: z.string().regex(/^[0-9a-f]{12}$/), recordedAt: z.iso.datetime() };
export const StyleRecordSchema = z.union([NoStyleSchema.extend(recordMeta), ObservedStyleSchema.extend(recordMeta)]);
/** A validated record. */
export type StyleRecord = z.infer<typeof StyleRecordSchema>;

const isObserved = (record: StyleRecord): record is ObservedStyle & StyleRecord => record.genre !== NO_STYLE;

/** The records of one genre. */
export interface GenreGroup {
  readonly genre: string;
  readonly count: number;
  readonly ids: readonly string[];
  readonly observations: readonly StyleRecord[];
}

/** The records of one palette, with their distinct colours. */
export interface PaletteGroup {
  readonly palette: string;
  readonly count: number;
  readonly ids: readonly string[];
  readonly genres: readonly string[];
  readonly colours: readonly Colour[];
}

/** The `styles` report (REQ-21): what an agents-skills session folds into the catalogue. */
export interface StyleSummary {
  readonly genres: readonly GenreGroup[];
  readonly palettes: readonly PaletteGroup[];
  /** Captures recorded with no recognisable style. */
  readonly none: number;
}

const byCountThenName = <T extends { count: number }>(name: (group: T) => string) => (a: T, b: T): number =>
  b.count - a.count || name(a).localeCompare(name(b));

const groupBy = <K extends string>(records: readonly (ObservedStyle & StyleRecord)[], key: (record: ObservedStyle) => K) => {
  const groups = new Map<K, (ObservedStyle & StyleRecord)[]>();
  for (const record of records) groups.set(key(record), [...(groups.get(key(record)) ?? []), record]);
  return [...groups.entries()];
};

/** Groups the records by genre and by palette, most observed first; `none` is only counted. */
export const summarise = (records: readonly StyleRecord[]): StyleSummary => {
  const observed = records.filter(isObserved);
  const genres = groupBy(observed, (record) => record.genre)
    .map(([genre, group]) => ({ genre, count: group.length, ids: group.map((record) => record.id), observations: group }))
    .sort(byCountThenName((group) => group.genre));
  const palettes = groupBy(observed, (record) => record.palette)
    .map(([palette, group]) => {
      const colours = new Map<string, Colour>();
      for (const colour of group.flatMap((record) => record.colours)) {
        colours.set(`${colour.theme} ${colour.role} ${colour.hex}`, colour);
      }
      return {
        palette,
        count: group.length,
        ids: group.map((record) => record.id),
        genres: [...new Set(group.map((record) => record.genre))].sort((a, b) => a.localeCompare(b)),
        colours: [...colours.values()],
      };
    })
    .sort(byCountThenName((group) => group.palette));
  return { genres, palettes, none: records.length - observed.length };
};
