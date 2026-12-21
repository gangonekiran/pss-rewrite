import { beforeEach, describe, expect, it, vi } from 'vitest';

import * as repository from './referral-form.repository.js';
import { create, defaults, get, getOne, lookups, remove, update } from './referral-form.service.js';
import type { ReferralFormClient, ReferralFormRecord } from './referral-form.types.js';

vi.mock('./referral-form.repository.js', () => ({
  getClient: vi.fn(),
  findByChildId: vi.fn(),
  findOne: vi.fn(),
  insert: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
  findLatestRegion: vi.fn(),
  regionExists: vi.fn(),
  ethnicityExists: vi.fn(),
  findEthnicities: vi.fn(),
  findSupervisoryUnions: vi.fn(),
}));

const client: ReferralFormClient = {
  ChildID: 123,
  Region: 1,
  LastName: 'Austin',
  FirstName: 'Jane',
  SS: '123-45-6789',
  DOB: '2024-03-10 00:00:00',
};

const existingForm: ReferralFormRecord = {
  ID: 10,
  ChildID: 123,
  FormType: 'Referral',
  FormDate: '2026-02-02 00:00:00',
  Region: 3,
  ReferralDate: '2026-02-02 00:00:00',
  ReReferralDate: null,
  Ethnicity: 2,
  RefSrcFamily: true,
  RefSrcOther: true,
  RefSrcOtherDesc: 'Hospital',
  RefConOther: false,
  RefConOtherDesc: null,
};

const validCreate = { Region: 3, ReferralDate: '2026-02-02', RefSrcFamily: true };

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(repository.getClient).mockResolvedValue(client);
  vi.mocked(repository.regionExists).mockResolvedValue(true);
  vi.mocked(repository.ethnicityExists).mockResolvedValue(true);
});

describe('Referral Form Service - get', () => {
  it('returns the client and their forms', async () => {
    vi.mocked(repository.findByChildId).mockResolvedValue([existingForm]);

    await expect(get('123')).resolves.toEqual({ client, forms: [existingForm] });
    expect(repository.findByChildId).toHaveBeenCalledWith(123);
  });

  it.each(['abc', '0', '-1', '1.5'])('rejects ChildID %j', async (childId) => {
    await expect(get(childId)).rejects.toThrow('ChildID must be a positive integer');
  });

  it('returns 404 when the client does not exist', async () => {
    vi.mocked(repository.getClient).mockResolvedValue(null);

    await expect(get('123')).rejects.toMatchObject({ message: 'Client not found', status: 404 });
  });
});

describe('Referral Form Service - getOne', () => {
  it('returns the form', async () => {
    vi.mocked(repository.findOne).mockResolvedValue(existingForm);

    await expect(getOne('123', '10')).resolves.toEqual(existingForm);
    expect(repository.findOne).toHaveBeenCalledWith(123, 10);
  });

  it('rejects a bad ID', async () => {
    await expect(getOne('123', 'x')).rejects.toThrow('ID must be a positive integer');
  });

  it('returns 404 when the form does not exist', async () => {
    vi.mocked(repository.findOne).mockResolvedValue(null);

    await expect(getOne('123', '10')).rejects.toMatchObject({
      message: 'Referral Form not found',
      status: 404,
    });
  });
});

describe('Referral Form Service - create', () => {
  it('saves a valid form with FormDate from the referral date', async () => {
    vi.mocked(repository.insert).mockResolvedValue({ ID: 11 });

    await expect(create('123', { ...validCreate, FormDate: '2020-01-01' })).resolves.toEqual({
      ID: 11,
    });
    expect(repository.insert).toHaveBeenCalledWith(123, {
      ...validCreate,
      FormDate: '2026-02-02',
    });
    expect(repository.regionExists).toHaveBeenCalledWith(3);
    expect(repository.ethnicityExists).not.toHaveBeenCalled();
  });

  it('clears Other text that does not apply', async () => {
    vi.mocked(repository.insert).mockResolvedValue({ ID: 11 });

    await create('123', { ...validCreate, RefConOther: false, RefConOtherDesc: 'x' });

    expect(vi.mocked(repository.insert).mock.calls[0][1]).toMatchObject({
      RefConOther: false,
      RefConOtherDesc: null,
    });
  });

  it('checks a chosen ethnicity', async () => {
    vi.mocked(repository.insert).mockResolvedValue({ ID: 11 });

    await create('123', { ...validCreate, Ethnicity: 4 });

    expect(repository.ethnicityExists).toHaveBeenCalledWith(4);
  });

  it('rejects an unknown region', async () => {
    vi.mocked(repository.regionExists).mockResolvedValue(false);

    await expect(create('123', validCreate)).rejects.toThrow(
      'Region must be one of the reporting regions',
    );
    expect(repository.insert).not.toHaveBeenCalled();
  });

  it('rejects an unknown ethnicity', async () => {
    vi.mocked(repository.ethnicityExists).mockResolvedValue(false);

    await expect(create('123', { ...validCreate, Ethnicity: 99 })).rejects.toThrow(
      'Ethnicity must be one of the listed options',
    );
  });

  it('rejects a referral date before the DOB', async () => {
    await expect(create('123', { ...validCreate, ReferralDate: '2024-03-09' })).rejects.toThrow(
      'Date of Referral cannot be before Date of Birth',
    );
  });

  it('rejects a form with no referral source', async () => {
    await expect(create('123', { Region: 3, ReferralDate: '2026-02-02' })).rejects.toThrow(
      'Select at least one Source of Referral',
    );
  });

  it('returns 500 when the form cannot be read back', async () => {
    vi.mocked(repository.insert).mockResolvedValue(null);

    await expect(create('123', validCreate)).rejects.toMatchObject({
      message: 'Referral Form could not be read back after saving',
      status: 500,
    });
  });

  it('returns 404 when the client does not exist', async () => {
    vi.mocked(repository.getClient).mockResolvedValue(null);

    await expect(create('123', validCreate)).rejects.toMatchObject({ status: 404 });
  });
});

describe('Referral Form Service - update', () => {
  beforeEach(() => {
    vi.mocked(repository.findOne).mockResolvedValue(existingForm);
    vi.mocked(repository.update).mockResolvedValue({ ID: 10 });
  });

  it('saves only the changes, validated with the saved values', async () => {
    await expect(update('123', '10', { RefConAll: true })).resolves.toEqual({ ID: 10 });

    expect(repository.update).toHaveBeenCalledWith(123, 10, { RefConAll: true });
    expect(repository.regionExists).not.toHaveBeenCalled();
  });

  it('moves FormDate to the Re-referral Date', async () => {
    await update('123', '10', { ReReferralDate: '2026-06-01' });

    expect(repository.update).toHaveBeenCalledWith(123, 10, {
      ReReferralDate: '2026-06-01',
      FormDate: '2026-06-01',
    });
  });

  it('clears the saved Other text when Other is unchecked', async () => {
    await update('123', '10', { RefSrcOther: false });

    expect(repository.update).toHaveBeenCalledWith(123, 10, {
      RefSrcOther: false,
      RefSrcOtherDesc: null,
    });
  });

  it('does not re-check an unchanged region or ethnicity', async () => {
    await update('123', '10', { Region: 3, Ethnicity: 2 });

    expect(repository.regionExists).not.toHaveBeenCalled();
    expect(repository.ethnicityExists).not.toHaveBeenCalled();
  });

  it('checks a changed region', async () => {
    await update('123', '10', { Region: 4 });

    expect(repository.regionExists).toHaveBeenCalledWith(4);
  });

  it('checks a changed ethnicity', async () => {
    await update('123', '10', { Ethnicity: 5 });

    expect(repository.ethnicityExists).toHaveBeenCalledWith(5);
  });

  it('rejects a changed ethnicity that is not in the list', async () => {
    vi.mocked(repository.ethnicityExists).mockResolvedValue(false);

    await expect(update('123', '10', { Ethnicity: 99 })).rejects.toThrow(
      'Ethnicity must be one of the listed options',
    );
    expect(repository.update).not.toHaveBeenCalled();
  });

  it('clears the saved coordinator description when the type changes from Other', async () => {
    vi.mocked(repository.findOne).mockResolvedValue({
      ...existingForm,
      SvcCordType: 3,
      SvcCordOtherDesc: 'Nurse',
    });

    await update('123', '10', { SvcCordType: 1 });

    expect(repository.update).toHaveBeenCalledWith(123, 10, {
      SvcCordType: 1,
      SvcCordOtherDesc: null,
    });
  });

  it('requires a description when the type changes to Other', async () => {
    await expect(update('123', '10', { SvcCordType: 3 })).rejects.toThrow(
      'Describe the Other service coordinator',
    );
  });

  it('moves FormDate back to the Referral Date when the Re-referral Date is removed', async () => {
    vi.mocked(repository.findOne).mockResolvedValue({
      ...existingForm,
      ReReferralDate: '2026-06-01 00:00:00',
      FormDate: '2026-06-01 00:00:00',
    });

    await update('123', '10', { ReReferralDate: null });

    expect(repository.update).toHaveBeenCalledWith(123, 10, {
      ReReferralDate: null,
      FormDate: '2026-02-02',
    });
  });

  it('rejects a Re-referral Date before the saved Referral Date', async () => {
    await expect(update('123', '10', { ReReferralDate: '2026-01-01' })).rejects.toThrow(
      'Re-referral Date cannot be before the Date of Referral',
    );
  });

  it('rejects removing the Referral Date', async () => {
    await expect(update('123', '10', { ReferralDate: null })).rejects.toThrow(
      'Date of Referral is required',
    );
  });

  it('rejects a change that breaks a rule', async () => {
    await expect(update('123', '10', { RefSrcFamily: false, RefSrcOther: false })).rejects.toThrow(
      'Select at least one Source of Referral',
    );
    expect(repository.update).not.toHaveBeenCalled();
  });

  it('returns 404 when the form does not exist', async () => {
    vi.mocked(repository.findOne).mockResolvedValue(null);

    await expect(update('123', '10', {})).rejects.toMatchObject({
      message: 'Referral Form not found',
      status: 404,
    });
  });

  it('returns 404 when the form disappears while saving', async () => {
    vi.mocked(repository.update).mockResolvedValue(null);

    await expect(update('123', '10', {})).rejects.toMatchObject({ status: 404 });
  });
});

describe('Referral Form Service - remove', () => {
  it('deletes the form', async () => {
    vi.mocked(repository.remove).mockResolvedValue(true);

    await expect(remove('123', '10')).resolves.toEqual({ success: true });
    expect(repository.remove).toHaveBeenCalledWith(123, 10);
  });

  it('returns 404 when nothing was deleted', async () => {
    vi.mocked(repository.remove).mockResolvedValue(false);

    await expect(remove('123', '10')).rejects.toMatchObject({
      message: 'Referral Form not found',
      status: 404,
    });
  });
});

describe('Referral Form Service - defaults', () => {
  it('uses the region of the latest referral', async () => {
    vi.mocked(repository.findLatestRegion).mockResolvedValue(4);

    await expect(defaults('123')).resolves.toEqual({ Region: 4 });
  });

  it("falls back to the client's region", async () => {
    vi.mocked(repository.findLatestRegion).mockResolvedValue(null);

    await expect(defaults('123')).resolves.toEqual({ Region: 1 });
  });

  it('returns null when there is no region at all', async () => {
    vi.mocked(repository.findLatestRegion).mockResolvedValue(null);
    vi.mocked(repository.getClient).mockResolvedValue({ ...client, Region: null });

    await expect(defaults('123')).resolves.toEqual({ Region: null });
  });
});

describe('Referral Form Service - lookups', () => {
  it('returns the option lists, with ethnicities from the database', async () => {
    vi.mocked(repository.findEthnicities).mockResolvedValue([{ code: 1, label: 'Asian' }]);
    vi.mocked(repository.findSupervisoryUnions).mockResolvedValue([
      { code: 9001, label: 'North', inactive: false },
    ]);

    const options = await lookups.options();

    expect(options.ethnicity).toEqual([{ code: 1, label: 'Asian' }]);
    expect(options.supervisoryUnions).toEqual([{ code: 9001, label: 'North', inactive: false }]);
    expect(options.custody.map((o) => o.code)).toEqual([1, 2, 3, 4]);
    expect(options.educationalSurrogate.map((o) => o.code)).toEqual([1, 2, 3]);
    expect(options.cshn.map((o) => o.code)).toEqual([-1, 0]);
    expect(options.svcCordType.map((o) => o.code)).toEqual([1, 2, 3]);
    expect(options.language.map((o) => o.code)).toEqual([1, 2]);
    expect(options.yesNo.map((o) => o.code)).toEqual([-1, 0]);
    expect(options.referralSources).toHaveLength(6);
    expect(options.referringConcerns).toHaveLength(8);
  });
});
