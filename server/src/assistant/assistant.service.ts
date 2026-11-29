import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Content, GoogleGenAI } from '@google/genai';
import { GEMINI_CLIENT } from '../gemini/gemini.module.js';
import { languageReminder } from './language-hint.js';

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

const DEFAULT_CHAT_MODEL = 'gemini-3.5-flash-lite';
const REPLY_TIMEOUT_MS = 30_000;

// Language mirroring: the reply follows the language(s) and script of the user's LATEST
// message, not earlier replies and not any default language.
const SYSTEM_INSTRUCTION = `You are a helpful assistant in a chat app. Messages are often transcribed from speech, in any language.

Always reply in exactly the same language(s) and script as the user's latest message:
- English only -> reply only in English.
- Hindi in Devanagari -> reply in Hindi, in Devanagari.
- Hindi written in Latin letters (Hinglish) -> reply the same way.
- Malayalam in Malayalam script -> reply in Malayalam, in Malayalam script.
- Any other language -> reply in that language and script.
- A mix of languages (for example English with Malayalam, or Hindi with English) -> reply with the same mix, in roughly the same proportions and scripts.
Decide from the latest user message only. Never switch to a language the user did not use in it, even if earlier messages or your earlier replies used another language.

Be concise and helpful. Write plain text without Markdown formatting.`;

@Injectable()
export class AssistantService {
  private readonly model: string;

  constructor(
    @Inject(GEMINI_CLIENT) private readonly ai: GoogleGenAI,
    config: ConfigService,
  ) {
    this.model = config.get<string>('GEMINI_CHAT_MODEL', DEFAULT_CHAT_MODEL);
  }

  // history: oldest first, ending with the user message to answer.
  async generateReply(history: ChatTurn[]): Promise<string> {
    const contents: Content[] = history.map((turn) => ({
      role: turn.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: turn.content }],
    }));

    // Remind the model of the latest message's language mix (sent to Gemini only, not stored).
    const latest = history.at(-1);
    if (latest?.role === 'user') {
      contents.at(-1)?.parts?.push({ text: languageReminder(latest.content) });
    }

    const response = await this.ai.models.generateContent({
      model: this.model,
      contents,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        abortSignal: AbortSignal.timeout(REPLY_TIMEOUT_MS),
      },
    });

    const text = response.text?.trim();
    if (!text) {
      throw new Error('Gemini returned an empty reply');
    }
    return text;
  }
}
