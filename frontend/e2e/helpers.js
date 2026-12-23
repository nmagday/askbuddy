import { expect } from '@playwright/test';

// The friendly messages from the Phase 2 Error Handling sheet.
export const TEXT = {
  slow: 'The chatbot is taking too long. Please try again.', // ERR-03
  ai: 'The chatbot could not answer right now. Please try again.', // ERR-04
  network: "Can't reach the server. Please check your connection.", // ERR-05
  unexpected: 'Something went wrong. Please try again later.', // ERR-06
  database: "We can't reach your saved chats right now. Please try again later.", // ERR-07
  notfound: 'That conversation could not be found.', // ERR-08
};

// Responses made up by the tests need these headers, or the browser blocks them.
export const CORS = { 'access-control-allow-origin': 'http://localhost:5173' };

export const chatWindow = (page) => page.locator('.chat-window');
export const sendButton = (page) => page.getByRole('button', { name: 'Send', exact: true });
export const input = (page) => page.getByPlaceholder('Type your message…');

export async function send(page, text) {
  await input(page).fill(text);
  await sendButton(page).click();
}

// Sends a message and waits until the chat shows `replyNumber` chatbot replies.
export async function ask(page, text, replyNumber) {
  await send(page, text);
  await expect(chatWindow(page).locator('.message.assistant')).toHaveCount(replyNumber);
}

// Makes the next chat calls fail with a given HTTP status (the backend is not reached).
export async function chatFailsWith(page, status, detail) {
  await page.route('**/api/chat', (route) =>
    route.fulfill({ status, json: { detail }, headers: CORS }),
  );
}
