/**
 * The records as they are on `main` now (KAN-578). The console's index is as
 * old as its last build, and a safety check against old records is no check,
 * so before planning a change the browser asks what changed since that build
 * and re-reads those records.
 */
import type { GitHub } from './github';
import { readRecord, recordKind, type EditableRecord } from './records';

/** `/index.json`, written by the console's build. */
export interface BuiltIndex {
  /** The commit the console was built from. */
  commit: string;
  records: EditableRecord[];
  rooms: { slug: string; title: string }[];
  bibliography: { id: string; citation: string }[];
  /** Site pages, other than essays, that link to an essay by slug. */
  linkedFrom: Record<string, string[]>;
}

export interface Snapshot {
  /** The commit on `main` the records were read at; a change goes on top of it. */
  head: string;
  /** Records re-read because they changed after the console was built. */
  refreshed: number;
  records: EditableRecord[];
}

/** GitHub lists at most this many files in a comparison, without saying so. */
const COMPARE_LIMIT = 300;
const REBUILD = 'Wait for the console to rebuild, then reload this page.';

export async function loadSnapshot(
  github: GitHub,
  repo: string,
  built: BuiltIndex,
): Promise<Snapshot> {
  const head = await github.head(repo);
  if (head === built.commit) return { head, refreshed: 0, records: built.records };
  const { status, files = [] } = await github.compare(repo, built.commit, head);
  if (status !== 'ahead') throw new Error(`This console was not built from main. ${REBUILD}`);
  if (files.length >= COMPARE_LIMIT) {
    throw new Error(`Too much has changed since this console was built. ${REBUILD}`);
  }
  const byPath = new Map(built.records.map((record) => [record.path, record]));
  const changed: string[] = [];
  for (const file of files) {
    if (file.previous_filename) byPath.delete(file.previous_filename);
    if (file.status === 'removed') byPath.delete(file.filename);
    else if (recordKind(file.filename)) changed.push(file.filename);
  }
  const fresh = await Promise.all(
    changed.map(async (path) => readRecord(path, await github.file(repo, path, head))),
  );
  for (const record of fresh) byPath.set(record.path, record);
  return { head, refreshed: fresh.length, records: [...byPath.values()] };
}
