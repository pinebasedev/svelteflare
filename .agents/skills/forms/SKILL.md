---
name: forms
description: >
  Form handling skill for the svelteflare monorepo. Use this whenever the user
  wants to add, build, or modify any form — login forms, settings forms, profile
  editors, onboarding flows, multi-step wizards, or any input that validates and
  submits data. Covers the full stack: Zod schema, superforms setup, FormSnap
  field components, field-level errors, loading/success/error states, and toast
  feedback. Trigger on "add a form", "build a form for X", "create a settings
  page", "add a field", "handle form submission", "validate input", "show errors",
  "wire up a form to the API". When in doubt, invoke — this skill prevents
  inconsistent patterns, missing validation, and broken error handling.
---

# Forms

All forms in this project use **sveltekit-superforms** + **FormSnap** + **Zod v4** in **SPA mode** (no server-side form actions — everything is client-side). The app has `ssr = false`.

## Full pattern

### 1. Zod schema — `apps/web/src/lib/forms/<name>-schema.ts`

```ts
import z from 'zod';

export const profileFormSchema = z.object({
  name: z
    .string()
    .min(2, { error: 'Name must be at least 2 characters.' })
    .max(50, { error: 'Name must be under 50 characters.' })
    .trim(),
  email: z.email({ error: 'Please enter a valid email address.' }).trim(),
  bio: z.string().max(500, { error: 'Bio must be under 500 characters.' }).optional()
});

export type ProfileFormSchema = typeof profileFormSchema;
```

Use `z.email()` (not `z.string().email()`) — this project runs Zod v4. Custom messages use `{ error: '...' }`; the older `{ message }` still works in Zod 4 but is deprecated. Cross-field validation uses `.refine()`:

```ts
export const changePasswordSchema = z
  .object({
    password: z.string().min(8),
    confirmPassword: z.string()
  })
  .refine((d) => d.password === d.confirmPassword, {
    error: "Passwords don't match.",
    path: ['confirmPassword']
  });
```

### 2. Page component — `+page.svelte`

```svelte
<script lang="ts">
  import { apiFetch } from '#lib/api.ts';
  import { profileFormSchema } from '#lib/forms/profile-schema.ts';
  import { Button, Form, Input } from '@repo/ui';
  import { toast } from 'svelte-sonner';
  import { defaults, superForm } from 'sveltekit-superforms';
  import { zod4, zod4Client } from 'sveltekit-superforms/adapters';

  const initialData = { name: '', email: '', bio: '' };

  const form = superForm(defaults(initialData, zod4(profileFormSchema)), {
    SPA: true,
    validators: zod4Client(profileFormSchema),
    validationMethod: 'onsubmit',
    async onUpdate({ form }) {
      if (!form.valid) return;

      try {
        // `/profile` is a hypothetical endpoint. apiFetch is the raw helper (path is relative to /v1,
        // body must be a string). Once the route exists in the API, prefer the typed `apiClient`.
        const res = await apiFetch('/profile', {
          method: 'PUT',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(form.data)
        });

        if (!res.ok) {
          toast.error('Could not save profile. Please try again.');
          return;
        }

        toast.success('Profile updated.');
      } catch {
        toast.error('Could not save profile. Please try again.');
      }
    }
  });

  const { form: formData, enhance, submitting } = form;
</script>

<form method="POST" use:enhance>
  <Form.Field {form} name="name">
    <Form.Control>
      {#snippet children({ props })}
        <Form.Label>Name</Form.Label>
        <Input.Root bind:value={$formData.name} type="text" {...props} class="text-base" />
      {/snippet}
    </Form.Control>
    <Form.FieldErrors />
  </Form.Field>

  <Form.Field {form} name="email">
    <Form.Control>
      {#snippet children({ props })}
        <Form.Label>Email</Form.Label>
        <Input.Root bind:value={$formData.email} type="email" {...props} class="text-base" />
      {/snippet}
    </Form.Control>
    <Form.FieldErrors />
  </Form.Field>

  <Button.Root type="submit" class="w-full" disabled={$submitting}>
    {$submitting ? 'Saving...' : 'Save changes'}
  </Button.Root>
</form>
```

## Key rules

**Always use `zod4` / `zod4Client`** (not the older `zod` / `zodClient` adapters) — the project uses Zod v4. Superforms 3.1 also offers them as a direct import, `sveltekit-superforms/adapters/zod4`; that subpath exports them under the names `zod` / `zodClient`. This codebase uses the `sveltekit-superforms/adapters` import with the `zod4` names.

**SPA mode is mandatory**: never add `+page.server.ts` with form actions. All submission logic goes in `onUpdate`. Which client to call: `authClient` for auth and billing actions (it returns `{ data, error }`, as `LoginForm.svelte` does); `apiClient` (typed) or `apiFetch` (raw) for the app's own API routes (both return a `Response`; check `res.ok`).

**Check validity first**: `if (!form.valid) return;` at the top of `onUpdate` before any async work.

**`{...props}` must spread onto the input**: FormSnap uses this to wire up accessibility (id, aria, name). Always spread props inside `Form.Control`'s snippet.

**`bind:value`**: bind the input to `$formData.<fieldName>` so the store stays in sync.

**`$submitting` for loading state**: disable the submit button and swap its label while the request is in flight.

## Imports

```ts
import { Button, Form, Input } from '@repo/ui';
import { defaults, superForm } from 'sveltekit-superforms';
import { zod4, zod4Client } from 'sveltekit-superforms/adapters';
```

`Form` exports: `Form.Field`, `Form.Control`, `Form.Label`, `Form.FieldErrors`, `Form.Description`, `Form.Fieldset`, `Form.Legend`, `Form.ElementField`, `Form.Button`

## validationMethod options

| Value        | When to use                                           |
| ------------ | ----------------------------------------------------- |
| `'onsubmit'` | Simple forms; only validate on submit                 |
| `'oninput'`  | Real-time feedback (password strength, search)        |
| `'onblur'`   | Longer forms; validate each field when user leaves it |

## Pre-populating with existing data

When editing existing records (e.g., a profile loaded from the API), pass the initial data directly instead of using `defaults`:

```ts
// Load the data first (e.g., from a load function or prop)
let { data } = $props(); // data.profile from +page.ts load fn

const form = superForm(data.profile, {
  SPA: true,
  validators: zod4Client(profileFormSchema)
  // ...
});
```

Or when you have it inline:

```ts
const form = superForm(
  { name: data.user.name, email: data.user.email },
  {
    SPA: true,
    validators: zod4Client(profileFormSchema),
    validationMethod: 'onblur',
    async onUpdate({ form }) {
      /* ... */
    }
  }
);
```

## Schema file location

Always put schemas in `apps/web/src/lib/forms/<feature>-schema.ts`. If the same shape is validated on the API side, keep two separate schemas — one in `apps/web`, one using Zod directly in the Hono route (don't try to share them across the monorepo boundary unless you move them to a shared package).

## Form in a dialog

When embedding a form inside a Dialog, the form setup is identical — just place the `<form>` inside `<Dialog.Content>`:

```svelte
<Dialog.Content>
  <Dialog.Header>
    <Dialog.Title>Edit profile</Dialog.Title>
  </Dialog.Header>
  <form method="POST" use:enhance class="space-y-4">
    <!-- fields here -->
    <Dialog.Footer>
      <Button.Root variant="outline" onclick={() => (open = false)}>Cancel</Button.Root>
      <Button.Root type="submit" disabled={$submitting}>
        {$submitting ? 'Saving...' : 'Save'}
      </Button.Root>
    </Dialog.Footer>
  </form>
</Dialog.Content>
```

## Common field types

These snippets sit inside `Form.Control`'s `children` snippet, where `props` comes from. Import what you use from `@repo/ui` (`Input`, `Textarea`, `Select`, …).

```svelte
<!-- Text -->
<Input.Root bind:value={$formData.name} type="text" {...props} />

<!-- Email -->
<Input.Root bind:value={$formData.email} type="email" {...props} />

<!-- Password -->
<Input.Root bind:value={$formData.password} type="password" {...props} />

<!-- Number -->
<Input.Root bind:value={$formData.age} type="number" {...props} />

<!-- Textarea (exported as a namespace: Textarea.Root) -->
<Textarea.Root bind:value={$formData.bio} {...props} />

<!-- Select (bits-ui 2: type="single" is required; write the trigger's text yourself) -->
<Select.Root type="single" bind:value={$formData.role}>
  <Select.Trigger {...props}>{$formData.role || 'Choose a role'}</Select.Trigger>
  <Select.Content>
    <Select.Item value="admin">Admin</Select.Item>
    <Select.Item value="member">Member</Select.Item>
  </Select.Content>
</Select.Root>
```

All form controls come from `@repo/ui` — never write raw `<textarea>`, `<select>`, `<input>`, or checkbox markup, even as a stopgap. Check `packages/ui/src/index.ts` first: every control used here (Input, Textarea, Select, NativeSelect, Checkbox, Switch, RadioGroup, …) is already exported. Only if one is genuinely missing, install it:

## Installing missing shadcn components

```bash
pnpm --filter @repo/ui ui:add <component-name>
```

Then export from `packages/ui/src/index.ts` and import via `@repo/ui`.
