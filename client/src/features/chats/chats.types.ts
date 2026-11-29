// Mirrors the server's Chat entity (server/src/chats/chat.entity.ts).
export interface Chat {
  id: string
  name: string | null // null until auto-named from the first message
  createdAt: string
  updatedAt: string
}
