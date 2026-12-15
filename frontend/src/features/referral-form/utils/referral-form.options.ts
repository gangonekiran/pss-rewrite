/** Card checkbox, styled like the radio option cards. */
export const checkboxClass = 'mt-0.5 h-4 w-4 rounded border-gray-300 text-green-600 focus:ring-green-500';

export interface SelectOption {
  value: string;
  label: string;
}

/**
 * The option list, plus the current value when it isn't in the list (a code saved
 * by the legacy application). That way an older form shows, and keeps, its value.
 */
export function withSavedValue(options: SelectOption[], value: string): SelectOption[] {
  if (!value || options.some((o) => o.value === value)) return options;
  return [...options, { value, label: `Saved value (${value})` }];
}

export const toSelectOptions = (options: { code: number; label: string }[]): SelectOption[] =>
  options.map((o) => ({ value: String(o.code), label: o.label }));
