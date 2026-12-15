import type { ColumnSpec } from "../../utils/sql-columns.js";

export const REFERRAL_FORM_TABLE = "dbo.stblReferralForm";
export const REGION_TABLE = "dbo.stblReportingRegion";
export const ETHNICITY_TABLE = "dbo.slstEthnicity";
export const SUPERVISORY_UNION_TABLE = "dbo.slstSU";

/**
 * Legacy value stored in FormType (the column default). slstFormNames and the
 * loop views (sqryFormListA / sqryFormListComplete) expect the literal 'Referral'.
 */
export const REFERRAL_FORM_TYPE = "Referral";

/**
 * Column types drive both payload validation and SQL parameter binding.
 * Text limits are the column sizes in characters (nvarchar bytes / 2).
 *
 * FormDate is not taken from the request: the loop views read the Referral
 * form's FormDate as the referral date, so it follows the Re-referral Date,
 * or the Referral Date when there is none.
 * InsertDate/InsertUser/LastUpdateDate/LastUpdateUser are left to the column
 * defaults and are never written from the API.
 */
export const COLUMNS = {
  // General Information
  Region: { kind: "int" },
  ReferralDate: { kind: "date" },
  ReReferralDate: { kind: "date" },
  MonthReporting: { kind: "int" },
  SU_id: { kind: "int" },
  SUName: { kind: "text", max: 50 },
  CountyCode: { kind: "text", max: 12 },
  Town: { kind: "text", max: 3 },

  // Service Coordinator
  FamilyIsSvcCord: { kind: "bit" },
  SvcCordFirstName: { kind: "text", max: 50 },
  SvcCordLastName: { kind: "text", max: 50 },
  SvcCordType: { kind: "int" },
  SvcCordOtherDesc: { kind: "text", max: 255 },

  // Child and Family Information
  Ethnicity: { kind: "int" },
  PrimaryLanguage: { kind: "int" },
  PrimaryLanguageOther: { kind: "text", max: 255 },
  SecondaryLanguage: { kind: "int" },
  SecondaryLanguageOther: { kind: "text", max: 255 },
  Custody: { kind: "int" },
  CAPTAReferral: { kind: "yesNo" },
  EducationalSurrogate: { kind: "int" },
  Medicaid: { kind: "bit" },
  Private: { kind: "bit" },
  NoInsurance: { kind: "bit" },
  CSHN: { kind: "int" },

  // Referral Source
  RefSrcCISIntake: { kind: "bit" },
  RefSrcPrimaryProv: { kind: "bit" },
  RefSrcChildCare: { kind: "bit" },
  RefSrcFamily: { kind: "bit" },
  RefSrcSchool: { kind: "bit" },
  RefSrcDCF: { kind: "bit" },
  RefSrcOther: { kind: "bit" },
  RefSrcOtherDesc: { kind: "text", max: 255 },
  NonEarlyIntervention: { kind: "bit" },

  // Referring Concerns
  RefConAll: { kind: "bit" },
  RefConAdaptive: { kind: "bit" },
  RefConCognitive: { kind: "bit" },
  RefConCommunication: { kind: "bit" },
  RefConMotor: { kind: "bit" },
  RefConSocial: { kind: "bit" },
  RefConScreening: { kind: "bit" },
  RefConOther: { kind: "bit" },
  RefConOtherDesc: { kind: "text", max: 255 },
} as const satisfies Record<string, ColumnSpec>;

export type WritableColumn = keyof typeof COLUMNS;

/** Columns the repository writes: the request columns plus FormDate. */
export const SAVED_COLUMNS = {
  ...COLUMNS,
  FormDate: { kind: "date" },
} as const satisfies Record<string, ColumnSpec>;

/** Same codes as dbo.slstSvcCordType. */
export const SVC_CORD_TYPE = [
  { code: 1, label: "EI" },
  { code: 2, label: "School" },
  { code: 3, label: "Other" },
] as const;

export const SVC_CORD_TYPE_OTHER = 3;

/**
 * Primary and Secondary Language. GetReferralForms_rpt reads 1 as English and
 * 2 as the "Other" text; NULL means no language was entered.
 */
export const LANGUAGE = [
  { code: 1, label: "English" },
  { code: 2, label: "Other" },
] as const;

export const LANGUAGE_OTHER = 2;

/** Access Yes/No values, as read by the COS and Active reports. */
export const YES_NO = [
  { code: -1, label: "Yes" },
  { code: 0, label: "No" },
] as const;

/*
 * Custody, Educational Surrogate and CSHN have no lookup table and no report
 * decodes them, so these codes follow the order of the options on the legacy
 * form and still need to be confirmed against the Access form. They are only
 * offered as options: the API does not restrict the saved values, so a code
 * that differs on an older form is kept.
 */
export const CUSTODY = [
  { code: 1, label: "Parent" },
  { code: 2, label: "Guardian/Foster Parent" },
  { code: 3, label: "DCF Family Services CAPTA" },
  { code: 4, label: "DCF Family Services NOT CAPTA" },
] as const;

export const EDUCATIONAL_SURROGATE = [
  { code: 1, label: "Yes" },
  { code: 2, label: "No" },
  { code: 3, label: "Requested" },
] as const;

export const CSHN = YES_NO;

/** Source(s) of Referral, in the order shown on the legacy form. */
export const REFERRAL_SOURCES = [
  { column: "RefSrcCISIntake", label: "Children's Integrated Services Intake Team" },
  { column: "RefSrcSchool", label: "School/EEE" },
  { column: "RefSrcPrimaryProv", label: "Primary Health Care Provider" },
  { column: "RefSrcDCF", label: "DCF - Family Services" },
  { column: "RefSrcChildCare", label: "Child Care Program/EHS/HS/PCC" },
  { column: "RefSrcFamily", label: "Family (includes Foster Parents)" },
  { column: "RefSrcOther", label: "Other" },
] as const satisfies readonly { column: WritableColumn; label: string }[];

/** Referring Concern(s), in the order shown on the legacy form. */
export const REFERRING_CONCERNS = [
  { column: "RefConAll", label: "All Developmental Areas" },
  { column: "RefConAdaptive", label: "Adaptive" },
  { column: "RefConCognitive", label: "Cognitive" },
  { column: "RefConCommunication", label: "Communication (Speech/Language)" },
  { column: "RefConSocial", label: "Social/Emotional" },
  { column: "RefConScreening", label: "On-going Screening" },
  { column: "RefConOther", label: "Other" },
  { column: "RefConMotor", label: "Motor" },
] as const satisfies readonly { column: WritableColumn; label: string }[];

/**
 * A free-text column that only applies when another field has a given value.
 * When it doesn't apply it is cleared; when it does, it is required.
 */
export const DEPENDENT_TEXT = [
  {
    column: "SvcCordOtherDesc",
    when: { column: "SvcCordType", equals: SVC_CORD_TYPE_OTHER },
    message: "Describe the Other service coordinator",
  },
  {
    column: "PrimaryLanguageOther",
    when: { column: "PrimaryLanguage", equals: LANGUAGE_OTHER },
    message: "Enter the other primary language",
  },
  {
    column: "SecondaryLanguageOther",
    when: { column: "SecondaryLanguage", equals: LANGUAGE_OTHER },
    message: "Enter the other secondary language",
  },
  {
    column: "RefSrcOtherDesc",
    when: { column: "RefSrcOther", equals: true },
    message: "Describe the Other referral source",
  },
  {
    column: "RefConOtherDesc",
    when: { column: "RefConOther", equals: true },
    message: "Describe the Other referring concern",
  },
] as const satisfies readonly {
  column: WritableColumn;
  when: { column: WritableColumn; equals: number | boolean };
  message: string;
}[];
