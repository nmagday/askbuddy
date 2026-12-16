// Shows one message, styled by sender (Modules sheet: MessageBubble).
// message = { role: "user" | "assistant", text: "..." }
export default function MessageBubble({ message }) {
  return <p className={`message ${message.role}`}>{message.text}</p>;
}
