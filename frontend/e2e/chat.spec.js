// Browser tests for US-01 to US-04. The titles match the Test Cases sheet.
import { expect, test } from '@playwright/test';
import { ask, chatWindow, input, send, sendButton } from './helpers.js';

test('the welcome line shows on an empty chat', async ({ page }) => { // TC-26 (DEF-01)
  await page.goto('/');

  await expect(page.getByText('Ask me anything to get started.')).toBeVisible();
});

test('sending a message shows it and clears the box', async ({ page }) => { // TC-05
  await page.goto('/');

  await send(page, 'What is Python?');

  await expect(chatWindow(page).getByText('What is Python?', { exact: true })).toBeVisible();
  await expect(input(page)).toHaveValue('');
});

test('an empty message shows a hint and sends nothing', async ({ page }) => { // TC-06 (ERR-01)
  const chatRequests = [];
  page.on('request', (request) => {
    if (request.url().includes('/api/chat')) chatRequests.push(request);
  });
  await page.goto('/');

  await sendButton(page).click();

  await expect(page.getByText('Please type a message first.')).toBeVisible();
  expect(chatRequests).toHaveLength(0);
});

test('a too long message shows a hint and keeps the text', async ({ page }) => { // TC-07 (ERR-02)
  const chatRequests = [];
  page.on('request', (request) => {
    if (request.url().includes('/api/chat')) chatRequests.push(request);
  });
  const tooLong = 'a'.repeat(2001);
  await page.goto('/');

  await send(page, tooLong);

  await expect(
    page.getByText('Your message is too long. Please keep it under 2000 characters.'),
  ).toBeVisible();
  await expect(input(page)).toHaveValue(tooLong);
  expect(chatRequests).toHaveLength(0);
});

test('the AI reply appears under the question', async ({ page }) => { // TC-10
  await page.goto('/');

  await send(page, 'What is Python?');

  await expect(chatWindow(page).getByText('Python is a programming language.')).toBeVisible();
});

test('messages appear in order and look different by sender', async ({ page }) => { // TC-24
  await page.goto('/');

  await ask(page, 'What is Python?', 1);
  await ask(page, 'Who created it?', 2);

  const bubbles = chatWindow(page).locator('.message');
  await expect(bubbles).toHaveText([
    'What is Python?',
    'Python is a programming language.',
    'Who created it?',
    'Guido van Rossum created Python.',
  ]);
  await expect(bubbles.nth(0)).toHaveClass(/user/);
  await expect(bubbles.nth(1)).toHaveClass(/assistant/);
  const mine = await bubbles.nth(0).boundingBox();
  const theirs = await bubbles.nth(1).boundingBox();
  expect(mine.x).toBeGreaterThan(theirs.x); // your messages are on the right
});

test('the window scrolls to the newest message', async ({ page }) => { // TC-25
  await page.goto('/');

  for (let i = 1; i <= 12; i += 1) {
    await ask(page, `Question ${i}`, i);
  }

  const isAtTheBottom = () =>
    chatWindow(page).evaluate((el) => Math.abs(el.scrollTop + el.clientHeight - el.scrollHeight) <= 1);
  await expect.poll(isAtTheBottom).toBe(true);
  await expect(chatWindow(page).locator('.message').last()).toHaveText('Fake answer to: Question 12');
});
