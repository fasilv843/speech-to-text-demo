import { errorMessage } from '../../lib/errors'
import { fetchMessageSpeech } from './speech.api'
import type { SpeechState, SpeechTarget } from './speech.types'

// One player for the whole app: starting a message stops whatever else is playing.

let state: SpeechState = { messageId: null, status: 'idle', error: null }
const listeners = new Set<() => void>()
const audio = new Audio()
// Object URLs of audio already downloaded, keyed by message + version.
const audioUrls = new Map<string, string>()
// Incremented on every play/stop, so a slow download can tell it was superseded.
let requestId = 0

function setState(next: Partial<SpeechState>) {
  state = { ...state, ...next }
  listeners.forEach((listener) => listener())
}

audio.addEventListener('ended', () => setState({ messageId: null, status: 'idle' }))

export const speechPlayer = {
  getState: (): SpeechState => state,

  subscribe(listener: () => void): () => void {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },

  stop() {
    requestId++
    audio.pause()
    setState({ messageId: null, status: 'idle' })
  },

  async play({ chatId, messageId, version }: SpeechTarget) {
    speechPlayer.stop()
    const myRequest = requestId
    setState({ messageId, status: 'loading', error: null })

    try {
      const key = `${messageId}@${version}`
      let url = audioUrls.get(key)
      if (!url) {
        url = URL.createObjectURL(await fetchMessageSpeech(chatId, messageId))
        audioUrls.set(key, url)
      }
      if (myRequest !== requestId) return // stopped or replaced while downloading

      audio.src = url
      await audio.play()
      setState({ status: 'playing' })
    } catch (err) {
      if (myRequest !== requestId) return
      setState({ messageId: null, status: 'idle', error: { messageId, message: errorMessage(err) } })
    }
  },

  // Speaker button: stop this message if it is active, otherwise play it.
  toggle(target: SpeechTarget) {
    if (state.messageId === target.messageId && state.status !== 'idle') {
      speechPlayer.stop()
    } else {
      void speechPlayer.play(target)
    }
  },
}
