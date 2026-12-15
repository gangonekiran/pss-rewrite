import { useId } from 'react';
import { useFormContext, useWatch, type Path } from 'react-hook-form';

import {
  Field,
  FieldGroup,
  inputClass,
  optionClass,
  radioClass,
  Section,
  selectClass,
} from '../../common-info';
import {
  LANGUAGE_OTHER,
  TEXT_LIMITS,
  type ReferralFormOptions,
  type ReferralFormValues,
} from '../../../types/referral-form';
import {
  checkboxClass,
  toSelectOptions,
  withSavedValue,
  type SelectOption,
} from '../utils/referral-form.options';

interface Props {
  options: ReferralFormOptions;
}

type RadioField = 'Ethnicity' | 'Custody' | 'EducationalSurrogate' | 'CSHN';
type LanguageField = 'PrimaryLanguage' | 'SecondaryLanguage';

const INSURANCE: { name: Path<ReferralFormValues>; label: string }[] = [
  { name: 'Medicaid', label: 'Medicaid' },
  { name: 'Private', label: 'Private' },
  { name: 'NoInsurance', label: 'No Insurance' },
];

function Radios({
  name,
  list,
  columns = 'md:grid-cols-3',
}: {
  name: RadioField;
  list: SelectOption[];
  columns?: string;
}) {
  const { register } = useFormContext<ReferralFormValues>();

  return (
    <div className={`mt-2 grid grid-cols-1 gap-2 ${columns}`}>
      {list.map((o) => (
        <label key={o.value} className={optionClass}>
          <input type="radio" value={o.value} {...register(name)} className={radioClass} />
          <span>{o.label}</span>
        </label>
      ))}
    </div>
  );
}

function Language({
  name,
  label,
  value,
  options,
}: {
  name: LanguageField;
  label: string;
  value: string;
  options: ReferralFormOptions['language'];
}) {
  const {
    register,
    formState: { errors },
  } = useFormContext<ReferralFormValues>();
  const id = useId();
  const other = name === 'PrimaryLanguage' ? 'PrimaryLanguageOther' : 'SecondaryLanguageOther';
  const list = withSavedValue(toSelectOptions(options), value);

  return (
    <div className="space-y-3">
      <Field id={`${id}-language`} label={label}>
        <select id={`${id}-language`} {...register(name)} className={selectClass}>
          <option value="">Select...</option>
          {list.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </Field>
      {value === LANGUAGE_OTHER && (
        <Field
          id={`${id}-other`}
          label={`Other ${label.toLowerCase()}`}
          required
          error={errors[other]?.message}
        >
          <input
            id={`${id}-other`}
            type="text"
            maxLength={TEXT_LIMITS[other]}
            {...register(other)}
            className={inputClass}
          />
        </Field>
      )}
    </div>
  );
}

export default function ChildFamilyInformation({ options }: Props) {
  const { register, control } = useFormContext<ReferralFormValues>();

  const [ethnicity, primary, secondary, custody, surrogate, cshn] = useWatch({
    control,
    name: [
      'Ethnicity',
      'PrimaryLanguage',
      'SecondaryLanguage',
      'Custody',
      'EducationalSurrogate',
      'CSHN',
    ],
  });

  return (
    <Section title="Child and Family Information">
      <FieldGroup label="Ethnicity (choose one)">
        {options.ethnicity.length || ethnicity ? (
          <Radios
            name="Ethnicity"
            list={withSavedValue(toSelectOptions(options.ethnicity), ethnicity)}
          />
        ) : (
          <p className="mt-2 text-sm text-gray-500">No ethnicity options are available.</p>
        )}
      </FieldGroup>

      <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
        <Language
          name="PrimaryLanguage"
          label="Primary Language"
          value={primary}
          options={options.language}
        />
        <Language
          name="SecondaryLanguage"
          label="Secondary Language"
          value={secondary}
          options={options.language}
        />
      </div>

      <div className="mt-5">
        <FieldGroup label="Custody">
          <Radios
            name="Custody"
            list={withSavedValue(toSelectOptions(options.custody), custody)}
            columns="md:grid-cols-2"
          />
        </FieldGroup>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-3">
        <FieldGroup label="Educational Surrogate">
          <Radios
            name="EducationalSurrogate"
            list={withSavedValue(toSelectOptions(options.educationalSurrogate), surrogate)}
          />
        </FieldGroup>

        <FieldGroup label="Insurance Enrollment (check all that apply)">
          <div className="mt-2 grid grid-cols-1 gap-2 md:grid-cols-3">
            {INSURANCE.map((o) => (
              <label key={o.name} className={optionClass}>
                <input type="checkbox" {...register(o.name)} className={checkboxClass} />
                <span>{o.label}</span>
              </label>
            ))}
          </div>
        </FieldGroup>

        <FieldGroup label="Enrolled in (receiving services from) CSHN">
          <Radios
            name="CSHN"
            list={withSavedValue(toSelectOptions(options.cshn), cshn)}
            columns="md:grid-cols-2"
          />
        </FieldGroup>
      </div>
    </Section>
  );
}
