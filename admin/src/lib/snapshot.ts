/**
 * The records as they are on `main` now (KAN-578). The console's index is as
 * old as its last build, and a safety check against old records is no check,
 * so before planning a change the browser asks what changed since that build
 * and re-reads those records.
 */
import type { GitHub } from './github';
import {
  fileKind,
  manifestPath,
  readManifest,
  readProgramme,
  readRecord,
  type AnyRecord,
  type EditableRecord,
  type ManifestRecord,
  type ProgrammeRecord,
} from './records';

/** `/index.json`, written by the console's build. */
export interface BuiltIndex {
  /** The commit the console was built from. */
  commit: string;
  records: EditableRecord[];
  manifests: ManifestRecord[];
  programmes: ProgrammeRecord[];
  stages: string[];
  programmeStates: string[];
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
  manifests: ManifestRecord[];
  programmes: ProgrammeRecord[];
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
  if (head === built.commit) {
    const { records, manifests, programmes } = built;
    return { head, refreshed: 0, records, manifests, programmes };
  }
  const { status, files = [] } = await github.compare(repo, built.commit, head);
  if (status !== 'ahead') throw new Error(`This console was not built from main. ${REBUILD}`);
  if (files.length >= COMPARE_LIMIT) {
    throw new Error(`Too much has changed since this console was built. ${REBUILD}`);
  }
  const all: AnyRecord[] = [...built.records, ...built.manifests, ...built.programmes];
  const byPath = new Map(all.map((record) => [record.path, record]));
  const changed: string[] = [];
  for (const file of files) {
    if (file.previous_filename) byPath.delete(file.previous_filename);
    if (file.status === 'removed') byPath.delete(file.filename);
    else if (fileKind(file.filename)) changed.push(file.filename);
  }
  const fresh = await Promise.all(
    changed.map(async (path): Promise<AnyRecord> => {
      const source = await github.file(repo, path, head);
      const kind = fileKind(path);
      if (kind === 'manifest') return readManifest(path, source);
      return kind === 'programme' ? readProgramme(path, source) : readRecord(path, source);
    }),
  );
  for (const record of fresh) byPath.set(record.path, record);
  // What a stage requires was worked out from files that are now different.
  for (const record of fresh) {
    const manifest = record.kind === 'essay' && byPath.get(manifestPath(record.id));
    if (manifest && manifest.kind === 'manifest') {
      byPath.set(manifest.path, { ...manifest, problems: null });
    }
  }
  const now = [...byPath.values()];
  return {
    head,
    refreshed: fresh.length,
    records: now.filter((record) => record.kind === 'essay' || record.kind === 'map'),
    manifests: now.filter((record) => record.kind === 'manifest'),
    programmes: now.filter((record) => record.kind === 'programme'),
  };
}
