import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import Icons from 'unplugin-icons/vite';
import { existsSync, readdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { chromium } from 'playwright';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

const SYSTEM_CHROMIUM = '/usr/bin/chromium';

// Playwright's headless shell (`playwright install --only-shell chromium`) lives beside its full
// Chromium, in `chromium_headless_shell-<revision>`; headless runs use it when it is installed.
function hasHeadlessShell() {
  const browsersDir = dirname(dirname(dirname(chromium.executablePath())));
  if (!existsSync(browsersDir)) return false;
  return readdirSync(browsersDir).some((name) => name.startsWith('chromium_headless_shell-'));
}

// True unless the run is limited (`--project`) to projects other than the browser one.
function runsClientProject() {
  const args = process.argv;
  const names = args.flatMap((arg, i) =>
    arg === '--project' ? [args[i + 1]] : arg.startsWith('--project=') ? [arg.slice(10)] : []
  );
  return names.length === 0 || names.includes('client');
}

// Prefer Playwright's own browser (full Chromium or headless shell); fall back to the system
// Chromium when neither is installed.
function chromiumLaunchOptions() {
  // Only the browser tests need a browser; dev, build and the Node tests must work without one.
  if (!process.env.VITEST || !runsClientProject()) return {};
  if (existsSync(chromium.executablePath()) || hasHeadlessShell()) return {};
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
      // Tests read dummy public env values from apps/web/.env.test; keep them out of the dev server's generated files.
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
          include: ['src/**/*.svelte.{test,spec}.{js,ts}']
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
