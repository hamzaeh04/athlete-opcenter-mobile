// The Google Sign-In pods (via react-native-nitro-google-signin) need modular
// headers to build as static CocoaPods. The library's own config plugin adds
// them, but it can only run once the client's Google iOS client ID is set
// (it requires the URL scheme). Until then, app.config.ts uses this plugin so
// iOS builds still work. Same Podfile lines and tag as the library's plugin.
const { withPodfile } = require('expo/config-plugins');
const { mergeContents } = require('@expo/config-plugins/build/utils/generateCode');

const PODS = `  pod 'AppCheckCore', :modular_headers => true
  pod 'GoogleUtilities', :modular_headers => true
  pod 'RecaptchaInterop', :modular_headers => true`;

module.exports = function withGooglePodsModularHeaders(config) {
  return withPodfile(config, (cfg) => {
    const result = mergeContents({
      tag: 'react-native-nitro-google-signin-google-pods',
      src: cfg.modResults.contents,
      newSrc: PODS,
      anchor: /use_native_modules/,
      offset: 0,
      comment: '#',
    });
    if (result.didMerge || result.didClear) cfg.modResults.contents = result.contents;
    return cfg;
  });
};
