/**
 * Map records for the plain-Node build scripts (KAN-576).
 *
 * The site reads `data/maps/<id>.yaml` through src/lib/map-records.ts and
 * validates it with the schema in src/lib/corpus.ts. These scripts run outside
 * Astro, so they read the same files directly. Keep the release rule in step
 * with src/lib/release.ts `isPublic`: public when `releaseAt` has arrived and
 * the record is not withdrawn.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse } from 'yaml';
import { showUnreleased, today } from './essay-release.mjs';

export const MAPS_DIR = resolve(import.meta.dirname, '../../data/maps');

/** Every map record as written, sorted by id. */
export function readMapRecords() {
  return readdirSync(MAPS_DIR)
    .filter((file) => file.endsWith('.yaml'))
    .sort()
    .map((file) => {
      const record = parse(readFileSync(resolve(MAPS_DIR, file), 'utf8'));
      if (`${record?.id}.yaml` !== file) {
        throw new Error(`data/maps/${file}: id '${record?.id}' does not match its file name`);
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(record.releaseAt ?? '')) {
        throw new Error(`data/maps/${file}: missing or malformed releaseAt`);
      }
      return record;
    });
}

/** Maps split into public, held and withdrawn, as the site's gate splits them. */
export function partitionMaps(now = new Date()) {
  const all = readMapRecords();
  const cutoff = today(now);
  const withdrawn = all.filter((map) => map.withdrawn);
  const rest = all.filter((map) => !map.withdrawn);
  if (showUnreleased()) return { released: rest, held: [], withdrawn };
  return {
    released: rest.filter((map) => map.releaseAt <= cutoff),
    held: rest.filter((map) => map.releaseAt > cutoff),
    withdrawn,
  };
}
