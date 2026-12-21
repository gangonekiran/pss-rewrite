import { expect } from 'vitest';

import { test } from '../../../../test-extend';

import { click, field, options, renderInForm } from '../test/test-utils';
import ServiceCoordinator from './ServiceCoordinator';

const OTHER = 'Other service coordinator';

test('shows the family checkbox, the names, the note and the coordinator types', async () => {
  const { screen } = await renderInForm(<ServiceCoordinator options={options} />);

  await expect.element(screen.getByRole('heading', { name: 'Service Coordinator' })).toBeVisible();
  await expect
    .element(screen.getByRole('checkbox', { name: 'Family is Service Coordinator' }))
    .not.toBeChecked();
  await expect.element(screen.getByLabelText('First Name')).toHaveAttribute('maxlength', '50');
  await expect.element(screen.getByLabelText('Last Name')).toHaveAttribute('maxlength', '50');
  await expect
    .element(screen.getByText(/enter another contact name\. Do not enter the family's name\./))
    .toBeVisible();

  const labels = screen
    .getByRole('radio')
    .elements()
    .map((r) => r.closest('label')?.textContent);
  expect(labels).toEqual(['EI', 'School', 'Other']);
  expect(screen.getByLabelText(field(OTHER)).elements()).toHaveLength(0);
});

test('the names are linked to the note about the family', async () => {
  const { screen } = await renderInForm(<ServiceCoordinator options={options} />);

  const note = screen.getByText(/enter another contact name/).element();
  await expect.element(screen.getByLabelText('First Name')).toHaveAttribute('aria-describedby', note.id);
  await expect.element(screen.getByLabelText('Last Name')).toHaveAttribute('aria-describedby', note.id);
});

test('stores the answers', async () => {
  const { screen, getValues } = await renderInForm(<ServiceCoordinator options={options} />);

  click(screen.getByRole('checkbox', { name: 'Family is Service Coordinator' }));
  await screen.getByLabelText('First Name').fill('Ann');
  await screen.getByLabelText('Last Name').fill('Lee');
  click(screen.getByRole('radio', { name: 'School' }));

  await expect.element(screen.getByRole('radio', { name: 'School' })).toBeChecked();
  expect(getValues()).toMatchObject({
    FamilyIsSvcCord: true,
    SvcCordFirstName: 'Ann',
    SvcCordLastName: 'Lee',
    SvcCordType: '2',
  });
});

test('choosing Other asks for a description', async () => {
  const { screen, getValues } = await renderInForm(<ServiceCoordinator options={options} />);

  click(screen.getByRole('radio', { name: 'Other' }));

  const other = screen.getByLabelText(field(OTHER));
  await expect.element(other).toBeVisible();
  await expect.element(other).toHaveAttribute('maxlength', '255');
  expect((other.element() as HTMLInputElement).labels?.[0]?.textContent).toContain('*');

  await other.fill('Nurse');
  expect(getValues().SvcCordOtherDesc).toBe('Nurse');

  click(screen.getByRole('radio', { name: 'EI' }));
  await expect.element(screen.getByLabelText(field(OTHER))).not.toBeInTheDocument();
});

test('shows the saved answers and errors', async () => {
  const { screen } = await renderInForm(<ServiceCoordinator options={options} />, {
    values: { FamilyIsSvcCord: true, SvcCordType: '3', SvcCordOtherDesc: '' },
    errors: {
      SvcCordOtherDesc: 'Describe the Other service coordinator.',
      SvcCordFirstName: 'Must be 50 characters or fewer.',
    },
  });

  await expect
    .element(screen.getByRole('checkbox', { name: 'Family is Service Coordinator' }))
    .toBeChecked();
  await expect.element(screen.getByRole('radio', { name: 'Other' })).toBeChecked();
  await expect.element(screen.getByText('Describe the Other service coordinator.')).toBeVisible();
  await expect.element(screen.getByText('Must be 50 characters or fewer.')).toBeVisible();
});

test('keeps a coordinator type saved by the legacy application', async () => {
  const { screen } = await renderInForm(<ServiceCoordinator options={options} />, {
    values: { SvcCordType: '7' },
  });

  await expect.element(screen.getByRole('radio', { name: 'Saved value (7)' })).toBeChecked();
});
