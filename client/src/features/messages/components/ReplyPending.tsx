// Start delay of each bouncing dot, so they bounce one after another.
const DOT_DELAYS_MS = [0, 150, 300]

// Placeholder bubble while the assistant reply is being generated.
export function ReplyPending() {
  return (
    <div
      className="flex items-center gap-1.5 self-start py-2"
      role="status"
      aria-label="Assistant is replying"
    >
      {DOT_DELAYS_MS.map((delay) => (
        <span
          key={delay}
          className="size-2 animate-bounce rounded-full bg-primary motion-reduce:animate-none"
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </div>
  )
}
