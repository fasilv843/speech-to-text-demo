// TanStack Query cache keys for the whole app, in one place so any feature can
// invalidate another feature's data (e.g. sending a message refreshes the chat list).
export const queryKeys = {
  chats: ['chats'] as const,
  messages: (chatId: string) => ['chats', chatId, 'messages'] as const,
}
