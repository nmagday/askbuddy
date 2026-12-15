import { useEffect, useRef } from "react";
import MessageBubble from "./MessageBubble";

// Shows the messages in order and scrolls to the newest (Modules sheet: ChatWindow).
// Anything placed inside <ChatWindow>...</ChatWindow> (the "thinking" signal or
// an error box) is shown below the last message.
export default function ChatWindow({ messages, children }) {
  const windowRef = useRef(null);

  // When the messages or the extra items change, jump to the bottom.
  useEffect(() => {
    const element = windowRef.current;
    element.scrollTop = element.scrollHeight;
  }, [messages, children]);

  return (
    <main className="chat-window" ref={windowRef}>
      {messages.length === 0 && !children ? (
        <p className="welcome">Ask me anything to get started.</p>
      ) : (
        // Oldest message first, newest last: the same order as the array.
        messages.map((message, index) => (
          <MessageBubble key={index} message={message} />
        ))
      )}
      {children}
    </main>
  );
}
