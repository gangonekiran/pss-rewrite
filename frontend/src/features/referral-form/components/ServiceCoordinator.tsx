import { useId } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';

import { Field, FieldGroup, inputClass, optionClass, radioClass, SubSection } from '../../common-info';
import {
  SVC_CORD_TYPE_OTHER,
  TEXT_LIMITS,
  type ReferralFormOptions,
  type ReferralFormValues,
} from '../../../types/referral-form';
import { checkboxClass, toSelectOptions, withSavedValue } from '../utils/referral-form.options';

interface Props {
  options: Pick<ReferralFormOptions, 'svcCordType'>;
}

export default function ServiceCoordinator({ options }: Props) {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<ReferralFormValues>();
  const id = useId();

  const type = useWatch({ control, name: 'SvcCordType' });
  const types = withSavedValue(toSelectOptions(options.svcCordType), type);

  return (
    <SubSection title="Service Coordinator">
      <label className={`${optionClass} w-fit`}>
        <input type="checkbox" {...register('FamilyIsSvcCord')} className={checkboxClass} />
        <span>Family is Service Coordinator</span>
      </label>

      <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        <Field
          id={`${id}-first`}
          label="First Name"
          error={errors.SvcCordFirstName?.message}
        >
          <input
            id={`${id}-first`}
            type="text"
            maxLength={TEXT_LIMITS.SvcCordFirstName}
            aria-describedby={`${id}-name-note`}
            {...register('SvcCordFirstName')}
            className={inputClass}
          />
        </Field>
        <Field id={`${id}-last`} label="Last Name" error={errors.SvcCordLastName?.message}>
          <input
            id={`${id}-last`}
            type="text"
            maxLength={TEXT_LIMITS.SvcCordLastName}
            aria-describedby={`${id}-name-note`}
            {...register('SvcCordLastName')}
            className={inputClass}
          />
        </Field>
      </div>
      <p id={`${id}-name-note`} className="mt-1.5 text-xs text-gray-500">
        If the family is the service coordinator, enter another contact name. Do not enter the
        family&apos;s name.
      </p>

      <div className="mt-5">
        <FieldGroup label="CIS Service Coordinator">
          <div className="mt-2 grid grid-cols-1 gap-2 md:grid-cols-3">
            {types.map((o) => (
              <label key={o.value} className={optionClass}>
                <input
                  type="radio"
                  value={o.value}
                  {...register('SvcCordType')}
                  className={radioClass}
                />
                <span>{o.label}</span>
              </label>
            ))}
          </div>
        </FieldGroup>

        {type === SVC_CORD_TYPE_OTHER && (
          <div className="mt-3 max-w-md">
            <Field
              id={`${id}-other`}
              label="Other service coordinator"
              required
              error={errors.SvcCordOtherDesc?.message}
            >
              <input
                id={`${id}-other`}
                type="text"
                maxLength={TEXT_LIMITS.SvcCordOtherDesc}
                {...register('SvcCordOtherDesc')}
                className={inputClass}
              />
            </Field>
          </div>
        )}
      </div>
    </SubSection>
  );
}
