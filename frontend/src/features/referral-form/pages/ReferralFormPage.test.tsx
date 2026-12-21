import { afterEach, beforeEach, expect, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import toast from 'react-hot-toast';
import { AxiosError, AxiosHeaders } from 'axios';

import { test } from '../../../../test-extend';

import commonInfoService from '../../../services/common-info.service';
import referralFormService from '../../../services/referral-form.service';
import type { ReferralFormRecord } from '../../../types/referral-form';
import { click, field, options, towns } from '../test/test-utils';

import ReferralFormPage from './ReferralFormPage';

vi.mock('../../../services/referral-form.service', () => ({
  default: {
    get: vi.fn(),
    defaults: vi.fn(),
    options: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
}));

vi.mock('../../../services/common-info.service', () => ({
  default: { regions: vi.fn(), towns: vi.fn() },
}));

vi.mock('react-hot-toast', () => ({
  default: { success: vi.fn(), error: vi.fn() },
}));

type Screen = Awaited<ReturnType<typeof render>>;

const client = {
  ChildID: 123,
  Region: 1,
  LastName: 'Austin',
  FirstName: 'Jane',
  SS: '123-45-6789',
  DOB: '2024-03-10T00:00:00.000Z',
};

const existing: ReferralFormRecord = {
  ID: 7,
  Region: 2,
  ReferralDate: '2026-02-02 00:00:00',
  ReReferralDate: null,
  FormDate: '2026-02-02 00:00:00',
  MonthReporting: 2,
  Town: 'T01',
  SU_id: 9001,
  SUName: 'North Valley SU',
  CountyCode: '01',
  SvcCordType: 1,
  Ethnicity: 3,
  PrimaryLanguage: 1,
  Custody: 1,
  CAPTAReferral: 0,
  RefSrcFamily: true,
  RefConAll: true,
};

async function renderPage(formId?: number) {
  const onClose = vi.fn();
  const onSaved = vi.fn().mockResolvedValue(undefined);
  const screen = await render(
    <ReferralFormPage childId={123} formId={formId} onClose={onClose} onSaved={onSaved} />,
  );
  return { screen, onClose, onSaved };
}

async function clickButton(screen: Screen, name: string) {
  const button = screen.getByRole('button', { name, exact: true });
  await expect.element(button).toBeVisible();
  (button.element() as HTMLButtonElement).click();
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(referralFormService.get).mockResolvedValue({ client, forms: [existing] });
  vi.mocked(referralFormService.options).mockResolvedValue(options);
  vi.mocked(referralFormService.defaults).mockResolvedValue({ Region: 3 });
  vi.mocked(referralFormService.create).mockResolvedValue({});
  vi.mocked(referralFormService.update).mockResolvedValue({});
  vi.mocked(commonInfoService.regions).mockResolvedValue([
    { ID: 1, RName: 'Burlington' },
    { ID: 2, RName: 'St Albans' },
    { ID: 3, RName: 'Brattleboro' },
  ]);
  vi.mocked(commonInfoService.towns).mockResolvedValue(towns);
});

afterEach(() => {
  vi.restoreAllMocks();
});

test('new form: shows every section, the client and the default region', async () => {
  const { screen } = await renderPage();

  await expect.element(screen.getByRole('heading', { name: 'New Referral Form' })).toBeVisible();
  for (const name of [
    'Client Information',
    'General Information',
    'Service Coordinator',
    'Child and Family Information',
    'Referral Source',
    'Referring Concern(s)',
  ]) {
    await expect.element(screen.getByRole('heading', { name, exact: true })).toBeVisible();
  }

  for (const text of ['Austin', 'Jane', '123-45-6789', '03/10/2024']) {
    await expect.element(screen.getByText(text, { exact: true })).toBeVisible();
  }
  await expect.element(screen.getByLabelText(field('Region'))).toHaveValue('3');
  await expect.element(screen.getByLabelText(field('Date of Referral'))).toHaveValue('');
  expect(commonInfoService.towns).toHaveBeenCalledWith();
});

test('the client card follows the chosen region and the Date of Referral', async () => {
  const { screen } = await renderPage();

  await screen.getByLabelText(field('Date of Referral')).fill('2026-02-02');

  await expect.element(screen.getByText('02/02/2026', { exact: true })).toBeVisible();
  expect(
    screen
      .getByText('Brattleboro', { exact: true })
      .elements()
      .some((e) => e.tagName === 'DIV'),
  ).toBe(true);
});

test('Save without answers shows the errors and does not save', async () => {
  vi.mocked(referralFormService.defaults).mockResolvedValue({ Region: null });
  vi.mocked(referralFormService.get).mockResolvedValue({
    client: { ...client, Region: null },
    forms: [],
  });
  const { screen } = await renderPage();

  await clickButton(screen, 'Save');

  await expect.element(screen.getByText('Region is required.')).toBeVisible();
  await expect.element(screen.getByText('Date of Referral is required.')).toBeVisible();
  await expect.element(screen.getByText('Select at least one Source of Referral.')).toBeVisible();
  expect(toast.error).toHaveBeenCalledWith('Please fix the highlighted fields.');
  expect(referralFormService.create).not.toHaveBeenCalled();
});

test('a Date of Referral before the date of birth shows an error', async () => {
  const { screen } = await renderPage();

  await screen.getByLabelText(field('Date of Referral')).fill('2024-03-01');
  click(screen.getByRole('checkbox', { name: 'DCF - Family Services' }));
  await clickButton(screen, 'Save');

  await expect
    .element(screen.getByText('Date of Referral cannot be before Date of Birth.'))
    .toBeVisible();
  expect(referralFormService.create).not.toHaveBeenCalled();
});

test('Other without a description shows an error', async () => {
  const { screen } = await renderPage();

  await screen.getByLabelText(field('Date of Referral')).fill('2026-02-02');
  click(screen.getByRole('checkbox', { name: 'Other', exact: true }).first());
  await clickButton(screen, 'Save');

  await expect.element(screen.getByText('Describe the Other referral source.')).toBeVisible();
  expect(referralFormService.create).not.toHaveBeenCalled();
});

test('new form: saves the answers', async () => {
  const { screen, onSaved } = await renderPage();

  await screen.getByLabelText(field('Date of Referral')).fill('2026-02-02');
  await screen.getByLabelText(field('Town')).selectOptions('T02');
  click(screen.getByRole('radio', { name: 'School' }));
  click(screen.getByRole('radio', { name: 'Asian' }));
  click(screen.getByRole('checkbox', { name: 'Medicaid' }));
  click(screen.getByRole('checkbox', { name: 'Primary Health Care Provider' }));
  click(screen.getByRole('checkbox', { name: 'Motor' }));
  await clickButton(screen, 'Save');

  await vi.waitFor(() => expect(referralFormService.create).toHaveBeenCalled());
  expect(referralFormService.create).toHaveBeenCalledWith(
    123,
    expect.objectContaining({
      Region: 3,
      ReferralDate: '2026-02-02',
      Town: 'T02',
      SU_id: 9002,
      SUName: 'Central Valley SU',
      CountyCode: '02',
      SvcCordType: 2,
      SvcCordOtherDesc: null,
      Ethnicity: 3,
      Medicaid: true,
      RefSrcPrimaryProv: true,
      RefSrcFamily: false,
      RefConMotor: true,
      MonthReporting: null,
    }),
  );
  expect(toast.success).toHaveBeenCalledWith('Referral Form saved successfully.');
  expect(onSaved).toHaveBeenCalled();
});

test('edit form: loads the record and saves changes with update', async () => {
  const { screen, onSaved } = await renderPage(7);

  await expect.element(screen.getByRole('heading', { name: 'Edit Referral Form' })).toBeVisible();
  await expect.element(screen.getByLabelText(field('Region'))).toHaveValue('2');
  await expect.element(screen.getByLabelText(field('Date of Referral'))).toHaveValue('2026-02-02');
  await expect.element(screen.getByLabelText(field('Month Reporting'))).toHaveValue('2');
  await expect.element(screen.getByLabelText(field('Town'))).toHaveValue('T01');
  await expect.element(screen.getByLabelText(field('Supervisory Union'))).toHaveValue('9001');
  await expect.element(screen.getByRole('radio', { name: 'EI' })).toBeChecked();
  await expect.element(screen.getByRole('radio', { name: 'Asian' })).toBeChecked();
  await expect.element(screen.getByRole('radio', { name: 'Parent' })).toBeChecked();
  await expect
    .element(screen.getByRole('checkbox', { name: 'Family (includes Foster Parents)' }))
    .toBeChecked();
  await expect.element(screen.getByRole('checkbox', { name: 'All Developmental Areas' })).toBeChecked();

  click(screen.getByRole('checkbox', { name: 'DCF - Family Services' }));
  await clickButton(screen, 'Save');

  await vi.waitFor(() => expect(referralFormService.update).toHaveBeenCalled());
  const [childId, formId, payload] = vi.mocked(referralFormService.update).mock.calls[0];
  expect([childId, formId]).toEqual([123, 7]);
  expect(payload).toMatchObject({
    Region: 2,
    ReferralDate: '2026-02-02',
    MonthReporting: 2,
    SU_id: 9001,
    SUName: 'North Valley SU',
    RefSrcFamily: true,
    RefSrcDCF: true,
    RefConAll: true,
  });
  // Not on the form, so the saved values are kept.
  expect(payload).not.toHaveProperty('ReReferralDate');
  expect(payload).not.toHaveProperty('CAPTAReferral');
  expect(toast.success).toHaveBeenCalledWith('Referral Form updated successfully.');
  expect(onSaved).toHaveBeenCalled();
});

test('edit form: closes when the record is not found', async () => {
  const { onClose } = await renderPage(99);

  await vi.waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(toast.error).toHaveBeenCalledWith('Referral Form record not found.');
});

test('shows a message when the form cannot be loaded', async () => {
  vi.mocked(referralFormService.options).mockRejectedValue(new Error('Network Error'));
  const { screen } = await renderPage();

  await expect.element(screen.getByText('Referral Form could not be loaded.')).toBeVisible();
  expect(toast.error).toHaveBeenCalledWith('Failed to load Referral Form.');
});

test('shows the API message when saving fails', async () => {
  vi.mocked(referralFormService.update).mockRejectedValue(
    new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, {
      status: 400,
      statusText: 'Bad Request',
      headers: {},
      config: { headers: new AxiosHeaders() },
      data: { message: 'Region must be one of the reporting regions' },
    }),
  );
  const { screen, onSaved } = await renderPage(7);

  await expect.element(screen.getByLabelText(field('Date of Referral'))).toHaveValue('2026-02-02');
  await clickButton(screen, 'Save');

  await vi.waitFor(() =>
    expect(toast.error).toHaveBeenCalledWith('Region must be one of the reporting regions'),
  );
  expect(onSaved).not.toHaveBeenCalled();
});

test('closes after saving when there is no onSaved callback', async () => {
  const onClose = vi.fn();
  const screen = await render(<ReferralFormPage childId={123} formId={7} onClose={onClose} />);

  await expect.element(screen.getByLabelText(field('Date of Referral'))).toHaveValue('2026-02-02');
  await clickButton(screen, 'Save');

  await vi.waitFor(() => expect(onClose).toHaveBeenCalled());
});

test('Cancel closes the form', async () => {
  const { screen, onClose } = await renderPage();

  await clickButton(screen, 'Cancel');

  expect(onClose).toHaveBeenCalled();
});

test('still loads when the region and town lists are empty', async () => {
  vi.mocked(commonInfoService.regions).mockResolvedValue(
    null as unknown as Awaited<ReturnType<typeof commonInfoService.regions>>,
  );
  vi.mocked(commonInfoService.towns).mockResolvedValue(
    null as unknown as Awaited<ReturnType<typeof commonInfoService.towns>>,
  );
  const { screen } = await renderPage();

  await expect.element(screen.getByRole('heading', { name: 'New Referral Form' })).toBeVisible();
  expect(screen.getByText('Brattleboro', { exact: true }).elements()).toHaveLength(0);
  expect(screen.getByLabelText(field('Town')).element().querySelectorAll('option')).toHaveLength(1);
});

test('shows Saving... and disables the buttons while saving', async () => {
  let finish: (value: ReferralFormRecord) => void = () => {};
  vi.mocked(referralFormService.update).mockReturnValue(
    new Promise((resolve) => {
      finish = resolve;
    }),
  );
  const { screen, onSaved } = await renderPage(7);

  await expect.element(screen.getByLabelText(field('Date of Referral'))).toHaveValue('2026-02-02');
  await clickButton(screen, 'Save');

  await expect.element(screen.getByRole('button', { name: 'Saving...' })).toBeDisabled();
  await expect.element(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();

  finish({});
  await vi.waitFor(() => expect(onSaved).toHaveBeenCalled());
});

test('ignores a load that finishes after the form was closed', async () => {
  let finish: (value: Awaited<ReturnType<typeof referralFormService.get>>) => void = () => {};
  vi.mocked(referralFormService.get).mockReturnValue(
    new Promise((resolve) => {
      finish = resolve;
    }),
  );
  const { screen, onClose } = await renderPage(99);

  await screen.unmount();
  finish({ client, forms: [] });
  await new Promise((resolve) => setTimeout(resolve, 50));

  expect(onClose).not.toHaveBeenCalled();
  expect(toast.error).not.toHaveBeenCalled();
});

test('ignores a load error that arrives after the form was closed', async () => {
  let fail: (reason: Error) => void = () => {};
  vi.mocked(referralFormService.get).mockReturnValue(
    new Promise((_, reject) => {
      fail = reject;
    }),
  );
  const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
  const { screen } = await renderPage();

  await screen.unmount();
  fail(new Error('Network Error'));
  await new Promise((resolve) => setTimeout(resolve, 50));

  expect(toast.error).not.toHaveBeenCalled();
  expect(consoleError).not.toHaveBeenCalledWith('Failed to load Referral Form:', expect.anything());
});
