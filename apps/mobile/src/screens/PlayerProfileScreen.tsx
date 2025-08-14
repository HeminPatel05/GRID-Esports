import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  Dimensions,
} from 'react-native';

const { width } = Dimensions.get('window');

interface PlayerStats {
  wins: number;
  losses: number;
  winRate: string;
  totalMatches: number;
  averageKDA: string;
  totalKills: number;
  totalDeaths: number;
  totalAssists: number;
  tournamentWins: number;
  prizeMoney: string;
}

interface MatchHistory {
  id: string;
  opponent: string;
  result: 'W' | 'L';
  score: string;
  date: string;
  tournament: string;
  game: string;
}

interface Achievement {
  id: string;
  title: string;
  description: string;
  date: string;
  icon: string;
}

interface PlayerProfileScreenProps {
  route: {
    params: {
      playerId: number;
      player: {
        id: number;
        name: string;
        realName: string;
        team: string;
        game: string;
        role: string;
        country: string;
        stats: PlayerStats;
      };
    };
  };
  navigation: any;
}

export default function PlayerProfileScreen({ route, navigation }: PlayerProfileScreenProps) {
  const { player } = route.params;
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'matches' | 'achievements'>('overview');

  // Simulated data - in real app, this would come from API
  const [matchHistory] = useState<MatchHistory[]>([
    { id: '1', opponent: 'Team Liquid', result: 'W', score: '2-1', date: '2024-01-15', tournament: 'LCS Spring 2024', game: 'League of Legends' },
    { id: '2', opponent: 'Cloud9', result: 'L', score: '1-2', date: '2024-01-12', tournament: 'LCS Spring 2024', game: 'League of Legends' },
    { id: '3', opponent: 'Fnatic', result: 'W', score: '2-0', date: '2024-01-10', tournament: 'LCS Spring 2024', game: 'League of Legends' },
    { id: '4', opponent: 'G2 Esports', result: 'W', score: '2-1', date: '2024-01-08', tournament: 'LCS Spring 2024', game: 'League of Legends' },
    { id: '5', opponent: '100 Thieves', result: 'L', score: '0-2', date: '2024-01-05', tournament: 'LCS Spring 2024', game: 'League of Legends' },
  ]);

  const [achievements] = useState<Achievement[]>([
    { id: '1', title: 'World Champion', description: 'Won the World Championship', date: '2023-11-05', icon: '🏆' },
    { id: '2', title: 'MVP Season', description: 'Season MVP Award', date: '2023-08-20', icon: '⭐' },
    { id: '3', title: 'All-Star', description: 'Selected for All-Star Team', date: '2023-06-15', icon: '🌟' },
    { id: '4', title: 'Rookie of the Year', description: 'Best Rookie Player', date: '2022-12-10', icon: '🌱' },
  ]);

  const renderOverview = () => (
    <View style={styles.tabContent}>
      {/* Player Stats Grid */}
      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{player.stats.totalMatches}</Text>
          <Text style={styles.statLabel}>Total Matches</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{player.stats.winRate}</Text>
          <Text style={styles.statLabel}>Win Rate</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{player.stats.averageKDA}</Text>
          <Text style={styles.statLabel}>Avg KDA</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{player.stats.tournamentWins}</Text>
          <Text style={styles.statLabel}>Tournament Wins</Text>
        </View>
      </View>

      {/* Detailed Stats */}
      <View style={styles.detailedStats}>
        <Text style={styles.sectionTitle}>Performance Metrics</Text>
        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>Total Kills:</Text>
          <Text style={styles.metricValue}>{player.stats.totalKills}</Text>
        </View>
        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>Total Deaths:</Text>
          <Text style={styles.metricValue}>{player.stats.totalDeaths}</Text>
        </View>
        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>Total Assists:</Text>
          <Text style={styles.metricValue}>{player.stats.totalAssists}</Text>
        </View>
        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>Prize Money:</Text>
          <Text style={styles.metricValue}>{player.stats.prizeMoney}</Text>
        </View>
      </View>

      {/* Team Information */}
      <View style={styles.teamSection}>
        <Text style={styles.sectionTitle}>Team Information</Text>
        <View style={styles.teamCard}>
          <Text style={styles.teamName}>{player.team}</Text>
          <Text style={styles.teamGame}>{player.game}</Text>
          <Text style={styles.teamRole}>Role: {player.role}</Text>
        </View>
      </View>
    </View>
  );

  const renderMatches = () => (
    <View style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Recent Matches</Text>
      {matchHistory.map((match) => (
        <View key={match.id} style={styles.matchCard}>
          <View style={styles.matchHeader}>
            <Text style={styles.matchDate}>{match.date}</Text>
            <Text style={[
              styles.matchResult,
              { color: match.result === 'W' ? '#10B981' : '#EF4444' }
            ]}>
              {match.result}
            </Text>
          </View>
          <View style={styles.matchDetails}>
            <Text style={styles.matchOpponent}>vs {match.opponent}</Text>
            <Text style={styles.matchScore}>Score: {match.score}</Text>
            <Text style={styles.matchTournament}>{match.tournament}</Text>
          </View>
        </View>
      ))}
    </View>
  );

  const renderAchievements = () => (
    <View style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Achievements & Awards</Text>
      {achievements.map((achievement) => (
        <View key={achievement.id} style={styles.achievementCard}>
          <Text style={styles.achievementIcon}>{achievement.icon}</Text>
          <View style={styles.achievementInfo}>
            <Text style={styles.achievementTitle}>{achievement.title}</Text>
            <Text style={styles.achievementDescription}>{achievement.description}</Text>
            <Text style={styles.achievementDate}>{achievement.date}</Text>
          </View>
        </View>
      ))}
    </View>
  );

  return (
    <ScrollView style={styles.container}>
      {/* Header Section */}
      <View style={styles.header}>
        <View style={styles.playerAvatar}>
          <Text style={styles.playerInitial}>{player.name.charAt(0)}</Text>
        </View>
        <View style={styles.playerInfo}>
          <Text style={styles.playerName}>{player.name}</Text>
          <Text style={styles.playerRealName}>{player.realName}</Text>
          <Text style={styles.playerTeam}>{player.team}</Text>
          <Text style={styles.playerCountry}>🇺🇳 {player.country}</Text>
        </View>
      </View>

      {/* Tab Navigation */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'overview' && styles.activeTab]}
          onPress={() => setActiveTab('overview')}
        >
          <Text style={[styles.tabText, activeTab === 'overview' && styles.activeTabText]}>
            Overview
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'matches' && styles.activeTab]}
          onPress={() => setActiveTab('matches')}
        >
          <Text style={[styles.tabText, activeTab === 'matches' && styles.activeTabText]}>
            Matches
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'achievements' && styles.activeTab]}
          onPress={() => setActiveTab('achievements')}
        >
          <Text style={[styles.tabText, activeTab === 'achievements' && styles.activeTabText]}>
            Achievements
          </Text>
        </TouchableOpacity>
      </View>

      {/* Tab Content */}
      {activeTab === 'overview' && renderOverview()}
      {activeTab === 'matches' && renderMatches()}
      {activeTab === 'achievements' && renderAchievements()}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#6366F1',
  },
  header: {
    flexDirection: 'row',
    padding: 20,
    paddingTop: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    margin: 20,
    borderRadius: 15,
  },
  playerAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#8B5CF6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 20,
  },
  playerInitial: {
    fontSize: 32,
    fontWeight: 'bold',
    color: 'white',
  },
  playerInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  playerName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 5,
  },
  playerRealName: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 5,
  },
  playerTeam: {
    fontSize: 18,
    fontWeight: '600',
    color: 'white',
    marginBottom: 5,
  },
  playerCountry: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginBottom: 20,
  },
  tab: {
    flex: 1,
    paddingVertical: 15,
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginHorizontal: 5,
    borderRadius: 10,
  },
  activeTab: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  tabText: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 16,
    fontWeight: '600',
  },
  activeTabText: {
    color: 'white',
  },
  tabContent: {
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 15,
    textAlign: 'center',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  statCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 20,
    borderRadius: 15,
    width: '48%',
    alignItems: 'center',
    marginBottom: 10,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 5,
  },
  statLabel: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
  },
  detailedStats: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 20,
    borderRadius: 15,
    marginBottom: 20,
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  metricLabel: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  metricValue: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  teamSection: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 20,
    borderRadius: 15,
    marginBottom: 20,
  },
  teamCard: {
    alignItems: 'center',
  },
  teamName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 10,
  },
  teamGame: {
    fontSize: 18,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 5,
  },
  teamRole: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  matchCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 20,
    borderRadius: 15,
    marginBottom: 15,
  },
  matchHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  matchDate: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  matchResult: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  matchDetails: {
    alignItems: 'center',
  },
  matchOpponent: {
    fontSize: 18,
    fontWeight: '600',
    color: 'white',
    marginBottom: 5,
  },
  matchScore: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 5,
  },
  matchTournament: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.6)',
  },
  achievementCard: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 20,
    borderRadius: 15,
    marginBottom: 15,
    alignItems: 'center',
  },
  achievementIcon: {
    fontSize: 32,
    marginRight: 15,
  },
  achievementInfo: {
    flex: 1,
  },
  achievementTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 5,
  },
  achievementDescription: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 5,
  },
  achievementDate: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
  },
});
