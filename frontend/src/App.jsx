import { useState } from "react";
import MessageInput from "./components/MessageInput";
import { sendMessage } from "./api";
import "./App.css";

// Must match MAX_MESSAGE_LENGTH in backend/.env
const MAX_MESSAGE_LENGTH = 2000;

export default function App() {
  const [messages, setMessages] = useState([]);

  async function handleSend(text) {
    setMessages((current) => [...current, { role: "user", text }]);
    try {
      await sendMessage(text);
      // US-02 will show the reply here.
    } catch (error) {
      // US-03 will show an error message to the user.
      console.error(error);
    }
  }

  return (
    <div className="app">
      <header className="app-header">AskBuddy</header>
      <main className="chat-window">
        {messages.length === 0 ? (
          <p className="welcome">Ask me anything to get started.</p>
        ) : (
          // US-04 will replace this simple list with ChatWindow and MessageBubble.
          messages.map((message, index) => (
            <p key={index} className="message">
              {message.text}
            </p>
          ))
        )}
      </main>
      <MessageInput onSend={handleSend} maxLength={MAX_MESSAGE_LENGTH} />
    </div>
  );
}
