import { beforeEach, expect, test, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import PremiumSubscribeCard from './PremiumSubscribeCard.svelte';

const { upgrade, goto, toastError, appPage } = vi.hoisted(() => ({
  upgrade: vi.fn(),
  goto: vi.fn(),
  toastError: vi.fn(),
  appPage: {
    data: {
      session: {} as object | null,
      activeSubscription: null as object | null
    }
  }
}));

vi.mock('#lib/authClient.ts', () => ({ authClient: { subscription: { upgrade } } }));
vi.mock('$app/navigation', () => ({ goto, invalidate: vi.fn() }));
vi.mock('$app/paths', () => ({ resolve: (path: string) => path }));
vi.mock('$app/state', () => ({ page: appPage }));
vi.mock('$app/env/public', () => ({ PUBLIC_APP_URL: 'http://localhost:9002' }));
vi.mock('svelte-sonner', () => ({ toast: { error: toastError, success: vi.fn() } }));

beforeEach(() => {
  appPage.data.session = {};
  appPage.data.activeSubscription = null;
  upgrade.mockReset();
});

test('switching the billing period updates the displayed price and checkout request', async () => {
  upgrade.mockResolvedValue({ error: null });
  render(PremiumSubscribeCard);

  await expect.element(page.getByText(/\$9/)).toBeVisible();
  await expect.element(page.getByText('/mo')).toBeVisible();
  await page.getByRole('switch').click();
  await expect.element(page.getByText(/\$79/)).toBeVisible();
  await expect.element(page.getByText('/year')).toBeVisible();
  await page.getByRole('button', { name: 'Subscribe' }).click();

  expect(upgrade).toHaveBeenCalledExactlyOnceWith({
    plan: 'premium',
    annual: true,
    successUrl: 'http://localhost:9002/premium?checkout=success',
    cancelUrl: 'http://localhost:9002/premium',
    returnUrl: 'http://localhost:9002/premium'
  });
});

test('pending checkout blocks duplicate submissions and a failed request allows retry', async () => {
  const checkout = Promise.withResolvers<{ error: { message: string } }>();
  upgrade.mockReturnValueOnce(checkout.promise).mockResolvedValue({ error: null });
  render(PremiumSubscribeCard);

  await page.getByRole('button', { name: 'Subscribe' }).click();
  const pendingButton = page.getByRole('button', { name: 'Opening checkout...' });
  await expect.element(pendingButton).toBeDisabled();
  await pendingButton.click({ force: true });
  expect(upgrade).toHaveBeenCalledTimes(1);
  expect(upgrade).toHaveBeenCalledWith(expect.objectContaining({ annual: false }));

  checkout.resolve({ error: { message: 'Checkout is unavailable' } });
  await expect.poll(() => toastError).toHaveBeenCalledWith('Checkout is unavailable');
  await page.getByRole('button', { name: 'Subscribe' }).click();
  expect(upgrade).toHaveBeenCalledTimes(2);
});

test('a network failure restores the subscribe button and reports the error', async () => {
  upgrade.mockRejectedValue(new Error('Offline'));
  render(PremiumSubscribeCard);

  await page.getByRole('button', { name: 'Subscribe' }).click();

  await expect
    .poll(() => toastError)
    .toHaveBeenCalledWith('An unexpected error occurred. Please try again.');
  await expect.element(page.getByRole('button', { name: 'Subscribe' })).toBeEnabled();
});

test('signed-out visitors are sent to sign in before checkout', async () => {
  appPage.data.session = null;
  render(PremiumSubscribeCard);

  await page.getByRole('button', { name: 'Subscribe' }).click();

  expect(goto).toHaveBeenCalledWith('/login');
  expect(toastError).toHaveBeenCalledWith('Please sign in first!');
  expect(upgrade).not.toHaveBeenCalled();
});

test('existing subscribers cannot start another subscription', async () => {
  appPage.data.activeSubscription = {};
  render(PremiumSubscribeCard);

  await expect.element(page.getByText('You already have an active subscription.')).toBeVisible();
  await expect.element(page.getByRole('button', { name: 'Subscribe' })).not.toBeInTheDocument();
  expect(upgrade).not.toHaveBeenCalled();
});
