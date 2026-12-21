/**
 * Map records as data (editorial console D8 / KAN-576).
 *
 * Each catalogue map is one YAML file, `data/maps/<id>.yaml`, so a single
 * field - its release date, its rooms, a link - can be changed without touching
 * TypeScript, and a targeted edit keeps the record's comments. The schema that
 * validates them stays in ./corpus.ts.
 *
 * Read through Vite's glob import so the same code runs in the Astro build and
 * under Vitest; the plain-Node build scripts read the same files through
 * scripts/lib/map-records.mjs.
 */
import { parse } from 'yaml';

const FILES = import.meta.glob('../../data/maps/*.yaml', {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>;

/** Every map record as written, keyed by file, before schema validation. */
export function readMapRecords(): { file: string; record: unknown }[] {
  return Object.entries(FILES)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([path, source]) => {
      const file = path.split('/').pop()!;
      const record = parse(source);
      const id = (record as { id?: unknown })?.id;
      if (`${id}.yaml` !== file) {
        throw new Error(`data/maps/${file}: id '${String(id)}' does not match its file name`);
      }
      return { file, record };
    });
}
