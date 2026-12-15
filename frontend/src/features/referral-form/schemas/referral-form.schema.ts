import { z } from 'zod';

import {
  LANGUAGE_OTHER,
  REFERRAL_SOURCE_COLUMNS,
  SVC_CORD_TYPE_OTHER,
  TEXT_LIMITS,
  type ReferralFormValues,
} from '../../../types/referral-form';
import { isCalendarDate, toDateInput } from '../../../utils/date';

const date = z.string().refine((value) => !value || isCalendarDate(value), 'Enter a valid date.');

const text = (max: number) =>
  z.string().refine((value) => value.trim().length <= max, `Must be ${max} characters or fewer.`);

/** Field-level rules plus the cross-field rules the API also enforces. */
export function createReferralFormSchema(dob: unknown) {
  const dobDate = toDateInput(dob);

  return z
    .object({
      Region: z.number().int().min(1, 'Region is required.'),
      ReferralDate: date.refine(Boolean, 'Date of Referral is required.'),
      MonthReporting: z.string(),
      Town: z.string(),
      SU_id: z.string(),
      CountyCode: z.string(),
      FamilyIsSvcCord: z.boolean(),
      SvcCordFirstName: text(TEXT_LIMITS.SvcCordFirstName),
      SvcCordLastName: text(TEXT_LIMITS.SvcCordLastName),
      SvcCordType: z.string(),
      SvcCordOtherDesc: text(TEXT_LIMITS.SvcCordOtherDesc),
      Ethnicity: z.string(),
      PrimaryLanguage: z.string(),
      PrimaryLanguageOther: text(TEXT_LIMITS.PrimaryLanguageOther),
      SecondaryLanguage: z.string(),
      SecondaryLanguageOther: text(TEXT_LIMITS.SecondaryLanguageOther),
      Custody: z.string(),
      EducationalSurrogate: z.string(),
      Medicaid: z.boolean(),
      Private: z.boolean(),
      NoInsurance: z.boolean(),
      CSHN: z.string(),
      RefSrcCISIntake: z.boolean(),
      RefSrcSchool: z.boolean(),
      RefSrcPrimaryProv: z.boolean(),
      RefSrcDCF: z.boolean(),
      RefSrcChildCare: z.boolean(),
      RefSrcFamily: z.boolean(),
      RefSrcOther: z.boolean(),
      RefSrcOtherDesc: text(TEXT_LIMITS.RefSrcOtherDesc),
      NonEarlyIntervention: z.boolean(),
      RefConAll: z.boolean(),
      RefConAdaptive: z.boolean(),
      RefConCognitive: z.boolean(),
      RefConCommunication: z.boolean(),
      RefConSocial: z.boolean(),
      RefConScreening: z.boolean(),
      RefConOther: z.boolean(),
      RefConMotor: z.boolean(),
      RefConOtherDesc: text(TEXT_LIMITS.RefConOtherDesc),
    })
    .superRefine((v, ctx) => {
      const issue = (path: keyof ReferralFormValues, message: string) =>
        ctx.addIssue({ code: 'custom', path: [path], message });
      const blank = (value: string) => value.trim() === '';

      const referral = isCalendarDate(v.ReferralDate) ? v.ReferralDate : '';
      if (referral && dobDate && referral < dobDate) {
        issue('ReferralDate', 'Date of Referral cannot be before Date of Birth.');
      }

      if (v.SvcCordType === SVC_CORD_TYPE_OTHER && blank(v.SvcCordOtherDesc)) {
        issue('SvcCordOtherDesc', 'Describe the Other service coordinator.');
      }
      if (v.PrimaryLanguage === LANGUAGE_OTHER && blank(v.PrimaryLanguageOther)) {
        issue('PrimaryLanguageOther', 'Enter the other primary language.');
      }
      if (v.SecondaryLanguage === LANGUAGE_OTHER && blank(v.SecondaryLanguageOther)) {
        issue('SecondaryLanguageOther', 'Enter the other secondary language.');
      }

      // The group's message is shown on its first checkbox.
      if (!REFERRAL_SOURCE_COLUMNS.some((column) => v[column])) {
        issue('RefSrcCISIntake', 'Select at least one Source of Referral.');
      }
      if (v.RefSrcOther && blank(v.RefSrcOtherDesc)) {
        issue('RefSrcOtherDesc', 'Describe the Other referral source.');
      }
      if (v.RefConOther && blank(v.RefConOtherDesc)) {
        issue('RefConOtherDesc', 'Describe the Other referring concern.');
      }
    });
}
