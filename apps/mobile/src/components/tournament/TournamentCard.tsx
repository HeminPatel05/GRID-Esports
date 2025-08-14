import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { Tournament } from '@/types';
import { formatDistanceToNow } from 'date-fns';

interface TournamentCardProps {
  tournament: Tournament;
  onPress?: () => void;
}

export const TournamentCard: React.FC<TournamentCardProps> = ({
  tournament,
  onPress,
}) => {
  const { theme } = useTheme();

  const getStatusColor = () => {
    switch (tournament.status) {
      case 'ongoing':
        return theme.colors.primary;
      case 'upcoming':
        return theme.colors.warning;
      case 'completed':
        return theme.colors.success;
      default:
        return theme.colors.textSecondary;
    }
  };

  const getStatusText = () => {
    switch (tournament.status) {
      case 'ongoing':
        return 'ONGOING';
      case 'upcoming':
        return 'UPCOMING';
      case 'completed':
        return 'COMPLETED';
      default:
        return String(tournament.status).toUpperCase();
    }
  };

  const formatDateRange = () => {
    const startDate = new Date(tournament.startDate);
    const endDate = new Date(tournament.endDate);
    
    if (tournament.status === 'upcoming') {
      return `Starts ${formatDistanceToNow(startDate, { addSuffix: true })}`;
    } else if (tournament.status === 'ongoing') {
      return `Ends ${formatDistanceToNow(endDate, { addSuffix: true })}`;
    } else {
      return `Ended ${formatDistanceToNow(endDate, { addSuffix: true })}`;
    }
  };

  const CardContent = () => (
    <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.statusContainer}>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor() }]}>
            <Text style={styles.statusText}>{getStatusText()}</Text>
          </View>
          {tournament.prizePool && (
            <Text style={[styles.prizePool, { color: theme.colors.success }]}>
              {tournament.prizePool}
            </Text>
          )}
        </View>
      </View>

      {/* Title */}
      <Text style={[styles.title, { color: theme.colors.text }]} numberOfLines={2}>
        {tournament.name}
      </Text>

      {/* Info */}
      <View style={styles.infoContainer}>
        <View style={styles.infoRow}>
          <Text style={[styles.infoLabel, { color: theme.colors.textSecondary }]}>
            Format:
          </Text>
          <Text style={[styles.infoValue, { color: theme.colors.text }]}>
            {tournament.format}
          </Text>
        </View>
        
        <View style={styles.infoRow}>
          <Text style={[styles.infoLabel, { color: theme.colors.textSecondary }]}>
            Participants:
          </Text>
          <Text style={[styles.infoValue, { color: theme.colors.text }]}>
            {tournament.participants} teams
          </Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={[styles.infoLabel, { color: theme.colors.textSecondary }]}>
            Series:
          </Text>
          <Text style={[styles.infoValue, { color: theme.colors.text }]}>
            {tournament.series.length} matches
          </Text>
        </View>
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={[styles.dateRange, { color: theme.colors.textSecondary }]}>
          {formatDateRange()}
        </Text>
      </View>
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
        <CardContent />
      </TouchableOpacity>
    );
  }

  return <CardContent />;
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    minWidth: 60,
    alignItems: 'center',
  },
  statusText: {
    color: 'white',
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  prizePool: {
    fontSize: 14,
    fontWeight: '600',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
    lineHeight: 24,
  },
  infoContainer: {
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  infoLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingTop: 12,
  },
  dateRange: {
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
  },
});
