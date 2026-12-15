import { useEffect, useMemo, useState } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { Save, X } from 'lucide-react';

import PageContainer from '../../../layouts/PageContainer';
import { apiMessage } from '../../../utils/api-message';
import commonInfoService from '../../../services/common-info.service';
import referralFormService from '../../../services/referral-form.service';
import type { RegionLookup, TownLookup } from '../../../types/common';
import {
  DEFAULT_REFERRAL_FORM_VALUES,
  type ReferralFormClient,
  type ReferralFormOptions,
  type ReferralFormValues,
} from '../../../types/referral-form';

import { ClientInformation } from '../../common-info';
import ChildFamilyInformation from '../components/ChildFamilyInformation';
import GeneralInformation from '../components/GeneralInformation';
import ReferralSource from '../components/ReferralSource';
import ReferringConcerns from '../components/ReferringConcerns';
import { createReferralFormSchema } from '../schemas/referral-form.schema';
import {
  defaultsToValues,
  recordToValues,
  valuesToPayload,
} from '../utils/referral-form.mappers';

export interface ReferralFormPageProps {
  childId: number;
  /** Omit to create a new Referral form. */
  formId?: number;
  onClose: () => void;
  onSaved?: () => Promise<void>;
}

interface Lookups {
  client: ReferralFormClient;
  regions: RegionLookup[];
  towns: TownLookup[];
  options: ReferralFormOptions;
}

export default function ReferralFormPage({
  childId,
  formId,
  onClose,
  onSaved,
}: ReferralFormPageProps) {
  const isEdit = formId !== undefined;

  const [lookups, setLookups] = useState<Lookups | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const dob = lookups?.client.DOB ?? null;
  const schema = useMemo(() => createReferralFormSchema(dob), [dob]);

  const methods = useForm<ReferralFormValues>({
    resolver: zodResolver(schema),
    defaultValues: DEFAULT_REFERRAL_FORM_VALUES,
    mode: 'onSubmit',
  });
  const { reset, handleSubmit, control } = methods;
  const [regionId, referralDate] = useWatch({ control, name: ['Region', 'ReferralDate'] });

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        setLoading(true);

        const [response, regions, towns, options, defaults] = await Promise.all([
          referralFormService.get(childId),
          commonInfoService.regions(),
          commonInfoService.towns(),
          referralFormService.options(),
          referralFormService.defaults(childId),
        ]);
        if (cancelled) return;

        const existing = isEdit
          ? response.forms.find((form) => Number(form.ID) === Number(formId))
          : undefined;

        if (isEdit && !existing) {
          toast.error('Referral Form record not found.');
          onClose();
          return;
        }

        setLookups({
          client: response.client,
          regions: regions ?? [],
          towns: towns ?? [],
          options,
        });

        reset(
          existing ? recordToValues(existing) : defaultsToValues(defaults, response.client.Region),
        );
      } catch (error) {
        if (cancelled) return;
        console.error('Failed to load Referral Form:', error);
        toast.error(apiMessage(error, 'Failed to load Referral Form.'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [childId, formId, isEdit, reset, onClose]);

  if (loading) {
    return (
      <PageContainer>
        <div className="flex min-h-[300px] items-center justify-center">
          <div className="text-sm text-gray-500">Loading Referral Form...</div>
        </div>
      </PageContainer>
    );
  }

  if (!lookups) {
    return (
      <PageContainer>
        <div className="flex min-h-[300px] items-center justify-center">
          <div className="text-sm text-red-600">Referral Form could not be loaded.</div>
        </div>
      </PageContainer>
    );
  }

  const { options } = lookups;

  async function saveForm(values: ReferralFormValues) {
    try {
      setSaving(true);
      const payload = valuesToPayload(values, options);

      if (formId !== undefined) {
        await referralFormService.update(childId, formId, payload);
        toast.success('Referral Form updated successfully.');
      } else {
        await referralFormService.create(childId, payload);
        toast.success('Referral Form saved successfully.');
      }

      if (onSaved) await onSaved();
      else onClose();
    } catch (error) {
      console.error('Failed to save Referral Form:', error);
      toast.error(apiMessage(error, 'Failed to save Referral Form.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <FormProvider {...methods}>
      <form
        onSubmit={handleSubmit(saveForm, () => toast.error('Please fix the highlighted fields.'))}
        noValidate
        className="flex min-h-full flex-col bg-white"
      >
        {/* Header */}
        <div className="sticky top-0 z-20 flex shrink-0 items-center justify-between border-b border-gray-200 bg-white px-5 py-3">
          <h1 className="text-lg font-semibold text-gray-800">
            {isEdit ? 'Edit Referral Form' : 'New Referral Form'}
          </h1>
        </div>

        {/* Form */}
        <div className="flex-1 px-5 py-5">
          <div className="space-y-6">
            {/* 1. Client Information */}
            <ClientInformation
              client={lookups.client}
              regionName={lookups.regions.find((r) => r.ID === regionId)?.RName}
              referralDate={referralDate || null}
            />

            {/* 2. General Information and Service Coordinator */}
            <GeneralInformation
              regions={lookups.regions}
              towns={lookups.towns}
              options={lookups.options}
              dob={lookups.client.DOB}
            />

            {/* 3. Child and Family Information */}
            <ChildFamilyInformation options={lookups.options} />

            {/* 4. Referral Source */}
            <ReferralSource options={lookups.options} />

            {/* 5. Referring Concerns */}
            <ReferringConcerns options={lookups.options} />
          </div>
        </div>

        {/* Bottom Actions */}
        <div className="sticky bottom-0 z-20 flex shrink-0 justify-end gap-3 border-t border-gray-200 bg-white px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X size={16} />
            Cancel
          </button>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-md bg-green-700 px-4 py-2 text-sm font-medium text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Save size={16} />
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>
    </FormProvider>
  );
}
