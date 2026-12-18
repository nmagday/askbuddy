// Starts an empty chat (Modules sheet: NewChatButton).
export default function NewChatButton({ onNewChat, disabled }) {
  return (
    <button type="button" className="new-chat" onClick={onNewChat} disabled={disabled}>
      +&nbsp;&nbsp;New chat
    </button>
  );
}
