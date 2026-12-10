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

async function expectTaskOrder(page, names) {
  const tasks = page.getByRole('checkbox');
  await expect(tasks).toHaveCount(names.length);
  for (const [index, name] of names.entries()) {
    await expect(tasks.nth(index)).toHaveAccessibleName(name);
  }
}

test('due date order is a keyboard-selectable Active view, not saved task order', async ({ page }) => {
  await loadLedger(page, [
    { text: 'Undated', done: false },
    { text: 'Closed later', done: true, dueDate: '2027-03-01' },
    { text: 'Zulu tie', done: false, dueDate: '2027-02-01' },
    { text: 'Alpha tie', done: false, dueDate: '2027-02-01' },
    { text: 'Early', done: false, dueDate: '2027-01-01' },
    { text: 'Closed earlier', done: true, dueDate: '2027-01-01' }
  ]);
  const sort = page.getByRole('combobox', { name: 'Sort active tasks' });
  const filter = name => page.getByRole('button', { name, exact: true });
  const original = ['Undated', 'Zulu tie', 'Alpha tie', 'Early'];
  const all = ['Undated', 'Closed later', 'Zulu tie', 'Alpha tie', 'Early', 'Closed earlier'];
  await expect(sort).toBeHidden();
  await filter('Active').click();
  await expectTaskOrder(page, original);
  await sort.press('ArrowDown');
  await expectTaskOrder(page, ['Early', 'Zulu tie', 'Alpha tie', 'Undated']);
  await sort.press('ArrowUp');
  await expectTaskOrder(page, original);
  await sort.press('ArrowDown');
  await filter('Completed').click();
  await expect(sort).toBeHidden();
  await expectTaskOrder(page, ['Closed later', 'Closed earlier']);
  await filter('All').click();
  await expect(sort).toBeHidden();
  await expectTaskOrder(page, all);
  await filter('Active').click();
  await sort.selectOption({ label: 'Due date' });
  await page.reload();
  await expectTaskOrder(page, all);
  await filter('Active').click();
  await expectTaskOrder(page, original);
});

test('changing a date moves its task and keeps keyboard focus with it', async ({ page }) => {
  await loadLedger(page, [
    { text: 'Later', done: false, dueDate: '2027-03-01' },
    { text: 'Moving', done: false },
    { text: 'Earlier', done: false, dueDate: '2027-01-01' }
  ]);
  await page.getByRole('button', { name: 'Active', exact: true }).click();
  await page.getByRole('combobox', { name: 'Sort active tasks' }).selectOption({ label: 'Due date' });
  const date = page.getByLabel('Due date for Moving', { exact: true });
  await date.fill('2027-02-01');
  await expectTaskOrder(page, ['Earlier', 'Moving', 'Later']);
  await expect(date).toBeFocused();
  await date.fill('2026-12-01');
  await expectTaskOrder(page, ['Moving', 'Earlier', 'Later']);
  await expect(date).toBeFocused();
  await page.getByRole('button', { name: 'Clear date for Moving' }).press('Enter');
  await expectTaskOrder(page, ['Earlier', 'Later', 'Moving']);
  await expect(date).toBeFocused();
  await page.reload();
  await expectTaskOrder(page, ['Later', 'Moving', 'Earlier']);
  await expect(date).toHaveValue('');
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
