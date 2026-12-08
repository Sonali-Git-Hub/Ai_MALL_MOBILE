import { GestureResponderEvent, Keyboard, Platform } from 'react-native';

let lastTextInputInteractionAt = 0;

/**
 * Records that a TextInput was just touched or focused so the global
 * tap-outside listener does not immediately dismiss the keyboard.
 */
export function markTextInputTouch(): void {
  lastTextInputInteractionAt = Date.now();
}

/**
 * Dismisses the soft keyboard whenever the user taps outside any TextInput.
 */
export function dismissKeyboardOnOutsideTap(_event?: GestureResponderEvent): void {
  if (Platform.OS === 'web') return;
  if (Date.now() - lastTextInputInteractionAt < 120) {
    return;
  }
  Keyboard.dismiss();
}
