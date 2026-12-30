import { describe, expect, it } from 'vitest';
import { findInstallPlatform } from '../src/pwa/installation';

const ANDROID_FIREFOX = 'Mozilla/5.0 (Android 14; Mobile; rv:131.0) Gecko/131.0 Firefox/131.0';
const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ' +
  'Version/17.5 Mobile/15E148 Safari/604.1';
const IPAD = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15';

const find = (userAgent: string, maxTouchPoints = 5, isInstalled = false) =>
  findInstallPlatform({ userAgent, maxTouchPoints, isInstalled });

describe('installation of the site', () => {
  it('is offered on phones and tablets', () => {
    expect(find(ANDROID_FIREFOX)).toBe('android');
    expect(find(IPHONE)).toBe('ios');
    expect(find(IPAD)).toBe('ios');
  });

  it('is not offered on a computer', () => {
    expect(find(IPAD, 0)).toBeNull();
    expect(find('Mozilla/5.0 (X11; Linux x86_64; rv:131.0) Gecko/20100101 Firefox/131.0')).toBeNull();
  });

  it('is not offered once installed, nor in the browser of another app', () => {
    expect(find(ANDROID_FIREFOX, 5, true)).toBeNull();
    expect(find('Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) AppleWebKit/537.36 Chrome/129.0')).toBeNull();
    expect(find(IPHONE.replace(' Safari/604.1', ' Instagram 350.0'))).toBeNull();
  });
});
