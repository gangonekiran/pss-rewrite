export interface ReferralFormClient {
  ChildID: number;
  Region: number | null;
  LastName: string | null;
  FirstName: string | null;
  SS: string | null;
  DOB: string | null;
}

/** A stblReferralForm row as returned by /api/referral-forms. */
export interface ReferralFormRecord {
  ID?: number;
  ChildID?: number;
  FormDate?: string | null;
  FormType?: string | null;
  Region?: number | null;
  ReferralDate?: string | null;
  ReReferralDate?: string | null;
  [key: string]: unknown;
}

export interface ReferralFormResponse {
  client: ReferralFormClient;
  forms: ReferralFormRecord[];
}

/** Region for a new form. */
export interface ReferralFormDefaults {
  Region: number | null;
}

export interface CodeOption {
  code: number;
  label: string;
}

export interface SupervisoryUnionOption extends CodeOption {
  inactive: boolean;
}

export type ReferralSourceColumn =
  | 'RefSrcCISIntake'
  | 'RefSrcSchool'
  | 'RefSrcPrimaryProv'
  | 'RefSrcDCF'
  | 'RefSrcChildCare'
  | 'RefSrcFamily'
  | 'RefSrcOther';

export type ReferringConcernColumn =
  | 'RefConAll'
  | 'RefConAdaptive'
  | 'RefConCognitive'
  | 'RefConCommunication'
  | 'RefConSocial'
  | 'RefConScreening'
  | 'RefConOther'
  | 'RefConMotor';

export interface ColumnOption<T extends string> {
  column: T;
  label: string;
}

export interface ReferralFormOptions {
  svcCordType: CodeOption[];
  language: CodeOption[];
  yesNo: CodeOption[];
  custody: CodeOption[];
  educationalSurrogate: CodeOption[];
  cshn: CodeOption[];
  ethnicity: CodeOption[];
  supervisoryUnions: SupervisoryUnionOption[];
  referralSources: ColumnOption<ReferralSourceColumn>[];
  referringConcerns: ColumnOption<ReferringConcernColumn>[];
}

/**
 * react-hook-form model. Radios and selects hold strings ('' = nothing chosen);
 * mapping to and from the API is in referral-form.mappers.ts.
 */
export interface ReferralFormValues {
  // General Information
  Region: number;
  ReferralDate: string;
  MonthReporting: string;
  Town: string;
  SU_id: string;
  CountyCode: string;

  // Service Coordinator
  FamilyIsSvcCord: boolean;
  SvcCordFirstName: string;
  SvcCordLastName: string;
  SvcCordType: string;
  SvcCordOtherDesc: string;

  // Child and Family Information
  Ethnicity: string;
  PrimaryLanguage: string;
  PrimaryLanguageOther: string;
  SecondaryLanguage: string;
  SecondaryLanguageOther: string;
  Custody: string;
  EducationalSurrogate: string;
  Medicaid: boolean;
  Private: boolean;
  NoInsurance: boolean;
  CSHN: string;

  // Referral Source
  RefSrcCISIntake: boolean;
  RefSrcSchool: boolean;
  RefSrcPrimaryProv: boolean;
  RefSrcDCF: boolean;
  RefSrcChildCare: boolean;
  RefSrcFamily: boolean;
  RefSrcOther: boolean;
  RefSrcOtherDesc: string;
  NonEarlyIntervention: boolean;

  // Referring Concerns
  RefConAll: boolean;
  RefConAdaptive: boolean;
  RefConCognitive: boolean;
  RefConCommunication: boolean;
  RefConSocial: boolean;
  RefConScreening: boolean;
  RefConOther: boolean;
  RefConMotor: boolean;
  RefConOtherDesc: string;
}

export const DEFAULT_REFERRAL_FORM_VALUES: ReferralFormValues = {
  Region: 0,
  ReferralDate: '',
  MonthReporting: '',
  Town: '',
  SU_id: '',
  CountyCode: '',
  FamilyIsSvcCord: false,
  SvcCordFirstName: '',
  SvcCordLastName: '',
  SvcCordType: '',
  SvcCordOtherDesc: '',
  Ethnicity: '',
  PrimaryLanguage: '',
  PrimaryLanguageOther: '',
  SecondaryLanguage: '',
  SecondaryLanguageOther: '',
  Custody: '',
  EducationalSurrogate: '',
  Medicaid: false,
  Private: false,
  NoInsurance: false,
  CSHN: '',
  RefSrcCISIntake: false,
  RefSrcSchool: false,
  RefSrcPrimaryProv: false,
  RefSrcDCF: false,
  RefSrcChildCare: false,
  RefSrcFamily: false,
  RefSrcOther: false,
  RefSrcOtherDesc: '',
  NonEarlyIntervention: false,
  RefConAll: false,
  RefConAdaptive: false,
  RefConCognitive: false,
  RefConCommunication: false,
  RefConSocial: false,
  RefConScreening: false,
  RefConOther: false,
  RefConMotor: false,
  RefConOtherDesc: '',
};

/** Same codes as the API: 3 = Other service coordinator, 2 = Other language. */
export const SVC_CORD_TYPE_OTHER = '3';
export const LANGUAGE_OTHER = '2';

export const REFERRAL_SOURCE_COLUMNS: readonly ReferralSourceColumn[] = [
  'RefSrcCISIntake',
  'RefSrcSchool',
  'RefSrcPrimaryProv',
  'RefSrcDCF',
  'RefSrcChildCare',
  'RefSrcFamily',
  'RefSrcOther',
];

export const REFERRING_CONCERN_COLUMNS: readonly ReferringConcernColumn[] = [
  'RefConAll',
  'RefConAdaptive',
  'RefConCognitive',
  'RefConCommunication',
  'RefConSocial',
  'RefConScreening',
  'RefConOther',
  'RefConMotor',
];

/** MonthReporting holds the month number. */
export const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
].map((label, i) => ({ code: i + 1, label }));

/** Column sizes in characters, the same limits the API checks. */
export const TEXT_LIMITS = {
  SvcCordFirstName: 50,
  SvcCordLastName: 50,
  SvcCordOtherDesc: 255,
  PrimaryLanguageOther: 255,
  SecondaryLanguageOther: 255,
  RefSrcOtherDesc: 255,
  RefConOtherDesc: 255,
} as const;
