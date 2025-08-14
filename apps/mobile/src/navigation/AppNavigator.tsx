import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';

import { LiveMatchesScreen } from '@/screens/LiveMatchesScreen';
import { SeriesDetailsScreen } from '@/screens/SeriesDetailsScreen';
import { TournamentsScreen } from '@/screens/TournamentsScreen';
import { TournamentDetailsScreen } from '@/screens/TournamentDetailsScreen';
import { PlayersScreen } from '@/screens/PlayersScreen';
import { PlayerProfileScreen } from '@/screens/PlayerProfileScreen';
import { AnalyticsScreen } from '@/screens/AnalyticsScreen';
import { SettingsScreen } from '@/screens/SettingsScreen';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

const LiveStack = () => (
  <Stack.Navigator>
    <Stack.Screen 
      name="LiveMatches" 
      component={LiveMatchesScreen}
      options={{ title: 'Live Matches' }}
    />
    <Stack.Screen 
      name="SeriesDetails" 
      component={SeriesDetailsScreen}
      options={{ title: 'Series Details' }}
    />
  </Stack.Navigator>
);

const TournamentsStack = () => (
  <Stack.Navigator>
    <Stack.Screen 
      name="Tournaments" 
      component={TournamentsScreen}
      options={{ title: 'Tournaments' }}
    />
    <Stack.Screen 
      name="TournamentDetails" 
      component={TournamentDetailsScreen}
      options={{ title: 'Tournament Details' }}
    />
  </Stack.Navigator>
);

const PlayersStack = () => (
  <Stack.Navigator>
    <Stack.Screen 
      name="Players" 
      component={PlayersScreen}
      options={{ title: 'Players' }}
    />
    <Stack.Screen 
      name="PlayerProfile" 
      component={PlayerProfileScreen}
      options={{ title: 'Player Profile' }}
    />
  </Stack.Navigator>
);

const AnalyticsStack = () => (
  <Stack.Navigator>
    <Stack.Screen 
      name="Analytics" 
      component={AnalyticsScreen}
      options={{ title: 'Analytics' }}
    />
  </Stack.Navigator>
);

const SettingsStack = () => (
  <Stack.Navigator>
    <Stack.Screen 
      name="Settings" 
      component={SettingsScreen}
      options={{ title: 'Settings' }}
    />
  </Stack.Navigator>
);

export const AppNavigator: React.FC = () => {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: string;

          switch (route.name) {
            case 'Live':
              iconName = focused ? 'television-classic' : 'television-classic-outline';
              break;
            case 'Tournaments':
              iconName = focused ? 'trophy' : 'trophy-outline';
              break;
            case 'Players':
              iconName = focused ? 'account-group' : 'account-group-outline';
              break;
            case 'Analytics':
              iconName = focused ? 'chart-line' : 'chart-line';
              break;
            case 'Settings':
              iconName = focused ? 'cog' : 'cog-outline';
              break;
            default:
              iconName = 'help-circle-outline';
          }

          return <Icon name={iconName as any} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#6366F1',
        tabBarInactiveTintColor: 'gray',
        headerShown: false,
      })}
    >
      <Tab.Screen name="Live" component={LiveStack} />
      <Tab.Screen name="Tournaments" component={TournamentsStack} />
      <Tab.Screen name="Players" component={PlayersStack} />
      <Tab.Screen name="Analytics" component={AnalyticsStack} />
      <Tab.Screen name="Settings" component={SettingsStack} />
    </Tab.Navigator>
  );
};
