import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
} from 'react-native';

const { width } = Dimensions.get('window');

interface Team {
  id: string;
  name: string;
  logo: string;
  wins: number;
  losses: number;
  points: number;
  position: number;
}

interface Match {
  id: string;
  team1: string;
  team2: string;
  team1Score: number;
  team2Score: number;
  status: 'completed' | 'live' | 'upcoming';
  date: string;
  time: string;
  round: string;
  winner: 'team1' | 'team2' | null;
}

interface BracketRound {
  id: string;
  name: string;
  matches: Match[];
}

interface TournamentDetailsScreenProps {
  route: {
    params: {
      tournamentId: string;
      tournament?: {
        id: string;
        name: string;
        game: string;
        status: 'active' | 'upcoming' | 'completed';
        startDate: string;
        endDate: string;
        prizePool: string;
        totalTeams: number;
        format: string;
        location: string;
      };
    };
  };
  navigation: any;
}

export default function TournamentDetailsScreen({ route, navigation }: TournamentDetailsScreenProps) {
  const { tournamentId, tournament } = route.params;
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'standings' | 'bracket' | 'schedule'>('overview');
  const [tournamentData, setTournamentData] = useState(tournament || {
    id: tournamentId,
    name: 'LCS Spring 2024',
    game: 'League of Legends',
    status: 'active' as const,
    startDate: '2024-01-15',
    endDate: '2024-04-15',
    prizePool: '$200,000',
    totalTeams: 10,
    format: 'Double Elimination',
    location: 'Los Angeles, CA',
  });

  // Simulated data - in real app, this would come from API
  const [teams] = useState<Team[]>([
    { id: '1', name: 'Team Liquid', logo: 'TL', wins: 8, losses: 2, points: 24, position: 1 },
    { id: '2', name: 'Cloud9', logo: 'C9', wins: 7, losses: 3, points: 21, position: 2 },
    { id: '3', name: '100 Thieves', logo: '100T', wins: 6, losses: 4, points: 18, position: 3 },
    { id: '4', name: 'Evil Geniuses', logo: 'EG', wins: 6, losses: 4, points: 18, position: 4 },
    { id: '5', name: 'FlyQuest', logo: 'FLY', wins: 5, losses: 5, points: 15, position: 5 },
    { id: '6', name: 'TSM', logo: 'TSM', wins: 4, losses: 6, points: 12, position: 6 },
    { id: '7', name: 'Immortals', logo: 'IMT', wins: 3, losses: 7, points: 9, position: 7 },
    { id: '8', name: 'Golden Guardians', logo: 'GG', wins: 2, losses: 8, points: 6, position: 8 },
    { id: '9', name: 'Dignitas', logo: 'DIG', wins: 2, losses: 8, points: 6, position: 9 },
    { id: '10', name: 'CLG', logo: 'CLG', wins: 1, losses: 9, points: 3, position: 10 },
  ]);

  const [matches] = useState<Match[]>([
    { id: '1', team1: 'Team Liquid', team2: 'Cloud9', team1Score: 2, team2Score: 1, status: 'completed', date: '2024-01-15', time: '20:00', round: 'Quarter Finals', winner: 'team1' },
    { id: '2', team1: '100 Thieves', team2: 'Evil Geniuses', team1Score: 1, team2Score: 2, status: 'completed', date: '2024-01-16', time: '20:00', round: 'Quarter Finals', winner: 'team2' },
    { id: '3', team1: 'FlyQuest', team2: 'TSM', team1Score: 2, team2Score: 0, status: 'completed', date: '2024-01-17', time: '20:00', round: 'Quarter Finals', winner: 'team1' },
    { id: '4', team1: 'Immortals', team2: 'Golden Guardians', team1Score: 0, team2Score: 2, status: 'completed', date: '2024-01-18', time: '20:00', round: 'Quarter Finals', winner: 'team2' },
    { id: '5', team1: 'Team Liquid', team2: 'Evil Geniuses', team1Score: 2, team2Score: 1, status: 'completed', date: '2024-01-20', time: '20:00', round: 'Semi Finals', winner: 'team1' },
    { id: '6', team1: 'FlyQuest', team2: 'Golden Guardians', team1Score: 1, team2Score: 2, status: 'completed', date: '2024-01-21', time: '20:00', round: 'Semi Finals', winner: 'team2' },
    { id: '7', team1: 'Team Liquid', team2: 'Golden Guardians', team1Score: 0, team2Score: 0, status: 'live', date: '2024-01-25', time: '20:00', round: 'Finals', winner: null },
    { id: '8', team1: 'Cloud9', team2: '100 Thieves', team1Score: 0, team2Score: 0, status: 'upcoming', date: '2024-01-26', time: '20:00', round: 'Loser Bracket', winner: null },
  ]);

  const [bracketRounds] = useState<BracketRound[]>([
    {
      id: '1',
      name: 'Quarter Finals',
      matches: matches.filter(m => m.round === 'Quarter Finals')
    },
    {
      id: '2',
      name: 'Semi Finals',
      matches: matches.filter(m => m.round === 'Semi Finals')
    },
    {
      id: '3',
      name: 'Finals',
      matches: matches.filter(m => m.round === 'Finals')
    },
    {
      id: '4',
      name: 'Loser Bracket',
      matches: matches.filter(m => m.round === 'Loser Bracket')
    }
  ]);

  useEffect(() => {
    // Simulate loading tournament data
    setTimeout(() => {
      setLoading(false);
    }, 1000);
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'live': return '#EF4444';
      case 'completed': return '#10B981';
      case 'upcoming': return '#6B7280';
      default: return '#6B7280';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'live': return '🔴 LIVE';
      case 'completed': return '✅ Completed';
      case 'upcoming': return '⏰ Upcoming';
      default: return 'Unknown';
    }
  };

  const renderOverview = () => (
    <View style={styles.tabContent}>
      {/* Tournament Header */}
      <View style={styles.tournamentHeader}>
        <Text style={styles.tournamentName}>{tournamentData.name}</Text>
        <Text style={styles.tournamentGame}>{tournamentData.game}</Text>
        <Text style={[styles.tournamentStatus, { color: getStatusColor(tournamentData.status) }]}>
          {tournamentData.status.toUpperCase()}
        </Text>
      </View>

      {/* Tournament Info */}
      <View style={styles.tournamentInfo}>
        <Text style={styles.sectionTitle}>Tournament Information</Text>
        <View style={styles.infoGrid}>
          <View style={styles.infoCard}>
            <Text style={styles.infoLabel}>Prize Pool</Text>
            <Text style={styles.infoValue}>{tournamentData.prizePool}</Text>
          </View>
          <View style={styles.infoCard}>
            <Text style={styles.infoLabel}>Teams</Text>
            <Text style={styles.infoValue}>{tournamentData.totalTeams}</Text>
          </View>
          <View style={styles.infoCard}>
            <Text style={styles.infoLabel}>Format</Text>
            <Text style={styles.infoValue}>{tournamentData.format}</Text>
          </View>
          <View style={styles.infoCard}>
            <Text style={styles.infoLabel}>Location</Text>
            <Text style={styles.infoValue}>{tournamentData.location}</Text>
          </View>
        </View>
      </View>

      {/* Dates */}
      <View style={styles.datesSection}>
        <Text style={styles.sectionTitle}>Tournament Dates</Text>
        <View style={styles.dateRow}>
          <Text style={styles.dateLabel}>Start Date:</Text>
          <Text style={styles.dateValue}>{tournamentData.startDate}</Text>
        </View>
        <View style={styles.dateRow}>
          <Text style={styles.dateLabel}>End Date:</Text>
          <Text style={styles.dateValue}>{tournamentData.endDate}</Text>
        </View>
      </View>

      {/* Quick Stats */}
      <View style={styles.quickStats}>
        <Text style={styles.sectionTitle}>Quick Stats</Text>
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{matches.filter(m => m.status === 'completed').length}</Text>
            <Text style={styles.statLabel}>Completed Matches</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{matches.filter(m => m.status === 'live').length}</Text>
            <Text style={styles.statLabel}>Live Matches</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{matches.filter(m => m.status === 'upcoming').length}</Text>
            <Text style={styles.statLabel}>Upcoming Matches</Text>
          </View>
        </View>
      </View>
    </View>
  );

  const renderStandings = () => (
    <View style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Tournament Standings</Text>
      {teams.map((team) => (
        <View key={team.id} style={styles.teamRow}>
          <View style={styles.teamPosition}>
            <Text style={styles.positionText}>{team.position}</Text>
          </View>
          <View style={styles.teamInfo}>
            <Text style={styles.teamName}>{team.name}</Text>
            <Text style={styles.teamLogo}>{team.logo}</Text>
          </View>
          <View style={styles.teamStats}>
            <Text style={styles.statText}>{team.wins}W</Text>
            <Text style={styles.statText}>{team.losses}L</Text>
            <Text style={styles.statText}>{team.points}PTS</Text>
          </View>
        </View>
      ))}
    </View>
  );

  const renderBracket = () => (
    <View style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Tournament Bracket</Text>
      {bracketRounds.map((round) => (
        <View key={round.id} style={styles.bracketRound}>
          <Text style={styles.roundTitle}>{round.name}</Text>
          {round.matches.map((match) => (
            <View key={match.id} style={styles.bracketMatch}>
              <View style={styles.matchTeam}>
                <Text style={styles.teamName}>{match.team1}</Text>
                <Text style={styles.teamScore}>{match.team1Score}</Text>
              </View>
              <View style={styles.matchTeam}>
                <Text style={styles.teamName}>{match.team2}</Text>
                <Text style={styles.teamScore}>{match.team2Score}</Text>
              </View>
              <View style={styles.matchStatus}>
                <Text style={[styles.statusText, { color: getStatusColor(match.status) }]}>
                  {getStatusText(match.status)}
                </Text>
              </View>
            </View>
          ))}
        </View>
      ))}
    </View>
  );

  const renderSchedule = () => (
    <View style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Match Schedule</Text>
      {matches.map((match) => (
        <View key={match.id} style={styles.scheduleMatch}>
          <View style={styles.matchHeader}>
            <Text style={styles.matchRound}>{match.round}</Text>
                         <Text style={[styles.matchStatusText, { color: getStatusColor(match.status) }]}>
               {getStatusText(match.status)}
             </Text>
          </View>
          
          <View style={styles.matchTeams}>
            <View style={styles.teamSection}>
              <Text style={styles.teamName}>{match.team1}</Text>
              <Text style={styles.teamScore}>{match.team1Score}</Text>
            </View>
            <View style={styles.vsSection}>
              <Text style={styles.vsText}>VS</Text>
            </View>
            <View style={styles.teamSection}>
              <Text style={styles.teamName}>{match.team2}</Text>
              <Text style={styles.teamScore}>{match.team2Score}</Text>
            </View>
          </View>
          
          <View style={styles.matchTime}>
            <Text style={styles.dateText}>{match.date}</Text>
            <Text style={styles.timeText}>{match.time}</Text>
          </View>
        </View>
      ))}
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6366F1" />
        <Text style={styles.loadingText}>Loading tournament details...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Tournament Details</Text>
        <Text style={styles.subtitle}>{tournamentData.name}</Text>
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
          style={[styles.tab, activeTab === 'standings' && styles.activeTab]}
          onPress={() => setActiveTab('standings')}
        >
          <Text style={[styles.tabText, activeTab === 'standings' && styles.activeTabText]}>
            Standings
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'bracket' && styles.activeTab]}
          onPress={() => setActiveTab('bracket')}
        >
          <Text style={[styles.tabText, activeTab === 'bracket' && styles.activeTabText]}>
            Bracket
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'schedule' && styles.activeTab]}
          onPress={() => setActiveTab('schedule')}
        >
          <Text style={[styles.tabText, activeTab === 'schedule' && styles.activeTabText]}>
            Schedule
          </Text>
        </TouchableOpacity>
      </View>

      {/* Tab Content */}
      {activeTab === 'overview' && renderOverview()}
      {activeTab === 'standings' && renderStandings()}
      {activeTab === 'bracket' && renderBracket()}
      {activeTab === 'schedule' && renderSchedule()}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#6366F1',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#6366F1',
  },
  loadingText: {
    color: 'white',
    fontSize: 16,
    marginTop: 10,
  },
  header: {
    padding: 20,
    paddingTop: 40,
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 18,
    color: 'rgba(255, 255, 255, 0.8)',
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
    fontSize: 14,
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
  tournamentHeader: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 20,
    borderRadius: 15,
    marginBottom: 20,
    alignItems: 'center',
  },
  tournamentName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 10,
  },
  tournamentGame: {
    fontSize: 18,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 10,
  },
  tournamentStatus: {
    fontSize: 16,
    fontWeight: '600',
  },
  tournamentInfo: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 20,
    borderRadius: 15,
    marginBottom: 20,
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  infoCard: {
    width: '48%',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    alignItems: 'center',
  },
  infoLabel: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    marginBottom: 5,
  },
  infoValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
  },
  datesSection: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 20,
    borderRadius: 15,
    marginBottom: 20,
  },
  dateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  dateLabel: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  dateValue: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  quickStats: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 20,
    borderRadius: 15,
    marginBottom: 20,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statCard: {
    alignItems: 'center',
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
  teamRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    alignItems: 'center',
  },
  teamPosition: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#8B5CF6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  positionText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
  },
  teamInfo: {
    flex: 1,
  },
  teamName: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
    marginBottom: 2,
  },
  teamLogo: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
  },
  teamStats: {
    alignItems: 'flex-end',
  },
  statText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 2,
  },
  bracketRound: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 20,
    borderRadius: 15,
    marginBottom: 20,
  },
  roundTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 15,
    textAlign: 'center',
  },
  bracketMatch: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
  },
  matchTeam: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  teamScore: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
  },
  matchStatus: {
    alignItems: 'center',
    marginTop: 10,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
  },
  scheduleMatch: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 20,
    borderRadius: 15,
    marginBottom: 15,
  },
  matchHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  matchRound: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  matchStatusText: {
    fontSize: 14,
    fontWeight: '600',
  },
  matchTeams: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  teamSection: {
    flex: 1,
    alignItems: 'center',
  },
  vsSection: {
    marginHorizontal: 20,
  },
  vsText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'rgba(255, 255, 255, 0.6)',
  },
  matchTime: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
    paddingTop: 15,
  },
  dateText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  timeText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
  },
});
