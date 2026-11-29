import { useCallback, useEffect, useState } from 'react'
import { createMessage, listMessages } from '../chat.api'
import type { Message } from '../chat.types'

function toErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Something went wrong'
}

export function useChat() {
  const [messages, setMessages] = useState<Message[]>([])
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Load recent history once. The server returns newest first; the chat shows oldest first.
  useEffect(() => {
    let ignore = false
    listMessages()
      .then((page) => {
        if (!ignore) setMessages([...page.items].reverse())
      })
      .catch((err: unknown) => {
        if (!ignore) setError(toErrorMessage(err))
      })
    return () => {
      ignore = true
    }
  }, [])

  const send = useCallback(async (rawText: string) => {
    const content = rawText.trim()
    if (!content) return

    setError(null)
    setIsSending(true)
    try {
      const saved = await createMessage({ content })
      setMessages((prev) => [...prev, saved])
    } catch (err) {
      setError(toErrorMessage(err))
    } finally {
      setIsSending(false)
    }
  }, [])

  return { messages, isSending, error, send }
}
