import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';

// jsdom has no layout engine; use a fixed media-query state for component behavior tests.
vi.stubGlobal('matchMedia', (query: string): MediaQueryList => ({
  matches: false,
  media: query,
  onchange: null,
  addListener: vi.fn(),
  removeListener: vi.fn(),
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
  dispatchEvent: vi.fn(() => true)
}));
