// no-inline: serve the worklet as its own file (some browsers/CSPs reject data: URLs here).
import workletUrl from './pcm-recorder.worklet.js?url&no-inline'
import { CHUNK_MS, PCM_RECORDER_PROCESSOR, TARGET_SAMPLE_RATE } from '../voice.constants'

export type StopRecording = () => void

// Starts capturing the microphone as 16 kHz PCM16 chunks. Resolves with a function that
// stops the mic and releases the audio resources.
export async function startMicRecorder(onChunk: (pcm: ArrayBuffer) => void): Promise<StopRecording> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  })
  const context = new AudioContext()
  const releaseDevice = () => {
    stream.getTracks().forEach((track) => track.stop())
    void context.close()
  }

  try {
    await context.audioWorklet.addModule(workletUrl)
    const source = context.createMediaStreamSource(stream)
    // No outputs: the node is a sink, so the browser processes it without playing anything.
    const recorder = new AudioWorkletNode(context, PCM_RECORDER_PROCESSOR, {
      numberOfOutputs: 0,
      processorOptions: { targetSampleRate: TARGET_SAMPLE_RATE, chunkMs: CHUNK_MS },
    })
    recorder.port.onmessage = (event: MessageEvent<ArrayBuffer>) => onChunk(event.data)
    source.connect(recorder)

    return () => {
      recorder.port.onmessage = null
      source.disconnect()
      releaseDevice()
    }
  } catch (err) {
    releaseDevice()
    throw err
  }
}
