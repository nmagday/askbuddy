// Shows the "thinking" signal while waiting for the AI (Modules sheet: ThinkingIndicator).
export default function ThinkingIndicator() {
  return (
    <div className="thinking" role="status">
      <span className="dot" />
      <span className="dot" />
      <span className="dot" />
      <span className="thinking-text">thinking…</span>
    </div>
  );
}
