import { expect } from 'vitest';

import { test } from '../../../../test-extend';

import { click, field, options, renderInForm } from '../test/test-utils';
import ChildFamilyInformation from './ChildFamilyInformation';

/** The labels of the radios or checkboxes inside a fieldset. */
function groupLabels(screen: Awaited<ReturnType<typeof renderInForm>>['screen'], legend: string) {
  const group = screen.getByRole('group', { name: legend }).element();
  return [...group.querySelectorAll('label')].map((l) => l.textContent);
}

test('shows every group with its options', async () => {
  const { screen } = await renderInForm(<ChildFamilyInformation options={options} />);

  await expect
    .element(screen.getByRole('heading', { name: 'Child and Family Information' }))
    .toBeVisible();
  expect(groupLabels(screen, 'Ethnicity (choose one)')).toEqual(['Hispanic or Latino', 'Asian']);
  expect(groupLabels(screen, 'Custody')).toEqual([
    'Parent',
    'Guardian/Foster Parent',
    'DCF Family Services CAPTA',
    'DCF Family Services NOT CAPTA',
  ]);
  expect(groupLabels(screen, 'Educational Surrogate')).toEqual(['Yes', 'No', 'Requested']);
  expect(groupLabels(screen, 'Insurance Enrollment (check all that apply)')).toEqual([
    'Medicaid',
    'Private',
    'No Insurance',
  ]);
  expect(groupLabels(screen, 'Enrolled in (receiving services from) CSHN')).toEqual(['Yes', 'No']);

  for (const label of ['Primary Language', 'Secondary Language']) {
    const select = screen.getByLabelText(label, { exact: true }).element();
    expect([...select.querySelectorAll('option')].map((o) => o.textContent)).toEqual([
      'Select...',
      'English',
      'Other',
    ]);
  }
});

test('stores the answers', async () => {
  const { screen, getValues } = await renderInForm(<ChildFamilyInformation options={options} />);

  click(screen.getByRole('radio', { name: 'Asian' }));
  click(screen.getByRole('radio', { name: 'DCF Family Services NOT CAPTA' }));
  click(screen.getByRole('group', { name: 'Educational Surrogate' }).getByRole('radio', { name: 'Requested' }));
  click(screen.getByRole('checkbox', { name: 'Medicaid' }));
  click(screen.getByRole('checkbox', { name: 'No Insurance' }));
  click(
    screen
      .getByRole('group', { name: 'Enrolled in (receiving services from) CSHN' })
      .getByRole('radio', { name: 'No' }),
  );
  await screen.getByLabelText('Primary Language', { exact: true }).selectOptions('1');

  await expect.element(screen.getByRole('checkbox', { name: 'No Insurance' })).toBeChecked();
  expect(getValues()).toMatchObject({
    Ethnicity: '3',
    Custody: '4',
    EducationalSurrogate: '3',
    Medicaid: true,
    Private: false,
    NoInsurance: true,
    CSHN: '0',
    PrimaryLanguage: '1',
  });
});

test('asks for the other language only when Other is chosen', async () => {
  const { screen, getValues } = await renderInForm(<ChildFamilyInformation options={options} />);

  expect(screen.getByLabelText(field('Other primary language')).elements()).toHaveLength(0);
  expect(screen.getByLabelText(field('Other secondary language')).elements()).toHaveLength(0);

  await screen.getByLabelText('Primary Language', { exact: true }).selectOptions('2');
  await screen.getByLabelText('Secondary Language', { exact: true }).selectOptions('2');

  const primary = screen.getByLabelText(field('Other primary language'));
  await expect.element(primary).toHaveAttribute('maxlength', '255');
  await primary.fill('Nepali');
  await screen.getByLabelText(field('Other secondary language')).fill('Somali');
  expect(getValues()).toMatchObject({
    PrimaryLanguageOther: 'Nepali',
    SecondaryLanguageOther: 'Somali',
  });

  await screen.getByLabelText('Primary Language', { exact: true }).selectOptions('1');
  await expect.element(screen.getByLabelText(field('Other primary language'))).not.toBeInTheDocument();
});

test('shows the other-language errors', async () => {
  const { screen } = await renderInForm(<ChildFamilyInformation options={options} />, {
    values: { PrimaryLanguage: '2', SecondaryLanguage: '2' },
    errors: {
      PrimaryLanguageOther: 'Enter the other primary language.',
      SecondaryLanguageOther: 'Enter the other secondary language.',
    },
  });

  await expect.element(screen.getByText('Enter the other primary language.')).toBeVisible();
  await expect.element(screen.getByText('Enter the other secondary language.')).toBeVisible();
});

test('shows the saved answers', async () => {
  const { screen } = await renderInForm(<ChildFamilyInformation options={options} />, {
    values: {
      Ethnicity: '1',
      Custody: '1',
      EducationalSurrogate: '2',
      CSHN: '-1',
      Private: true,
      PrimaryLanguage: '1',
    },
  });

  await expect.element(screen.getByRole('radio', { name: 'Hispanic or Latino' })).toBeChecked();
  await expect.element(screen.getByRole('radio', { name: 'Parent' })).toBeChecked();
  await expect
    .element(screen.getByRole('group', { name: 'Educational Surrogate' }).getByRole('radio', { name: 'No' }))
    .toBeChecked();
  await expect
    .element(
      screen
        .getByRole('group', { name: 'Enrolled in (receiving services from) CSHN' })
        .getByRole('radio', { name: 'Yes' }),
    )
    .toBeChecked();
  await expect.element(screen.getByRole('checkbox', { name: 'Private' })).toBeChecked();
  await expect.element(screen.getByLabelText('Primary Language', { exact: true })).toHaveValue('1');
});

test('keeps codes saved by the legacy application that are not in the lists', async () => {
  const { screen } = await renderInForm(<ChildFamilyInformation options={options} />, {
    values: { Ethnicity: '9', Custody: '5', EducationalSurrogate: '4', CSHN: '2', SecondaryLanguage: '3' },
  });

  for (const legend of [
    'Ethnicity (choose one)',
    'Custody',
    'Educational Surrogate',
    'Enrolled in (receiving services from) CSHN',
  ]) {
    await expect
      .element(screen.getByRole('group', { name: legend }).getByRole('radio', { name: /^Saved value/ }))
      .toBeChecked();
  }
  await expect.element(screen.getByLabelText('Secondary Language', { exact: true })).toHaveValue('3');
});

test('says when there are no ethnicity options', async () => {
  const { screen } = await renderInForm(
    <ChildFamilyInformation options={{ ...options, ethnicity: [] }} />,
  );

  await expect.element(screen.getByText('No ethnicity options are available.')).toBeVisible();
});

test('still shows a saved ethnicity when there are no ethnicity options', async () => {
  const { screen } = await renderInForm(
    <ChildFamilyInformation options={{ ...options, ethnicity: [] }} />,
    { values: { Ethnicity: '4' } },
  );

  await expect.element(screen.getByRole('radio', { name: 'Saved value (4)' })).toBeChecked();
});
