import { Mic } from 'lucide-react'

export function EmptyConversation() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
      <span className="rounded-full bg-primary-soft p-4 text-primary-fg">
        <Mic className="size-6" />
      </span>
      <h2 className="text-lg font-semibold">Start a new conversation</h2>
      <p className="max-w-sm text-sm text-fg-muted">
        Tap the mic and speak in Hindi, English or a mix of both. You'll see the transcript live, can edit it, and then
        send it.
      </p>
    </div>
  )
}
