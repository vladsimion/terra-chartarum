/** What a commit's check runs add up to (D18, task 3.6). */
import type { CheckRun } from './github';

export interface CheckSummary {
  result: 'waiting' | 'running' | 'failed' | 'superseded' | 'passed';
  text: string;
  failed: CheckRun[];
  /** Some checks have not finished. */
  pending: boolean;
}

const FAILED = new Set(['failure', 'timed_out', 'action_required', 'startup_failure']);

export function summariseChecks(runs: CheckRun[]): CheckSummary {
  const failed = runs.filter((run) => FAILED.has(run.conclusion ?? ''));
  const pending = runs.filter((run) => run.status !== 'completed');
  // CI cancels the run of an earlier commit when another reaches main.
  const cancelled = runs.filter((run) => run.conclusion === 'cancelled');
  const base = { failed, pending: pending.length > 0 };
  const of = `of ${runs.length} checks`;
  if (runs.length === 0) return { result: 'waiting', text: 'No checks have started yet', ...base };
  if (cancelled.length) {
    return {
      result: 'superseded',
      text: `Stopped: ${cancelled.length} ${of} cancelled, usually because a later change replaced this one`,
      ...base,
    };
  }
  if (failed.length) return { result: 'failed', text: `Failed: ${failed.length} ${of}`, ...base };
  if (pending.length) {
    return { result: 'running', text: `Running: ${pending.length} ${of} still going`, ...base };
  }
  return { result: 'passed', text: `Passed: all ${runs.length} checks`, ...base };
}
