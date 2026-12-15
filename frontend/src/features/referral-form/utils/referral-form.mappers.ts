import {
  DEFAULT_REFERRAL_FORM_VALUES,
  LANGUAGE_OTHER,
  REFERRAL_SOURCE_COLUMNS,
  REFERRING_CONCERN_COLUMNS,
  SVC_CORD_TYPE_OTHER,
  type ReferralFormDefaults,
  type ReferralFormOptions,
  type ReferralFormRecord,
  type ReferralFormValues,
} from '../../../types/referral-form';
import { toDateInput } from '../../../utils/date';

/** Fields stored as a whole-number code and shown as a radio or select. */
const CODE_FIELDS = [
  'MonthReporting',
  'SU_id',
  'SvcCordType',
  'Ethnicity',
  'PrimaryLanguage',
  'SecondaryLanguage',
  'Custody',
  'EducationalSurrogate',
  'CSHN',
] as const;

const TEXT_FIELDS = [
  'Town',
  'CountyCode',
  'SvcCordFirstName',
  'SvcCordLastName',
  'SvcCordOtherDesc',
  'PrimaryLanguageOther',
  'SecondaryLanguageOther',
  'RefSrcOtherDesc',
  'RefConOtherDesc',
] as const;

const BIT_FIELDS = [
  'FamilyIsSvcCord',
  'Medicaid',
  'Private',
  'NoInsurance',
  'NonEarlyIntervention',
  ...REFERRAL_SOURCE_COLUMNS,
  ...REFERRING_CONCERN_COLUMNS,
] as const;

/** A saved code as the string a radio or select holds ('' when there is none). */
function codeToValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return '';
  const n = Number(value);
  return Number.isInteger(n) ? String(n) : '';
}

/** bit columns come back as booleans, but older rows may hold 1 / -1. */
function bitToValue(value: unknown): boolean {
  return value === true || value === 1 || value === -1 || value === '1' || value === 'true';
}

export function recordToValues(form: ReferralFormRecord): ReferralFormValues {
  const values: ReferralFormValues = {
    ...DEFAULT_REFERRAL_FORM_VALUES,
    Region: Number(form.Region ?? 0),
    ReferralDate: toDateInput(form.ReferralDate),
  };

  for (const key of CODE_FIELDS) values[key] = codeToValue(form[key]);
  for (const key of TEXT_FIELDS) {
    const value = form[key];
    values[key] = value === null || value === undefined ? '' : String(value).trim();
  }
  for (const key of BIT_FIELDS) values[key] = bitToValue(form[key]);

  return values;
}

export function defaultsToValues(
  defaults: ReferralFormDefaults | null,
  clientRegion: unknown,
): ReferralFormValues {
  return {
    ...DEFAULT_REFERRAL_FORM_VALUES,
    Region: Number(defaults?.Region ?? clientRegion ?? 0),
  };
}

const code = (value: string) => (value === '' ? null : Number(value));
const text = (value: string) => value.trim() || null;

/**
 * Form model → API body. Other descriptions that no longer apply are sent as
 * null, as the API would clear them anyway.
 *
 * Not sent, so the saved values are kept: ReReferralDate and CAPTAReferral
 * (not on the form). FormDate and FormType are set by the API.
 */
export function valuesToPayload(
  values: ReferralFormValues,
  options: Pick<ReferralFormOptions, 'supervisoryUnions'>,
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    Region: values.Region,
    ReferralDate: values.ReferralDate || null,
  };

  for (const key of CODE_FIELDS) payload[key] = code(values[key]);
  for (const key of TEXT_FIELDS) payload[key] = text(values[key]);
  for (const key of BIT_FIELDS) payload[key] = values[key];

  if (values.SvcCordType !== SVC_CORD_TYPE_OTHER) payload.SvcCordOtherDesc = null;
  if (values.PrimaryLanguage !== LANGUAGE_OTHER) payload.PrimaryLanguageOther = null;
  if (values.SecondaryLanguage !== LANGUAGE_OTHER) payload.SecondaryLanguageOther = null;
  if (!values.RefSrcOther) payload.RefSrcOtherDesc = null;
  if (!values.RefConOther) payload.RefConOtherDesc = null;

  // SUName is stored beside SU_id. Leave it out when the union isn't in the list,
  // so an older form keeps the name it was saved with.
  if (values.SU_id === '') {
    payload.SUName = null;
  } else {
    const union = options.supervisoryUnions.find((u) => String(u.code) === values.SU_id);
    if (union) payload.SUName = union.label;
  }

  return payload;
}
