import { defineEnvVars } from '@sveltejs/kit/env';

// Empty when unset, so type-checking and tests run without a .env file.
const orEmpty = (value: string | undefined) => value ?? '';

export const variables = defineEnvVars({
  PUBLIC_APP_URL: { public: true, static: true, schema: orEmpty },
  PUBLIC_API_URL: { public: true, static: true, schema: orEmpty }
});
