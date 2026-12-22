/**
 * The build's validators, one line each (D44, task 5.4). `npm run build` runs
 * them as one command, so CI also runs each as a step named
 * `Validator: <name>`; the integrity page reads those steps.
 */
import type { GitHub } from './github';

export const STEP_PREFIX = 'Validator: ';

export interface ValidatorResult {
  name: string;
  result: string;
  /** The step in the job's log. */
  url: string;
}

export interface ValidatorRun {
  commit: string;
  date: string;
  url: string;
  validators: ValidatorResult[];
}

interface Job {
  html_url: string;
  steps?: { name: string; number: number; status: string; conclusion: string | null }[];
}

export function readSteps(jobs: Job[]): ValidatorResult[] {
  return jobs.flatMap((job) =>
    (job.steps ?? [])
      .filter(({ name }) => name.startsWith(STEP_PREFIX))
      .map((step) => ({
        name: step.name.slice(STEP_PREFIX.length),
        result: step.status === 'completed' ? (step.conclusion ?? 'unknown') : 'running',
        url: `${job.html_url}#step:${step.number}:1`,
      })),
  );
}

/** The latest CI run of `main`; null when there is none. */
export async function lastValidators(github: GitHub, repo: string): Promise<ValidatorRun | null> {
  const { workflow_runs: runs } = await github.json<{
    workflow_runs: { id: number; head_sha: string; created_at: string; html_url: string }[];
  }>('GET', `repos/${repo}/actions/workflows/ci.yml/runs?branch=main&event=push&per_page=1`);
  const run = runs[0];
  if (!run) return null;
  const { jobs } = await github.json<{ jobs: Job[] }>(
    'GET',
    `repos/${repo}/actions/runs/${run.id}/jobs?per_page=100`,
  );
  return {
    commit: run.head_sha,
    date: run.created_at.slice(0, 10),
    url: run.html_url,
    validators: readSteps(jobs),
  };
}
