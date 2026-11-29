import type { Message } from './message.entity.js';

// Result of sending or editing a user message: the saved message plus the assistant reply.
// If the reply could not be generated, the user message is still saved and replyError explains why.
export interface MessageExchange {
  userMessage: Message;
  assistantMessage: Message | null;
  replyError?: string;
}
