import type { Message } from './message.entity.js';

// A message as the API returns it. hasRecording: the original voice recording can be
// played from GET /chats/:chatId/messages/:id/recording.
export type MessageView = Message & { hasRecording: boolean };

// Result of sending or editing a user message: the saved message plus the assistant reply.
// If the reply could not be generated, the user message is still saved and replyError explains why.
export interface MessageExchange {
  userMessage: MessageView;
  assistantMessage: MessageView | null;
  replyError?: string;
}
