// Browser tests for the chat memory (US-05) and for saving (US-06).
import { expect, test } from '@playwright/test';
import { TEXT, ask, chatFailsWith, chatWindow, send } from './helpers.js';

test('a follow up question uses the earlier messages', async ({ page }) => { // TC-33
  await page.goto('/');

  await ask(page, 'What is Python?', 1);
  await send(page, 'Who created it?');

  // The fake AI only knows who "it" is if the earlier messages were sent to it.
  await expect(chatWindow(page).getByText('Guido van Rossum created Python.')).toBeVisible();
});

test('a refresh shows the saved conversation', async ({ page }) => { // TC-42
  await page.goto('/');
  await ask(page, 'What is Python?', 1);

  await page.reload();

  await expect(chatWindow(page).getByText('What is Python?', { exact: true })).toBeVisible();
  await expect(chatWindow(page).getByText('Python is a programming language.')).toBeVisible();
});

test('a database error shows its message', async ({ page }) => { // TC-43 (ERR-07)
  await chatFailsWith(page, 503, 'Database unavailable');
  await page.goto('/');

  await send(page, 'What is Python?');

  await expect(page.getByText(TEXT.database)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
});
