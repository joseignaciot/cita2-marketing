import { defineConfig } from 'astro/config';
import tailwind from '@astrojs/tailwind';
import sitemap from '@astrojs/sitemap';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';

// lastmod = date of the last commit that touched the page's own sources (not the shared layout).
const SECTORS = 'src/content/sectors';
function lastModified(url) {
  const route = new URL(url).pathname.replace(/^\/|\/$/g, '');
  const slug = route.split('/').pop();
  const files = [
    `src/pages/${route || 'index'}.astro`,
    `src/pages/${route}/index.astro`,
    route ? `${SECTORS}/${route}.json` : 'src/content/home.json',
    route.startsWith('blog/') && `src/content/posts/${slug}.md`,
    route.startsWith('legal/') && `src/content/legal/${slug}.md`,
    route === 'precios' && 'src/content/pricing.json',
  ].filter((file) => file && existsSync(file));
  if (!files.length) return undefined;
  try {
    const date = execFileSync('git', ['log', '-1', '--format=%cI', '--', ...files], { encoding: 'utf8' }).trim();
    return date ? new Date(date).toISOString() : undefined;
  } catch {
    return undefined;
  }
}

export default defineConfig({
  site: 'https://agendadereservas.com',
  base: '/',
  output: 'static',
  integrations: [
    tailwind({
      applyBaseStyles: false,
    }),
    sitemap({
      serialize: (item) => ({ ...item, lastmod: lastModified(item.url) }),
    }),
  ],
  build: {
    format: 'directory',
    inlineStylesheets: 'always',
  },
  vite: {
    build: {
      cssCodeSplit: true,
    },
  },
});
