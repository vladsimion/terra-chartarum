// The editorial console (KAN-575, design D3): a private, static build of its
// own, deployed as a separate Cloudflare Pages project behind Cloudflare
// Access. Built with `npm run console:build` into admin/dist; it never shares
// an output directory with the public site, whose source root is src/.
import { defineConfig } from 'astro/config';

export default defineConfig({
  output: 'static',
  outDir: './dist',
  // No `site`: the console has no canonical public address and no sitemap.
  build: { format: 'directory', inlineStylesheets: 'never' },
  vite: {
    // No inline scripts, so public/_headers can forbid them: the page holds a token.
    build: { assetsInlineLimit: 0 },
    // The pages read the site's loaders and records from the repository root.
    server: { fs: { allow: ['..'] } },
  },
});
