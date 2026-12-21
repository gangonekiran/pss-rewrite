import { expect } from 'vitest';

import { test } from '../../../../test-extend';

import { click, field, options, renderInForm } from '../test/test-utils';
import ReferralSource from './ReferralSource';

const GROUP = 'Source(s) of Referral (check all that apply)';
const OTHER = 'Other referral source';

test('lists the referral sources and Non Medicaid, Non EI, in order', async () => {
  const { screen } = await renderInForm(<ReferralSource options={options} />);

  await expect.element(screen.getByRole('heading', { name: 'Referral Source' })).toBeVisible();
  expect(
    screen
      .getByRole('checkbox')
      .elements()
      .map((c) => c.closest('label')?.textContent),
  ).toEqual([
    "Children's Integrated Services Intake Team",
    'Primary Health Care Provider',
    'DCF - Family Services',
    'Child Care Program/EHS/HS/PCC',
    'Family (includes Foster Parents)',
    'Other',
    'Non Medicaid, Non EI',
  ]);
});

test('the group is required', async () => {
  const { screen } = await renderInForm(<ReferralSource options={options} />);

  const legend = screen.getByRole('group', { name: new RegExp(`^${GROUP.replace(/[()]/g, '\\$&')}`) });
  expect(legend.element().querySelector('legend')?.textContent).toContain('*');
});

test('stores the checked sources', async () => {
  const { screen, getValues } = await renderInForm(<ReferralSource options={options} />);

  click(screen.getByRole('checkbox', { name: 'Primary Health Care Provider' }));
  click(screen.getByRole('checkbox', { name: 'DCF - Family Services' }));
  click(screen.getByRole('checkbox', { name: 'Non Medicaid, Non EI' }));

  await expect.element(screen.getByRole('checkbox', { name: 'Non Medicaid, Non EI' })).toBeChecked();
  expect(getValues()).toMatchObject({
    RefSrcPrimaryProv: true,
    RefSrcDCF: true,
    RefSrcFamily: false,
    NonEarlyIntervention: true,
  });
});

test('asks for a description only when Other is checked', async () => {
  const { screen, getValues } = await renderInForm(<ReferralSource options={options} />);

  expect(screen.getByLabelText(field(OTHER)).elements()).toHaveLength(0);

  click(screen.getByRole('checkbox', { name: 'Other', exact: true }));
  const other = screen.getByLabelText(field(OTHER));
  await expect.element(other).toHaveAttribute('maxlength', '255');
  await other.fill('Hospital');
  expect(getValues()).toMatchObject({ RefSrcOther: true, RefSrcOtherDesc: 'Hospital' });

  click(screen.getByRole('checkbox', { name: 'Other', exact: true }));
  await expect.element(screen.getByLabelText(field(OTHER))).not.toBeInTheDocument();
});

test('shows the saved sources and the errors', async () => {
  const { screen } = await renderInForm(<ReferralSource options={options} />, {
    values: { RefSrcFamily: true, RefSrcOther: true },
    errors: {
      RefSrcCISIntake: 'Select at least one Source of Referral.',
      RefSrcOtherDesc: 'Describe the Other referral source.',
    },
  });

  await expect
    .element(screen.getByRole('checkbox', { name: 'Family (includes Foster Parents)' }))
    .toBeChecked();
  await expect.element(screen.getByText('Select at least one Source of Referral.')).toBeVisible();
  await expect.element(screen.getByText('Describe the Other referral source.')).toBeVisible();
});
