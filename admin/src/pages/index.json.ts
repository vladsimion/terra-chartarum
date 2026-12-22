/** The index the browser starts from when it changes a record (KAN-578). */
import { loadBuiltIndex } from '../lib/load';

export const GET = () =>
  new Response(JSON.stringify(loadBuiltIndex()), {
    headers: { 'Content-Type': 'application/json' },
  });
