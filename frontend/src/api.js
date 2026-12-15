// Sends requests to our own backend (Modules sheet: api.js).
// The React app never calls the AI service directly.

const API_URL = "http://localhost:8000";

// An error with a "kind" that App.jsx turns into a friendly message.
export class ApiError extends Error {
  constructor(kind) {
    super(kind);
    this.kind = kind;
  }
}

// What each HTTP status from our backend means (Phase 2 Error Handling sheet)
const KIND_BY_STATUS = {
  503: "slow", // ERR-03: the AI took too long
  502: "ai", // ERR-04: the AI returned an error
  500: "unexpected", // ERR-06: unexpected server error
};

// API-01: POST /api/chat. Returns the reply text, or throws an ApiError.
export async function sendMessage(message) {
  let response;
  try {
    response = await fetch(`${API_URL}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message }),
    });
  } catch {
    throw new ApiError("network"); // ERR-05: the server could not be reached
  }

  if (!response.ok) {
    throw new ApiError(KIND_BY_STATUS[response.status] ?? "unexpected");
  }
  const data = await response.json();
  return data.reply;
}
