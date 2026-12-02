import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationOptions } from '@react-navigation/native-stack';
import { useLayoutEffect } from 'react';

/** Sets the current screen's header options from inside the screen (title, headerRight…). */
export function ScreenOptions({ options }: { options: NativeStackNavigationOptions }) {
  const navigation = useNavigation();
  useLayoutEffect(() => {
    navigation.setOptions(options);
  });
  return null;
}
