import { describe, expect, it } from 'vitest';

import {
  applyFormDate,
  clearDependents,
  normalizePayload,
  validateRecord,
} from './referral-form.rules.js';

const valid = {
  Region: 3,
  ReferralDate: '2026-02-02',
  RefSrcFamily: true,
};

describe('Referral Form Rules - normalizePayload', () => {
  it('parses each column by its kind', () => {
    expect(
      normalizePayload({
        Region: '3',
        ReferralDate: '2026-02-02',
        SUName: '  North  ',
        FamilyIsSvcCord: 'true',
        CAPTAReferral: 'yes',
        RefSrcOther: 1,
      }),
    ).toEqual({
      Region: 3,
      ReferralDate: '2026-02-02',
      SUName: 'North',
      FamilyIsSvcCord: true,
      CAPTAReferral: -1,
      RefSrcOther: true,
    });
  });

  it('drops unknown keys, keys, FormDate, FormType, audit columns and undefined values', () => {
    expect(
      normalizePayload({
        ID: 1,
        ChildID: 2,
        FormDate: '2026-01-01',
        FormType: 'Other',
        InsertUser: 'x',
        Junk: 1,
        Region: undefined,
        Town: 'T01',
      }),
    ).toEqual({ Town: 'T01' });
  });

  it('returns an empty object for a missing body', () => {
    expect(normalizePayload(undefined as unknown as Record<string, unknown>)).toEqual({});
  });

  it.each([
    [true, -1],
    [false, 0],
    ['-1', -1],
    ['1', -1],
    ['true', -1],
    ['0', 0],
    ['no', 0],
    ['false', 0],
    ['', null],
    [null, null],
  ])('reads CAPTAReferral %j as %j', (value, expected) => {
    expect(normalizePayload({ CAPTAReferral: value }).CAPTAReferral).toBe(expected);
  });

  it('rejects a CAPTAReferral that is not Yes or No', () => {
    expect(() => normalizePayload({ CAPTAReferral: 'maybe' })).toThrow(
      'CAPTAReferral must be Yes or No',
    );
  });

  it.each([
    ['SvcCordType', 4],
    ['PrimaryLanguage', 3],
    ['SecondaryLanguage', 0],
  ])('rejects an unknown %s', (field, value) => {
    expect(() => normalizePayload({ [field]: value })).toThrow(
      `${field} has an unknown value: ${value}`,
    );
  });

  it('accepts known and empty codes', () => {
    expect(
      normalizePayload({ SvcCordType: 3, PrimaryLanguage: 1, SecondaryLanguage: null }),
    ).toEqual({ SvcCordType: 3, PrimaryLanguage: 1, SecondaryLanguage: null });
  });

  it('keeps blank values as null so they can be cleared', () => {
    expect(
      normalizePayload({ ReReferralDate: '', Ethnicity: '', SUName: '  ', Custody: null }),
    ).toEqual({ ReReferralDate: null, Ethnicity: null, SUName: null, Custody: null });
  });

  it('reads blank bits as unchecked', () => {
    expect(normalizePayload({ RefSrcFamily: '', Medicaid: null })).toEqual({
      RefSrcFamily: false,
      Medicaid: false,
    });
  });

  it('rejects text longer than the column', () => {
    expect(() => normalizePayload({ Town: 'ABCD' })).toThrow('Town must be 3 characters or fewer');
  });

  it('rejects bad dates, numbers and bits with a 400', () => {
    expect(() => normalizePayload({ ReferralDate: '02/02/2026' })).toThrow(
      'ReferralDate must use YYYY-MM-DD format',
    );
    expect(() => normalizePayload({ Custody: '1.5' })).toThrow('Custody must be a whole number');
    expect(() => normalizePayload({ Medicaid: 'maybe' })).toThrow(
      'Medicaid must be true or false',
    );
    let thrown: unknown;
    try {
      normalizePayload({ Region: 'x' });
    } catch (e) {
      thrown = e;
    }
    expect(thrown).toMatchObject({ message: 'Region must be a whole number', status: 400 });
  });
});

describe('Referral Form Rules - clearDependents', () => {
  it('clears Other text when its option is not chosen', () => {
    const p = {
      SvcCordType: 1,
      SvcCordOtherDesc: 'x',
      PrimaryLanguage: 1,
      PrimaryLanguageOther: 'x',
      SecondaryLanguage: null,
      SecondaryLanguageOther: 'x',
      RefSrcOther: false,
      RefSrcOtherDesc: 'x',
      RefConOther: false,
      RefConOtherDesc: 'x',
    };
    clearDependents(p);

    expect(p).toMatchObject({
      SvcCordOtherDesc: null,
      PrimaryLanguageOther: null,
      SecondaryLanguageOther: null,
      RefSrcOtherDesc: null,
      RefConOtherDesc: null,
    });
  });

  it('keeps Other text when its option is chosen', () => {
    const p = {
      SvcCordType: 3,
      SvcCordOtherDesc: 'Nurse',
      PrimaryLanguage: 2,
      PrimaryLanguageOther: 'Nepali',
      RefSrcOther: true,
      RefSrcOtherDesc: 'Hospital',
    };
    clearDependents(p);

    expect(p).toMatchObject({
      SvcCordOtherDesc: 'Nurse',
      PrimaryLanguageOther: 'Nepali',
      RefSrcOtherDesc: 'Hospital',
    });
  });

  it('clears saved text when a partial update only changes the option', () => {
    const p: Record<string, unknown> = { RefConOther: false };
    clearDependents(p, { RefConOther: true, RefConOtherDesc: 'Feeding' });

    expect(p).toEqual({ RefConOther: false, RefConOtherDesc: null });
  });

  it('treats a saved bit of 1 as checked', () => {
    const p: Record<string, unknown> = {};
    clearDependents(p, { RefSrcOther: 1, RefSrcOtherDesc: 'Hospital' });

    expect(p).toEqual({});
  });

  it('leaves blank text alone', () => {
    const p: Record<string, unknown> = { SvcCordType: 1 };
    clearDependents(p, { SvcCordOtherDesc: '  ' });

    expect(p).toEqual({ SvcCordType: 1 });
  });
});

describe('Referral Form Rules - applyFormDate', () => {
  it('uses the Referral Date when there is no Re-referral Date', () => {
    const p: Record<string, unknown> = { ReferralDate: '2026-02-02' };
    applyFormDate(p);

    expect(p.FormDate).toBe('2026-02-02');
  });

  it('uses the Re-referral Date when there is one', () => {
    const p: Record<string, unknown> = { ReferralDate: '2026-02-02', ReReferralDate: '2026-05-01' };
    applyFormDate(p);

    expect(p.FormDate).toBe('2026-05-01');
  });

  it('combines the change with the saved dates', () => {
    const p: Record<string, unknown> = { ReReferralDate: null };
    applyFormDate(p, { ReferralDate: new Date('2026-02-02T00:00:00Z'), ReReferralDate: '2026-05-01' });

    expect(p.FormDate).toBe('2026-02-02');
  });

  it('leaves FormDate alone when neither date changes', () => {
    const p: Record<string, unknown> = { Region: 3 };
    applyFormDate(p, { ReferralDate: '2026-02-02' });

    expect(p).not.toHaveProperty('FormDate');
  });
});

describe('Referral Form Rules - validateRecord', () => {
  it('accepts a valid record', () => {
    expect(() => validateRecord(valid, '2024-03-10')).not.toThrow();
  });

  it('accepts a record without a DOB', () => {
    expect(() => validateRecord(valid, null)).not.toThrow();
  });

  it.each([
    [{ Region: null }, 'Region must be selected'],
    [{ Region: undefined }, 'Region must be selected'],
    [{ ReferralDate: null }, 'Date of Referral is required'],
    [{ ReferralDate: '2024-03-09' }, 'Date of Referral cannot be before Date of Birth'],
    [{ ReReferralDate: '2026-02-01' }, 'Re-referral Date cannot be before the Date of Referral'],
    [{ RefSrcFamily: false }, 'Select at least one Source of Referral'],
    [{ SvcCordType: 3 }, 'Describe the Other service coordinator'],
    [{ PrimaryLanguage: 2, PrimaryLanguageOther: ' ' }, 'Enter the other primary language'],
    [{ SecondaryLanguage: 2 }, 'Enter the other secondary language'],
    [{ RefSrcOther: true }, 'Describe the Other referral source'],
    [{ RefConOther: true }, 'Describe the Other referring concern'],
  ])('rejects %j', (change, message) => {
    expect(() => validateRecord({ ...valid, ...change }, '2024-03-10')).toThrow(message);
  });

  it('accepts a Re-referral Date on or after the Referral Date', () => {
    expect(() =>
      validateRecord({ ...valid, ReReferralDate: '2026-02-02' }, '2024-03-10'),
    ).not.toThrow();
  });

  it('accepts any referral source, including Other with a description', () => {
    expect(() =>
      validateRecord(
        { ...valid, RefSrcFamily: false, RefSrcOther: true, RefSrcOtherDesc: 'Hospital' },
        null,
      ),
    ).not.toThrow();
  });

  it('accepts saved values with Date objects and bits of 1', () => {
    expect(() =>
      validateRecord(
        { Region: 3, ReferralDate: new Date('2026-02-02T00:00:00Z'), RefSrcDCF: 1 },
        new Date('2024-03-10T00:00:00Z'),
      ),
    ).not.toThrow();
  });
});
