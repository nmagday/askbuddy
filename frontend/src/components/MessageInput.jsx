import { useRef, useState } from "react";

// Collects a valid message from the user (Modules sheet: MessageInput).
// While `disabled` is true (waiting for the AI), nothing can be sent.
export default function MessageInput({ onSend, maxLength, disabled }) {
  const [text, setText] = useState("");
  const [hint, setHint] = useState("");
  const inputRef = useRef(null);

  function handleSubmit(event) {
    event.preventDefault();
    if (disabled) return;

    if (!text.trim()) {
      setHint("Please type a message first."); // ERR-01
      inputRef.current.focus();
      return;
    }
    if (text.length > maxLength) {
      // ERR-02: keep the typed text so the user can shorten it
      setHint(`Your message is too long. Please keep it under ${maxLength} characters.`);
      inputRef.current.focus();
      return;
    }

    setHint("");
    onSend(text);
    setText("");
  }

  return (
    <form className="input-area" onSubmit={handleSubmit}>
      <div className="input-row">
        <input
          ref={inputRef}
          type="text"
          value={text}
          placeholder="Type your message…"
          onChange={(event) => setText(event.target.value)}
        />
        <button type="submit" disabled={disabled}>
          Send
        </button>
      </div>
      {hint && <p className="hint">! {hint}</p>}
    </form>
  );
}
