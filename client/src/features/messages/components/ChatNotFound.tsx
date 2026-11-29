import { Link } from 'react-router'

// Shown when the URL points to a chat that doesn't exist or was deleted.
export function ChatNotFound() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 text-sm text-fg-muted">
      <p>This chat doesn't exist or was deleted.</p>
      <Link to="/" className="font-medium text-primary-fg hover:underline">
        Start a new chat
      </Link>
    </div>
  )
}
