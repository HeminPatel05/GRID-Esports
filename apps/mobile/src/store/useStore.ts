import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import * as SecureStore from 'expo-secure-store';

// Custom storage adapter for Expo SecureStore
const secureStorage = {
  getItem: async (name: string) => {
    try {
      return await SecureStore.getItemAsync(name);
    } catch {
      return null;
    }
  },
  setItem: async (name: string, value: string) => {
    try {
      await SecureStore.setItemAsync(name, value);
      return true;
    } catch {
      return false;
    }
  },
  removeItem: async (name: string) => {
    try {
      await SecureStore.deleteItemAsync(name);
      return true;
    } catch {
      return false;
    }
  },
};

export interface UserPreferences {
  theme: 'light' | 'dark' | 'system';
  notifications: {
    enabled: boolean;
    liveMatches: boolean;
    tournamentUpdates: boolean;
    playerUpdates: boolean;
  };
  dataRefreshInterval: number; // in seconds
  offlineMode: boolean;
}

export interface OfflineData {
  lastSync: string;
  series: Record<string, any>;
  tournaments: Record<string, any>;
  players: Record<string, any>;
}

export interface AppState {
  // User preferences
  preferences: UserPreferences;
  setPreferences: (preferences: Partial<UserPreferences>) => void;
  
  // Offline data
  offlineData: OfflineData;
  setOfflineData: (data: Partial<OfflineData>) => void;
  addOfflineSeries: (seriesId: string, data: any) => void;
  addOfflineTournament: (tournamentId: string, data: any) => void;
  addOfflinePlayer: (playerId: string, data: any) => void;
  
  // App state
  isOnline: boolean;
  setIsOnline: (online: boolean) => void;
  
  // Recent searches
  recentSearches: string[];
  addRecentSearch: (search: string) => void;
  clearRecentSearches: () => void;
  
  // Favorites
  favoriteSeries: string[];
  favoriteTournaments: string[];
  favoritePlayers: string[];
  toggleFavoriteSeries: (seriesId: string) => void;
  toggleFavoriteTournament: (tournamentId: string) => void;
  toggleFavoritePlayer: (playerId: string) => void;
  
  // Reset store
  reset: () => void;
}

const defaultPreferences: UserPreferences = {
  theme: 'system',
  notifications: {
    enabled: true,
    liveMatches: true,
    tournamentUpdates: true,
    playerUpdates: true,
  },
  dataRefreshInterval: 30,
  offlineMode: false,
};

const defaultOfflineData: OfflineData = {
  lastSync: new Date().toISOString(),
  series: {},
  tournaments: {},
  players: {},
};

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      // Initial state
      preferences: defaultPreferences,
      offlineData: defaultOfflineData,
      isOnline: true,
      recentSearches: [],
      favoriteSeries: [],
      favoriteTournaments: [],
      favoritePlayers: [],

      // User preferences
      setPreferences: (newPreferences) =>
        set((state) => ({
          preferences: { ...state.preferences, ...newPreferences },
        })),

      // Offline data
      setOfflineData: (newData) =>
        set((state) => ({
          offlineData: { ...state.offlineData, ...newData },
        })),

      addOfflineSeries: (seriesId, data) =>
        set((state) => ({
          offlineData: {
            ...state.offlineData,
            series: { ...state.offlineData.series, [seriesId]: data },
          },
        })),

      addOfflineTournament: (tournamentId, data) =>
        set((state) => ({
          offlineData: {
            ...state.offlineData,
            tournaments: { ...state.offlineData.tournaments, [tournamentId]: data },
          },
        })),

      addOfflinePlayer: (playerId, data) =>
        set((state) => ({
          offlineData: {
            ...state.offlineData,
            players: { ...state.offlineData.players, [playerId]: data },
          },
        })),

      // Online status
      setIsOnline: (online) => set({ isOnline: online }),

      // Recent searches
      addRecentSearch: (search) =>
        set((state) => ({
          recentSearches: [
            search,
            ...state.recentSearches.filter((s) => s !== search),
          ].slice(0, 10), // Keep only last 10 searches
        })),

      clearRecentSearches: () => set({ recentSearches: [] }),

      // Favorites
      toggleFavoriteSeries: (seriesId) =>
        set((state) => ({
          favoriteSeries: state.favoriteSeries.includes(seriesId)
            ? state.favoriteSeries.filter((id) => id !== seriesId)
            : [...state.favoriteSeries, seriesId],
        })),

      toggleFavoriteTournament: (tournamentId) =>
        set((state) => ({
          favoriteTournaments: state.favoriteTournaments.includes(tournamentId)
            ? state.favoriteTournaments.filter((id) => id !== tournamentId)
            : [...state.favoriteTournaments, tournamentId],
        })),

      toggleFavoritePlayer: (playerId) =>
        set((state) => ({
          favoritePlayers: state.favoritePlayers.includes(playerId)
            ? state.favoritePlayers.filter((id) => id !== playerId)
            : [...state.favoritePlayers, playerId],
        })),

      // Reset store
      reset: () =>
        set({
          preferences: defaultPreferences,
          offlineData: defaultOfflineData,
          recentSearches: [],
          favoriteSeries: [],
          favoriteTournaments: [],
          favoritePlayers: [],
        }),
    }),
    {
      name: 'gridpulse-store',
      storage: createJSONStorage(() => secureStorage),
      partialize: (state) => ({
        preferences: state.preferences,
        offlineData: state.offlineData,
        recentSearches: state.recentSearches,
        favoriteSeries: state.favoriteSeries,
        favoriteTournaments: state.favoriteTournaments,
        favoritePlayers: state.favoritePlayers,
      }),
    }
  )
);
