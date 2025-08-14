# GridPulse Pro Mobile App

Professional esports analytics platform for iOS and Android.

## Features

- **Live Matches**: Real-time series updates with WebSocket connectivity
- **Tournament Intelligence**: Comprehensive tournament data and standings
- **Player Analytics**: Detailed player profiles and performance metrics
- **Professional Dashboard**: Advanced analytics and insights
- **Offline Support**: Cache data for offline viewing
- **Real-time Updates**: Live score updates and notifications

## Tech Stack

- **React Native 0.73.0** - Cross-platform mobile development
- **TypeScript** - Type-safe development
- **React Navigation** - Navigation and routing
- **React Query (TanStack Query)** - Server state management
- **Zustand** - Client state management
- **MMKV** - Fast key-value storage
- **React Native Vector Icons** - Icon library
- **React Native Chart Kit** - Data visualization
- **Axios** - HTTP client

## Prerequisites

- Node.js 18+ 
- Expo CLI (`npm install -g @expo/cli`)
- Expo Go app on your mobile device (for testing)
- Android Studio (for Android development)
- Xcode (for iOS development, macOS only)

## Installation

1. Install dependencies:
```bash
npm install
```

2. Install Expo CLI globally:
```bash
npm install -g @expo/cli
```

## Development

### Start Expo development server:
```bash
npm start
```

### Run on Android:
```bash
npm run android
```

### Run on iOS:
```bash
npm run ios
```

### Run on Web:
```bash
npm run web
```

### Type checking:
```bash
npm run type-check
```

### Linting:
```bash
npm run lint
```

## Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── common/         # Common components (LoadingSpinner, ErrorView)
│   ├── series/         # Series-related components
│   └── tournament/     # Tournament-related components
├── screens/            # Screen components
├── navigation/         # Navigation configuration
├── services/           # API and WebSocket services
├── store/              # Zustand state management
├── theme/              # Theme and styling
├── types/              # TypeScript type definitions
├── utils/              # Utility functions
└── hooks/              # Custom React hooks
```

## Environment Configuration

The app automatically detects development vs production environments:

- **Development**: Connects to `http://localhost:8080` (local backend)
- **Production**: Connects to `https://api.gridpulse.pro`

## Expo Features

- **Expo Go**: Test the app on your device without building
- **Over-the-air updates**: Update your app without app store approval
- **Cross-platform**: Works on iOS, Android, and Web
- **Easy deployment**: Build and deploy with EAS Build

## WebSocket Integration

The app maintains real-time connections to the backend for:
- Live match updates
- Score changes
- Tournament updates
- Player statistics

## Offline Support

- MMKV storage for fast data persistence
- Offline data caching
- Graceful degradation when offline

## Building

### Android Release:
```bash
npm run build:android
```

### iOS Release:
```bash
npm run build:ios
```

## Contributing

1. Follow the existing code style
2. Add TypeScript types for new features
3. Test on both platforms
4. Update this README for significant changes

## License

Proprietary - All rights reserved
