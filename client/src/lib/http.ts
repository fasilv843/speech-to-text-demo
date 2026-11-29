import { API_BASE_URL } from '../config/env'

// Status codes the client checks for by name.
export const HTTP_STATUS = {
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  NOT_FOUND: 404,
} as const

export class HttpError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

// NestJS errors look like { message: string | string[] }.
async function readErrorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { message?: string | string[] }
    const message = Array.isArray(body.message) ? body.message.join(', ') : body.message
    if (message) return message
  } catch {
    // Not JSON: fall back to the status text.
  }
  return `Request failed: ${response.status} ${response.statusText}`
}

// Fetch that throws HttpError (with the server's message) for non-2xx responses.
async function send(path: string, init?: RequestInit): Promise<Response> {
  const response = await fetch(`${API_BASE_URL}${path}`, init)
  if (!response.ok) {
    throw new HttpError(response.status, await readErrorMessage(response))
  }
  return response
}

async function request<TResponse>(path: string, init?: RequestInit): Promise<TResponse> {
  const response = await send(path, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  })
  if (response.status === HTTP_STATUS.NO_CONTENT) {
    return undefined as TResponse
  }
  return (await response.json()) as TResponse
}

export function getJson<TResponse>(path: string): Promise<TResponse> {
  return request<TResponse>(path)
}

export function postJson<TResponse>(path: string, body: unknown): Promise<TResponse> {
  return request<TResponse>(path, { method: 'POST', body: JSON.stringify(body) })
}

export function patchJson<TResponse>(path: string, body: unknown): Promise<TResponse> {
  return request<TResponse>(path, { method: 'PATCH', body: JSON.stringify(body) })
}

// Binary responses, e.g. audio.
export async function getBlob(path: string): Promise<Blob> {
  return (await send(path)).blob()
}

export function deleteRequest(path: string): Promise<void> {
  return request<void>(path, { method: 'DELETE' })
}
