import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import Icons from 'unplugin-icons/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 9001,
    host: true
  },
  preview: {
    port: 9001,
    host: true
  },
  plugins: [
    sveltekit({
      preprocess: vitePreprocess(),
      adapter: adapter({
        pages: 'dist',
        assets: 'dist',
        fallback: '404.html',
        precompress: false,
        strict: true
      }),
      paths: { relative: false }
    }),
    tailwindcss(),
    Icons({
      compiler: 'svelte'
    })
  ]
});
