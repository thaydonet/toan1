import js from '@eslint/js';
import eslintPluginAstro from 'eslint-plugin-astro';
import tseslint from 'typescript-eslint';

export default [
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.astro/**',
      '**/.wrangler/**',
      '**/coverage/**',
      'apps/web/public/lib/**',
      'apps/web/src/components/hoc-toan/thcs/interactive/**',
      'apps/web/src/components/hoc-toan/thcs/ui/**',
      'apps/web/src/components/hoc-toan/thpt/QuizRenderer.tsx',
      'apps/web/src/components/hoc-toan/thpt/TracNghiem.tsx',
      'apps/web/src/components/hoc-toan/thpt/TracNghiemDong.tsx',
      'apps/web/src/components/hoc-toan/thpt/CauHoiDungSai.tsx',
      'apps/web/src/components/hoc-toan/thpt/DienDapAn.tsx',
      'apps/web/src/components/hoc-toan/thpt/AngleConverter.tsx',
      'apps/web/src/components/hoc-toan/thpt/TrigCircle.tsx',
      'apps/web/src/components/hoc-toan/thpt/KatexSpan.tsx',
      'apps/web/src/pages/hoc-toan/lop-6/**',
      'apps/web/src/pages/hoc-toan/lop-7/**',
      'apps/web/src/pages/hoc-toan/lop-8/**',
      'apps/web/src/pages/hoc-toan/lop-9/**',
      'apps/web/src/pages/hoc-toan/lop-10/**',
      'apps/web/src/pages/hoc-toan/lop-11/**',
      'apps/web/src/pages/hoc-toan/lop-12/**',
      'apps/web/src/pages/hoc-toan/cong-cu-thcs/**',
      'apps/web/src/lib/hoc-toan/thcs/curriculum.ts',
      'apps/web/src/lib/hoc-toan/thcs/quiz-index.ts',
      'apps/web/src/lib/hoc-toan/thpt/**',
      'docs/BOOKTOAN_REDIRECT_WORKER.js',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...eslintPluginAstro.configs.recommended,
  {
    files: ['apps/web/src/**/*.js'],
    languageOptions: {
      globals: {
        window: 'readonly',
        document: 'readonly',
        navigator: 'readonly',
        console: 'readonly',
        setTimeout: 'readonly',
        clearTimeout: 'readonly',
        localStorage: 'readonly',
        sessionStorage: 'readonly',
        fetch: 'readonly',
        URL: 'readonly',
        URLSearchParams: 'readonly',
        HTMLElement: 'readonly',
        Event: 'readonly',
        CustomEvent: 'readonly',
        requestAnimationFrame: 'readonly',
        cancelAnimationFrame: 'readonly',
      },
    },
  },
  {
    files: ['apps/web/public/cong-cu/json-pdf/js/**/*.js'],
    languageOptions: {
      globals: {
        window: 'readonly',
        document: 'readonly',
        console: 'readonly',
        setTimeout: 'readonly',
        clearTimeout: 'readonly',
        localStorage: 'readonly',
        URL: 'readonly',
        Blob: 'readonly',
        FileReader: 'readonly',
        getComputedStyle: 'readonly',
        requestAnimationFrame: 'readonly',
        cancelAnimationFrame: 'readonly',
      },
    },
  },
  {
    files: ['*.mjs', 'scripts/**/*.mjs', 'apps/web/src/lib/hoc-toan/thcs/katex-silence.mjs'],
    languageOptions: {
      globals: {
        console: 'readonly',
        process: 'readonly',
      },
    },
  },
  {
    files: ['apps/web/src/scripts/supercalc/**/*.js'],
    languageOptions: {
      globals: {
        math: 'readonly',
        nerdamer: 'readonly',
      },
    },
  },
  {
    files: ['apps/web/public/sw.js'],
    languageOptions: {
      globals: {
        self: 'readonly',
        caches: 'readonly',
        fetch: 'readonly',
        URL: 'readonly',
      },
    },
  },
  {
    rules: {
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
        },
      ],
    },
  },
];
