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
  options: Pick<ReferralFormOptions, 'referringConcerns'>;
}

export default function ReferringConcerns({ options }: Props) {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<ReferralFormValues>();
  const id = useId();

  const other = useWatch({ control, name: 'RefConOther' });

  return (
    <Section title="Referring Concern(s)">
      <FieldGroup label="Concerns (check all that apply)">
        <div className="mt-2 grid grid-cols-1 gap-2 md:grid-cols-2">
          {options.referringConcerns.map((o) => (
            <label key={o.column} className={optionClass}>
              <input type="checkbox" {...register(o.column)} className={checkboxClass} />
              <span>{o.label}</span>
            </label>
          ))}
        </div>
      </FieldGroup>

      {other && (
        <div className="mt-3 max-w-md">
          <Field
            id={`${id}-other`}
            label="Other referring concern"
            required
            error={errors.RefConOtherDesc?.message}
          >
            <input
              id={`${id}-other`}
              type="text"
              maxLength={TEXT_LIMITS.RefConOtherDesc}
              {...register('RefConOtherDesc')}
              className={inputClass}
            />
          </Field>
        </div>
      )}
    </Section>
  );
}
