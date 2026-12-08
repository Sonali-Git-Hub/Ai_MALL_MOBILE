import React, { ComponentRef, forwardRef } from 'react';
import { TextInput, TextInputProps } from 'react-native';
import { markTextInputTouch } from '../utils/keyboardDismiss';

/**
 * Drop-in TextInput wrapper that marks touch/focus events so the global
 * outside-tap handler keeps the keyboard open when interacting with inputs.
 */
export const AppTextInput = forwardRef<
  ComponentRef<typeof TextInput>,
  TextInputProps
>(function AppTextInput({ onTouchStart, onTouchEnd, onFocus, ...rest }, ref) {
    return (
      <TextInput
        ref={ref}
        {...rest}
        onTouchStart={(e) => {
          markTextInputTouch();
          onTouchStart?.(e);
        }}
        onTouchEnd={(e) => {
          markTextInputTouch();
          onTouchEnd?.(e);
        }}
        onFocus={(e) => {
          markTextInputTouch();
          onFocus?.(e);
        }}
      />
    );
  }
);

