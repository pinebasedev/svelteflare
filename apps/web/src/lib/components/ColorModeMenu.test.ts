import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test, vi } from 'vitest';
import ColorModeMenu from './ColorModeMenu.svelte';

const { setMode } = vi.hoisted(() => ({ setMode: vi.fn() }));

vi.mock('$app/environment', () => ({ browser: true }));
vi.mock('mode-watcher', () => ({ setMode, mode: { current: 'light' } }));

beforeEach(() => {
  localStorage.clear();
  setMode.mockReset();
});

test('menu offers Light, Dark and System, marks the current one and saves a choice', async () => {
  const user = userEvent.setup();
  render(ColorModeMenu);

  screen.getByRole('button', { name: 'Toggle color mode' }).focus();
  await user.keyboard('{Enter}');
  const system = await screen.findByText('System');
  expect(system.closest('[role="menuitemradio"]')).toHaveAttribute('aria-checked', 'true');
  expect(screen.getByText('Light').closest('[role="menuitemradio"]')).toHaveAttribute('aria-checked', 'false');

  await user.click(screen.getByText('Dark'));
  expect(setMode).toHaveBeenLastCalledWith('dark');
  expect(localStorage.getItem('sf:prefs')).toContain('"dark"');

  screen.getByRole('button', { name: 'Toggle color mode' }).focus();
  await user.keyboard('{Enter}');
  await user.click(await screen.findByText('System'));
  expect(setMode).toHaveBeenLastCalledWith('system');
});
