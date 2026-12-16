import { useEffect, useRef } from "react";
import MessageBubble from "./MessageBubble";

// Shows the messages in order and scrolls to the newest (Modules sheet: ChatWindow).
export default function ChatWindow({ messages }) {
  const windowRef = useRef(null);

  // Every time the messages change, jump to the bottom (newest message).
  useEffect(() => {
    const element = windowRef.current;
    element.scrollTop = element.scrollHeight;
  }, [messages]);

  return (
    <main className="chat-window" ref={windowRef}>
      {messages.length === 0 ? (
        <p className="welcome">Ask me anything to get started.</p>
      ) : (
        // Oldest message first, newest last: the same order as the array.
        messages.map((message, index) => (
          <MessageBubble key={index} message={message} />
        ))
      )}
    </main>
  );
}
