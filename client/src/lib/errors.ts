// Turns anything thrown into a message that can be shown to the user.
export function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Something went wrong'
}
