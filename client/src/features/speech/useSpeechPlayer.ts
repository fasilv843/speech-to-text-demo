import { useSyncExternalStore } from 'react'
import { speechPlayer } from './speechPlayer'

export function useSpeechPlayer() {
  const state = useSyncExternalStore(speechPlayer.subscribe, speechPlayer.getState)
  return { ...state, toggle: speechPlayer.toggle }
}
