import { describe, expect, it } from 'vitest';
import { summariseChecks } from './checks';
import { GitHub, GitHubError, MovedError } from './github';
import {
  decide,
  draftProblems,
  fileProposal,
  issueFrom,
  issueFromIdea,
  openProposals,
  readIdea,
  readIssue,
} from './proposals';
import { readRole } from './role';
import { loadSnapshot, type BuiltIndex } from './snapshot';
import { readManifest, readRecord } from './records';
import { expiry, forgetToken, isFineGrained, readToken, saveToken } from './token';

interface Call {
  method: string;
  path: string;
  body: Record<string, unknown> | undefined;
  auth: string | null;
}
type Answer = (call: Call) => unknown;

/** A GitHub that answers by `METHOD path`; an Error answer becomes a refusal. */
function fake(routes: Record<string, unknown | Answer>, token: string | null = 't') {
  const calls: Call[] = [];
  const github = new GitHub(token, async (url, init) => {
    expect(init?.cache).toBe('no-store');
    const call: Call = {
      method: init?.method ?? 'GET',
      path: String(url).replace('https://api.github.com/', ''),
      body: init?.body ? JSON.parse(String(init.body)) : undefined,
      auth: new Headers(init?.headers).get('Authorization'),
    };
    calls.push(call);
    const route = routes[`${call.method} ${call.path}`];
    if (route === undefined) throw new Error(`unexpected ${call.method} ${call.path}`);
    const answer = typeof route === 'function' ? (route as Answer)(call) : route;
    if (answer instanceof GitHubError) {
      return new Response(JSON.stringify({ message: answer.message }), { status: answer.status });
    }
    return new Response(typeof answer === 'string' ? answer : JSON.stringify(answer));
  });
  return { github, calls };
}

describe('a request that stalls', () => {
  const stalled = new GitHub('t', async (_, init) => {
    expect(init?.signal).toBeInstanceOf(AbortSignal);
    throw new DOMException('signal timed out', 'TimeoutError');
  });

  it('ends with advice, and warns that a write may have been made', async () => {
    await expect(stalled.json('GET', 'x')).rejects.toThrow('Reload the page');
    await expect(stalled.json('PATCH', 'x', {})).rejects.toThrow('may still have been made');
  });
});

describe('commit (D4)', () => {
  const files = [
    { path: 'data/maps/a.yaml', content: 'a' },
    { path: 'data/maps/b.yaml', content: 'b' },
  ];
  const routes = {
    'GET repos/o/r/git/commits/parent': { tree: { sha: 'base' } },
    'POST repos/o/r/git/trees': { sha: 'tree' },
    'POST repos/o/r/git/commits': { sha: 'new' },
  };

  it('makes one commit of several files on the reviewed parent', async () => {
    const { github, calls } = fake({ ...routes, 'PATCH repos/o/r/git/refs/heads/main': {} });
    expect(await github.commit('o/r', 'parent', files, 'Hold essay a')).toBe('new');
    expect(calls[1].body).toMatchObject({
      base_tree: 'base',
      tree: [{ content: 'a' }, { content: 'b' }],
    });
    expect(calls[2].body).toEqual({ message: 'Hold essay a', tree: 'tree', parents: ['parent'] });
    expect(calls[3].body).toEqual({ sha: 'new', force: false });
  });

  it('reports that main moved rather than overwrite it', async () => {
    const { github } = fake({
      ...routes,
      'PATCH repos/o/r/git/refs/heads/main': new GitHubError(422, 'not a fast forward'),
      'GET repos/o/r/git/ref/heads/main': { object: { sha: 'someone-else' } },
    });
    await expect(github.commit('o/r', 'parent', files, 'm')).rejects.toBeInstanceOf(MovedError);
  });

  it('explains an expired token', async () => {
    const { github } = fake({ 'GET repos/o/r/git/ref/heads/main': new GitHubError(401, 'Bad') });
    await expect(github.head('o/r')).rejects.toThrow(/expired/);
  });
});

describe('checks (D18)', () => {
  const run = (conclusion: string | null, status = 'completed') => ({
    name: 'n',
    status,
    conclusion,
    html_url: '',
  });

  it('asks again without the token when it may not read checks', async () => {
    const { github, calls } = fake({
      'GET repos/o/r/commits/s/check-runs?per_page=100': ({ auth }: Call) =>
        auth ? new GitHubError(403, 'no') : { check_runs: [run('success')] },
    });
    expect(await github.checks('o/r', 's')).toHaveLength(1);
    expect(calls.map(({ auth }) => auth)).toEqual(['Bearer t', null]);
  });

  it.each([
    [[], 'waiting'],
    [[run('success'), run(null, 'in_progress')], 'running'],
    [[run('failure'), run(null, 'in_progress')], 'failed'],
    [[run('success'), run('skipped')], 'passed'],
    [[run('cancelled'), run('failure')], 'superseded'],
  ])('summarises %#', (runs, result) => {
    expect(summariseChecks(runs).result).toBe(result);
  });
});

describe('loadSnapshot', () => {
  const source = (date: string) => `id: m\nreleaseAt: '${date}'\ntitle: M\nyear: 1\nessaySlug: a\n`;
  const record = (id: string) => readRecord(`data/maps/${id}.yaml`, source('2026-01-01'));
  const built: BuiltIndex = {
    commit: 'old',
    records: [record('m'), record('gone'), record('before')],
    rooms: [],
    bibliography: [],
    linkedFrom: {},
    manifests: [],
    programmes: [],
    stages: [],
    programmeStates: [],
  };
  const compare = (status: string, files: unknown[]) => ({
    'GET repos/o/r/git/ref/heads/main': { object: { sha: 'new' } },
    'GET repos/o/r/compare/old...new': { status, files },
  });

  it('uses the built records when main has not moved', async () => {
    const { github } = fake({ 'GET repos/o/r/git/ref/heads/main': { object: { sha: 'old' } } });
    expect((await loadSnapshot(github, 'o/r', built)).records).toBe(built.records);
  });

  it('re-reads what changed, was renamed or was removed since the build', async () => {
    const { github } = fake({
      ...compare('ahead', [
        { filename: 'data/maps/m.yaml', status: 'modified' },
        { filename: 'data/maps/gone.yaml', status: 'removed' },
        {
          filename: 'data/maps/after.yaml',
          status: 'renamed',
          previous_filename: 'data/maps/before.yaml',
        },
        { filename: 'README.md', status: 'modified' },
      ]),
      'GET repos/o/r/contents/data/maps/m.yaml?ref=new': source('2099-01-01'),
      'GET repos/o/r/contents/data/maps/after.yaml?ref=new': source('2026-01-01'),
    });
    const { head, refreshed, records } = await loadSnapshot(github, 'o/r', built);
    expect([head, refreshed]).toEqual(['new', 2]);
    expect(records.map(({ id, releaseAt }) => [id, releaseAt])).toEqual([
      ['m', '2099-01-01'],
      ['after', '2026-01-01'],
    ]);
  });

  it('forgets what a stage requires once the essay or its manifest has changed', async () => {
    const manifest = (id: string) => ({
      ...readManifest(`data/editorial/${id}/manifest.json`, '{"slug":"x","stage":"draft"}'),
      problems: { publish: [] },
    });
    const { github } = fake({
      ...compare('ahead', [
        { filename: 'src/content/essays/a.mdx', status: 'modified' },
        { filename: 'data/editorial/b/manifest.json', status: 'modified' },
        { filename: 'data/programmes/p.yaml', status: 'added' },
      ]),
      'GET repos/o/r/contents/src/content/essays/a.mdx?ref=new':
        "---\ntitle: A\nreleaseAt: '2026-01-01'\n---\n",
      'GET repos/o/r/contents/data/editorial/b/manifest.json?ref=new':
        '{"slug":"b","stage":"build"}',
      'GET repos/o/r/contents/data/programmes/p.yaml?ref=new': 'code: p\ntitle: P\nstate: active\n',
    });
    const { manifests, programmes } = await loadSnapshot(github, 'o/r', {
      ...built,
      manifests: [manifest('a'), manifest('b'), manifest('c')],
    });
    expect(manifests.map(({ id, stage, problems }) => [id, stage, problems])).toEqual([
      ['a', 'draft', null],
      ['b', 'build', null],
      ['c', 'draft', { publish: [] }],
    ]);
    expect(programmes.map(({ id, state }) => [id, state])).toEqual([['p', 'active']]);
  });

  it('refuses when it cannot know every change', async () => {
    const many = Array.from({ length: 300 }, (_, i) => ({ filename: `f${i}`, status: 'added' }));
    await expect(loadSnapshot(fake(compare('ahead', many)).github, 'o/r', built)).rejects.toThrow(
      /rebuild/,
    );
    await expect(loadSnapshot(fake(compare('diverged', [])).github, 'o/r', built)).rejects.toThrow(
      /rebuild/,
    );
  });
});

const P = 'repos/vladsimion/terra-chartarum-proposals';
const issue = (labels: string[], number = 7) => ({
  number,
  title: 't',
  body: 'b',
  html_url: 'u',
  created_at: '2026-12-22T10:00:00Z',
  labels: labels.map((name) => ({ name })),
});

describe('proposals (D34, D35, D37)', () => {
  const draft = {
    kind: 'essay',
    id: 'dacia',
    section: 'The church that is both',
    quote: 'one\ntwo',
    change: 'c',
    reason: 'r',
    source: '',
  } as const;

  it('files one labelled issue, and touches nothing but the proposals repository', async () => {
    const { github, calls } = fake({
      [`POST ${P}/labels`]: new GitHubError(422, 'already_exists'),
      [`POST ${P}/issues`]: issue(['essay:dacia', 'status:open']),
    });
    expect(await fileProposal(github, issueFrom(draft))).toMatchObject({
      status: 'open',
      record: { kind: 'essay', id: 'dacia' },
    });
    expect(calls.every(({ path }) => path.startsWith(P))).toBe(true);
    expect(calls.at(-1)!.body).toMatchObject({
      title: 'essay dacia: The church that is both',
      labels: ['essay:dacia', 'status:open'],
    });
    expect(calls.at(-1)!.body!.body).toContain('> one\n> two');
    expect(calls.at(-1)!.body!.body).not.toContain('### Source');
  });

  it('names what a draft lacks', () => {
    expect(draftProblems(draft)).toEqual([]);
    expect(draftProblems({ ...draft, quote: ' ', reason: '' })).toHaveLength(2);
  });

  it("lists one record's proposals, reading past the first page", async () => {
    const page = (n: number) =>
      `GET ${P}/issues?state=open&per_page=100&page=${n}&labels=essay%3Adacia`;
    const { github } = fake({
      [page(1)]: Array.from({ length: 100 }, (_, i) => issue(['status:reviewed'], i)),
      [page(2)]: [issue([]), { ...issue([]), pull_request: {} }],
    });
    const found = await openProposals(github, 'essay:dacia');
    expect(found).toHaveLength(101);
    expect(found[0].status).toBe('reviewed');
    expect(found[100].status).toBe('open');
  });

  it('accepts only with a KAN ticket: links it, then closes', async () => {
    const proposal = readIssue(issue(['essay:dacia', 'status:reviewed']));
    const { github, calls } = fake({
      [`POST ${P}/issues/7/comments`]: {},
      [`POST ${P}/labels`]: {},
      [`GET ${P}/issues/7`]: issue(['essay:dacia', 'status:reviewed', 'mine']),
      [`PATCH ${P}/issues/7`]: {},
    });
    await expect(decide(github, proposal, { status: 'accepted', ticket: '' })).rejects.toThrow(
      /KAN/,
    );
    expect(calls).toHaveLength(0);
    await decide(github, proposal, { status: 'accepted', ticket: 'KAN-600' });
    expect(calls[0].body!.body).toContain('/browse/KAN-600');
    expect(calls.at(-1)!.body).toEqual({
      labels: ['essay:dacia', 'mine', 'status:accepted'],
      state: 'closed',
      state_reason: 'completed',
    });
  });
});

describe('proposals beyond essays and maps (D40, D50)', () => {
  it('label the room, the navigation or the page', () => {
    const draft = { section: 'Intro text', quote: 'q', change: 'c', reason: 'r', source: '' };
    expect(issueFrom({ kind: 'room', id: 'earth', ...draft }).labels[0]).toBe('room:earth');
    expect(readIssue(issue(['page:about'])).record).toEqual({ kind: 'page', id: 'about' });
    expect(readIssue(issue(['nonsense:x'])).record).toBeNull();
  });

  const idea = {
    title: 'The Sea Road',
    question: 'Who drew the road that leaves no trace?',
    room: 'road',
    programme: 'crusades',
    reason: 'The Atlas has the harbours.',
  };

  it('carry a new essay through the issue and back', () => {
    const { body, labels } = issueFromIdea(idea);
    expect(labels).toEqual(['new-essay:concept', 'status:open']);
    expect(readIdea(body)).toEqual(idea);
    expect(readIdea(body.replaceAll('\n', '\r\n'))).toEqual(idea);
    expect(readIdea(issueFromIdea({ ...idea, programme: '' }).body).programme).toBe('');
    expect(readIdea('rewritten by hand').title).toBe('');
  });

  it('close an accepted new essay with a link to its manifest, with no ticket', async () => {
    const { github, calls } = fake({
      [`POST ${P}/issues/7/comments`]: {},
      [`POST ${P}/labels`]: {},
      [`GET ${P}/issues/7`]: issue(['new-essay:concept', 'status:open']),
      [`PATCH ${P}/issues/7`]: {},
    });
    await decide(github, readIssue(issue(['new-essay:concept'])), {
      status: 'accepted',
      manifest: { slug: 'the-sea-road', url: 'https://example.org/m' },
    });
    expect(calls[0].body!.body).toContain('[the-sea-road](https://example.org/m)');
    expect(calls.at(-1)!.body).toMatchObject({ state: 'closed' });
  });
});

describe('readRole (D47)', () => {
  it.each([
    [{ push: true }, 'editor'],
    [{ push: false }, 'contributor'],
    [undefined, 'contributor'],
  ])('%o is the %s', async (permissions, role) => {
    const { github } = fake({ 'GET repos/o/r': { private: false, permissions } });
    expect(await readRole(github, 'o/r')).toBe(role);
  });
});

describe('the token (D5)', () => {
  it('is stored, read back and forgotten; a damaged entry is no token', () => {
    const kept = new Map<string, string>();
    const store = {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => void kept.set(key, value),
      removeItem: (key: string) => void kept.delete(key),
    };
    saveToken({ token: 'github_pat_x', expires: '2027-03-22' }, store);
    expect(readToken(store)?.token).toBe('github_pat_x');
    for (const key of kept.keys()) kept.set(key, '{');
    expect(readToken(store)).toBeNull();
    forgetToken(store);
    expect(kept.size).toBe(0);
  });

  it('accepts fine-grained tokens only', () => {
    expect(isFineGrained('github_pat_11AB_cd')).toBe(true);
    expect(isFineGrained('ghp_classic')).toBe(false);
  });

  it('warns from two weeks before it expires', () => {
    expect(expiry('2027-03-22', '2026-12-22')).toEqual({
      text: 'The token expires in 90 days (2027-03-22).',
      warn: false,
    });
    expect(expiry('2027-01-05', '2026-12-22').warn).toBe(true);
    expect(expiry('2026-12-21', '2026-12-22').text).toContain('expired');
  });
});
