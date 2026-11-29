import { deriveChatName } from './chat-name.js';

describe('deriveChatName', () => {
  it('uses the first six words', () => {
    expect(
      deriveChatName('  mujhe   kal ki report chahiye by Monday please '),
    ).toBe('mujhe kal ki report chahiye by');
  });

  it('cuts long names to 60 characters with an ellipsis', () => {
    const name = deriveChatName(`${'a'.repeat(80)} b`);

    expect(name).toHaveLength(60);
    expect(name.endsWith('…')).toBe(true);
  });
});
