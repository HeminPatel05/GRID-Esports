export default {
  expo: {
    name: "GridPulse Pro",
    slug: "gridpulse-pro",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/icon.png",
    userInterfaceStyle: "automatic",
    splash: {
      image: "./assets/splash.png",
      resizeMode: "contain",
      backgroundColor: "#6366F1"
    },
    assetBundlePatterns: [
      "**/*"
    ],
    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.gridpulse.pro"
    },
    android: {
      adaptiveIcon: {
        foregroundImage: "./assets/adaptive-icon.png",
        backgroundColor: "#6366F1"
      },
      package: "com.gridpulse.pro",
      permissions: [
        "android.permission.INTERNET",
        "android.permission.ACCESS_NETWORK_STATE",
        "android.permission.WAKE_LOCK",
        "android.permission.VIBRATE",
        "android.permission.DETECT_SCREEN_CAPTURE"
      ]
    },
    web: {
      favicon: "./assets/favicon.png"
    },
    plugins: [
      
    ],
    extra: {
      eas: {
        projectId: "your-project-id-here"
      }
    }
  }
};
