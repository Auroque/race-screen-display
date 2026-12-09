import { act, cleanup, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, expect, it, vi } from 'vitest';
import { OperatorAuthProvider, useOperatorAuth } from './useOperatorAuth';

const mocks = vi.hoisted(() => ({ getUser: vi.fn(), rpc: vi.fn(), onChange: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { auth: { getUser: mocks.getUser, onAuthStateChange: mocks.onChange }, rpc: mocks.rpc } }));
function Status() { const auth = useOperatorAuth(); return <div>{auth.loading ? 'loading' : auth.authorized ? 'allowed' : 'denied'}</div>; }
afterEach(() => { cleanup(); vi.useRealTimers(); vi.clearAllMocks(); });

it('validates a signed-in operator only after the auth callback releases its lock', async () => {
  vi.useFakeTimers();
  let callback: (event: string) => void;
  let locked = false;
  mocks.onChange.mockImplementation(cb => { callback = cb; return { data: { subscription: { unsubscribe: vi.fn() } } }; });
  mocks.getUser.mockImplementation(async () => {
    if (locked) throw new Error('Auth lock still held');
    return { data: { user: { id: 'operator-test' } } };
  });
  mocks.rpc.mockResolvedValue({ data: true });
  render(<QueryClientProvider client={new QueryClient()}><OperatorAuthProvider><Status /></OperatorAuthProvider></QueryClientProvider>);
  await act(async () => {});
  mocks.getUser.mockClear();
  await act(async () => { locked = true; callback!('SIGNED_IN'); await Promise.resolve(); });
  expect(mocks.getUser).not.toHaveBeenCalled();
  locked = false;
  await act(async () => { await vi.runAllTimersAsync(); });
  expect(mocks.getUser).toHaveBeenCalledOnce();
  expect(screen.getByText('allowed')).toBeInTheDocument();
});

it('denies access and ends loading when session verification fails', async () => {
  mocks.onChange.mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } });
  mocks.getUser.mockRejectedValue(new Error('Connection unavailable'));
  render(<QueryClientProvider client={new QueryClient()}><OperatorAuthProvider><Status /></OperatorAuthProvider></QueryClientProvider>);
  expect(await screen.findByText('denied')).toBeInTheDocument();
});