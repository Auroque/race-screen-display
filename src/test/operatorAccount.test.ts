import { describe, expect, it, vi } from 'vitest';
import { resolveOperatorAccount } from '../../supabase/functions/operator-login/resolve-account';

describe('fixed operator account', () => {
  function dependencies() {
    return {
      findProfile: vi.fn().mockResolvedValue(undefined),
      findAccount: vi.fn().mockResolvedValue(undefined),
      createAccount: vi.fn().mockResolvedValue('new-account'),
      saveProfile: vi.fn().mockResolvedValue(undefined),
    };
  }

  it('reuses an existing account and repairs its missing profile', async () => {
    const deps = dependencies();
    deps.findAccount.mockResolvedValue('existing-account');
    expect(await resolveOperatorAccount(deps)).toBe('existing-account');
    expect(deps.createAccount).not.toHaveBeenCalled();
    expect(deps.saveProfile).toHaveBeenCalledWith('existing-account');
  });

  it('keeps the operator identity when its profile already exists', async () => {
    const deps = dependencies();
    deps.findProfile.mockResolvedValue('profile-account');
    expect(await resolveOperatorAccount(deps)).toBe('profile-account');
    expect(deps.findAccount).not.toHaveBeenCalled();
    expect(deps.createAccount).not.toHaveBeenCalled();
  });

  it('creates an account only when neither record exists', async () => {
    const deps = dependencies();
    expect(await resolveOperatorAccount(deps)).toBe('new-account');
    expect(deps.createAccount).toHaveBeenCalledOnce();
    expect(deps.saveProfile).toHaveBeenCalledWith('new-account');
  });

  it('recovers an account created by a concurrent login', async () => {
    const deps = dependencies();
    deps.findAccount.mockResolvedValueOnce(undefined).mockResolvedValueOnce('concurrent-account');
    deps.createAccount.mockRejectedValue(new Error('Account already exists'));
    expect(await resolveOperatorAccount(deps)).toBe('concurrent-account');
    expect(deps.saveProfile).toHaveBeenCalledWith('concurrent-account');
  });

  it('does not hide creation or profile repair failures', async () => {
    const deps = dependencies();
    deps.createAccount.mockRejectedValue(new Error('Creation unavailable'));
    await expect(resolveOperatorAccount(deps)).rejects.toThrow('Creation unavailable');
    deps.findProfile.mockResolvedValue('existing-account');
    deps.saveProfile.mockRejectedValue(new Error('Profile unavailable'));
    await expect(resolveOperatorAccount(deps)).rejects.toThrow('Profile unavailable');
  });
});