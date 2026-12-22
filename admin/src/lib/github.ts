/**
 * The few GitHub calls the console makes, from the browser, with the editor's
 * token (D4, D5). There is no server in between.
 *
 * A change is always one commit, however many files it touches (the headline
 * swap of D17 edits two records). The contents endpoint commits one file at a
 * time, so commits go through the Git data endpoints, which need the same
 * "Contents: read and write" permission.
 */
export class GitHubError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** `main` has a commit the change was not planned against. Nothing was written. */
export class MovedError extends Error {}

export interface CheckRun {
  name: string;
  status: string;
  conclusion: string | null;
  html_url: string;
}

const EXPLAIN: Record<number, string> = {
  401: 'GitHub refused the token: it is wrong, revoked or expired. Replace it in Settings.',
  403: 'GitHub refused: the token lacks the permission for this, or its hourly limit is used up.',
  404: 'GitHub found nothing there, or the token may not see it.',
};

/** Without a limit, a stalled request leaves the page at "Loading…" for good. */
const TIMEOUT = 20_000;

export class GitHub {
  constructor(
    private readonly token: string | null,
    private readonly fetcher: typeof fetch = (...args) => fetch(...args),
  ) {}

  private async send(method: string, path: string, body?: unknown, accept?: string) {
    const response = await this.fetcher(`https://api.github.com/${path}`, {
      method,
      // GitHub lets browsers reuse an answer for 60 s; a stale `main` is unsafe.
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT),
      headers: {
        Accept: accept ?? 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}),
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    }).catch((error: unknown) => {
      if (!(error instanceof DOMException && error.name === 'TimeoutError')) throw error;
      throw new Error(
        method === 'GET'
          ? 'GitHub did not answer within 20 seconds. Reload the page to try again.'
          : 'GitHub did not answer within 20 seconds. The change may still have been made: look on GitHub before you repeat it.',
      );
    });
    if (!response.ok) {
      const detail = await response
        .json()
        .then((json: { message?: string }) => json.message ?? '')
        .catch(() => '');
      throw new GitHubError(
        response.status,
        EXPLAIN[response.status] ?? `GitHub answered ${response.status}: ${detail}`,
      );
    }
    return response;
  }

  async json<T>(method: string, path: string, body?: unknown): Promise<T> {
    return (await this.send(method, path, body)).json() as Promise<T>;
  }

  repository(repo: string) {
    return this.json<{ private: boolean; permissions?: { push?: boolean } }>(
      'GET',
      `repos/${repo}`,
    );
  }

  async head(repo: string): Promise<string> {
    const ref = await this.json<{ object: { sha: string } }>(
      'GET',
      `repos/${repo}/git/ref/heads/main`,
    );
    return ref.object.sha;
  }

  compare(repo: string, base: string, head: string) {
    return this.json<{
      status: string;
      files?: { filename: string; status: string; previous_filename?: string }[];
    }>('GET', `repos/${repo}/compare/${base}...${head}`);
  }

  /** A file's exact text. Throws rather than replace a byte it cannot decode. */
  async file(repo: string, path: string, ref: string): Promise<string> {
    const response = await this.send(
      'GET',
      `repos/${repo}/contents/${path.split('/').map(encodeURIComponent).join('/')}?ref=${ref}`,
      undefined,
      'application/vnd.github.raw+json',
    );
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(
      await response.arrayBuffer(),
    );
  }

  /** Whether a file is there. The repository is public, so 404 means that it is not. */
  async exists(repo: string, path: string, ref: string): Promise<boolean> {
    try {
      await this.file(repo, path, ref);
      return true;
    } catch (error) {
      if (error instanceof GitHubError && error.status === 404) return false;
      throw error;
    }
  }

  /** One commit on top of `parent`. Moves `main` last, and only forwards. */
  async commit(
    repo: string,
    parent: string,
    files: { path: string; content: string }[],
    message: string,
  ): Promise<string> {
    const base = await this.json<{ tree: { sha: string } }>(
      'GET',
      `repos/${repo}/git/commits/${parent}`,
    );
    const tree = await this.json<{ sha: string }>('POST', `repos/${repo}/git/trees`, {
      base_tree: base.tree.sha,
      tree: files.map(({ path, content }) => ({ path, mode: '100644', type: 'blob', content })),
    });
    const commit = await this.json<{ sha: string }>('POST', `repos/${repo}/git/commits`, {
      message,
      tree: tree.sha,
      parents: [parent],
    });
    try {
      await this.json('PATCH', `repos/${repo}/git/refs/heads/main`, {
        sha: commit.sha,
        force: false,
      });
    } catch (error) {
      if (
        error instanceof GitHubError &&
        error.status === 422 &&
        (await this.head(repo)) !== parent
      ) {
        throw new MovedError('main moved on while you were reviewing; nothing was committed.');
      }
      throw error;
    }
    return commit.sha;
  }

  /**
   * The check runs on a commit. A fine-grained token may not be allowed to
   * read checks, but this repository is public, so ask again without it.
   */
  async checks(repo: string, ref: string): Promise<CheckRun[]> {
    const path = `repos/${repo}/commits/${ref}/check-runs?per_page=100`;
    try {
      return (await this.json<{ check_runs: CheckRun[] }>('GET', path)).check_runs;
    } catch (error) {
      if (!this.token || !(error instanceof GitHubError) || ![403, 404].includes(error.status)) {
        throw error;
      }
      return new GitHub(null, this.fetcher).checks(repo, ref);
    }
  }
}
