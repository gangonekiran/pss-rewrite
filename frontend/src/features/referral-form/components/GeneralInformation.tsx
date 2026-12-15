import { useId } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';

import { Field, inputClass, RegionSelect, Section, selectClass } from '../../common-info';
import type { RegionLookup, TownLookup } from '../../../types/common';
import {
  MONTHS,
  type ReferralFormOptions,
  type ReferralFormValues,
} from '../../../types/referral-form';
import { toDateInput } from '../../../utils/date';
import { toSelectOptions, withSavedValue, type SelectOption } from '../utils/referral-form.options';
import ServiceCoordinator from './ServiceCoordinator';

interface Props {
  regions: RegionLookup[];
  towns: TownLookup[];
  options: ReferralFormOptions;
  dob: string | null;
}

function Options({ list }: { list: SelectOption[] }) {
  return (
    <>
      <option value="">Select...</option>
      {list.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </>
  );
}

export default function GeneralInformation({ regions, towns, options, dob }: Props) {
  const {
    register,
    control,
    setValue,
    formState: { errors },
  } = useFormContext<ReferralFormValues>();
  const id = useId();

  const [town, suId, countyCode] = useWatch({ control, name: ['Town', 'SU_id', 'CountyCode'] });

  const townOptions = withSavedValue(
    towns.map((t) => ({ value: t.Town, label: t.TownName })),
    town,
  );

  // Inactive unions are offered only to a form that already has one.
  const unionOptions = withSavedValue(
    options.supervisoryUnions
      .filter((u) => !u.inactive || String(u.code) === suId)
      .map((u) => ({ value: String(u.code), label: u.inactive ? `${u.label} (inactive)` : u.label })),
    suId,
  );

  const counties = new Map<string, string>();
  for (const t of towns) {
    if (t.CountyCode) counties.set(t.CountyCode, t.CountyName ?? t.CountyCode);
  }
  const countyOptions = withSavedValue(
    [...counties].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label)),
    countyCode,
  );

  /** Choosing a town fills in its supervisory union and county. */
  function onTownChange(value: string) {
    const chosen = towns.find((t) => t.Town === value);
    if (!chosen) return;
    setValue('SU_id', chosen.SU_id === null ? '' : String(chosen.SU_id), { shouldDirty: true });
    setValue('CountyCode', chosen.CountyCode ?? '', { shouldDirty: true });
  }

  return (
    <Section
      title="General Information"
      description="Status: Referred – In process of Screening or Evaluation."
    >
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        <Field id={`${id}-region`} label="Region" required error={errors.Region?.message}>
          <RegionSelect
            id={`${id}-region`}
            {...register('Region', { valueAsNumber: true })}
            regions={regions}
            placeholderValue="0"
            className={inputClass}
          />
        </Field>

        <Field
          id={`${id}-referral`}
          label="Date of Referral"
          required
          error={errors.ReferralDate?.message}
        >
          <input
            id={`${id}-referral`}
            type="date"
            min={toDateInput(dob) || undefined}
            {...register('ReferralDate')}
            className={inputClass}
          />
        </Field>

        <Field id={`${id}-month`} label="Month Reporting">
          <select id={`${id}-month`} {...register('MonthReporting')} className={selectClass}>
            <Options list={toSelectOptions(MONTHS)} />
          </select>
        </Field>

        <Field id={`${id}-town`} label="Town">
          <select
            id={`${id}-town`}
            {...register('Town', { onChange: (e) => onTownChange(e.target.value) })}
            className={selectClass}
          >
            <Options list={townOptions} />
          </select>
        </Field>

        <Field id={`${id}-su`} label="Supervisory Union">
          <select id={`${id}-su`} {...register('SU_id')} className={selectClass}>
            <Options list={unionOptions} />
          </select>
        </Field>

        <Field id={`${id}-county`} label="County">
          <select id={`${id}-county`} {...register('CountyCode')} className={selectClass}>
            <Options list={countyOptions} />
          </select>
        </Field>
      </div>

      <ServiceCoordinator options={options} />
    </Section>
  );
}
