const fs = require('fs');
const path = require('path');

module.exports = ({ config }) => {
  const plistPath = path.resolve(__dirname, 'GoogleService-Info.plist');
  const hasGooglePlist = fs.existsSync(plistPath);
  const iosUrlScheme = process.env.EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME;

  const basePlugins = (config.plugins ?? []).filter((entry) => {
    const name = Array.isArray(entry) ? entry[0] : entry;
    return name !== '@react-native-google-signin/google-signin';
  });

  if (hasGooglePlist) {
    basePlugins.push('@react-native-google-signin/google-signin');
  } else if (iosUrlScheme && iosUrlScheme.startsWith('com.googleusercontent.apps.')) {
    basePlugins.push([
      '@react-native-google-signin/google-signin',
      { iosUrlScheme },
    ]);
  }

  return {
    ...config,
    name: config.name ?? 'سير | SAIR',
    slug: config.slug ?? 'sair-ios',
    ios: {
      ...config.ios,
      ...(hasGooglePlist ? { googleServicesFile: './GoogleService-Info.plist' } : {}),
    },
    plugins: basePlugins,
    extra: {
      ...(config.extra ?? {}),
      eas: {
        ...(config.extra?.eas ?? {}),
        build: {
          ...(config.extra?.eas?.build ?? {}),
          experimental: {
            ios: {
              appExtensions: [
                {
                  targetName: 'SairWidgetsExtension',
                  bundleIdentifier: 'xyz.saeer.ios.widgets',
                  entitlements: {
                    'com.apple.security.application-groups': ['group.xyz.saeer.ios.widgets'],
                  },
                },
              ],
            },
          },
        },
      },
    },
  };
};
