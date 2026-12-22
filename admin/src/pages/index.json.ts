/** The index the browser starts from when it changes a record (KAN-578). */
import { loadBuiltIndex } from '../lib/load';

export const GET = async () =>
  new Response(JSON.stringify(await loadBuiltIndex()), {
    headers: { 'Content-Type': 'application/json' },
  });
