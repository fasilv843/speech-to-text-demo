const MS_PER_SECOND = 1000
const SECONDS_PER_MINUTE = 60

// Milliseconds -> "m:ss", e.g. 83000 -> "1:23".
export function formatDuration(ms: number): string {
  const totalSeconds = Math.floor(ms / MS_PER_SECOND)
  const minutes = Math.floor(totalSeconds / SECONDS_PER_MINUTE)
  const seconds = totalSeconds % SECONDS_PER_MINUTE
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
}
