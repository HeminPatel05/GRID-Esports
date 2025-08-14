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

interface Game {
  id: string;
  map: string;
  status: 'completed' | 'live' | 'upcoming';
  team1Score: number;
  team2Score: number;
  duration: string;
  winner: 'team1' | 'team2' | null;
  highlights: string[];
}

interface Player {
  id: string;
  name: string;
  team: 'team1' | 'team2';
  role: string;
  kills: number;
  deaths: number;
  assists: number;
  kda: string;
  damage: number;
  gold: number;
}

interface SeriesDetailsScreenProps {
  route: {
    params: {
      seriesId: string;
      series?: {
        id: string;
        team1: string;
        team2: string;
        game: string;
        status: 'live' | 'completed' | 'upcoming';
        score: string;
        tournament: string;
        startTime: string;
        bestOf: number;
      };
    };
  };
  navigation: any;
}

export default function SeriesDetailsScreen({ route, navigation }: SeriesDetailsScreenProps) {
  const { seriesId, series } = route.params;
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'games' | 'players' | 'stats'>('overview');
  const [seriesData, setSeriesData] = useState(series || {
    id: seriesId,
    team1: 'Team Liquid',
    team2: 'Cloud9',
    game: 'League of Legends',
    status: 'live' as const,
    score: '2-1',
    tournament: 'LCS Spring 2024',
    startTime: '2024-01-15 20:00',
    bestOf: 5,
  });

  // Simulated data - in real app, this would come from API
  const [games] = useState<Game[]>([
    { id: '1', map: 'Summoner\'s Rift', status: 'completed', team1Score: 1, team2Score: 0, duration: '32:15', winner: 'team1', highlights: ['First Blood', 'Baron Steal', 'Ace'] },
    { id: '2', map: 'Summoner\'s Rift', status: 'completed', team1Score: 1, team2Score: 1, duration: '28:42', winner: 'team2', highlights: ['Early Game Dominance', 'Dragon Control'] },
    { id: '3', map: 'Summoner\'s Rift', status: 'live', team1Score: 2, team2Score: 1, duration: '15:30', winner: null, highlights: ['Team Fight Victory'] },
    { id: '4', map: 'Summoner\'s Rift', status: 'upcoming', team1Score: 2, team2Score: 1, duration: '', winner: null, highlights: [] },
    { id: '5', map: 'Summoner\'s Rift', status: 'upcoming', team1Score: 2, team2Score: 1, duration: '', winner: null, highlights: [] },
  ]);

  const [players] = useState<Player[]>([
    { id: '1', name: 'Faker', team: 'team1', role: 'Mid', kills: 8, deaths: 2, assists: 6, kda: '7.0', damage: 25000, gold: 12500 },
    { id: '2', name: 'Impact', team: 'team1', role: 'Top', kills: 3, deaths: 4, assists: 8, kda: '2.75', damage: 18000, gold: 11000 },
    { id: '3', name: 'Blaber', team: 'team2', role: 'Jungle', kills: 5, deaths: 3, assists: 7, kda: '4.0', damage: 15000, gold: 10000 },
    { id: '4', name: 'Perkz', team: 'team2', role: 'Mid', kills: 6, deaths: 2, assists: 5, kda: '5.5', damage: 22000, gold: 12000 },
  ]);

  useEffect(() => {
    // Simulate loading series data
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
      {/* Series Header */}
      <View style={styles.seriesHeader}>
        <View style={styles.teamSection}>
          <Text style={styles.teamName}>{seriesData.team1}</Text>
          <Text style={styles.teamScore}>{games.filter(g => g.winner === 'team1').length}</Text>
        </View>
        
        <View style={styles.vsSection}>
          <Text style={styles.vsText}>VS</Text>
          <Text style={styles.bestOfText}>Best of {seriesData.bestOf}</Text>
          <Text style={styles.gameText}>{seriesData.game}</Text>
        </View>
        
        <View style={styles.teamSection}>
          <Text style={styles.teamName}>{seriesData.team2}</Text>
          <Text style={styles.teamScore}>{games.filter(g => g.winner === 'team2').length}</Text>
        </View>
      </View>

      {/* Series Info */}
      <View style={styles.seriesInfo}>
        <Text style={styles.sectionTitle}>Series Information</Text>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Tournament:</Text>
          <Text style={styles.infoValue}>{seriesData.tournament}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Status:</Text>
          <Text style={[styles.infoValue, { color: getStatusColor(seriesData.status) }]}>
            {getStatusText(seriesData.status)}
          </Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Start Time:</Text>
          <Text style={styles.infoValue}>{seriesData.startTime}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Current Score:</Text>
          <Text style={styles.infoValue}>{seriesData.score}</Text>
        </View>
      </View>

      {/* Quick Stats */}
      <View style={styles.quickStats}>
        <Text style={styles.sectionTitle}>Quick Stats</Text>
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{games.filter(g => g.status === 'completed').length}</Text>
            <Text style={styles.statLabel}>Games Played</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{games.filter(g => g.status === 'live').length}</Text>
            <Text style={styles.statLabel}>Live Games</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{games.filter(g => g.status === 'upcoming').length}</Text>
            <Text style={styles.statLabel}>Remaining</Text>
          </View>
        </View>
      </View>
    </View>
  );

  const renderGames = () => (
    <View style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Games</Text>
      {games.map((game) => (
        <View key={game.id} style={styles.gameCard}>
          <View style={styles.gameHeader}>
            <Text style={styles.gameMap}>Game {game.id} - {game.map}</Text>
            <Text style={[styles.gameStatus, { color: getStatusColor(game.status) }]}>
              {getStatusText(game.status)}
            </Text>
          </View>
          
          <View style={styles.gameScore}>
            <Text style={styles.scoreText}>{game.team1Score} - {game.team2Score}</Text>
            {game.duration && <Text style={styles.durationText}>Duration: {game.duration}</Text>}
          </View>
          
          {game.highlights.length > 0 && (
            <View style={styles.highlightsSection}>
              <Text style={styles.highlightsTitle}>Highlights:</Text>
              {game.highlights.map((highlight, index) => (
                <Text key={index} style={styles.highlightText}>• {highlight}</Text>
              ))}
            </View>
          )}
        </View>
      ))}
    </View>
  );

  const renderPlayers = () => (
    <View style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Player Performance</Text>
      
      {/* Team 1 Players */}
      <Text style={styles.teamHeader}>{seriesData.team1}</Text>
      {players.filter(p => p.team === 'team1').map((player) => (
        <View key={player.id} style={styles.playerCard}>
          <View style={styles.playerHeader}>
            <Text style={styles.playerName}>{player.name}</Text>
            <Text style={styles.playerRole}>{player.role}</Text>
          </View>
          <View style={styles.playerStats}>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>KDA:</Text>
              <Text style={styles.statValue}>{player.kda}</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Kills:</Text>
              <Text style={styles.statValue}>{player.kills}</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Deaths:</Text>
              <Text style={styles.statValue}>{player.deaths}</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Assists:</Text>
              <Text style={styles.statValue}>{player.assists}</Text>
            </View>
          </View>
        </View>
      ))}

      {/* Team 2 Players */}
      <Text style={styles.teamHeader}>{seriesData.team2}</Text>
      {players.filter(p => p.team === 'team2').map((player) => (
        <View key={player.id} style={styles.playerCard}>
          <View style={styles.playerHeader}>
            <Text style={styles.playerName}>{player.name}</Text>
            <Text style={styles.playerRole}>{player.role}</Text>
          </View>
          <View style={styles.playerStats}>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>KDA:</Text>
              <Text style={styles.statValue}>{player.kda}</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Kills:</Text>
              <Text style={styles.statValue}>{player.kills}</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Deaths:</Text>
              <Text style={styles.statValue}>{player.deaths}</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Assists:</Text>
              <Text style={styles.statValue}>{player.assists}</Text>
            </View>
          </View>
        </View>
      ))}
    </View>
  );

  const renderStats = () => (
    <View style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Series Statistics</Text>
      
      {/* Team Comparison */}
      <View style={styles.teamComparison}>
        <Text style={styles.comparisonTitle}>Team Performance Comparison</Text>
        
        <View style={styles.comparisonRow}>
          <Text style={styles.comparisonLabel}>Total Kills:</Text>
          <View style={styles.comparisonValues}>
            <Text style={styles.team1Value}>
              {players.filter(p => p.team === 'team1').reduce((sum, p) => sum + p.kills, 0)}
            </Text>
            <Text style={styles.vsText}>vs</Text>
            <Text style={styles.team2Value}>
              {players.filter(p => p.team === 'team2').reduce((sum, p) => sum + p.kills, 0)}
            </Text>
          </View>
        </View>
        
        <View style={styles.comparisonRow}>
          <Text style={styles.comparisonLabel}>Total Deaths:</Text>
          <View style={styles.comparisonValues}>
            <Text style={styles.team1Value}>
              {players.filter(p => p.team === 'team1').reduce((sum, p) => sum + p.deaths, 0)}
            </Text>
            <Text style={styles.vsText}>vs</Text>
            <Text style={styles.team2Value}>
              {players.filter(p => p.team === 'team2').reduce((sum, p) => sum + p.deaths, 0)}
            </Text>
          </View>
        </View>
        
        <View style={styles.comparisonRow}>
          <Text style={styles.comparisonLabel}>Total Assists:</Text>
          <View style={styles.comparisonValues}>
            <Text style={styles.team1Value}>
              {players.filter(p => p.team === 'team1').reduce((sum, p) => sum + p.assists, 0)}
            </Text>
            <Text style={styles.vsText}>vs</Text>
            <Text style={styles.team2Value}>
              {players.filter(p => p.team === 'team2').reduce((sum, p) => sum + p.assists, 0)}
            </Text>
          </View>
        </View>
      </View>

      {/* Game Duration Stats */}
      <View style={styles.durationStats}>
        <Text style={styles.comparisonTitle}>Game Duration Analysis</Text>
        <Text style={styles.durationText}>
          Average Game Duration: {games.filter(g => g.duration).length > 0 
            ? games.filter(g => g.duration).reduce((sum, g) => {
                const [min, sec] = g.duration.split(':').map(Number);
                return sum + min + sec/60;
              }, 0) / games.filter(g => g.duration).length
            : 0
          } minutes
        </Text>
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6366F1" />
        <Text style={styles.loadingText}>Loading series details...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Series Details</Text>
        <Text style={styles.subtitle}>{seriesData.team1} vs {seriesData.team2}</Text>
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
          style={[styles.tab, activeTab === 'games' && styles.activeTab]}
          onPress={() => setActiveTab('games')}
        >
          <Text style={[styles.tabText, activeTab === 'games' && styles.activeTabText]}>
            Games
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'players' && styles.activeTab]}
          onPress={() => setActiveTab('players')}
        >
          <Text style={[styles.tabText, activeTab === 'players' && styles.activeTabText]}>
            Players
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'stats' && styles.activeTab]}
          onPress={() => setActiveTab('stats')}
        >
          <Text style={[styles.tabText, activeTab === 'stats' && styles.activeTabText]}>
            Stats
          </Text>
        </TouchableOpacity>
      </View>

      {/* Tab Content */}
      {activeTab === 'overview' && renderOverview()}
      {activeTab === 'games' && renderGames()}
      {activeTab === 'players' && renderPlayers()}
      {activeTab === 'stats' && renderStats()}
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
  seriesHeader: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 20,
    borderRadius: 15,
    marginBottom: 20,
    alignItems: 'center',
  },
  teamSection: {
    flex: 1,
    alignItems: 'center',
  },
  teamName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 10,
    textAlign: 'center',
  },
  teamScore: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#8B5CF6',
  },
  vsSection: {
    alignItems: 'center',
    marginHorizontal: 20,
  },
  vsText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 5,
  },
  bestOfText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.6)',
    marginBottom: 5,
  },
  gameText: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.5)',
  },
  seriesInfo: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 20,
    borderRadius: 15,
    marginBottom: 20,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  infoLabel: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  infoValue: {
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
  statsGrid: {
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
  gameCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 20,
    borderRadius: 15,
    marginBottom: 15,
  },
  gameHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  gameMap: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  gameStatus: {
    fontSize: 14,
    fontWeight: '600',
  },
  gameScore: {
    alignItems: 'center',
    marginBottom: 10,
  },
  scoreText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 5,
  },
  durationText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  highlightsSection: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
    paddingTop: 10,
  },
  highlightsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
    marginBottom: 5,
  },
  highlightText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 2,
  },
  teamHeader: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
    marginVertical: 15,
    textAlign: 'center',
  },
  playerCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 20,
    borderRadius: 15,
    marginBottom: 15,
  },
  playerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  playerName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
  },
  playerRole: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  playerStats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statItem: {
    width: '48%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  statLabel: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  statValue: {
    fontSize: 14,
    fontWeight: '600',
    color: 'white',
  },
  teamComparison: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 20,
    borderRadius: 15,
    marginBottom: 20,
  },
  comparisonTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 15,
    textAlign: 'center',
  },
  comparisonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  comparisonLabel: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  comparisonValues: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  team1Value: {
    fontSize: 16,
    fontWeight: '600',
    color: '#8B5CF6',
    marginRight: 10,
  },
  team2Value: {
    fontSize: 16,
    fontWeight: '600',
    color: '#EF4444',
    marginLeft: 10,
  },
  durationStats: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 20,
    borderRadius: 15,
  },
});
