import { describe, expect, it } from 'vitest';

import {
  DEFAULT_REFERRAL_FORM_VALUES,
  type ReferralFormValues,
} from '../../../types/referral-form';
import { createReferralFormSchema } from './referral-form.schema';

const DOB = '2024-03-10T00:00:00.000Z';

const valid: ReferralFormValues = {
  ...DEFAULT_REFERRAL_FORM_VALUES,
  Region: 3,
  ReferralDate: '2026-02-02',
  RefSrcFamily: true,
};

/** Field → first error message, for the values given. */
function errors(values: ReferralFormValues, dob: unknown = DOB) {
  const result = createReferralFormSchema(dob).safeParse(values);
  if (result.success) return {};
  return Object.fromEntries(result.error.issues.map((i) => [String(i.path[0]), i.message]));
}

describe('createReferralFormSchema', () => {
  it('accepts a form with only the required answers', () => {
    expect(errors(valid)).toEqual({});
  });

  it('accepts a complete form', () => {
    expect(
      errors({
        ...valid,
        MonthReporting: '11',
        SvcCordType: '3',
        SvcCordOtherDesc: 'Nurse',
        PrimaryLanguage: '2',
        PrimaryLanguageOther: 'Nepali',
        SecondaryLanguage: '2',
        SecondaryLanguageOther: 'Somali',
        RefSrcOther: true,
        RefSrcOtherDesc: 'Hospital',
        RefConOther: true,
        RefConOtherDesc: 'Feeding',
      }),
    ).toEqual({});
  });

  it('requires the Region, the Date of Referral and a referral source', () => {
    expect(errors(DEFAULT_REFERRAL_FORM_VALUES)).toEqual({
      Region: 'Region is required.',
      ReferralDate: 'Date of Referral is required.',
      RefSrcCISIntake: 'Select at least one Source of Referral.',
    });
  });

  it('rejects an invalid Date of Referral', () => {
    expect(errors({ ...valid, ReferralDate: '2026-02-30' })).toEqual({
      ReferralDate: 'Enter a valid date.',
    });
  });

  it('rejects a Date of Referral before the Date of Birth', () => {
    expect(errors({ ...valid, ReferralDate: '2024-03-09' })).toEqual({
      ReferralDate: 'Date of Referral cannot be before Date of Birth.',
    });
  });

  it('accepts a Date of Referral on the Date of Birth, or with no DOB', () => {
    expect(errors({ ...valid, ReferralDate: '2024-03-10' })).toEqual({});
    expect(errors({ ...valid, ReferralDate: '2020-01-01' }, null)).toEqual({});
  });

  it.each([
    [{ SvcCordType: '3' }, 'SvcCordOtherDesc', 'Describe the Other service coordinator.'],
    [{ PrimaryLanguage: '2' }, 'PrimaryLanguageOther', 'Enter the other primary language.'],
    [
      { SecondaryLanguage: '2', SecondaryLanguageOther: '  ' },
      'SecondaryLanguageOther',
      'Enter the other secondary language.',
    ],
    [{ RefSrcOther: true }, 'RefSrcOtherDesc', 'Describe the Other referral source.'],
    [{ RefConOther: true }, 'RefConOtherDesc', 'Describe the Other referring concern.'],
  ] as const)('requires the Other text for %j', (change, path, message) => {
    expect(errors({ ...valid, ...change })).toEqual({ [path]: message });
  });

  it('does not need Other text when Other is not chosen', () => {
    expect(errors({ ...valid, SvcCordType: '1', PrimaryLanguage: '1' })).toEqual({});
  });

  it('accepts any one referral source', () => {
    expect(errors({ ...valid, RefSrcFamily: false, RefSrcDCF: true })).toEqual({});
  });

  it('does not count Non Medicaid, Non EI as a referral source', () => {
    expect(errors({ ...valid, RefSrcFamily: false, NonEarlyIntervention: true })).toEqual({
      RefSrcCISIntake: 'Select at least one Source of Referral.',
    });
  });

  it.each([
    ['SvcCordFirstName', 50],
    ['SvcCordLastName', 50],
    ['RefConOtherDesc', 255],
  ] as const)('limits %s to %i characters', (key, max) => {
    expect(errors({ ...valid, RefConOther: true, RefConOtherDesc: 'x', [key]: 'x'.repeat(max) })).toEqual(
      {},
    );
    expect(
      errors({ ...valid, RefConOther: true, RefConOtherDesc: 'x', [key]: 'x'.repeat(max + 1) }),
    ).toEqual({ [key]: `Must be ${max} characters or fewer.` });
  });
});
