import type { ReactNode } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { render } from 'vitest-browser-react';

import {
  DEFAULT_REFERRAL_FORM_VALUES,
  type ReferralFormOptions,
  type ReferralFormValues,
} from '../../types/referral-form';
import Harness, { type Errors } from './TestHarness';

/** Matches a field's label with or without the required "*" that Field / FieldGroup add. */
export const field = (text: string) =>
  new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\*?$`);

export const options: ReferralFormOptions = {
  svcCordType: [
    { code: 1, label: 'EI' },
    { code: 2, label: 'School' },
    { code: 3, label: 'Other' },
  ],
  language: [
    { code: 1, label: 'English' },
    { code: 2, label: 'Other' },
  ],
  yesNo: [
    { code: -1, label: 'Yes' },
    { code: 0, label: 'No' },
  ],
  custody: [
    { code: 1, label: 'Parent' },
    { code: 2, label: 'Guardian/Foster Parent' },
    { code: 3, label: 'DCF Family Services CAPTA' },
    { code: 4, label: 'DCF Family Services NOT CAPTA' },
  ],
  educationalSurrogate: [
    { code: 1, label: 'Yes' },
    { code: 2, label: 'No' },
    { code: 3, label: 'Requested' },
  ],
  cshn: [
    { code: -1, label: 'Yes' },
    { code: 0, label: 'No' },
  ],
  ethnicity: [
    { code: 1, label: 'Hispanic or Latino' },
    { code: 3, label: 'Asian' },
  ],
  supervisoryUnions: [
    { code: 9001, label: 'North Valley SU', inactive: false },
    { code: 9002, label: 'Central Valley SU', inactive: false },
    { code: 9009, label: 'Old Valley SU', inactive: true },
  ],
  referralSources: [
    { column: 'RefSrcCISIntake', label: "Children's Integrated Services Intake Team" },
    { column: 'RefSrcSchool', label: 'School/EEE' },
    { column: 'RefSrcPrimaryProv', label: 'Primary Health Care Provider' },
    { column: 'RefSrcDCF', label: 'DCF - Family Services' },
    { column: 'RefSrcChildCare', label: 'Child Care Program/EHS/HS/PCC' },
    { column: 'RefSrcFamily', label: 'Family (includes Foster Parents)' },
    { column: 'RefSrcOther', label: 'Other' },
  ],
  referringConcerns: [
    { column: 'RefConAll', label: 'All Developmental Areas' },
    { column: 'RefConAdaptive', label: 'Adaptive' },
    { column: 'RefConCognitive', label: 'Cognitive' },
    { column: 'RefConCommunication', label: 'Communication (Speech/Language)' },
    { column: 'RefConSocial', label: 'Social/Emotional' },
    { column: 'RefConScreening', label: 'On-going Screening' },
    { column: 'RefConOther', label: 'Other' },
    { column: 'RefConMotor', label: 'Motor' },
  ],
};

export const towns = [
  { Town: 'T01', TownName: 'Northtown', SU_id: 9001, CountyCode: '01', CountyName: 'North County' },
  { Town: 'T02', TownName: 'Midtown', SU_id: 9002, CountyCode: '02', CountyName: 'Central County' },
  { Town: 'T03', TownName: 'Notown', SU_id: null, CountyCode: null, CountyName: null },
];

/**
 * Renders a section inside a react-hook-form provider, as ReferralFormPage does.
 * `values` are merged into the empty form; `errors` are set as if validation had failed.
 */
export async function renderInForm(
  ui: ReactNode,
  { values = {}, errors }: { values?: Partial<ReferralFormValues>; errors?: Errors } = {},
) {
  let methods: UseFormReturn<ReferralFormValues> | undefined;

  const screen = await render(
    <Harness
      defaultValues={{ ...DEFAULT_REFERRAL_FORM_VALUES, ...values }}
      errors={errors}
      onReady={(m) => {
        methods = m;
      }}
    >
      {ui}
    </Harness>,
  );

  return {
    screen,
    getValues: () => {
      if (!methods) throw new Error('Form is not ready');
      return methods.getValues();
    },
  };
}

/** Checkboxes and radios are clicked through the DOM; coordinate clicks miss them in the scaled runner. */
export function click(locator: { element: () => Element }) {
  (locator.element() as HTMLInputElement).click();
}
