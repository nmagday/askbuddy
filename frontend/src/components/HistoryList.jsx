// Shows the past conversations, or "No conversations yet" (Modules sheet: HistoryList).
// conversations: null while loading, otherwise a list newest first:
//   [{ id, title, created_at }, ...]

// "2026-12-10T09:15:00" -> "10 Dec 2026, 09:15"
function formatDate(isoText) {
  return new Date(isoText).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function HistoryList({
  conversations,
  selectedId,
  onSelect,
  disabled,
  unavailableMessage,
}) {
  // The list could not be loaded (ERR-07): show the message instead of the list.
  if (unavailableMessage) {
    return <p className="history-note error">! {unavailableMessage}</p>;
  }
  if (conversations === null) return null; // still loading
  if (conversations.length === 0) {
    return <p className="history-note">No conversations yet</p>;
  }

  return (
    <ul className="history">
      {conversations.map((conversation) => (
        <li key={conversation.id}>
          <button
            type="button"
            className={conversation.id === selectedId ? "selected" : ""}
            title={conversation.title}
            disabled={disabled}
            onClick={() => onSelect(conversation.id)}
          >
            <span className="history-title">{conversation.title}</span>
            <span className="history-date">{formatDate(conversation.created_at)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
