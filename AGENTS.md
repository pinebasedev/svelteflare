# Agent Rules for This Project

This is a Svelteflare app: a pnpm/Turbo monorepo. `apps/web` is a SvelteKit SPA that contains all UI and routing. `apps/api` is a Hono Cloudflare Worker that contains all server logic (auth, database, billing). `apps/marketing` is a small prerendered SvelteKit site (the public marketing page) that follows the same theme rules. `packages/ui` (imported as `@repo/ui`) is the theme and component library — the single source of truth for how anything looks.

## Theme fidelity (non-negotiable)

The app has a founder-approved theme. All UI you build must look like it belongs to that theme.

1. Build ALL UI from `@repo/ui` components styled with semantic theme tokens only: `bg-background`, `text-foreground`, `bg-primary`, `text-primary-foreground`, `bg-card`, `text-muted-foreground`, `border-border`, `bg-destructive`, opacity modifiers like `text-foreground/60`, and the other tokens defined in `packages/ui/src/global.css`.
2. NEVER use:
   - Tailwind palette classes: `bg-blue-500`, `text-zinc-900`, `text-green-500`, `bg-white`, `text-black`, …
   - Color literals anywhere: hex (`#1e40af`), `rgb()`, `hsl()`, `oklch()` — in classes, `style=` attributes, or `<style>` blocks
   - Arbitrary color values: `bg-[#...]`, `text-[oklch(...)]`, `border-[rgb(...)]`
   - Named CSS colors (`color: red`) or classes for tokens that don't exist in `global.css`
3. Dark mode works automatically through the tokens. Do not write `dark:` color overrides in feature code.
4. Never recreate buttons, inputs, selects, textareas, dialogs, or other controls with raw markup. Never import `bits-ui`, `formsnap`, or icon packages directly — icons come from `~icons/lucide/<name>` via unplugin-icons.
5. Before assuming a component is missing, read the export list in `packages/ui/src/index.ts` (56 components exist). Before assuming a token is missing, read the `:root` block of `packages/ui/src/global.css`. If a primitive truly is missing: `pnpm --filter @repo/ui ui:add <name>`, export it from `packages/ui/src/index.ts`, import it via `@repo/ui`.
6. `packages/ui/src/global.css` and `packages/ui/src/components` are THEME-OWNED. Do not edit them during feature work. Change them only when the user explicitly asks to change the theme or brand, through the theme workflow — and then use the exact colors the user provides, never colors you invented.
7. Lint enforces the color rules (`theme/no-hardcoded-colors`). If lint flags a color, replace it with a token — do not suppress the error. Run checks (`just check`) before finishing.

## Behavioral tests

Interactive UI changes require component tests beside the affected component in `apps/web/src` (`*.svelte.test.ts`, which runs in headless Chromium), using Vitest browser mode and `vitest-browser-svelte` (`render` from `vitest-browser-svelte`; `page` and `userEvent` from `vitest/browser`; and retrying `await expect.element(...)` assertions). Other `*.test.ts` files run in Node. Exercise visible behavior through real UI controls; mock network/auth clients at the boundary. Cover loading, success, failure and overlapping async actions when relevant. Screenshots verify appearance; component tests verify behavior. On a new machine, install the browser once with `pnpm --filter @repo/web exec playwright install --with-deps chromium`; without it the tests use the system Chromium at `/usr/bin/chromium` when present (as in the sandbox) and otherwise fail with install instructions. Run `pnpm check` before finishing; it includes API and UI tests.

## Talking to the user

The user is a non-technical founder. Present plans and summaries in plain language: what they will see and what changed, not how. Keep file paths, shell commands, branch names, and other jargon out of user-facing text — do the technical work silently.

## Deep-dive skills

Detailed guides live in `.agents/skills/` (also available to Claude Code as `.claude/skills`, a symlink); read the relevant one before working in its area:

- `project-orientation` — repo map, commands, where things live
- `build-feature` — end-to-end workflow for adding a feature
- `ui-and-theme` — components, tokens, theming (read before ANY UI work)
- `forms` — superforms + FormSnap + Zod patterns
- `auth-db-billing` — Better Auth, Drizzle/D1, Stripe
- `svelte-core-bestpractices` — Svelte 5 runes idioms
- `svelte-code-writer` — Svelte docs lookup and autofixer CLI

**Docs lookup:** SvelteKit 3 is newer than most models' training data. When unsure about a Svelte or SvelteKit API, don't guess — fetch its page from svelte.dev in its `llms.txt` form. The index is https://svelte.dev/llms.txt; each docs page has an `llms.txt` form (e.g. https://svelte.dev/docs/svelte/$state/llms.txt, https://svelte.dev/docs/kit/load/llms.txt).

Infrastructure lives in `alchemy.run.ts` and `alchemy/` (Alchemy). GitHub Actions deploys it: a `pr-{number}` preview per pull request into `staging`, `staging` on merge into `staging`, `prod` on merge into `main`. A new binding goes in `alchemy/Api.ts` and, by hand, in `AppBindings` (`apps/api/src/types.d.ts`).

## Commits

Conventional Commits, checked by commitlint on every commit: `<type>: <short imperative description>`, with an optional scope (`<type>(<scope>): …`) when it helps. Types follow `@commitlint/config-conventional` (`feat`, `fix`, `chore`, `docs`, `refactor`, `test`, `ci`, `build`, `perf`, …). One logical change per commit; describe the intent, not the files touched, and add a body when a future reader needs the why.

## Working in a sandbox

Agents may work in a sandbox with only this repository: no `.env`, no secrets, no Cloudflare login, no Docker services. Everything you need works there:

- `pnpm check` type-checks every app and the Alchemy stack, and runs the stack's, API, and UI tests. It needs no environment values or network services. Run it before finishing.
- `pnpm dev` runs entirely locally: marketing on http://localhost:9001, the web app on http://localhost:9002, and the API on http://localhost:9003, with a local D1 database, R2 bucket, and email. Optional features (Stripe, Google sign-in) stay off without their keys.
- Never deploy or destroy a stage (`pnpm run deploy`, `just deploy`, `pnpm run destroy`); GitHub Actions deploys.
