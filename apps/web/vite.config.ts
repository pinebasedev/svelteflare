import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import Icons from 'unplugin-icons/vite';
import { existsSync } from 'node:fs';
import { chromium } from 'playwright';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

const SYSTEM_CHROMIUM = '/usr/bin/chromium';

// Prefer Playwright's own Chromium; fall back to the system Chromium when Playwright's is not installed.
function chromiumLaunchOptions() {
  // Only Vitest needs a browser; dev and build must work without one.
  if (!process.env.VITEST) return {};
  if (existsSync(chromium.executablePath())) return {};
  if (existsSync(SYSTEM_CHROMIUM)) return { executablePath: SYSTEM_CHROMIUM };
  throw new Error(
    'No Chromium found for component tests. Install it with: pnpm --filter @repo/web exec playwright install --with-deps chromium'
  );
}

export default defineConfig({
  server: {
    port: 9002,
    host: true
  },
  preview: {
    port: 9002,
    host: true
  },
  plugins: [
    sveltekit({
      // Tests write their own (empty) public env values; keep them out of the dev server's generated files.
      outDir: process.env.VITEST ? '.svelte-kit/test' : '.svelte-kit',
      preprocess: vitePreprocess(),
      adapter: adapter({
        pages: 'dist',
        assets: 'dist',
        fallback: 'index.html',
        precompress: false,
        strict: true
      }),
      paths: { relative: false }
    }),
    tailwindcss(),
    Icons({
      compiler: 'svelte'
    })
  ],
  test: {
    clearMocks: true,
    expect: { requireAssertions: true },
    projects: [
      {
        extends: './vite.config.ts',
        test: {
          name: 'client',
          browser: {
            enabled: true,
            provider: playwright({ launchOptions: chromiumLaunchOptions() }),
            instances: [{ browser: 'chromium', headless: true }]
          },
          include: ['src/**/*.svelte.{test,spec}.{js,ts}'],
          exclude: ['src/lib/server/**']
        }
      },
      {
        extends: './vite.config.ts',
        test: {
          name: 'server',
          environment: 'node',
          include: ['src/**/*.{test,spec}.{js,ts}'],
          exclude: ['src/**/*.svelte.{test,spec}.{js,ts}']
        }
      }
    ]
  }
});
