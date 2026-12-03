/**
 * Firebase (push notifications) is linked on Android only, like the old app: there is no iOS Firebase config
 * (GoogleService-Info.plist) yet. To add iOS push later: add the plist + APNs key, remove the ios: null lines,
 * and follow the @react-native-firebase iOS setup.
 */
module.exports = {
  dependencies: {
    '@react-native-firebase/app': { platforms: { ios: null } },
    '@react-native-firebase/messaging': { platforms: { ios: null } },
  },
};
