// How a message was created:
//   text          typed by the user (and every assistant reply)
//   voice         speech-to-text result sent unchanged
//   voice_edited  speech-to-text result changed before sending, or edited later
export const MESSAGE_TYPES = ['text', 'voice', 'voice_edited'] as const;
export type MessageType = (typeof MESSAGE_TYPES)[number];

export const MESSAGE_ROLES = ['user', 'assistant'] as const;
export type MessageRole = (typeof MESSAGE_ROLES)[number];

export const MESSAGE_CONTENT_MAX_LENGTH = 5000;
export const VOICE_LANGUAGE_MAX_LENGTH = 20;
// A draft can be built from several recordings (record, stop, record again).
export const VOICE_RECORDINGS_MAX_PER_MESSAGE = 20;

// How much of a chat is loaded / sent to the model as context.
export const CHAT_MESSAGES_LIMIT = 500;
export const REPLY_CONTEXT_MESSAGES = 30;
