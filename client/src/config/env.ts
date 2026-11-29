// Empty string means "same origin": in dev the Vite proxy forwards /api to the server.
export const API_BASE_URL: string = import.meta.env.VITE_API_URL ?? ''
