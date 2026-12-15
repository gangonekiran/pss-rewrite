import { useId } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';

import { Field, FieldGroup, inputClass, optionClass, Section } from '../../common-info';
import {
  TEXT_LIMITS,
  type ReferralFormOptions,
  type ReferralFormValues,
} from '../../../types/referral-form';
import { checkboxClass } from '../utils/referral-form.options';

interface Props {
  options: Pick<ReferralFormOptions, 'referralSources'>;
}

export default function ReferralSource({ options }: Props) {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<ReferralFormValues>();
  const id = useId();

  const other = useWatch({ control, name: 'RefSrcOther' });

  return (
    <Section
      title="Referral Source"
      description="Who referred the child. Choose every kind of source that applies."
    >
      <FieldGroup
        label="Source(s) of Referral (check all that apply)"
        required
        error={errors.RefSrcCISIntake?.message}
      >
        <div className="mt-2 grid grid-cols-1 gap-2 md:grid-cols-2">
          {options.referralSources.map((o) => (
            <label key={o.column} className={optionClass}>
              <input type="checkbox" {...register(o.column)} className={checkboxClass} />
              <span>{o.label}</span>
            </label>
          ))}
          <label className={optionClass}>
            <input
              type="checkbox"
              {...register('NonEarlyIntervention')}
              className={checkboxClass}
            />
            <span>Non Medicaid, Non EI</span>
          </label>
        </div>
      </FieldGroup>

      {other && (
        <div className="mt-3 max-w-md">
          <Field
            id={`${id}-other`}
            label="Other referral source"
            required
            error={errors.RefSrcOtherDesc?.message}
          >
            <input
              id={`${id}-other`}
              type="text"
              maxLength={TEXT_LIMITS.RefSrcOtherDesc}
              {...register('RefSrcOtherDesc')}
              className={inputClass}
            />
          </Field>
        </div>
      )}
    </Section>
  );
}
