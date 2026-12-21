import { expect } from 'vitest';

import { test } from '../../../../test-extend';

import { field, options, renderInForm, towns } from '../test/test-utils';
import GeneralInformation from './GeneralInformation';

const regions = [
  { ID: 1, RName: 'Burlington' },
  { ID: 2, RName: 'St Albans' },
];

const DOB = '2024-03-10T00:00:00.000Z';

function renderSection(extra: Parameters<typeof renderInForm>[1] = {}, dob: string | null = DOB) {
  return renderInForm(
    <GeneralInformation regions={regions} towns={towns} options={options} dob={dob} />,
    extra,
  );
}

const optionList = (select: Element) =>
  [...select.querySelectorAll('option')].map((o) => [o.value, o.textContent]);

test('shows the heading, the referral status and the fields', async () => {
  const { screen } = await renderSection();

  await expect.element(screen.getByRole('heading', { name: 'General Information' })).toBeVisible();
  await expect
    .element(screen.getByText('Status: Referred – In process of Screening or Evaluation.'))
    .toBeVisible();
  for (const label of [
    'Region',
    'Date of Referral',
    'Month Reporting',
    'Town',
    'Supervisory Union',
    'County',
  ]) {
    await expect.element(screen.getByLabelText(field(label))).toBeVisible();
  }
  await expect.element(screen.getByRole('heading', { name: 'Service Coordinator' })).toBeVisible();
});

test('Region and Date of Referral are required; the others are not', async () => {
  const { screen } = await renderSection();

  const required = (label: string) =>
    (screen.getByLabelText(field(label)).element() as HTMLInputElement).labels?.[0]?.textContent;

  expect(required('Region')).toContain('*');
  expect(required('Date of Referral')).toContain('*');
  for (const label of ['Month Reporting', 'Town', 'Supervisory Union', 'County']) {
    expect(required(label)).not.toContain('*');
  }
});

test('the Date of Referral cannot be before the date of birth', async () => {
  const { screen } = await renderSection();

  await expect
    .element(screen.getByLabelText(field('Date of Referral')))
    .toHaveAttribute('min', '2024-03-10');
});

test('the Date of Referral has no lower limit without a date of birth', async () => {
  const { screen } = await renderSection({}, null);

  await expect.element(screen.getByLabelText(field('Date of Referral'))).not.toHaveAttribute('min');
});

test('lists the twelve months', async () => {
  const { screen } = await renderSection();

  const months = optionList(screen.getByLabelText(field('Month Reporting')).element());
  expect(months).toHaveLength(13);
  expect(months[0]).toEqual(['', 'Select...']);
  expect(months[1]).toEqual(['1', 'January']);
  expect(months[12]).toEqual(['12', 'December']);
});

test('lists the towns, the active supervisory unions and the counties', async () => {
  const { screen } = await renderSection();

  expect(optionList(screen.getByLabelText(field('Town')).element())).toEqual([
    ['', 'Select...'],
    ['T01', 'Northtown'],
    ['T02', 'Midtown'],
    ['T03', 'Notown'],
  ]);
  expect(optionList(screen.getByLabelText(field('Supervisory Union')).element())).toEqual([
    ['', 'Select...'],
    ['9001', 'North Valley SU'],
    ['9002', 'Central Valley SU'],
  ]);
  expect(optionList(screen.getByLabelText(field('County')).element())).toEqual([
    ['', 'Select...'],
    ['02', 'Central County'],
    ['01', 'North County'],
  ]);
});

test('choosing a town fills in its supervisory union and county', async () => {
  const { screen, getValues } = await renderSection();

  await screen.getByLabelText(field('Town')).selectOptions('T02');

  await expect.element(screen.getByLabelText(field('Supervisory Union'))).toHaveValue('9002');
  await expect.element(screen.getByLabelText(field('County'))).toHaveValue('02');
  expect(getValues()).toMatchObject({ Town: 'T02', SU_id: '9002', CountyCode: '02' });
});

test('a town with no union or county clears them', async () => {
  const { screen, getValues } = await renderSection({
    values: { Town: 'T01', SU_id: '9001', CountyCode: '01' },
  });

  await screen.getByLabelText(field('Town')).selectOptions('T03');

  expect(getValues()).toMatchObject({ Town: 'T03', SU_id: '', CountyCode: '' });
});

test('clearing the town keeps the union and county', async () => {
  const { screen, getValues } = await renderSection({
    values: { Town: 'T01', SU_id: '9001', CountyCode: '01' },
  });

  await screen.getByLabelText(field('Town')).selectOptions('');

  expect(getValues()).toMatchObject({ Town: '', SU_id: '9001', CountyCode: '01' });
});

test('the union and county can still be changed by hand', async () => {
  const { screen, getValues } = await renderSection();

  await screen.getByLabelText(field('Supervisory Union')).selectOptions('9001');
  await screen.getByLabelText(field('County')).selectOptions('02');

  expect(getValues()).toMatchObject({ SU_id: '9001', CountyCode: '02' });
});

test('shows an inactive union only on a form that has it', async () => {
  const { screen } = await renderSection({ values: { SU_id: '9009' } });

  await expect.element(screen.getByLabelText(field('Supervisory Union'))).toHaveValue('9009');
  expect(optionList(screen.getByLabelText(field('Supervisory Union')).element())).toContainEqual([
    '9009',
    'Old Valley SU (inactive)',
  ]);
});

test('keeps a town, union and county saved by the legacy application', async () => {
  const { screen } = await renderSection({
    values: { Town: 'X99', SU_id: '1234', CountyCode: '77' },
  });

  await expect.element(screen.getByLabelText(field('Town'))).toHaveValue('X99');
  await expect.element(screen.getByLabelText(field('Supervisory Union'))).toHaveValue('1234');
  await expect.element(screen.getByLabelText(field('County'))).toHaveValue('77');
  expect(optionList(screen.getByLabelText(field('Town')).element())).toContainEqual([
    'X99',
    'Saved value (X99)',
  ]);
});

test('works with no towns', async () => {
  const { screen } = await renderInForm(
    <GeneralInformation regions={regions} towns={[]} options={options} dob={DOB} />,
  );

  expect(optionList(screen.getByLabelText(field('Town')).element())).toEqual([['', 'Select...']]);
  expect(optionList(screen.getByLabelText(field('County')).element())).toEqual([['', 'Select...']]);
});

test('uses the county code when a county has no name', async () => {
  const { screen } = await renderInForm(
    <GeneralInformation
      regions={regions}
      towns={[{ Town: 'T09', TownName: 'Edge', SU_id: 1, CountyCode: '09', CountyName: null }]}
      options={options}
      dob={DOB}
    />,
  );

  expect(optionList(screen.getByLabelText(field('County')).element())).toContainEqual(['09', '09']);
});

test('stores the region as a number and the date as entered', async () => {
  const { screen, getValues } = await renderSection();

  await screen.getByLabelText(field('Region')).selectOptions('2');
  await screen.getByLabelText(field('Date of Referral')).fill('2026-02-02');
  await screen.getByLabelText(field('Month Reporting')).selectOptions('11');

  expect(getValues()).toMatchObject({ Region: 2, ReferralDate: '2026-02-02', MonthReporting: '11' });
});

test('shows the Region and Date of Referral errors', async () => {
  const { screen } = await renderSection({
    errors: { Region: 'Region is required.', ReferralDate: 'Date of Referral is required.' },
  });

  await expect.element(screen.getByText('Region is required.')).toBeVisible();
  await expect.element(screen.getByText('Date of Referral is required.')).toBeVisible();
});
