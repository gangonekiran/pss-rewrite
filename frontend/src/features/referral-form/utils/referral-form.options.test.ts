import { describe, expect, it } from 'vitest';

import { toSelectOptions, withSavedValue } from './referral-form.options';

const list = [
  { value: '1', label: 'Parent' },
  { value: '2', label: 'Guardian/Foster Parent' },
];

describe('toSelectOptions', () => {
  it('turns codes into string values', () => {
    expect(toSelectOptions([{ code: -1, label: 'Yes' }])).toEqual([{ value: '-1', label: 'Yes' }]);
  });
});

describe('withSavedValue', () => {
  it('returns the list when nothing is chosen', () => {
    expect(withSavedValue(list, '')).toBe(list);
  });

  it('returns the list when the value is in it', () => {
    expect(withSavedValue(list, '2')).toBe(list);
  });

  it('adds a value saved by the legacy application that is not in the list', () => {
    expect(withSavedValue(list, '9')).toEqual([...list, { value: '9', label: 'Saved value (9)' }]);
  });
});
