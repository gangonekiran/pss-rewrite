import { describe, expect, it } from 'vitest';

import { DEFAULT_REFERRAL_FORM_VALUES } from '../../../types/referral-form';
import { defaultsToValues, recordToValues, valuesToPayload } from './referral-form.mappers';

const unions = {
  supervisoryUnions: [{ code: 9001, label: 'North Valley SU', inactive: false }],
};

const record = {
  ID: 10,
  Region: 3,
  ReferralDate: '2026-02-02 00:00:00',
  ReReferralDate: '2026-06-01 00:00:00',
  MonthReporting: 11,
  Town: 'T01 ',
  SU_id: 9001,
  SUName: 'North Valley SU',
  CountyCode: '01',
  FamilyIsSvcCord: true,
  SvcCordFirstName: 'Ann',
  SvcCordLastName: null,
  SvcCordType: 3,
  SvcCordOtherDesc: 'Nurse',
  Ethnicity: 1,
  PrimaryLanguage: 2,
  PrimaryLanguageOther: 'Nepali',
  SecondaryLanguage: null,
  Custody: 4,
  CAPTAReferral: -1,
  EducationalSurrogate: 3,
  Medicaid: 1,
  Private: false,
  NoInsurance: null,
  CSHN: 0,
  RefSrcFamily: true,
  RefSrcOther: -1,
  RefSrcOtherDesc: 'Hospital',
  NonEarlyIntervention: 'true',
  RefConMotor: '1',
};

describe('recordToValues', () => {
  it('turns a saved form into form values', () => {
    expect(recordToValues(record)).toEqual({
      ...DEFAULT_REFERRAL_FORM_VALUES,
      Region: 3,
      ReferralDate: '2026-02-02',
      MonthReporting: '11',
      Town: 'T01',
      SU_id: '9001',
      CountyCode: '01',
      FamilyIsSvcCord: true,
      SvcCordFirstName: 'Ann',
      SvcCordType: '3',
      SvcCordOtherDesc: 'Nurse',
      Ethnicity: '1',
      PrimaryLanguage: '2',
      PrimaryLanguageOther: 'Nepali',
      Custody: '4',
      EducationalSurrogate: '3',
      Medicaid: true,
      CSHN: '0',
      RefSrcFamily: true,
      RefSrcOther: true,
      RefSrcOtherDesc: 'Hospital',
      NonEarlyIntervention: true,
      RefConMotor: true,
    });
  });

  it('starts empty for a form with nothing saved', () => {
    expect(recordToValues({})).toEqual(DEFAULT_REFERRAL_FORM_VALUES);
  });

  it('ignores codes that are not whole numbers', () => {
    expect(recordToValues({ Custody: 'abc', SvcCordType: '' }).Custody).toBe('');
  });
});

describe('defaultsToValues', () => {
  it('uses the default region', () => {
    expect(defaultsToValues({ Region: 4 }, 1).Region).toBe(4);
  });

  it("falls back to the client's region, then to none", () => {
    expect(defaultsToValues({ Region: null }, 2).Region).toBe(2);
    expect(defaultsToValues(null, null).Region).toBe(0);
  });

  it('leaves every other field empty', () => {
    expect(defaultsToValues({ Region: 4 }, 1)).toEqual({
      ...DEFAULT_REFERRAL_FORM_VALUES,
      Region: 4,
    });
  });
});

describe('valuesToPayload', () => {
  it('sends codes as numbers, blank text as null and the union name', () => {
    const payload = valuesToPayload(recordToValues(record), unions);

    expect(payload).toMatchObject({
      Region: 3,
      ReferralDate: '2026-02-02',
      MonthReporting: 11,
      SU_id: 9001,
      SUName: 'North Valley SU',
      Town: 'T01',
      SvcCordLastName: null,
      SvcCordType: 3,
      SvcCordOtherDesc: 'Nurse',
      PrimaryLanguageOther: 'Nepali',
      SecondaryLanguage: null,
      CSHN: 0,
      RefSrcOther: true,
      RefSrcOtherDesc: 'Hospital',
      NonEarlyIntervention: true,
    });
  });

  it('does not send ReReferralDate, CAPTAReferral, FormDate or FormType', () => {
    const payload = valuesToPayload(recordToValues(record), unions);

    for (const key of ['ReReferralDate', 'CAPTAReferral', 'FormDate', 'FormType', 'ID']) {
      expect(payload).not.toHaveProperty(key);
    }
  });

  it('clears Other descriptions that no longer apply', () => {
    const payload = valuesToPayload(
      {
        ...DEFAULT_REFERRAL_FORM_VALUES,
        SvcCordType: '1',
        SvcCordOtherDesc: 'x',
        PrimaryLanguage: '1',
        PrimaryLanguageOther: 'x',
        SecondaryLanguageOther: 'x',
        RefSrcOtherDesc: 'x',
        RefConOtherDesc: 'x',
      },
      unions,
    );

    expect(payload).toMatchObject({
      SvcCordOtherDesc: null,
      PrimaryLanguageOther: null,
      SecondaryLanguageOther: null,
      RefSrcOtherDesc: null,
      RefConOtherDesc: null,
    });
  });

  it('keeps the other secondary language and concern when Other is chosen', () => {
    const payload = valuesToPayload(
      {
        ...DEFAULT_REFERRAL_FORM_VALUES,
        SecondaryLanguage: '2',
        SecondaryLanguageOther: ' Somali ',
        RefConOther: true,
        RefConOtherDesc: 'Feeding',
      },
      unions,
    );

    expect(payload).toMatchObject({ SecondaryLanguageOther: 'Somali', RefConOtherDesc: 'Feeding' });
  });

  it('sends no date and no union name when they are empty', () => {
    const payload = valuesToPayload(DEFAULT_REFERRAL_FORM_VALUES, unions);

    expect(payload).toMatchObject({ ReferralDate: null, SU_id: null, SUName: null });
  });

  it('leaves the union name out when the union is not in the list', () => {
    const payload = valuesToPayload({ ...DEFAULT_REFERRAL_FORM_VALUES, SU_id: '7777' }, unions);

    expect(payload.SU_id).toBe(7777);
    expect(payload).not.toHaveProperty('SUName');
  });
});
