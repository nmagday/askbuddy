// Browser tests for New chat (US-08).
import { expect, test } from '@playwright/test';
import { ask, chatWindow, send } from './helpers.js';

const newChat = (page) => page.getByRole('button', { name: /New chat/ });
const historyItems = (page) => page.locator('.history button');

test('New chat empties the window and keeps the old conversation', async ({ page }) => { // TC-54
  await page.goto('/');
  await ask(page, 'What is Python?', 1);

  await newChat(page).click();

  await expect(page.getByText('Ask me anything to get started.')).toBeVisible();
  await expect(chatWindow(page).locator('.message')).toHaveCount(0);
  await expect(historyItems(page)).toHaveCount(1); // the old conversation is still saved
  await historyItems(page).first().click();
  await expect(chatWindow(page).getByText('Python is a programming language.')).toBeVisible();
});

test('New chat and the history are disabled while waiting', async ({ page }) => { // TC-55
  await page.goto('/');
  await ask(page, 'What is Python?', 1);
  await newChat(page).click();
  await page.route('**/api/chat', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500)); // the answer takes 1.5 seconds
    await route.continue();
  });

  await send(page, 'How do I boil an egg?');

  await expect(newChat(page)).toBeDisabled();
  await expect(historyItems(page).first()).toBeDisabled();
  await expect(chatWindow(page).getByText('Fake answer to: How do I boil an egg?')).toBeVisible();
  await expect(newChat(page)).toBeEnabled();
  await expect(historyItems(page).first()).toBeEnabled();
});
