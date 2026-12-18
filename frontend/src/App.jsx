import { useCallback, useEffect, useState } from "react";
import ChatWindow from "./components/ChatWindow";
import ErrorBanner from "./components/ErrorBanner";
import HistoryList from "./components/HistoryList";
import MessageInput from "./components/MessageInput";
import NewChatButton from "./components/NewChatButton";
import ThinkingIndicator from "./components/ThinkingIndicator";
import { getConversation, listConversations, sendMessage } from "./api";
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
  database: "We can't reach your saved chats right now. Please try again later.", // ERR-07
  notfound: "That conversation could not be found.", // ERR-08
};

// Helpers that do not use any state live outside the component.
function errorMessage(err) {
  return ERROR_MESSAGES[err.kind] ?? ERROR_MESSAGES.unexpected;
}

function toMessages(conversation) {
  return conversation.messages.map((m) => ({ role: m.role, text: m.content }));
}

// When the page opens: the history list and the newest conversation.
async function fetchStart() {
  const conversations = await listConversations();
  const latest =
    conversations.length > 0 ? await getConversation(conversations[0].id) : null;
  return { conversations, latest };
}

export default function App() {
  const [messages, setMessages] = useState([]);
  const [conversationId, setConversationId] = useState(null); // null = a new chat
  const [conversations, setConversations] = useState(null); // history list (null = loading)
  const [historyError, setHistoryError] = useState(""); // message when the list cannot load
  const [isLoading, setIsLoading] = useState(false); // waiting for the AI
  const [isRestoring, setIsRestoring] = useState(true); // loading saved data
  // { message, text, openId } or null.
  //   text   = a message that "Try again" sends again
  //   openId = a conversation that "Try again" opens again
  //   neither = "Try again" loads the page data again
  const [error, setError] = useState(null);

  // After a page refresh: load the history list and show the newest conversation.
  // useCallback keeps the same function between renders, so the effect below
  // runs only once (when the page opens).
  const restore = useCallback(() => {
    fetchStart()
      .then(({ conversations, latest }) => {
        setConversations(conversations);
        setHistoryError("");
        if (latest) {
          setConversationId(latest.id);
          setMessages(toMessages(latest));
        }
      })
      .catch((err) => {
        setHistoryError(errorMessage(err));
        setError({ message: errorMessage(err), text: null, openId: null });
      })
      .finally(() => setIsRestoring(false));
  }, []);

  useEffect(() => {
    restore();
  }, [restore]);

  // Reloads the history list (for example after a new conversation was saved).
  function refreshHistory() {
    listConversations()
      .then((list) => {
        setConversations(list);
        setHistoryError("");
      })
      .catch((err) => setHistoryError(errorMessage(err)));
  }

  // Asks the AI. Used both for a new message and for "Try again".
  async function askAI(text) {
    setError(null);
    setIsLoading(true);
    try {
      const result = await sendMessage(text, conversationId);
      setConversationId(result.conversationId);
      setMessages((current) => [...current, { role: "assistant", text: result.reply }]);
      refreshHistory(); // a new conversation must show up in the list
    } catch (err) {
      if (err.kind === "notfound") {
        // ERR-08: start a new chat that holds only the unsent message
        setConversationId(null);
        setMessages([{ role: "user", text }]);
        refreshHistory();
      }
      setError({ message: errorMessage(err), text, openId: null }); // "Try again" resends text
    } finally {
      setIsLoading(false);
    }
  }

  function handleSend(text) {
    setMessages((current) => [...current, { role: "user", text }]);
    askAI(text);
  }

  // US-07: open a conversation from the history list.
  function openConversation(id) {
    setError(null);
    setIsRestoring(true);
    getConversation(id)
      .then((conversation) => {
        setConversationId(conversation.id);
        setMessages(toMessages(conversation));
      })
      .catch((err) => {
        if (err.kind === "notfound") {
          // ERR-08: it is gone, so open a new empty chat and refresh the list
          setConversationId(null);
          setMessages([]);
          refreshHistory();
          setError({ message: errorMessage(err), text: null, openId: null });
        } else {
          setError({ message: errorMessage(err), text: null, openId: id });
        }
      })
      .finally(() => setIsRestoring(false));
  }

  // US-08: start an empty chat. The old conversation stays saved in the database.
  function handleNewChat() {
    setMessages([]);
    setConversationId(null); // the next message creates a new conversation
    setError(null);
  }

  function handleRetry() {
    if (error.text) {
      askAI(error.text); // the user's message is already in the chat: do not add it again
    } else if (error.openId) {
      openConversation(error.openId);
    } else {
      setError(null);
      setIsRestoring(true);
      restore();
    }
  }

  // Buttons and the input are disabled while waiting, so a late reply
  // cannot land in the wrong chat.
  const busy = isLoading || isRestoring;

  return (
    <div className="app">
      <header className="app-header">AskBuddy</header>
      <div className="layout">
        <aside className="sidebar">
          <NewChatButton onNewChat={handleNewChat} disabled={busy} />
          <HistoryList
            conversations={conversations}
            selectedId={conversationId}
            onSelect={openConversation}
            disabled={busy}
            unavailableMessage={historyError}
          />
        </aside>
        <div className="chat-column">
          <ChatWindow messages={messages}>
            {isLoading && <ThinkingIndicator />}
            {error && <ErrorBanner message={error.message} onRetry={handleRetry} />}
          </ChatWindow>
          <MessageInput onSend={handleSend} maxLength={MAX_MESSAGE_LENGTH} disabled={busy} />
        </div>
      </div>
    </div>
  );
}
