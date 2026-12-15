import { beforeEach, describe, expect, it, vi } from 'vitest';

import { api } from './api';
import referralFormService from './referral-form.service';

vi.mock('./api', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
  },
}));

beforeEach(() => {
  vi.resetAllMocks();
});

describe('referralFormService', () => {
  it('get: loads the client and their Referral forms', async () => {
    const data = { client: { ChildID: 123 }, forms: [] };
    vi.mocked(api.get).mockResolvedValue({ data });

    await expect(referralFormService.get(123)).resolves.toEqual(data);
    expect(api.get).toHaveBeenCalledWith('/referral-forms/123');
  });

  it('defaults: loads the region for a new form', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { Region: 3 } });

    await expect(referralFormService.defaults(123)).resolves.toEqual({ Region: 3 });
    expect(api.get).toHaveBeenCalledWith('/referral-forms/123/defaults');
  });

  it('create: posts the payload', async () => {
    const payload = { Region: 3, ReferralDate: '2026-02-02', RefSrcFamily: true };
    vi.mocked(api.post).mockResolvedValue({ data: { ID: 8, ...payload } });

    await expect(referralFormService.create(123, payload)).resolves.toEqual({ ID: 8, ...payload });
    expect(api.post).toHaveBeenCalledWith('/referral-forms/123', payload);
  });

  it('update: puts the payload to the form', async () => {
    const payload = { Region: 4 };
    vi.mocked(api.put).mockResolvedValue({ data: { ID: 8, Region: 4 } });

    await expect(referralFormService.update(123, 8, payload)).resolves.toEqual({
      ID: 8,
      Region: 4,
    });
    expect(api.put).toHaveBeenCalledWith('/referral-forms/123/8', payload);
  });

  it('options: loads the option lists', async () => {
    const data = { svcCordType: [] };
    vi.mocked(api.get).mockResolvedValue({ data });

    await expect(referralFormService.options()).resolves.toEqual(data);
    expect(api.get).toHaveBeenCalledWith('/referral-forms/lookups/options');
  });
});
