import { useState } from "react";
import ChatWindow from "./components/ChatWindow";
import ErrorBanner from "./components/ErrorBanner";
import MessageInput from "./components/MessageInput";
import ThinkingIndicator from "./components/ThinkingIndicator";
import { sendMessage } from "./api";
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
};

export default function App() {
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null); // { message, text } or null

  // Asks the AI. Used both for a new message and for "Try again".
  async function askAI(text) {
    setError(null);
    setIsLoading(true);
    try {
      const reply = await sendMessage(text);
      setMessages((current) => [...current, { role: "assistant", text: reply }]);
    } catch (err) {
      const message = ERROR_MESSAGES[err.kind] ?? ERROR_MESSAGES.unexpected;
      setError({ message, text }); // keep the text so "Try again" can resend it
    } finally {
      setIsLoading(false);
    }
  }

  function handleSend(text) {
    setMessages((current) => [...current, { role: "user", text }]);
    askAI(text);
  }

  function handleRetry() {
    askAI(error.text); // the user's message is already in the chat: do not add it again
  }

  return (
    <div className="app">
      <header className="app-header">AskBuddy</header>
      <ChatWindow messages={messages}>
        {isLoading && <ThinkingIndicator />}
        {error && <ErrorBanner message={error.message} onRetry={handleRetry} />}
      </ChatWindow>
      <MessageInput
        onSend={handleSend}
        maxLength={MAX_MESSAGE_LENGTH}
        disabled={isLoading}
      />
    </div>
  );
}
