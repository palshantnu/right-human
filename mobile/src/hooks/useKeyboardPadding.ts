import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Dimensions, Keyboard, KeyboardEvent, Platform, View } from 'react-native';

/**
 * How much of a view the keyboard covers, so the view can pad its bottom by that much.
 * Works on Android with edge-to-edge (where adjustResize no longer resizes the window)
 * and on iOS. It measures the view's real position on screen, so no header offset is guessed.
 */
export function useKeyboardPadding() {
  const ref = useRef<React.ComponentRef<typeof View>>(null);
  const [padding, setPadding] = useState(0);
  const [open, setOpen] = useState(false);

  const onShow = useCallback((e: KeyboardEvent) => {
    const keyboardTop = e.endCoordinates.screenY || Dimensions.get('screen').height - e.endCoordinates.height;
    setOpen(true);
    const node = ref.current;
    if (!node) return setPadding(e.endCoordinates.height);
    node.measureInWindow((_x, y, _w, h) => {
      setPadding(Math.max(0, Math.round(y + h - keyboardTop)));
    });
  }, []);

  useEffect(() => {
    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const a = Keyboard.addListener(showEvt, onShow);
    const b = Keyboard.addListener(hideEvt, () => {
      setOpen(false);
      setPadding(0);
    });
    return () => {
      a.remove();
      b.remove();
    };
  }, [onShow]);

  return { ref, padding, open };
}
