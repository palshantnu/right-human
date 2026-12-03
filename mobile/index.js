/**
 * @format
 */

import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';
import { registerBackgroundHandler } from './src/lib/push';

// Firebase: handler for messages that arrive while the app is in the background or closed.
registerBackgroundHandler();

AppRegistry.registerComponent(appName, () => App);
