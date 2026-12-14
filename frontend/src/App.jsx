import { useState } from "react";
import ChatWindow from "./components/ChatWindow";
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
      const reply = await sendMessage(text);
      setMessages((current) => [...current, { role: "assistant", text: reply }]);
    } catch (error) {
      // US-03 will show an error message to the user.
      console.error(error);
    }
  }

  return (
    <div className="app">
      <header className="app-header">AskBuddy</header>
      <ChatWindow messages={messages} />
      <MessageInput onSend={handleSend} maxLength={MAX_MESSAGE_LENGTH} />
    </div>
  );
}
