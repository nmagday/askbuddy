// Browser tests for the loading signal and the error messages (US-03).
import { expect, test } from '@playwright/test';
import { CORS, TEXT, chatFailsWith, chatWindow, sendButton, send } from './helpers.js';

const tryAgain = (page) => page.getByRole('button', { name: 'Try again' });

test('the thinking signal shows and Send is disabled while waiting', async ({ page }) => { // TC-18
  await page.route('**/api/chat', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1000)); // the answer takes 1 second
    await route.continue();
  });
  await page.goto('/');

  await send(page, 'What is Python?');

  await expect(page.getByText('thinking…')).toBeVisible();
  await expect(sendButton(page)).toBeDisabled();
  await expect(chatWindow(page).getByText('Python is a programming language.')).toBeVisible();
  await expect(page.getByText('thinking…')).toBeHidden();
  await expect(sendButton(page)).toBeEnabled();
});

test('a slow AI shows the too-long message', async ({ page }) => { // TC-19 (ERR-03)
  await chatFailsWith(page, 503, 'AI service timed out');
  await page.goto('/');

  await send(page, 'What is Python?');

  await expect(page.getByText(TEXT.slow)).toBeVisible();
  await expect(tryAgain(page)).toBeVisible();
});

test('an AI error shows its message', async ({ page }) => { // TC-20 (ERR-04)
  await chatFailsWith(page, 502, 'AI service error');
  await page.goto('/');

  await send(page, 'What is Python?');

  await expect(page.getByText(TEXT.ai)).toBeVisible();
});

test('an unreachable server shows its message', async ({ page }) => { // TC-21 (ERR-05)
  await page.route('**/api/chat', (route) => route.abort());
  await page.goto('/');

  await send(page, 'What is Python?');

  await expect(page.getByText(TEXT.network)).toBeVisible();
});

test('an unexpected error shows its message', async ({ page }) => { // TC-22 (ERR-06)
  await chatFailsWith(page, 500, 'Unexpected server error');
  await page.goto('/');

  await send(page, 'What is Python?');

  await expect(page.getByText(TEXT.unexpected)).toBeVisible();
});

test('Try again sends the message again', async ({ page }) => { // TC-23
  let chatCalls = 0;
  await page.route('**/api/chat', (route) => {
    chatCalls += 1;
    if (chatCalls === 1) {
      return route.fulfill({ status: 502, json: { detail: 'AI service error' }, headers: CORS });
    }
    return route.continue(); // the second call reaches the real backend
  });
  await page.goto('/');
  await send(page, 'What is Python?');
  await expect(page.getByText(TEXT.ai)).toBeVisible();

  await tryAgain(page).click();

  await expect(chatWindow(page).getByText('Python is a programming language.')).toBeVisible();
  await expect(page.getByText(TEXT.ai)).toBeHidden();
  await expect(chatWindow(page).locator('.message.user')).toHaveCount(1); // the question is not doubled
  expect(chatCalls).toBe(2);
});
