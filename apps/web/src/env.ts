import { defineEnvVars } from '@sveltejs/kit/env';

// Dev and build require every variable. Type generation (`svelte-kit sync`) and tests run
// without an environment, so there a missing value falls back to an empty string.
const lenient = Boolean(process.env.VITEST) || process.argv.includes('sync');

const required = (value: string | undefined): string => {
  if (value === undefined && !lenient) throw new Error('Value is missing.');
  return value ?? '';
};

const publicStatic = <const T extends string>(...names: T[]) =>
  Object.fromEntries(
    names.map((name) => [name, { public: true, static: true, schema: required }])
  ) as Record<T, { public: true; static: true; schema: typeof required }>;

export const variables = defineEnvVars(publicStatic('PUBLIC_APP_URL', 'PUBLIC_API_URL'));
