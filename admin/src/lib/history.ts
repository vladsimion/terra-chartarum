/**
 * Record history from git (D31, KAN-577 task 2.6).
 *
 * Read once per console build with one `git log` over the record folders, then
 * looked up per record. A record's history is every commit that touched one of
 * its files: an essay's MDX and its manifest, a map's YAML, a programme's YAML.
 */

export interface Commit {
  hash: string;
  date: string;
  author: string;
  subject: string;
}

/** Record separator, then hash, date, author and subject split by unit separators. */
export const LOG_FORMAT = '%x1e%H%x1f%ad%x1f%an%x1f%s';

/** Paths -> the commits that touched them, newest first as git prints them. */
export function parseGitLog(log: string): Map<string, Commit[]> {
  const byPath = new Map<string, Commit[]>();
  for (const block of log.split('\x1e').slice(1)) {
    const [header, ...paths] = block.split('\n');
    const [hash, date, author, subject] = header.split('\x1f');
    const commit = { hash, date, author, subject };
    for (const path of paths.map((line) => line.trim()).filter(Boolean)) {
      byPath.set(path, [...(byPath.get(path) ?? []), commit]);
    }
  }
  return byPath;
}

/** One list over several files, each commit once, newest first. */
export function historyFor(byPath: Map<string, Commit[]>, paths: (string | null)[]): Commit[] {
  const seen = new Map<string, Commit>();
  for (const path of paths) {
    if (!path) continue;
    for (const commit of byPath.get(path) ?? []) seen.set(commit.hash, commit);
  }
  return [...seen.values()].sort(
    (a, b) => b.date.localeCompare(a.date) || a.hash.localeCompare(b.hash),
  );
}
