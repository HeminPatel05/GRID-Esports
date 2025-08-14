import React, { useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  SafeAreaView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '@/types';
import { useQuery } from '@tanstack/react-query';
import { useWebSocket } from '@/services/WebSocketProvider';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { ErrorView } from '@/components/common/ErrorView';
import { SeriesCard } from '@/components/series/SeriesCard';
import { ApiService } from '@/services/api';
import { Series } from '@/types';

export const LiveMatchesScreen: React.FC = () => {
  const navigation = useNavigation<StackNavigationProp<RootStackParamList>>();
  const { theme } = useTheme();
  const { connect, disconnect, isConnected } = useWebSocket();
  const { isOnline, addRecentSearch } = useStore();

  const {
    data: liveSeries,
    isLoading,
    error,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ['series', 'live'],
    queryFn: () => ApiService.getLiveSeries(20),
    enabled: isOnline,
    refetchInterval: 30000, // 30 seconds
    staleTime: 10000, // 10 seconds
  });

  useEffect(() => {
    // Connect to live series WebSocket room
    connect('live:series');
    
    return () => {
      disconnect();
    };
  }, [connect, disconnect]);

  const handleSeriesPress = (series: Series) => {
    addRecentSearch(series.title);
    navigation.navigate('SeriesDetails', { seriesId: series.id });
  };

  const handleRefresh = () => {
    refetch();
  };

  if (isLoading) {
    return <LoadingSpinner text="Loading live matches..." />;
  }

  if (error) {
    return (
      <ErrorView
        title="Failed to load live matches"
        message="Please check your connection and try again."
        onRetry={handleRefresh}
      />
    );
  }

  const renderSeriesItem = ({ item }: { item: Series }) => (
    <SeriesCard
      series={item}
      onPress={() => handleSeriesPress(item)}
      isLive={item.status === 'live'}
    />
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Text style={[styles.emptyTitle, { color: theme.colors.text }]}>
        No live matches
      </Text>
      <Text style={[styles.emptyMessage, { color: theme.colors.textSecondary }]}>
        Check back later for upcoming matches
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.text }]}>
          Live Matches
        </Text>
        <View style={styles.statusIndicator}>
          <View
            style={[
              styles.statusDot,
              { backgroundColor: isConnected ? theme.colors.success : theme.colors.error },
            ]}
          />
          <Text style={[styles.statusText, { color: theme.colors.textSecondary }]}>
            {isConnected ? 'Live' : 'Offline'}
          </Text>
        </View>
      </View>

      <FlatList
        data={liveSeries?.data || []}
        renderItem={renderSeriesItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContainer}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={handleRefresh}
            colors={[theme.colors.primary]}
            tintColor={theme.colors.primary}
          />
        }
        ListEmptyComponent={renderEmptyState}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '500',
  },
  listContainer: {
    padding: 20,
    paddingBottom: 100, // Account for tab bar
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  emptyMessage: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
  },
});
