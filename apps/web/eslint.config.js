import svelteLint from '@repo/lint/eslint';
import { loadConfig } from '@sveltejs/load-config';

const svelteConfig = (await loadConfig('./', { traverse: false }))?.config;

export default svelteLint({ svelteConfig, theme: true });
