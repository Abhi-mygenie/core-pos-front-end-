// CR-568: SoundUnlockBanner visibility (APK, logged-out) and browser-specific hint
import React from 'react';
import { render, screen } from '@testing-library/react';
import SoundUnlockBanner, { soundHintText, isNativeApp } from '../../components/notifications/SoundUnlockBanner';

const mockNotif = {
  audioUnlocked: false,
  audioBlockedAt: Date.now(),
  soundEnabled: true,
  setSoundEnabled: jest.fn(),
  unlockAudioNow: jest.fn(),
};
let mockAuth = { isAuthenticated: true };

jest.mock('../../contexts/NotificationContext', () => ({
  useNotifications: () => mockNotif,
}));
jest.mock('../../contexts/AuthContext', () => ({
  useAuth: () => mockAuth,
}));

const FIREFOX_UA = 'Mozilla/5.0 (X11; Linux x86_64; rv:120.0) Gecko/20100101 Firefox/120.0';
const CHROME_UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';

describe('CR-568 SoundUnlockBanner', () => {
  beforeEach(() => {
    mockAuth = { isAuthenticated: true };
    mockNotif.audioUnlocked = false;
    mockNotif.audioBlockedAt = Date.now();
    mockNotif.soundEnabled = true;
    delete window.MyGenieNative;
  });

  test('shown in a browser when blocked after login', () => {
    render(<SoundUnlockBanner />);
    expect(screen.getByTestId('sound-unlock-banner')).toBeInTheDocument();
  });

  test('hidden when logged out (login page / after logout)', () => {
    mockAuth = { isAuthenticated: false };
    render(<SoundUnlockBanner />);
    expect(screen.queryByTestId('sound-unlock-banner')).toBeNull();
  });

  test('hidden inside the Android APK (window.MyGenieNative)', () => {
    window.MyGenieNative = { setSoundEnabled: jest.fn() };
    expect(isNativeApp()).toBe(true);
    render(<SoundUnlockBanner />);
    expect(screen.queryByTestId('sound-unlock-banner')).toBeNull();
  });

  test('hidden when unlocked, not blocked, or Silent Mode', () => {
    mockNotif.audioUnlocked = true;
    const { rerender } = render(<SoundUnlockBanner />);
    expect(screen.queryByTestId('sound-unlock-banner')).toBeNull();
    mockNotif.audioUnlocked = false;
    mockNotif.audioBlockedAt = 0;
    rerender(<SoundUnlockBanner />);
    expect(screen.queryByTestId('sound-unlock-banner')).toBeNull();
    mockNotif.audioBlockedAt = Date.now();
    mockNotif.soundEnabled = false;
    rerender(<SoundUnlockBanner />);
    expect(screen.queryByTestId('sound-unlock-banner')).toBeNull();
  });

  test('hint text is browser specific', () => {
    expect(soundHintText(FIREFOX_UA)).toMatch(/Autoplay → Allow Audio and Video/);
    expect(soundHintText(CHROME_UA)).toMatch(/Site settings → Sound → Allow/);
  });
});
