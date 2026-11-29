// How a message was created:
//   text          typed by the user
//   voice         speech-to-text result sent unchanged
//   voice_edited  speech-to-text result changed before sending, or edited later
export const MESSAGE_TYPES = ['text', 'voice', 'voice_edited'] as const;
export type MessageType = (typeof MESSAGE_TYPES)[number];

export const MESSAGE_CONTENT_MAX_LENGTH = 5000;
export const VOICE_LANGUAGE_MAX_LENGTH = 20;
