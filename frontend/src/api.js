// Sends requests to our own backend (Modules sheet: api.js).
// The React app never calls the AI service directly.

const API_URL = "http://localhost:8000";

// API-01: POST /api/chat. Returns the reply text.
export async function sendMessage(message) {
  const response = await fetch(`${API_URL}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message }),
  });
  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }
  const data = await response.json();
  return data.reply;
}
