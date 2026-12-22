/** The graph's downloads: nodes and edges, as CSV and as JSON (task 5.5). */
import type { APIContext } from 'astro';
import { toCsv } from '../../lib/graph';
import { consoleData } from '../../lib/load';

export const getStaticPaths = () =>
  ['nodes.csv', 'edges.csv', 'nodes.json', 'edges.json'].map((file) => ({ params: { file } }));

export async function GET({ params }: APIContext) {
  const { nodes, edges } = (await consoleData()).graph;
  const [part, format] = params.file!.split('.');
  if (format === 'json') {
    return new Response(`${JSON.stringify(part === 'nodes' ? nodes : edges, null, 2)}\n`);
  }
  return new Response(
    part === 'nodes'
      ? toCsv(['id', 'kind', 'title', 'state', 'href'], nodes)
      : toCsv(['from', 'to', 'kind'], edges),
  );
}
