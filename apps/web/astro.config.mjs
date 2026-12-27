import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';
import tailwindcss from '@tailwindcss/vite';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { withSuppressedKatexMetricWarnings } from './src/lib/hoc-toan/thcs/katex-silence.mjs';

/**
 * @param {Readonly<import('rehype-katex').Options>} options
 * @returns {ReturnType<typeof rehypeKatex>}
 */
function rehypeKatexWithoutMetricWarnings(options) {
  const transform = rehypeKatex(options);
  return (tree, file) => withSuppressedKatexMetricWarnings(() => transform(tree, file));
}

export default defineConfig({
  site: 'https://toan1.com',
  output: 'static',
  markdown: {
    remarkPlugins: [
      [
        remarkMath,
        {
          singleDollarTextMath: true,
          inlineMathDouble: false,
        },
      ],
    ],
    rehypePlugins: [
      [
        rehypeKatexWithoutMetricWarnings,
        {
          strict: false,
          throwOnError: false,
          errorColor: 'transparent',
          output: 'html',
          trust: false,
          globalGroup: true,
        },
      ],
    ],
  },
  integrations: [react(), mdx()],
  vite: {
    plugins: [tailwindcss()],
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client'],
    },
  },
});
