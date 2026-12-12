import { render, screen, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test, vi } from 'vitest';
import PremiumSubscribeCard from './PremiumSubscribeCard.svelte';

const { upgrade, goto, toastError, page } = vi.hoisted(() => ({
  upgrade: vi.fn(),
  goto: vi.fn(),
  toastError: vi.fn(),
  page: {
    data: {
      session: {} as object | null,
      activeSubscription: null as object | null
    }
  }
}));

vi.mock('#lib/authClient.ts', () => ({ authClient: { subscription: { upgrade } } }));
vi.mock('$app/navigation', () => ({ goto, invalidate: vi.fn() }));
vi.mock('$app/paths', () => ({ resolve: (path: string) => path }));
vi.mock('$app/state', () => ({ page }));
vi.mock('$app/env/public', () => ({ PUBLIC_APP_URL: 'http://localhost:9002' }));
vi.mock('svelte-sonner', () => ({ toast: { error: toastError, success: vi.fn() } }));

beforeEach(() => {
  page.data.session = {};
  page.data.activeSubscription = null;
  upgrade.mockReset();
});

test('switching the billing period updates the displayed price and checkout request', async () => {
  const user = userEvent.setup();
  upgrade.mockResolvedValue({ error: null });
  render(PremiumSubscribeCard);

  expect(screen.getByText('$9')).toBeVisible();
  expect(screen.getByText('/mo')).toBeVisible();
  await user.click(screen.getByRole('switch'));
  expect(screen.getByText('$79')).toBeVisible();
  expect(screen.getByText('/year')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Subscribe' }));

  expect(upgrade).toHaveBeenCalledExactlyOnceWith({
    plan: 'premium',
    annual: true,
    successUrl: 'http://localhost:9002/premium?checkout=success',
    cancelUrl: 'http://localhost:9002/premium',
    returnUrl: 'http://localhost:9002/premium'
  });
});

test('pending checkout blocks duplicate submissions and a failed request allows retry', async () => {
  const user = userEvent.setup();
  const checkout = Promise.withResolvers<{ error: { message: string } }>();
  upgrade.mockReturnValueOnce(checkout.promise).mockResolvedValue({ error: null });
  render(PremiumSubscribeCard);

  await user.click(screen.getByRole('button', { name: 'Subscribe' }));
  const pendingButton = screen.getByRole('button', { name: 'Opening checkout...' });
  expect(pendingButton).toBeDisabled();
  await user.click(pendingButton);
  expect(upgrade).toHaveBeenCalledTimes(1);
  expect(upgrade).toHaveBeenCalledWith(expect.objectContaining({ annual: false }));

  checkout.resolve({ error: { message: 'Checkout is unavailable' } });
  await waitFor(() => expect(toastError).toHaveBeenCalledWith('Checkout is unavailable'));
  await user.click(screen.getByRole('button', { name: 'Subscribe' }));
  expect(upgrade).toHaveBeenCalledTimes(2);
});

test('a network failure restores the subscribe button and reports the error', async () => {
  const user = userEvent.setup();
  upgrade.mockRejectedValue(new Error('Offline'));
  render(PremiumSubscribeCard);

  await user.click(screen.getByRole('button', { name: 'Subscribe' }));

  await waitFor(() =>
    expect(toastError).toHaveBeenCalledWith('An unexpected error occurred. Please try again.')
  );
  expect(screen.getByRole('button', { name: 'Subscribe' })).toBeEnabled();
});

test('signed-out visitors are sent to sign in before checkout', async () => {
  const user = userEvent.setup();
  page.data.session = null;
  render(PremiumSubscribeCard);

  await user.click(screen.getByRole('button', { name: 'Subscribe' }));

  expect(goto).toHaveBeenCalledWith('/login');
  expect(toastError).toHaveBeenCalledWith('Please sign in first!');
  expect(upgrade).not.toHaveBeenCalled();
});

test('existing subscribers cannot start another subscription', () => {
  page.data.activeSubscription = {};
  render(PremiumSubscribeCard);

  expect(screen.getByText('You already have an active subscription.')).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Subscribe' })).not.toBeInTheDocument();
  expect(upgrade).not.toHaveBeenCalled();
});
