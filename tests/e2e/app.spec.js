const { test, expect } = require('@playwright/test');

test.describe('Meeting Notes Distiller Web E2E flow', () => {
  test('should load application, process sample file, verify output and download report', async ({ page }) => {
    // 1. Navigate to home page
    await page.goto('/');

    // 2. Verify title and welcome state
    await expect(page.locator('h1')).toContainText('Meeting Notes Distiller');
    await expect(page.locator('#welcomeContainer')).toBeVisible();

    // 3. Click the sample button to load the Zoom English transcript
    await page.click('button:has-text("Zoom (EN)")');

    // 4. Verify file is added to the queue
    const queueList = page.locator('#fileList');
    await expect(queueList).toBeVisible();
    await expect(queueList).toContainText('zoom_english.srt');

    // 5. Trigger transcript processing
    const processBtn = page.locator('#processBtn');
    await expect(processBtn).toBeEnabled();
    await processBtn.click();

    // 6. Verify dashboard results are rendered
    await expect(page.locator('#dashboard')).toBeVisible();
    await expect(page.locator('#welcomeContainer')).toBeHidden();

    // Verify summaries container has meeting card
    const summaries = page.locator('#summariesContainer');
    await expect(summaries).toContainText('zoom_english.srt');
    await expect(summaries).toContainText('Google Cloud Run');

    // Verify action board groups by assignee
    const board = page.locator('#actionBoard');
    await expect(board).toContainText('Bob');
    await expect(board).toContainText('Alice');
    await expect(board).toContainText('build the docker container');

    // Verify timeline conflict flagging
    const problems = page.locator('#problemsList');
    await expect(problems).toContainText('after the project go-live date');

    // 7. Verify report download triggers on button click
    const downloadPromise = page.waitForEvent('download');
    await page.click('#downloadBtn');
    const download = await downloadPromise;

    // Verify download filename
    expect(download.suggestedFilename()).toBe('Meeting_Notes_Distilled_Report.docx');
  });
});
