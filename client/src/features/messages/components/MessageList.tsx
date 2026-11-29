import { useEffect, useRef, type ReactNode } from 'react'

interface MessageListProps {
  children: ReactNode
  // Changes whenever content is added, so the list scrolls to the newest item.
  scrollKey: string | number
}

export function MessageList({ children, scrollKey }: MessageListProps) {
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [scrollKey])

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto flex max-w-3xl flex-col gap-7 px-4 py-8 sm:px-6">
        {children}
        <div ref={endRef} />
      </div>
    </div>
  )
}
