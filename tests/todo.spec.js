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
