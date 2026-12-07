import { useCallback, useEffect, useRef, useState } from 'react'
import { TRANSCRIBE_WS_URL } from '../../../config/env'
import { arrayBufferToBase64 } from '../../../lib/base64'
import { joinText } from '../../../lib/text'
import { startMicRecorder, type StopRecording } from '../audio/micRecorder'
import { TranscriptionSocket } from '../transcriptionSocket'
import { MAX_RECORDING_MS } from '../voice.constants'
import type { VoiceResult, VoiceStatus } from '../voice.types'

function micErrorMessage(err: unknown): string {
  if (err instanceof DOMException && err.name === 'NotAllowedError') {
    return 'Microphone permission was denied. Allow it in the browser and try again.'
  }
  if (err instanceof DOMException && err.name === 'NotFoundError') {
    return 'No microphone was found.'
  }
  return 'Could not start the microphone.'
}

function emptyRecording() {
  return {
    finalText: '',
    startedAt: 0,
    durationMs: 0,
    languageCode: undefined as string | undefined,
    recordingId: undefined as string | undefined,
  }
}

interface UseVoiceTranscriptionOptions {
  // Called once per recording with the final transcript (also after an error, with what was heard).
  onComplete: (result: VoiceResult) => void
}

// Mic -> WebSocket -> Gemini Live. Exposes the live transcript while recording.
export function useVoiceTranscription({ onComplete }: UseVoiceTranscriptionOptions) {
  const [status, setStatus] = useState<VoiceStatus>('idle')
  const [finalText, setFinalText] = useState('')
  const [interimText, setInterimText] = useState('')
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  const socketRef = useRef<TranscriptionSocket | null>(null)
  const stopMicRef = useRef<StopRecording | null>(null)
  const autoStopRef = useRef<number | undefined>(undefined)
  const recordingRef = useRef(emptyRecording())
  const onCompleteRef = useRef(onComplete)
  useEffect(() => {
    onCompleteRef.current = onComplete
  })

  const releaseResources = useCallback(() => {
    window.clearTimeout(autoStopRef.current)
    stopMicRef.current?.()
    stopMicRef.current = null
    socketRef.current?.close()
    socketRef.current = null
  }, [])

  const complete = useCallback(() => {
    const { finalText: transcript, startedAt: began, durationMs, languageCode, recordingId } = recordingRef.current
    releaseResources()
    setStatus('idle')
    setFinalText('')
    setInterimText('')
    setStartedAt(null)
    onCompleteRef.current({
      transcript,
      durationMs: durationMs || (began ? Date.now() - began : 0),
      languageCode,
      recordingId,
    })
  }, [releaseResources])

  const stop = useCallback(() => {
    if (!socketRef.current) return
    // Cancelled before the mic started (still connecting): nothing was recorded, so just
    // close the socket. Sending "stop" here could be dropped if the socket isn't open yet.
    if (!stopMicRef.current) {
      complete()
      return
    }
    window.clearTimeout(autoStopRef.current)
    stopMicRef.current?.()
    stopMicRef.current = null
    const began = recordingRef.current.startedAt
    recordingRef.current.durationMs = began ? Date.now() - began : 0
    setStatus('finishing')
    // The server flushes the last words, then answers with "done".
    socketRef.current.stop()
  }, [complete])

  const start = useCallback(() => {
    if (socketRef.current) return
    recordingRef.current = emptyRecording()
    setError(null)
    setStatus('connecting')

    const socket = new TranscriptionSocket(TRANSCRIBE_WS_URL, {
      onReady: () => {
        startMicRecorder((pcm) => socket.sendAudio(arrayBufferToBase64(pcm)))
          .then((stopMic) => {
            if (socketRef.current !== socket) {
              stopMic() // stopped or unmounted while the mic was starting
              return
            }
            stopMicRef.current = stopMic
            const now = Date.now()
            recordingRef.current.startedAt = now
            setStartedAt(now)
            setStatus('recording')
            autoStopRef.current = window.setTimeout(stop, MAX_RECORDING_MS)
          })
          .catch((err: unknown) => {
            releaseResources()
            setStatus('idle')
            setError(micErrorMessage(err))
          })
      },
      onInterim: (text) => setInterimText(text),
      onFinal: (text, languageCode) => {
        recordingRef.current.finalText = joinText(recordingRef.current.finalText, text)
        recordingRef.current.languageCode = languageCode ?? recordingRef.current.languageCode
        setFinalText(recordingRef.current.finalText)
        setInterimText('')
      },
      onDone: (recordingId) => {
        recordingRef.current.recordingId = recordingId
        complete()
      },
      onError: (message) => {
        setError(message)
        complete() // keep whatever was already transcribed
      },
    })
    socketRef.current = socket
  }, [complete, releaseResources, stop])

  // Release the mic and socket if the component goes away mid-recording.
  useEffect(() => releaseResources, [releaseResources])

  return {
    status,
    isActive: status !== 'idle',
    liveText: joinText(finalText, interimText),
    startedAt,
    error,
    clearError: () => setError(null),
    start,
    stop,
  }
}
