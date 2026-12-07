import { errorMessage } from '../../lib/errors'
import { fetchMessageAudio } from './speech.api'
import type { AudioTarget, SpeechState } from './speech.types'

// One player for the whole app: starting any audio stops whatever else is playing.

// Identifies one playable audio: a message can have both speech and a recording.
export function audioKey({ kind, messageId }: Pick<AudioTarget, 'kind' | 'messageId'>): string {
  return `${kind}:${messageId}`
}

let state: SpeechState = { key: null, status: 'idle', error: null }
const listeners = new Set<() => void>()
const audio = new Audio()
// Object URLs of audio already downloaded, keyed by audio + message version.
const audioUrls = new Map<string, string>()
// Incremented on every play/stop, so a slow download can tell it was superseded.
let requestId = 0

function setState(next: Partial<SpeechState>) {
  state = { ...state, ...next }
  listeners.forEach((listener) => listener())
}

audio.addEventListener('ended', () => setState({ key: null, status: 'idle' }))

export const speechPlayer = {
  getState: (): SpeechState => state,

  subscribe(listener: () => void): () => void {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },

  stop() {
    requestId++
    audio.pause()
    setState({ key: null, status: 'idle' })
  },

  async play(target: AudioTarget) {
    speechPlayer.stop()
    const myRequest = requestId
    const key = audioKey(target)
    setState({ key, status: 'loading', error: null })

    try {
      const urlKey = `${key}@${target.version}`
      let url = audioUrls.get(urlKey)
      if (!url) {
        url = URL.createObjectURL(await fetchMessageAudio(target.chatId, target.messageId, target.kind))
        audioUrls.set(urlKey, url)
      }
      if (myRequest !== requestId) return // stopped or replaced while downloading

      audio.src = url
      await audio.play()
      setState({ status: 'playing' })
    } catch (err) {
      if (myRequest !== requestId) return
      setState({ key: null, status: 'idle', error: { key, message: errorMessage(err) } })
    }
  },

  // Play button: stop this audio if it is active, otherwise play it.
  toggle(target: AudioTarget) {
    if (state.key === audioKey(target) && state.status !== 'idle') {
      speechPlayer.stop()
    } else {
      void speechPlayer.play(target)
    }
  },
}
