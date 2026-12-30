import { describe, expect, it } from 'vitest';
import { hideVideoTutorial, isVideoTutorialHidden } from '../src/video/videoTutorial';

describe('video tutorial', () => {
  it('shows until the user hides it', () => {
    let stored: string | null = null;
    const storage = { getItem: () => stored, setItem: (_key: string, value: string) => (stored = value) };
    expect(isVideoTutorialHidden(storage)).toBe(false);
    hideVideoTutorial(storage);
    expect(isVideoTutorialHidden(storage)).toBe(true);
  });

  it('still works when the storage is blocked', () => {
    const blocked = () => {
      throw new Error('blocked');
    };
    expect(isVideoTutorialHidden({ getItem: blocked })).toBe(false);
    expect(() => hideVideoTutorial({ setItem: blocked })).not.toThrow();
  });
});
