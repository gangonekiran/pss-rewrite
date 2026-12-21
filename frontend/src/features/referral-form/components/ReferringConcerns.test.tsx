import { expect } from 'vitest';

import { test } from '../../../../test-extend';

import { click, field, options, renderInForm } from '../test/test-utils';
import ReferringConcerns from './ReferringConcerns';

const OTHER = 'Other referring concern';

test('lists the referring concerns in order, none required', async () => {
  const { screen } = await renderInForm(<ReferringConcerns options={options} />);

  await expect.element(screen.getByRole('heading', { name: 'Referring Concern(s)' })).toBeVisible();
  expect(
    screen
      .getByRole('checkbox')
      .elements()
      .map((c) => c.closest('label')?.textContent),
  ).toEqual([
    'All Developmental Areas',
    'Adaptive',
    'Cognitive',
    'Communication (Speech/Language)',
    'Social/Emotional',
    'On-going Screening',
    'Other',
    'Motor',
  ]);
  expect(screen.container.querySelector('legend')?.textContent).not.toContain('*');
});

test('stores the checked concerns', async () => {
  const { screen, getValues } = await renderInForm(<ReferringConcerns options={options} />);

  click(screen.getByRole('checkbox', { name: 'Cognitive' }));
  click(screen.getByRole('checkbox', { name: 'Motor' }));

  await expect.element(screen.getByRole('checkbox', { name: 'Motor' })).toBeChecked();
  expect(getValues()).toMatchObject({ RefConCognitive: true, RefConMotor: true, RefConAll: false });
});

test('asks for a description only when Other is checked', async () => {
  const { screen, getValues } = await renderInForm(<ReferringConcerns options={options} />);

  expect(screen.getByLabelText(field(OTHER)).elements()).toHaveLength(0);

  click(screen.getByRole('checkbox', { name: 'Other', exact: true }));
  const other = screen.getByLabelText(field(OTHER));
  await expect.element(other).toHaveAttribute('maxlength', '255');
  await other.fill('Feeding');
  expect(getValues()).toMatchObject({ RefConOther: true, RefConOtherDesc: 'Feeding' });

  click(screen.getByRole('checkbox', { name: 'Other', exact: true }));
  await expect.element(screen.getByLabelText(field(OTHER))).not.toBeInTheDocument();
});

test('shows the saved concerns and the error', async () => {
  const { screen } = await renderInForm(<ReferringConcerns options={options} />, {
    values: { RefConAll: true, RefConOther: true },
    errors: { RefConOtherDesc: 'Describe the Other referring concern.' },
  });

  await expect.element(screen.getByRole('checkbox', { name: 'All Developmental Areas' })).toBeChecked();
  await expect.element(screen.getByText('Describe the Other referring concern.')).toBeVisible();
});
