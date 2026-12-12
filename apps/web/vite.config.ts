import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import Icons from 'unplugin-icons/vite';
import { svelteTesting } from '@testing-library/svelte/vite';
import { defineConfig } from 'vitest/config';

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
    svelteTesting(),
    tailwindcss(),
    Icons({
      compiler: 'svelte'
    })
  ],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.{test,spec}.{js,ts}'],
    setupFiles: ['./src/test/setup.ts'],
    clearMocks: true
  }
});
