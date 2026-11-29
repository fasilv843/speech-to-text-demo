// AudioWorklet: turns microphone audio into 16 kHz mono PCM16 chunks (~100 ms each).
// Plain JS because it is loaded by URL into the audio thread (see micRecorder.ts).
// It downsamples itself because browsers (e.g. Firefox) can't resample a live mic stream.

class PcmRecorderProcessor extends AudioWorkletProcessor {
  constructor(options) {
    super()
    const { targetSampleRate = 16000, chunkMs = 100 } = options.processorOptions ?? {}

    // `sampleRate` is a global in the AudioWorklet scope (the context's rate, e.g. 48000).
    this.ratio = sampleRate / targetSampleRate
    this.chunkSize = Math.round((targetSampleRate * chunkMs) / 1000)
    this.chunk = new Int16Array(this.chunkSize)
    this.chunkLength = 0

    // Box-filter downsampling: average the input samples that map to each output sample.
    this.sum = 0
    this.count = 0
    this.inputPosition = 0
    this.nextOutputAt = this.ratio
  }

  process(inputs) {
    const channel = inputs[0]?.[0] // first channel of the first input (mono)
    if (!channel) return true

    for (let i = 0; i < channel.length; i++) {
      this.sum += channel[i]
      this.count++
      this.inputPosition++
      if (this.inputPosition >= this.nextOutputAt) {
        this.push(this.sum / this.count)
        this.sum = 0
        this.count = 0
        this.nextOutputAt += this.ratio
      }
    }
    return true
  }

  push(sample) {
    const clamped = Math.max(-1, Math.min(1, sample))
    this.chunk[this.chunkLength++] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff

    if (this.chunkLength === this.chunkSize) {
      // Transfer the buffer to the main thread (no copy), then start a new one.
      this.port.postMessage(this.chunk.buffer, [this.chunk.buffer])
      this.chunk = new Int16Array(this.chunkSize)
      this.chunkLength = 0
    }
  }
}

registerProcessor('pcm-recorder', PcmRecorderProcessor)
