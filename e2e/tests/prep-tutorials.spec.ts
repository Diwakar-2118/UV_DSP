import { expect, test } from '@playwright/test';
import { registerViaApi } from './helpers';

test.describe('SQL tutorial & POS device testing', () => {
  test('SQL lessons open, and the example runs in the in-browser playground', async ({ page }) => {
    test.setTimeout(120_000); // first PGlite boot downloads ~5 MB of WebAssembly
    await registerViaApi(page);
    await page.goto('/prep');
    await page.getByRole('tab', { name: 'SQL' }).click();
    await expect(page.getByTestId('sql-tutorial-banner')).toContainText('lessons');
    await expect(page.getByTestId('topic-card').first()).toContainText('Lesson 1');

    // Open the duplicates lesson: notes, practice tasks and its questions
    await page.getByTestId('topic-card').filter({ hasText: 'Duplicate Records' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText('Lesson 20');
    await expect(dialog.getByTestId('practice-tasks')).toBeVisible();
    await expect(dialog.getByTestId('bank-question').first()).toBeVisible();

    // Run the lesson example in the playground
    await dialog.getByTestId('try-in-playground').click();
    await expect(page).toHaveURL(/\/prep\/sql-playground/);
    await expect(page.getByTestId('sql-editor')).toHaveValue(/HAVING COUNT\(\*\) > 1/, { timeout: 60_000 });
    await page.getByTestId('run-sql').click();
    await expect(page.getByTestId('sql-results')).toBeVisible({ timeout: 60_000 });
    await expect(page.getByTestId('sql-row-count')).toHaveText('2 rows'); // the two planted double postings
    await expect(page.getByTestId('schema-table')).toHaveCount(7);

    // Errors from PostgreSQL are shown, and Ctrl+Enter runs the query
    await page.getByTestId('sql-editor').fill('SELECT * FROM no_such_table;');
    await page.getByTestId('sql-editor').press('Control+Enter');
    await expect(page.getByTestId('sql-error')).toContainText('no_such_table');

    // Changes can be undone with Reset
    await page.getByTestId('sql-editor').fill("DELETE FROM refunds; SELECT COUNT(*) AS n FROM refunds;");
    await page.getByTestId('run-sql').click();
    await expect(page.getByTestId('sql-results')).toContainText('0');
    await page.getByTestId('reset-sql').click();
    await page.getByTestId('sql-editor').fill('SELECT COUNT(*) AS n FROM refunds;');
    await page.getByTestId('run-sql').click();
    await expect(page.getByTestId('sql-results').locator('td')).toHaveText('5');
  });

  test('POS Device Testing has study topics and practice questions', async ({ page }) => {
    await registerViaApi(page);
    await page.goto('/prep');
    await page.getByRole('tab', { name: 'POS Device Testing' }).click();
    await expect(page.getByTestId('topic-card')).toHaveCount(14);
    await page.getByTestId('topic-card').filter({ hasText: 'Reversals Timeouts and Offline Handling' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText('auto reversal', { ignoreCase: true });
    await expect(dialog.getByTestId('bank-question').first()).toBeVisible();
    await expect(dialog.getByTestId('try-in-playground')).toHaveCount(0); // playground is SQL-only
  });
});
