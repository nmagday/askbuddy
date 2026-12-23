// Browser tests for the history list (US-07).
import { expect, test } from '@playwright/test';
import { CORS, TEXT, ask, chatWindow } from './helpers.js';

const newChat = (page) => page.getByRole('button', { name: /New chat/ });
const historyItems = (page) => page.locator('.history button');

// Makes two chats: "What is Python?" first, then "How do I boil an egg?".
async function makeTwoChats(page) {
  await page.goto('/');
  await ask(page, 'What is Python?', 1);
  await newChat(page).click();
  await ask(page, 'How do I boil an egg?', 1);
}

test('the empty history shows No conversations yet', async ({ page }) => { // TC-49
  await page.goto('/');

  await expect(page.getByText('No conversations yet')).toBeVisible();
});

test('the history lists conversations newest first', async ({ page }) => { // TC-50
  await makeTwoChats(page);

  await expect(historyItems(page)).toHaveCount(2);
  await expect(historyItems(page).nth(0)).toContainText('How do I boil an egg?');
  await expect(historyItems(page).nth(1)).toContainText('What is Python?');
  await expect(page.locator('.history-date').first()).toHaveText(/^\d{2} \w{3,4} \d{4}, \d{2}:\d{2}$/);
});

test('opening a past conversation shows its messages and the chat continues', async ({ page }) => { // TC-51
  await makeTwoChats(page);

  await historyItems(page).nth(1).click(); // the older chat

  await expect(chatWindow(page).getByText('Python is a programming language.')).toBeVisible();
  await expect(chatWindow(page).getByText('How do I boil an egg?')).toBeHidden();
  await ask(page, 'Who created it?', 2);
  await expect(chatWindow(page).getByText('Guido van Rossum created Python.')).toBeVisible();
});

test('the history cannot load shows the database message', async ({ page }) => { // TC-52 (ERR-07)
  await page.route('**/api/conversations', (route) =>
    route.fulfill({ status: 503, json: { detail: 'Database unavailable' }, headers: CORS }),
  );

  await page.goto('/');

  await expect(page.locator('.sidebar').getByText(TEXT.database)).toBeVisible();
  await expect(page.getByRole('alert').getByText(TEXT.database)).toBeVisible();
});

test('opening a missing conversation shows not found', async ({ page }) => { // TC-53 (ERR-08)
  await page.goto('/');
  await ask(page, 'What is Python?', 1);
  await page.route('**/api/conversations/*', (route) =>
    route.fulfill({ status: 404, json: { detail: 'conversation not found' }, headers: CORS }),
  );

  await historyItems(page).first().click();

  await expect(page.getByRole('alert').getByText(TEXT.notfound)).toBeVisible();
  await expect(chatWindow(page).locator('.message')).toHaveCount(0);
});
