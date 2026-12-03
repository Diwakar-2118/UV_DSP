import { expect, test } from '@playwright/test';
import { registerViaApi, seedLiveJobs } from './helpers';

test.describe('Footer & job market insights', () => {
  test('footer links reach product, learning and legal pages', async ({ page }) => {
    await registerViaApi(page);
    await page.goto('/');
    const footer = page.getByTestId('site-footer');
    await expect(footer).toContainText('CareerPilot');
    for (const heading of ['Products', 'Learn', 'Company', 'Legal']) await expect(footer.getByRole('heading', { name: heading })).toBeVisible();

    await footer.getByRole('link', { name: 'Privacy Policy' }).click();
    await expect(page).toHaveURL(/\/info\/privacy$/);
    await expect(page.getByTestId('info-page')).toContainText('Data you give us');

    await page.getByTestId('site-footer').getByRole('link', { name: 'SQL Tutorial' }).click();
    await expect(page).toHaveURL(/\/prep$/);
    await expect(page.getByTestId('sql-tutorial-banner')).toBeVisible();

    // Switching tabs from the footer while already on /prep
    await page.getByTestId('site-footer').getByRole('link', { name: 'POS Device Testing' }).click();
    await expect(page.getByRole('tab', { name: 'POS Device Testing' })).toHaveAttribute('aria-selected', 'true');
  });

  test('market page reports real counts for role, location and experience', async ({ page }) => {
    await registerViaApi(page);
    const tag = `mkt${Date.now()}`;
    await seedLiveJobs(page.request, tag, [
      { title: `QA Engineer ${tag}`, company: `Mkt Alpha ${tag}`, location: 'Hyderabad, Telangana, India', description: 'Manual testing, SQL and Postman. 3-5 years of experience.' },
      { title: `Senior QA Engineer ${tag}`, company: `Mkt Beta ${tag}`, location: 'Hyderabad, Telangana, India', description: 'Selenium and SQL. Hybrid role. 4-6 years experience.' },
      { title: `QA Lead ${tag}`, company: `Mkt Beta ${tag}`, location: 'Hyderabad, Telangana, India', description: 'Lead QA with 8-12 years of experience.' },
    ]);
    const api = await (await page.request.get('/api/jobs/market', { params: { role: 'QA & Testing', location: 'Hyderabad', band: '3-5' } })).json();
    expect(api.totals.openJobs).toBeGreaterThanOrEqual(2);
    expect(api.companies.map((c: any) => c.name)).toEqual(expect.arrayContaining([`Mkt Alpha ${tag}`, `Mkt Beta ${tag}`]));
    expect(api.skills.map((s: any) => s.skill)).toContain('SQL');

    await page.goto('/market?role=QA%20%26%20Testing&location=Hyderabad&band=3-5');
    await expect(page.getByTestId('market-title')).toHaveText('QA & Testing jobs for 3–5 years experience in Hyderabad');
    await expect(page.getByTestId('market-summary')).toContainText('open QA & Testing job');
    await expect(page.getByTestId('market-newest')).toContainText(tag);
    await expect(page.getByTestId('match-resume')).toHaveAttribute('href', '/matching');

    // Clicking an experience level switches the view
    await page.getByTestId('market-experience').getByRole('button', { name: /5–10 years/ }).click();
    await expect(page).toHaveURL(/band=5-10/);
    await expect(page.getByTestId('market-title')).toContainText('5–10 years');
    await expect(page.getByTestId('market-newest')).toContainText(`QA Lead ${tag}`);
  });
});
