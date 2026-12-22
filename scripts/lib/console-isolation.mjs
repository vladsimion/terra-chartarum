/**
 * The editorial console never reaches the public site (design D3, KAN-577).
 *
 * Every console page carries `<meta name="generator" content="terra-chartarum-console">`.
 * After `astro build`, the public `dist/` must hold no page with that marker
 * and nothing under the console's own build folder. Pure over file lists, so
 * the tests can run it on fixtures.
 */
export const CONSOLE_MARKER = 'terra-chartarum-console';

/**
 * @param {{path: string, content: string}[]} files paths relative to dist/
 * @returns {string[]}
 */
export function consoleLeaks(files) {
  return files
    .filter(({ path, content }) => path.startsWith('admin/') || content.includes(CONSOLE_MARKER))
    .map(({ path }) => `dist/${path} comes from the editorial console; it must not be public`);
}
