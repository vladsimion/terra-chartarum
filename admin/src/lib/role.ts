/**
 * Who is using the console (D47, task 6.1): GitHub reports what the token's
 * account may do here. Hiding the controls is a convenience; the ruleset on
 * `main` is the lock.
 */
import type { GitHub } from './github';

export type Role = 'editor' | 'contributor';

export async function readRole(github: GitHub, repo: string): Promise<Role> {
  const { permissions } = await github.repository(repo);
  return permissions?.push === true ? 'editor' : 'contributor';
}
