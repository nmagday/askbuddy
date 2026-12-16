// Creates the browser ID once and returns it (Modules sheet: clientId.js).
// The backend uses it to show each browser only its own conversations.
// There is no login, so this ID is how the app tells browsers apart.

const KEY = "askbuddy_client_id";
let fallbackId = null; // used only if the browser blocks local storage

export function getClientId() {
  try {
    let id = localStorage.getItem(KEY);
    if (!id) {
      id = crypto.randomUUID(); // 36 characters, fits the database column
      localStorage.setItem(KEY, id);
    }
    return id;
  } catch {
    // Local storage is blocked: the app still works, but a refresh starts a new ID.
    fallbackId = fallbackId ?? crypto.randomUUID();
    return fallbackId;
  }
}
