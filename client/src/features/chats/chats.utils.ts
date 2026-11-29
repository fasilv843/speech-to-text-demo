import { UNTITLED_CHAT_NAME } from './chats.constants'
import type { Chat } from './chats.types'

export function chatTitle(chat: Pick<Chat, 'name'> | undefined): string {
  return chat?.name ?? UNTITLED_CHAT_NAME
}
