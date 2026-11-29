// Bytes converted per String.fromCharCode call, so large buffers don't overflow the argument limit.
const SLICE_BYTES = 0x8000

// ArrayBuffer -> base64.
export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  for (let i = 0; i < bytes.length; i += SLICE_BYTES) {
    binary += String.fromCharCode(...bytes.subarray(i, i + SLICE_BYTES))
  }
  return btoa(binary)
}
