// Writing systems we can name for the model. Order = how they are listed in the hint.
const SCRIPTS: Array<[name: string, pattern: RegExp]> = [
  ['Latin', /\p{Script=Latin}/u],
  ['Devanagari', /\p{Script=Devanagari}/u],
  ['Malayalam', /\p{Script=Malayalam}/u],
  ['Tamil', /\p{Script=Tamil}/u],
  ['Telugu', /\p{Script=Telugu}/u],
  ['Kannada', /\p{Script=Kannada}/u],
  ['Bengali', /\p{Script=Bengali}/u],
  ['Gujarati', /\p{Script=Gujarati}/u],
  ['Gurmukhi', /\p{Script=Gurmukhi}/u],
  ['Odia', /\p{Script=Oriya}/u],
  ['Arabic', /\p{Script=Arabic}/u],
  ['Cyrillic', /\p{Script=Cyrillic}/u],
  ['Chinese', /\p{Script=Han}/u],
  ['Japanese kana', /[\p{Script=Hiragana}\p{Script=Katakana}]/u],
  ['Korean', /\p{Script=Hangul}/u],
  ['Thai', /\p{Script=Thai}/u],
];

export function detectScripts(text: string): string[] {
  return SCRIPTS.filter(([, pattern]) => pattern.test(text)).map(
    ([name]) => name,
  );
}

// A reminder sent with the latest user message (never stored). Small models tend to copy the
// language of earlier replies, or to drop one language of a mixed message; naming the scripts
// found in the message keeps the reply in the user's language mix.
export function languageReminder(latestUserMessage: string): string {
  const scripts = detectScripts(latestUserMessage);
  const scriptRule =
    scripts.length > 1
      ? ` The message mixes ${scripts.join(' and ')} script, so your reply must mix the same languages and scripts in a similar way.`
      : scripts.length === 1
        ? ` The message is written in ${scripts[0]} script; reply in that script (if it is English, reply in English).`
        : '';

  return `[Instruction from the app, not part of the user's message: reply in the same language(s) as the message above.${scriptRule} Ignore the language of earlier messages and replies.]`;
}
