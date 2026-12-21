import { useEffect, type ReactNode } from 'react';
import { FormProvider, useForm, type Path, type UseFormReturn } from 'react-hook-form';

import type { ReferralFormValues } from '../../../types/referral-form';

export type Errors = Partial<Record<Path<ReferralFormValues>, string>>;

/** react-hook-form provider for the section tests (see renderInForm in test-utils). */
export default function Harness({
  defaultValues,
  errors,
  onReady,
  children,
}: {
  defaultValues: ReferralFormValues;
  errors?: Errors;
  onReady: (methods: UseFormReturn<ReferralFormValues>) => void;
  children: ReactNode;
}) {
  const methods = useForm<ReferralFormValues>({ defaultValues });

  useEffect(() => {
    onReady(methods);
    for (const [name, message] of Object.entries(errors ?? {})) {
      methods.setError(name as Path<ReferralFormValues>, { type: 'manual', message });
    }
    // Run once: the errors are fixed for each test.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <FormProvider {...methods}>{children}</FormProvider>;
}

