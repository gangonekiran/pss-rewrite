import { describe, expect, it } from 'vitest';

import {
  COLUMNS,
  CSHN,
  CUSTODY,
  EDUCATIONAL_SURROGATE,
  SUPERVISORY_UNION_TABLE,
  DEPENDENT_TEXT,
  ETHNICITY_TABLE,
  LANGUAGE,
  LANGUAGE_OTHER,
  REFERRAL_FORM_TABLE,
  REFERRAL_FORM_TYPE,
  REFERRAL_SOURCES,
  REFERRING_CONCERNS,
  REGION_TABLE,
  SAVED_COLUMNS,
  SVC_CORD_TYPE,
  SVC_CORD_TYPE_OTHER,
  YES_NO,
} from './referral-form.config.js';

describe('Referral Form config - tables and form type', () => {
  it('points at the dbCDD tables', () => {
    expect(REFERRAL_FORM_TABLE).toBe('dbo.stblReferralForm');
    expect(REGION_TABLE).toBe('dbo.stblReportingRegion');
    expect(ETHNICITY_TABLE).toBe('dbo.slstEthnicity');
    expect(SUPERVISORY_UNION_TABLE).toBe('dbo.slstSU');
  });

  it('uses the legacy FormType literal, which fits the nvarchar(12) column', () => {
    expect(REFERRAL_FORM_TYPE).toBe('Referral');
    expect(REFERRAL_FORM_TYPE.length).toBeLessThanOrEqual(12);
  });
});

describe('Referral Form config - writable columns', () => {
  it('never takes keys, FormDate, FormType or audit columns from the request', () => {
    for (const column of [
      'ID',
      'ChildID',
      'FormDate',
      'FormType',
      'InsertDate',
      'InsertUser',
      'LastUpdateDate',
      'LastUpdateUser',
      'SSMA_TimeStamp',
    ]) {
      expect(COLUMNS).not.toHaveProperty(column);
    }
  });

  it('saves FormDate as a date in addition to the request columns', () => {
    expect(SAVED_COLUMNS).toEqual({ ...COLUMNS, FormDate: { kind: 'date' } });
  });

  it('limits text to the column sizes', () => {
    expect(COLUMNS.SUName).toEqual({ kind: 'text', max: 50 });
    expect(COLUMNS.CountyCode).toEqual({ kind: 'text', max: 12 });
    expect(COLUMNS.Town).toEqual({ kind: 'text', max: 3 });
    expect(COLUMNS.SvcCordFirstName).toEqual({ kind: 'text', max: 50 });
    expect(COLUMNS.SvcCordLastName).toEqual({ kind: 'text', max: 50 });
    for (const column of [
      'SvcCordOtherDesc',
      'PrimaryLanguageOther',
      'SecondaryLanguageOther',
      'RefSrcOtherDesc',
      'RefConOtherDesc',
    ] as const) {
      expect(COLUMNS[column]).toEqual({ kind: 'text', max: 255 });
    }
  });

  it('stores CAPTAReferral as an Access Yes/No', () => {
    expect(COLUMNS.CAPTAReferral).toEqual({ kind: 'yesNo' });
    expect(YES_NO.map((o) => o.code)).toEqual([-1, 0]);
  });
});

describe('Referral Form config - option lists', () => {
  it('matches slstSvcCordType', () => {
    expect(SVC_CORD_TYPE.map((o) => o.code)).toEqual([1, 2, 3]);
    expect(SVC_CORD_TYPE_OTHER).toBe(3);
  });

  it('uses 1 English and 2 Other for languages', () => {
    expect(LANGUAGE).toEqual([
      { code: 1, label: 'English' },
      { code: 2, label: 'Other' },
    ]);
    expect(LANGUAGE_OTHER).toBe(2);
  });

  it('lists every referral source and concern column once, all as bits', () => {
    const sources = REFERRAL_SOURCES.map((s) => s.column);
    const concerns = REFERRING_CONCERNS.map((s) => s.column);

    expect(new Set(sources).size).toBe(6);
    expect(new Set(concerns).size).toBe(8);
    for (const column of [...sources, ...concerns]) {
      expect(COLUMNS[column]).toEqual({ kind: 'bit' });
    }
  });

  it('only makes writable text columns depend on writable fields', () => {
    for (const dep of DEPENDENT_TEXT) {
      expect(COLUMNS[dep.column].kind).toBe('text');
      expect(COLUMNS).toHaveProperty(dep.when.column);
    }
  });

  it('lists the legacy Custody, Educational Surrogate and CSHN options', () => {
    expect(CUSTODY.map((o) => o.label)).toEqual([
      'Parent',
      'Guardian/Foster Parent',
      'DCF Family Services CAPTA',
      'DCF Family Services NOT CAPTA',
    ]);
    expect(EDUCATIONAL_SURROGATE.map((o) => o.label)).toEqual(['Yes', 'No', 'Requested']);
    expect(CSHN).toBe(YES_NO);
  });
});
