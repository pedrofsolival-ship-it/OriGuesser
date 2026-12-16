import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useApiClient } from './api-client-context';

function Probe() {
  useApiClient();
  return null;
}

describe('useApiClient', () => {
  it('fails with a clear error outside <ApiClientProvider>', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Probe />)).toThrow(
      'useApiClient must be used inside <ApiClientProvider>.',
    );
    spy.mockRestore();
  });
});
