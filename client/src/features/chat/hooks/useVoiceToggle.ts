import { useCallback, useState } from 'react'

// Placeholder: only tracks UI state for now. Mic capture and streaming will live here later.
export function useVoiceToggle() {
  const [isListening, setIsListening] = useState(false)

  const toggle = useCallback(() => setIsListening((prev) => !prev), [])

  return { isListening, toggle }
}
