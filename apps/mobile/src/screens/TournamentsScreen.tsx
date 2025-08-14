import React from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  RefreshControl,
  SafeAreaView,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useTheme } from '@/theme/ThemeProvider';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { ErrorView } from '@/components/common/ErrorView';
import { TournamentCard } from '@/components/tournament/TournamentCard';
import { ApiService } from '@/services/api';
import { Tournament } from '@/types';

export const TournamentsScreen: React.FC = () => {
  const { theme } = useTheme();

  const {
    data: tournaments,
    isLoading,
    error,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ['tournaments'],
    queryFn: () => ApiService.getTournaments(),
    refetchInterval: 300000, // 5 minutes
    staleTime: 60000, // 1 minute
  });

  const handleRefresh = () => {
    refetch();
  };

  if (isLoading) {
    return <LoadingSpinner text="Loading tournaments..." />;
  }

  if (error) {
    return (
      <ErrorView
        title="Failed to load tournaments"
        message="Please check your connection and try again."
        onRetry={handleRefresh}
      />
    );
  }

  const renderTournamentItem = ({ item }: { item: Tournament }) => (
    <TournamentCard tournament={item} />
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Text style={[styles.emptyTitle, { color: theme.colors.text }]}>
        No tournaments found
      </Text>
      <Text style={[styles.emptyMessage, { color: theme.colors.textSecondary }]}>
        Check back later for upcoming tournaments
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.text }]}>
          Tournaments
        </Text>
      </View>

      <FlatList
        data={tournaments?.data || []}
        renderItem={renderTournamentItem}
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
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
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
