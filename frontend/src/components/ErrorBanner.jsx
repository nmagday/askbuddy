// Shows an error message with a "Try again" button (Modules sheet: ErrorBanner).
export default function ErrorBanner({ message, onRetry }) {
  return (
    <div className="error-banner" role="alert">
      <p className="error-text">! {message}</p>
      <button type="button" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}
