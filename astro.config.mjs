import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import mdx from '@astrojs/mdx';
import { rehypeProseImages } from './src/lib/rehype-prose-images';
import { rehypeDropcap } from './src/lib/rehype-dropcap';
import { rehypeRag } from './src/lib/rehype-rag';
import { rehypeStandfirst } from './src/lib/rehype-standfirst';

export default defineConfig({
  site: 'https://benjaminschneider.ch',
  integrations: [mdx()],
  build: {
    format: 'file',
    /* GitHub Pages serves everything with a ten-minute max-age, so a shared
       stylesheet is barely cached across visits anyway; inlined, it stops
       being a render-blocking request of its own. */
    inlineStylesheets: 'always',
  },
  markdown: {
    /* rehypeDropcap runs second: the opening paragraph it looks for is the
       first one rehypeProseImages has not already turned into a figure.
       rehypeRag runs after both, so captions are already figcaptions when it
       sets them. rehypeStandfirst lifts the standfirst into the header last,
       so it leaves with its no-break spaces */
    processor: unified({ rehypePlugins: [rehypeProseImages, rehypeDropcap, rehypeRag, rehypeStandfirst] }),
  },
  redirects: {
    '/bookshelf': { status: 301, destination: '/library' },
    /* the tag vocabulary was renamed; these three shipped under the old names */
    '/writing/tag/engineering': { status: 301, destination: '/writing/tag/software' },
    '/writing/tag/teaching': { status: 301, destination: '/writing/tag/learning' },
    '/writing/tag/information-design': { status: 301, destination: '/writing/tag/design' },
    '/writing/tag/tools': { status: 301, destination: '/writing' },
  },
});
