import { useEffect, useState } from 'react';
import { Keyboard, LayoutAnimation, Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

/**
 * Small tactile and motion cues used across the app. Haptics are fire-and-forget:
 * a device without a vibration motor (or the web) just ignores them.
 */
export const haptic = {
  /** A tap that changes a choice: chips, tabs, segmented controls, radio rows. */
  select: () => void Haptics.selectionAsync().catch(() => undefined),
  /** A light physical "click": ticking a set or an exercise, main buttons. */
  tap: () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined),
  /** Something firmer: undo, swap confirmed. */
  medium: () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined),
  success: () => void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined),
  warning: () => void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => undefined),
  error: () => void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => undefined),
};

/** Animates the next layout change (expanding a card, a row appearing) instead of letting it jump. */
export function animateLayout(duration = 220) {
  if (Platform.OS === 'web') return;
  LayoutAnimation.configureNext({
    duration,
    create: { type: LayoutAnimation.Types.easeInEaseOut, property: LayoutAnimation.Properties.opacity },
    update: { type: LayoutAnimation.Types.easeInEaseOut },
    delete: { type: LayoutAnimation.Types.easeInEaseOut, property: LayoutAnimation.Properties.opacity },
  });
}

/** Whether the on-screen keyboard is up (to tuck sticky footers away while typing). */
export function useKeyboardVisible() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () => setVisible(true));
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return visible;
}

/**
 * `flag`, but only once it has stayed true for `delayMs`: hides states that
 * flicker for a moment (a sync that finishes in 200 ms, a fast load).
 */
export function useDelayedFlag(flag: boolean, delayMs = 1500) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!flag) return;
    const t = setTimeout(() => setShown(true), delayMs);
    return () => {
      clearTimeout(t);
      setShown(false);
    };
  }, [flag, delayMs]);
  return flag && shown;
}
