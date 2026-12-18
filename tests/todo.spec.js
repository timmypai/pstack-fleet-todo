const { test, expect } = require('@playwright/test');

test('keyboard entry, completion, reload, undo and deletion', async ({ page }) => {
  await page.goto('/');
  const input = page.getByRole('textbox', { name: 'New task' });
  await input.fill('   ');
  await input.press('Enter');
  await expect(page.getByRole('status')).toHaveText('Enter a task.');
  for (const name of ['Write tests', 'Review changes']) {
    await input.fill(name);
    await input.press('Enter');
  }
  const task = page.getByRole('checkbox', { name: 'Write tests' });
  await task.focus();
  await task.press('Space');
  await expect(task).toBeChecked();
  await page.reload();
  await expect(task).toBeChecked();
  await expect(page.getByRole('checkbox', { name: 'Review changes' })).not.toBeChecked();
  await task.uncheck();
  await page.getByRole('button', { name: 'Delete Review changes' }).click();
  await page.reload();
  await expect(task).not.toBeChecked();
  await expect(page.getByRole('checkbox')).toHaveCount(1);
});

test('filters show stored tasks and the count tracks changes across reload', async ({ page }) => {
  await page.goto('/');
  const input = page.getByRole('textbox', { name: 'New task' });
  const remaining = page.locator('#remaining');
  const all = page.getByRole('button', { name: 'All', exact: true });
  const active = page.getByRole('button', { name: 'Active', exact: true });
  const completed = page.getByRole('button', { name: 'Completed', exact: true });
  await expect(remaining).toHaveText('0 tasks remaining');
  for (const name of ['First task', 'Second task']) {
    await input.fill(name);
    await input.press('Enter');
  }
  await expect(remaining).toHaveText('2 tasks remaining');
  await page.getByRole('checkbox', { name: 'First task' }).check();
  await expect(remaining).toHaveText('1 task remaining');

  await active.focus();
  await active.press('Enter');
  await expect(active).toHaveAttribute('aria-pressed', 'true');
  await expect(all).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByRole('checkbox', { name: 'Second task' })).toBeVisible();
  await expect(page.getByRole('checkbox', { name: 'First task' })).toHaveCount(0);
  await page.getByRole('checkbox', { name: 'Second task' }).press('Space');
  await expect(page.getByRole('checkbox')).toHaveCount(0);
  await expect(active).toBeFocused();
  await expect(remaining).toHaveText('0 tasks remaining');

  await completed.click();
  await expect(completed).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('checkbox')).toHaveCount(2);
  await page.getByRole('checkbox', { name: 'First task' }).press('Space');
  await expect(page.getByRole('checkbox', { name: 'First task' })).toHaveCount(0);
  await expect(page.getByRole('checkbox', { name: 'Second task' })).toBeFocused();
  await expect(remaining).toHaveText('1 task remaining');

  await page.reload();
  await expect(all).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('checkbox', { name: 'First task' })).not.toBeChecked();
  await expect(page.getByRole('checkbox', { name: 'Second task' })).toBeChecked();
  await expect(remaining).toHaveText('1 task remaining');
  await completed.click();
  await expect(page.getByRole('checkbox', { name: 'First task' })).toHaveCount(0);
  await expect(page.getByRole('checkbox', { name: 'Second task' })).toBeVisible();
  await page.getByRole('button', { name: 'Delete Second task' }).click();
  await expect(completed).toBeFocused();
  await expect(page.getByRole('checkbox')).toHaveCount(0);
  await expect(remaining).toHaveText('1 task remaining');
  await active.click();
  await expect(page.getByRole('checkbox', { name: 'First task' })).toBeVisible();
  await page.getByRole('button', { name: 'Delete First task' }).click();
  await expect(active).toBeFocused();
  await expect(remaining).toHaveText('0 tasks remaining');
});

test('clear completed preserves active tasks across reload', async ({ page }) => {
  await page.goto('/');
  const input = page.getByRole('textbox', { name: 'New task' });
  const clear = page.getByRole('button', { name: 'Clear completed', exact: true });
  const completed = page.getByRole('button', { name: 'Completed', exact: true });
  for (const name of ['Draft notes', 'Send notes']) {
    await input.fill(name);
    await input.press('Enter');
  }
  await expect(clear).toBeDisabled();
  await page.getByRole('checkbox', { name: 'Draft notes' }).check();
  await completed.click();
  await expect(clear).toBeEnabled();
  await page.keyboard.press('Tab');
  await expect(clear).toBeFocused();
  await page.keyboard.press('Enter');

  await expect(completed).toBeFocused();
  await expect(completed).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('checkbox')).toHaveCount(0);
  await expect(page.getByText('No completed tasks.', { exact: true })).toBeVisible();
  await expect(page.getByText('1 task remaining', { exact: true })).toBeVisible();
  await expect(clear).toBeDisabled();

  await page.reload();
  await expect(page.getByRole('checkbox')).toHaveCount(1);
  const survivor = page.getByRole('checkbox', { name: 'Send notes' });
  await expect(survivor).toBeVisible();
  await expect(survivor).not.toBeChecked();
  await expect(clear).toBeDisabled();
});

test('new tasks survive reload after saved tasks could not be read', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('task-ledger.v1', '{'));
  await page.reload();
  const status = page.getByRole('status');
  await expect(status).toHaveText('Saved tasks could not be read.');
  await expect(status).toBeVisible();

  const input = page.getByRole('textbox', { name: 'New task' });
  await input.fill('Book tickets');
  await input.press('Enter');
  const task = page.getByRole('checkbox', { name: 'Book tickets' });
  await expect(task).toBeVisible();

  await page.reload();
  await expect(task).toBeVisible();
  await expect(status).toHaveText('');
});

async function loadLedger(page, tasks) {
  await page.goto('/');
  await page.evaluate(tasks => localStorage.setItem('task-ledger.v1', JSON.stringify(tasks)), tasks);
  await page.reload();
}

test('a legacy task can set, edit and clear its due date across reloads', async ({ page }) => {
  const legacy = { text: 'Renew card', done: false };
  await loadLedger(page, [legacy]);
  const date = page.getByLabel('Due date for Renew card', { exact: true });
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('task-ledger.v1')));
  await expect(date).toHaveValue('');
  for (const dueDate of ['2027-01-01', '2027-02-28']) {
    await date.fill(dueDate);
    await page.reload();
    await expect(date).toHaveValue(dueDate);
    expect(await saved()).toEqual([{ ...legacy, dueDate }]);
  }
  await page.getByRole('button', { name: 'Clear date for Renew card' }).press('Enter');
  await expect(date).toBeFocused();
  await page.reload();
  await expect(date).toHaveValue('');
  expect(await saved()).toEqual([legacy]);
});

test.describe('local due dates', () => {
  test.use({ timezoneId: 'America/Los_Angeles' });

  test('overdue follows local midnight, completion and reopening without moving focus', async ({ page }) => {
    const oneSecondBeforeLosAngelesMidnight = new Date('2026-07-10T06:59:59Z');
    await page.clock.install({ time: new Date('2026-07-10T06:58:00Z') });
    await page.clock.pauseAt(oneSecondBeforeLosAngelesMidnight);
    await loadLedger(page, [
      { text: 'Yesterday', done: false, dueDate: '2026-07-08' },
      { text: 'Today', done: false, dueDate: '2026-07-09' },
      { text: 'Tomorrow', done: false, dueDate: '2026-07-10' },
      { text: 'Undated', done: false },
      { text: 'Finished', done: true, dueDate: '2026-07-08' }
    ]);
    const badge = name => page.getByRole('listitem').filter({
      has: page.getByRole('checkbox', { name, exact: true })
    }).getByText('Overdue', { exact: true });
    await expect(badge('Yesterday')).toBeVisible();
    for (const name of ['Today', 'Tomorrow', 'Undated', 'Finished']) await expect(badge(name)).toBeHidden();

    const checkbox = page.getByRole('checkbox', { name: 'Yesterday' });
    const date = page.getByLabel('Due date for Yesterday');
    await checkbox.check();
    await page.reload();
    await expect(date).toBeDisabled();
    await expect(date).toHaveValue('2026-07-08');
    await expect(page.getByRole('button', { name: 'Clear date for Yesterday' })).toHaveCount(0);
    await expect(badge('Yesterday')).toBeHidden();
    await checkbox.uncheck();
    await expect(date).toBeEnabled();
    await expect(date).toHaveValue('2026-07-08');
    await expect(badge('Yesterday')).toBeVisible();

    const today = page.getByLabel('Due date for Today');
    await today.focus();
    await page.clock.runFor(1000);
    await expect(badge('Today')).toBeVisible();
    await expect(badge('Tomorrow')).toBeHidden();
    await expect(today).toBeFocused();

    await page.getByRole('button', { name: 'Clear date for Today' }).click();
    await expect(badge('Today')).toBeHidden();
    await page.reload();
    await expect(today).toHaveValue('');
    await expect(badge('Today')).toBeHidden();
  });
});
