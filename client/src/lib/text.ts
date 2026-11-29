// Joins text pieces with a single space, skipping empty ones.
export function joinText(...parts: string[]): string {
  return parts
    .map((part) => part.trim())
    .filter(Boolean)
    .join(' ')
}
