import { useSyncExternalStore } from 'react'
import { speechPlayer } from '../speechPlayer'

// Subscribes a component to the app-wide speech player.
export function useSpeechPlayer() {
  const state = useSyncExternalStore(speechPlayer.subscribe, speechPlayer.getState)
  return { ...state, toggle: speechPlayer.toggle }
}
