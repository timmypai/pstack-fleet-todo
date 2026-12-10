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
