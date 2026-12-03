import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Extends app.json with values that depend on the environment. Google Sign-In
 * needs the client's OAuth client IDs (Google Cloud console):
 *   EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID   the Web client: the audience of the ID tokens the API checks
 *   EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID   the iOS client: its reversed form is the iOS URL scheme
 * Until they're set, the Google plugin is left out (prebuild would fail without
 * a URL scheme) and the app reports Google sign-in as unavailable.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
  const plugins: ExpoConfig['plugins'] = [...(config.plugins ?? [])];
  if (iosClientId) {
    // 1234-abc.apps.googleusercontent.com → com.googleusercontent.apps.1234-abc
    const iosUrlScheme = `com.googleusercontent.apps.${iosClientId.replace(/\.apps\.googleusercontent\.com$/, '')}`;
    plugins.push(['react-native-nitro-google-signin', { iosUrlScheme }]);
  } else {
    // The Google pods still build into the app: give them the Podfile fix the library's plugin would.
    plugins.push('./plugins/withGooglePodsModularHeaders');
  }
  return { ...(config as ExpoConfig), plugins };
};
