import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Image } from 'expo-image';
import { useTheme } from '@/theme/ThemeProvider';
import { Series } from '@/types';
import { formatDistanceToNow } from 'date-fns';

interface SeriesCardProps {
  series: Series;
  onPress: () => void;
  isLive?: boolean;
}

export const SeriesCard: React.FC<SeriesCardProps> = ({
  series,
  onPress,
  isLive = false,
}) => {
  const { theme } = useTheme();

  const getStatusColor = () => {
    switch (series.status) {
      case 'live':
        return theme.colors.error;
      case 'upcoming':
        return theme.colors.warning;
      case 'completed':
        return theme.colors.success;
      default:
        return theme.colors.textSecondary;
    }
  };

  const getStatusText = () => {
    switch (series.status) {
      case 'live':
        return 'LIVE';
      case 'upcoming':
        return formatDistanceToNow(new Date(series.startTime), { addSuffix: true });
      case 'completed':
        return 'COMPLETED';
      default:
        return series.status.toUpperCase();
    }
  };

  const formatScore = () => {
    if (series.teams.length < 2) return 'TBD';
    return `${series.score.team1} - ${series.score.team2}`;
  };

  return (
    <TouchableOpacity
      style={[styles.container, { backgroundColor: theme.colors.surface }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.tournamentInfo}>
          <Text style={[styles.tournamentName, { color: theme.colors.textSecondary }]}>
            {series.tournamentName}
          </Text>
          <Text style={[styles.format, { color: theme.colors.textSecondary }]}>
            {series.format}
          </Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor() }]}>
          <Text style={styles.statusText}>{getStatusText()}</Text>
        </View>
      </View>

      {/* Title */}
      <Text style={[styles.title, { color: theme.colors.text }]} numberOfLines={2}>
        {series.title}
      </Text>

      {/* Teams */}
      <View style={styles.teamsContainer}>
        {series.teams.slice(0, 2).map((team, index) => (
          <View key={team.id} style={styles.team}>
            {team.logo && (
              <Image source={{ uri: team.logo }} style={styles.teamLogo} />
            )}
            <View style={styles.teamInfo}>
              <Text style={[styles.teamName, { color: theme.colors.text }]} numberOfLines={1}>
                {team.name}
              </Text>
              <Text style={[styles.teamTag, { color: theme.colors.textSecondary }]}>
                {team.tag}
              </Text>
            </View>
          </View>
        ))}
      </View>

      {/* Score and Time */}
      <View style={styles.footer}>
        <Text style={[styles.score, { color: theme.colors.primary }]}>
          {formatScore()}
        </Text>
        <Text style={[styles.time, { color: theme.colors.textSecondary }]}>
          {formatDistanceToNow(new Date(series.startTime), { addSuffix: true })}
        </Text>
      </View>

      {/* Live indicator */}
      {isLive && (
        <View style={[styles.liveIndicator, { backgroundColor: theme.colors.error }]}>
          <View style={[styles.liveDot, { backgroundColor: 'white' }]} />
          <Text style={styles.liveText}>LIVE</Text>
        </View>
      )}
    </TouchableOpacity>
  );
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
  tournamentInfo: {
    flex: 1,
  },
  tournamentName: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  format: {
    fontSize: 12,
    fontWeight: '500',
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
  title: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
    lineHeight: 24,
  },
  teamsContainer: {
    marginBottom: 16,
  },
  team: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  teamLogo: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 12,
  },
  teamInfo: {
    flex: 1,
  },
  teamName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  teamTag: {
    fontSize: 14,
    fontWeight: '500',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  score: {
    fontSize: 18,
    fontWeight: '700',
  },
  time: {
    fontSize: 14,
    fontWeight: '500',
  },
  liveIndicator: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  liveText: {
    color: 'white',
    fontSize: 10,
    fontWeight: '700',
  },
});
