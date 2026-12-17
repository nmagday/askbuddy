import { useCallback, useEffect, useState } from "react";
import ChatWindow from "./components/ChatWindow";
import ErrorBanner from "./components/ErrorBanner";
import MessageInput from "./components/MessageInput";
import NewChatButton from "./components/NewChatButton";
import ThinkingIndicator from "./components/ThinkingIndicator";
import { getConversation, listConversations, sendMessage } from "./api";
import "./App.css";

// Must match MAX_MESSAGE_LENGTH in backend/.env
const MAX_MESSAGE_LENGTH = 2000;

// Friendly messages from the Phase 2 Error Handling sheet.
// Never show technical details to the user.
const ERROR_MESSAGES = {
  slow: "The chatbot is taking too long. Please try again.", // ERR-03
  ai: "The chatbot could not answer right now. Please try again.", // ERR-04
  network: "Can't reach the server. Please check your connection.", // ERR-05
  unexpected: "Something went wrong. Please try again later.", // ERR-06
  database: "We can't reach your saved chats right now. Please try again later.", // ERR-07
  notfound: "That conversation could not be found.", // ERR-08
};

// Helpers that do not use any state live outside the component.
function toError(err, text) {
  return { message: ERROR_MESSAGES[err.kind] ?? ERROR_MESSAGES.unexpected, text };
}

async function fetchLatest() {
  const conversations = await listConversations();
  if (conversations.length === 0) return null; // nothing saved yet
  return getConversation(conversations[0].id);
}

export default function App() {
  const [messages, setMessages] = useState([]);
  const [conversationId, setConversationId] = useState(null); // null = a new chat
  const [isLoading, setIsLoading] = useState(false); // waiting for the AI
  const [isRestoring, setIsRestoring] = useState(true); // loading the saved conversation
  const [error, setError] = useState(null); // { message, text } or null

  // After a page refresh: show the user's most recent saved conversation.
  // useCallback keeps the same function between renders, so the effect below
  // runs only once (when the page opens).
  const restore = useCallback(() => {
    fetchLatest()
      .then((latest) => {
        if (latest) {
          setConversationId(latest.id);
          setMessages(latest.messages.map((m) => ({ role: m.role, text: m.content })));
        }
      })
      .catch((err) => setError(toError(err, null))) // text is null: "Try again" loads it again
      .finally(() => setIsRestoring(false));
  }, []);

  useEffect(() => {
    restore();
  }, [restore]);

  // Asks the AI. Used both for a new message and for "Try again".
  async function askAI(text) {
    setError(null);
    setIsLoading(true);
    try {
      const result = await sendMessage(text, conversationId);
      setConversationId(result.conversationId);
      setMessages((current) => [...current, { role: "assistant", text: result.reply }]);
    } catch (err) {
      if (err.kind === "notfound") {
        // ERR-08: start a new chat that holds only the unsent message
        setConversationId(null);
        setMessages([{ role: "user", text }]);
      }
      setError(toError(err, text)); // keep the text so "Try again" can resend it
    } finally {
      setIsLoading(false);
    }
  }

  function handleSend(text) {
    setMessages((current) => [...current, { role: "user", text }]);
    askAI(text);
  }

  // US-08: start an empty chat. The old conversation stays saved in the database.
  function handleNewChat() {
    setMessages([]);
    setConversationId(null); // the next message creates a new conversation
    setError(null);
  }

  function handleRetry() {
    if (error.text === null) {
      setError(null);
      setIsRestoring(true);
      restore();
    } else {
      askAI(error.text); // the user's message is already in the chat: do not add it again
    }
  }

  // New chat is disabled while waiting, so a late reply cannot land in the wrong chat.
  const busy = isLoading || isRestoring;

  return (
    <div className="app">
      <header className="app-header">AskBuddy</header>
      <div className="layout">
        <aside className="sidebar">
          <NewChatButton onNewChat={handleNewChat} disabled={busy} />
          {/* US-07 will show the list of past conversations here. */}
        </aside>
        <div className="chat-column">
          <ChatWindow messages={messages}>
            {isLoading && <ThinkingIndicator />}
            {error && <ErrorBanner message={error.message} onRetry={handleRetry} />}
          </ChatWindow>
          <MessageInput onSend={handleSend} maxLength={MAX_MESSAGE_LENGTH} disabled={busy} />
        </div>
      </div>
    </div>
  );
}
