// Sends requests to our own backend (Modules sheet: api.js).
// The React app never calls the AI service directly.
import { getClientId } from "./clientId";

const API_URL = "http://localhost:8000";

// An error with a "kind" that App.jsx turns into a friendly message.
export class ApiError extends Error {
  constructor(kind) {
    super(kind);
    this.kind = kind;
  }
}

// What each HTTP status from our backend means (Phase 2 Error Handling sheet).
// 503 is special: see errorKind below.
const KIND_BY_STATUS = {
  404: "notfound", // ERR-08: conversation not found
  502: "ai", // ERR-04: the AI returned an error
  500: "unexpected", // ERR-06: unexpected server error
};

async function errorKind(response) {
  if (response.status === 503) {
    // Two different problems use 503, so read the detail text.
    const data = await response.json().catch(() => ({}));
    return data.detail === "Database unavailable"
      ? "database" // ERR-07
      : "slow"; // ERR-03: the AI took too long
  }
  return KIND_BY_STATUS[response.status] ?? "unexpected";
}

// One place that sends every request with the browser ID.
async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: { "Content-Type": "application/json", "X-Client-Id": getClientId() },
    });
  } catch {
    throw new ApiError("network"); // ERR-05: the server could not be reached
  }
  if (!response.ok) {
    throw new ApiError(await errorKind(response));
  }
  return response.json();
}

// API-01: POST /api/chat. conversationId is null for a new chat.
// Returns { reply, conversationId }.
export async function sendMessage(message, conversationId) {
  const data = await request("/api/chat", {
    method: "POST",
    body: JSON.stringify({ message, conversation_id: conversationId }),
  });
  return { reply: data.reply, conversationId: data.conversation_id };
}

// API-02: GET /api/conversations (newest first)
export function listConversations() {
  return request("/api/conversations");
}

// API-03: GET /api/conversations/{id} (with all its messages)
export function getConversation(id) {
  return request(`/api/conversations/${id}`);
}
