/** Addresses the console links out to. */

export const REPOSITORY = 'vladsimion/terra-chartarum';
export const PUBLIC_SITE = 'https://terra-chartarum.org';

/** The whole site with held essays shown, behind Cloudflare Access (D42). */
export const PRIVATE_PREVIEW = 'https://preview.terra-chartarum.org';
export const JIRA = 'https://vladsimion.atlassian.net/browse/';

/** A file on `main`, on GitHub. */
export const fileUrl = (path: string) => `https://github.com/${REPOSITORY}/blob/main/${path}`;

/** A commit on GitHub. */
export const commitUrl = (hash: string) => `https://github.com/${REPOSITORY}/commit/${hash}`;

/** Human labels for the release states, as the badges print them. */
export const STATE_LABELS: Record<string, string> = {
  live: 'Live',
  scheduled: 'Scheduled',
  held: 'Held',
  withdrawn: 'Withdrawn',
  unwritten: 'Planned',
};
