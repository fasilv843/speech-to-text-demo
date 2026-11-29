export const CHAT_NAME_MAX_LENGTH = 100;

const AUTO_NAME_MAX_WORDS = 6;
const AUTO_NAME_MAX_LENGTH = 60;

// Builds a chat name from the first message: its first few words, cut to a sane length.
export function deriveChatName(content: string): string {
  const words = content
    .trim()
    .split(/\s+/)
    .slice(0, AUTO_NAME_MAX_WORDS)
    .join(' ');
  return words.length > AUTO_NAME_MAX_LENGTH
    ? `${words.slice(0, AUTO_NAME_MAX_LENGTH - 1).trimEnd()}…`
    : words;
}
