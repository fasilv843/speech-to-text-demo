// Placeholder bubble while the assistant reply is being generated.
export function ReplyPending() {
  return (
    <div
      className="flex items-center gap-1 self-start rounded-2xl bg-surface-muted px-4 py-3"
      role="status"
      aria-label="Assistant is replying"
    >
      {[0, 150, 300].map((delay) => (
        <span
          key={delay}
          className="size-1.5 animate-bounce rounded-full bg-fg-muted"
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </div>
  )
}
