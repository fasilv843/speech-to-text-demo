import { detectScripts, languageReminder } from './language-hint.js';

describe('detectScripts', () => {
  it('finds a single script', () => {
    expect(detectScripts('Hello there')).toEqual(['Latin']);
    expect(detectScripts('नमस्ते')).toEqual(['Devanagari']);
    expect(detectScripts('നമസ്കാരം')).toEqual(['Malayalam']);
  });

  it('finds every script in a mixed message', () => {
    expect(detectScripts('He was watching Dune. മൂവി വളരെ നല്ലതായിരുന്നു')).toEqual([
      'Latin',
      'Malayalam',
    ]);
  });

  it('ignores digits and punctuation', () => {
    expect(detectScripts('123 ?!')).toEqual([]);
  });
});

describe('languageReminder', () => {
  it('asks for the same mix when the message mixes scripts', () => {
    expect(languageReminder('Dune movie, മൂവി നല്ലതാണ്')).toContain(
      'mixes Latin and Malayalam script',
    );
  });

  it('names the single script otherwise', () => {
    expect(languageReminder('नमस्ते')).toContain('written in Devanagari script');
  });
});
