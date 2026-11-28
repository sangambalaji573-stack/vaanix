/**
 * VYBE Push Notification Service
 * Manages browser Notifications API, background visibility detection,
 * Web Audio synthetic chime, and notification preferences.
 */

export type NotificationPermissionState = 'granted' | 'denied' | 'default' | 'unsupported';

const PREF_NOTIF_ENABLED = 'vybe_pref_notifications_enabled';
const PREF_SOUND_ENABLED = 'vybe_pref_sound_enabled';

// Web Audio API context for zero-asset melodic chimes
let audioCtx: AudioContext | null = null;
let hasUserInteracted = false;

if (typeof window !== 'undefined') {
  const markInteracted = () => {
    hasUserInteracted = true;
  };
  window.addEventListener('pointerdown', markInteracted, { once: true, passive: true });
  window.addEventListener('keydown', markInteracted, { once: true, passive: true });
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined' || !hasUserInteracted) return null;
  if (!audioCtx) {
    const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioCtxClass) {
      audioCtx = new AudioCtxClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

/**
 * Plays a pleasant modern 2-tone melodic chime (D5 -> A5)
 */
export function playNotificationChime() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gainNode = ctx.createGain();

    // First tone (D5 ~ 587.33Hz)
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(587.33, now);
    osc1.start(now);
    osc1.stop(now + 0.12);

    // Second tone (A5 ~ 880Hz)
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(880, now + 0.08);
    osc2.start(now + 0.08);
    osc2.stop(now + 0.35);

    // Soft envelope to avoid clicking
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(0.18, now + 0.02);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    osc1.connect(gainNode);
    osc2.connect(gainNode);
    gainNode.connect(ctx.destination);
  } catch (err) {
    // Audio might be blocked by browser autoplay policy before user gesture
  }
}

/**
 * Checks if Browser Notifications are supported in this environment
 */
export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

/**
 * Returns current browser notification permission
 */
export function getNotificationPermission(): NotificationPermissionState {
  if (!isNotificationSupported()) return 'unsupported';
  try {
    return Notification.permission as NotificationPermissionState;
  } catch {
    return 'unsupported';
  }
}

/**
 * Requests browser notification permission
 */
export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  if (!isNotificationSupported()) return 'unsupported';

  try {
    // Modern Promise-based API
    const permission = await Notification.requestPermission();
    return permission as NotificationPermissionState;
  } catch (err) {
    // Callback-based fallback for older browsers
    return new Promise((resolve) => {
      try {
        Notification.requestPermission((status) => {
          resolve(status as NotificationPermissionState);
        });
      } catch {
        resolve('unsupported');
      }
    });
  }
}

/**
 * Check if the application is currently in the background or not focused
 */
export function isAppInBackground(): boolean {
  if (typeof document === 'undefined') return false;
  return document.hidden || document.visibilityState === 'hidden' || !document.hasFocus();
}

export interface PushNotificationOptions {
  title: string;
  body: string;
  avatarUrl?: string;
  conversationId: string;
  onClick?: () => void;
}

/**
 * Dispatches a native browser notification if permitted, with audio chime
 */
export function sendBrowserPushNotification(options: PushNotificationOptions) {
  const { title, body, avatarUrl, conversationId, onClick } = options;

  // Sound feedback if enabled
  const isSoundEnabled = getNotificationSoundPreference();
  if (isSoundEnabled) {
    playNotificationChime();
  }

  // Check if browser notifications are allowed
  if (!isNotificationSupported()) return;
  if (Notification.permission !== 'granted') return;
  if (!getNotificationsEnabledPreference()) return;

  try {
    const icon = avatarUrl || 'https://api.dicebear.com/7.x/bottts/svg?seed=vybe_notification';
    const notification = new Notification(title, {
      body,
      icon,
      badge: icon,
      tag: `vybe_convo_${conversationId}`,
      silent: true, // we handle sound with Web Audio
    });

    notification.onclick = (e) => {
      e.preventDefault();
      try {
        window.focus();
      } catch {}
      if (onClick) {
        onClick();
      }
      notification.close();
    };
  } catch (err) {
    console.warn('Vaanix: Browser notification could not be created:', err);
  }
}

// Stored preferences
export function getNotificationsEnabledPreference(): boolean {
  if (typeof window === 'undefined') return true;
  const val = localStorage.getItem(PREF_NOTIF_ENABLED);
  return val === null ? true : val === 'true';
}

export function setNotificationsEnabledPreference(enabled: boolean) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(PREF_NOTIF_ENABLED, String(enabled));
}

export function getNotificationSoundPreference(): boolean {
  if (typeof window === 'undefined') return true;
  const val = localStorage.getItem(PREF_SOUND_ENABLED);
  return val === null ? true : val === 'true';
}

export function setNotificationSoundPreference(enabled: boolean) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(PREF_SOUND_ENABLED, String(enabled));
}
