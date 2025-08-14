import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, TextInput, Dimensions, StatusBar } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { LinearGradient } from 'expo-linear-gradient';

const { width, height } = Dimensions.get('window');
const Stack = createStackNavigator();

// Enhanced Color Palette
const COLORS = {
  primary: '#6366F1',
  primaryDark: '#4F46E5',
  primaryLight: '#A5B4FC',
  secondary: '#8B5CF6',
  secondaryDark: '#7C3AED',
  accent: '#10B981',
  accentDark: '#059669',
  danger: '#EF4444',
  warning: '#F59E0B',
  success: '#10B981',
  background: '#0F172A',
  surface: '#1E293B',
  surfaceLight: '#334155',
  text: '#F8FAFC',
  textSecondary: '#CBD5E1',
  textMuted: '#64748B',
  border: '#334155',
  shadow: 'rgba(0, 0, 0, 0.25)',
};

// API Base URL
const API_BASE_URL = 'http://10.110.215.82:8080';

// Enhanced API Service
const apiService = {
  async getHealth() {
    try {
      const response = await fetch(`${API_BASE_URL}/healthz`);
      return await response.json();
    } catch (error) {
      console.error('Health check failed:', error);
      return null;
    }
  },

  async getStatus() {
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/status`);
      return await response.json();
    } catch (error) {
      console.error('Status check failed:', error);
      return null;
    }
  }
};

// Enhanced Home Screen with Modern UI
function HomeScreen({ navigation }) {
  const [healthStatus, setHealthStatus] = useState(null);
  const [apiStatus, setApiStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    checkBackendStatus();
  }, []);

  const checkBackendStatus = async () => {
    setLoading(true);
    try {
      const [health, status] = await Promise.all([
        apiService.getHealth(),
        apiService.getStatus()
      ]);
      setHealthStatus(health);
      setApiStatus(status);
    } catch (error) {
      console.error('Failed to check backend status:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await checkBackendStatus();
    setRefreshing(false);
  };

  const getStatusColor = (isHealthy) => isHealthy ? COLORS.success : COLORS.danger;
  const getStatusText = (isHealthy) => isHealthy ? 'Connected' : 'Disconnected';

  const renderStatusCard = (title, isHealthy, details) => (
    <View style={styles.statusCard}>
      <View style={styles.statusHeader}>
        <View style={[styles.statusDot, { backgroundColor: getStatusColor(isHealthy) }]} />
        <Text style={styles.statusTitle}>{title}</Text>
      </View>
      <Text style={styles.statusText}>{getStatusText(isHealthy)}</Text>
      {details && (
        <View style={styles.statusDetails}>
          {Object.entries(details).map(([key, value]) => (
            <Text key={key} style={styles.statusDetail}>
              {key}: {value}
            </Text>
          ))}
        </View>
      )}
    </View>
  );

  const renderNavigationCard = (title, subtitle, icon, onPress, color = COLORS.primary) => (
    <TouchableOpacity style={styles.navigationCard} onPress={onPress}>
      <LinearGradient
        colors={[color, color + '80']}
        style={styles.navigationGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <Text style={styles.navigationIcon}>{icon}</Text>
        <Text style={styles.navigationTitle}>{title}</Text>
        <Text style={styles.navigationSubtitle}>{subtitle}</Text>
        <View style={styles.navigationArrow}>
          <Text style={styles.arrowText}>→</Text>
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );

  return (
    <LinearGradient colors={[COLORS.background, COLORS.surface]} style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />
      
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header Section */}
        <View style={styles.header}>
          <LinearGradient
            colors={[COLORS.primary, COLORS.secondary]}
            style={styles.headerGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.mainTitle}>GridPulse Pro</Text>
            <Text style={styles.mainSubtitle}>Professional Esports Analytics</Text>
            <View style={styles.headerBadge}>
              <Text style={styles.badgeText}>v1.0.0</Text>
            </View>
          </LinearGradient>
        </View>

        {/* Status Section */}
        <View style={styles.statusSection}>
          <Text style={styles.sectionTitle}>System Status</Text>
          
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={COLORS.primary} />
              <Text style={styles.loadingText}>Checking system status...</Text>
            </View>
          ) : (
            <>
              {renderStatusCard('API Health', healthStatus?.status === 'healthy', healthStatus)}
              {renderStatusCard('API Status', apiStatus?.message !== undefined, apiStatus)}
            </>
          )}

          <TouchableOpacity 
            style={[styles.refreshButton, refreshing && styles.refreshButtonDisabled]} 
            onPress={handleRefresh}
            disabled={refreshing}
          >
            <Text style={styles.refreshButtonText}>
              {refreshing ? '🔄 Refreshing...' : '🔄 Refresh Status'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Navigation Section */}
        <View style={styles.navigationSection}>
          <Text style={styles.sectionTitle}>Quick Access</Text>
          
          <View style={styles.navigationGrid}>
            {renderNavigationCard(
              'Live Matches',
              'Real-time esports matches',
              '🎮',
              () => navigation.navigate('LiveMatches'),
              COLORS.danger
            )}
            
            {renderNavigationCard(
              'Tournaments',
              'Active and upcoming tournaments',
              '🏆',
              () => navigation.navigate('Tournaments'),
              COLORS.warning
            )}
            
            {renderNavigationCard(
              'Players',
              'Professional esports athletes',
              '👥',
              () => navigation.navigate('Players'),
              COLORS.accent
            )}
            
            {renderNavigationCard(
              'Analytics',
              'Advanced statistics and insights',
              '📊',
              () => navigation.navigate('Analytics'),
              COLORS.secondary
            )}
            
            {renderNavigationCard(
              'Settings',
              'App configuration and preferences',
              '⚙️',
              () => navigation.navigate('Settings'),
              COLORS.textMuted
            )}
          </View>
        </View>

        {/* Quick Stats */}
        <View style={styles.quickStatsSection}>
          <Text style={styles.sectionTitle}>Quick Stats</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>24</Text>
              <Text style={styles.statLabel}>Live Matches</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>156</Text>
              <Text style={styles.statLabel}>Active Players</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>12</Text>
              <Text style={styles.statLabel}>Tournaments</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>2.4M</Text>
              <Text style={styles.statLabel}>Viewers</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </LinearGradient>
  );
}

// Enhanced Live Matches Screen with Modern UI
function LiveMatchesScreen() {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedFilter, setSelectedFilter] = useState('all');

  const filters = [
    { key: 'all', label: 'All Games', icon: '🎮' },
    { key: 'lol', label: 'LoL', icon: '⚔️' },
    { key: 'csgo', label: 'CS:GO', icon: '🔫' },
    { key: 'dota', label: 'Dota 2', icon: '🗡️' },
    { key: 'valorant', label: 'Valorant', icon: '🎯' },
  ];

  useEffect(() => {
    // Simulate fetching live matches data
    setTimeout(() => {
      setMatches([
        { 
          id: 1, 
          team1: 'Team Liquid', 
          team2: 'Cloud9', 
          game: 'League of Legends', 
          gameKey: 'lol',
          status: 'Live', 
          score: '2-1',
          time: '32:15',
          viewers: '125K',
          tournament: 'LCS Spring 2024',
          map: 'Summoner\'s Rift'
        },
        { 
          id: 2, 
          team1: 'Fnatic', 
          team2: 'G2 Esports', 
          game: 'CS:GO', 
          gameKey: 'csgo',
          status: 'Starting Soon', 
          score: '0-0',
          time: '5:00',
          viewers: '89K',
          tournament: 'ESL Pro League',
          map: 'Mirage'
        },
        { 
          id: 3, 
          team1: 'T1', 
          team2: 'Gen.G', 
          game: 'League of Legends', 
          gameKey: 'lol',
          status: 'Live', 
          score: '1-1',
          time: '18:42',
          viewers: '210K',
          tournament: 'LCK Spring 2024',
          map: 'Summoner\'s Rift'
        },
        { 
          id: 4, 
          team1: 'Sentinels', 
          team2: '100 Thieves', 
          game: 'Valorant', 
          gameKey: 'valorant',
          status: 'Live', 
          score: '13-11',
          time: 'Final Round',
          viewers: '67K',
          tournament: 'VCT Masters',
          map: 'Ascent'
        },
      ]);
      setLoading(false);
    }, 1000);
  }, []);

  const filteredMatches = selectedFilter === 'all' 
    ? matches 
    : matches.filter(match => match.gameKey === selectedFilter);

  const renderFilterButton = (filter) => (
    <TouchableOpacity
      key={filter.key}
      style={[
        styles.filterButton,
        selectedFilter === filter.key && styles.filterButtonActive
      ]}
      onPress={() => setSelectedFilter(filter.key)}
    >
      <Text style={styles.filterIcon}>{filter.icon}</Text>
      <Text style={[
        styles.filterLabel,
        selectedFilter === filter.key && styles.filterLabelActive
      ]}>
        {filter.label}
      </Text>
    </TouchableOpacity>
  );

  const renderMatchCard = (match) => (
    <View key={match.id} style={styles.matchCard}>
      <LinearGradient
        colors={[COLORS.surface, COLORS.surfaceLight]}
        style={styles.matchGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        {/* Match Header */}
        <View style={styles.matchHeader}>
          <View style={styles.gameInfo}>
            <Text style={styles.gameName}>{match.game}</Text>
                            <Text style={styles.matchTournamentName}>{match.tournament}</Text>
          </View>
          <View style={[
            styles.statusBadge,
            { backgroundColor: match.status === 'Live' ? COLORS.danger : COLORS.warning }
          ]}>
            <Text style={styles.statusText}>
              {match.status === 'Live' ? '🔴 LIVE' : '⏰ SOON'}
            </Text>
          </View>
        </View>

        {/* Teams Section */}
        <View style={styles.teamsSection}>
          <View style={styles.teamContainer}>
            <View style={styles.teamLogo}>
              <Text style={styles.teamInitial}>{match.team1.charAt(0)}</Text>
            </View>
            <Text style={styles.teamName}>{match.team1}</Text>
            <Text style={styles.teamScore}>{match.score.split('-')[0]}</Text>
          </View>
          
          <View style={styles.vsContainer}>
            <Text style={styles.vsText}>VS</Text>
            <Text style={styles.matchTime}>{match.time}</Text>
          </View>
          
          <View style={styles.teamContainer}>
            <Text style={styles.teamScore}>{match.score.split('-')[1]}</Text>
            <Text style={styles.teamName}>{match.team2}</Text>
            <View style={styles.teamLogo}>
              <Text style={styles.teamInitial}>{match.team2.charAt(0)}</Text>
            </View>
          </View>
        </View>

        {/* Match Footer */}
        <View style={styles.matchFooter}>
          <View style={styles.matchDetails}>
            <Text style={styles.mapText}>🗺️ {match.map}</Text>
            <Text style={styles.viewersText}>👥 {match.viewers}</Text>
          </View>
          <TouchableOpacity style={styles.watchButton}>
            <Text style={styles.watchButtonText}>Watch Now</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>
    </View>
  );

  return (
    <LinearGradient colors={[COLORS.background, COLORS.surface]} style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />
      
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.screenHeader}>
          <LinearGradient
            colors={[COLORS.danger, COLORS.danger + '80']}
            style={styles.headerGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.screenTitle}>Live Matches</Text>
            <Text style={styles.screenSubtitle}>Real-time esports action</Text>
          </LinearGradient>
        </View>

        {/* Filter Section */}
        <View style={styles.filterSection}>
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterContainer}
          >
            {filters.map(renderFilterButton)}
          </ScrollView>
        </View>

        {/* Matches Section */}
        <View style={styles.matchesSection}>
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={COLORS.primary} />
              <Text style={styles.loadingText}>Loading live matches...</Text>
            </View>
          ) : (
            <>
              <View style={styles.matchesHeader}>
                <Text style={styles.matchesTitle}>
                  {filteredMatches.length} Active Matches
                </Text>
                <Text style={styles.matchesSubtitle}>
                  {selectedFilter === 'all' ? 'All games' : filters.find(f => f.key === selectedFilter)?.label}
                </Text>
              </View>
              
              {filteredMatches.map(renderMatchCard)}
            </>
          )}
        </View>
      </ScrollView>
    </LinearGradient>
  );
}

// Enhanced Tournaments Screen with Modern UI
function TournamentsScreen() {
  const [tournaments, setTournaments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState('all');

  const statusFilters = [
    { key: 'all', label: 'All', icon: '🏆' },
    { key: 'active', label: 'Active', icon: '🔴' },
    { key: 'upcoming', label: 'Upcoming', icon: '⏰' },
    { key: 'completed', label: 'Completed', icon: '✅' },
  ];

  useEffect(() => {
    // Simulate fetching tournaments data
    setTimeout(() => {
      setTournaments([
        { 
          id: 1, 
          name: 'LCS Spring 2024', 
          game: 'League of Legends', 
          status: 'active', 
          prize: '$200,000',
          startDate: '2024-01-15',
          endDate: '2024-04-15',
          teams: 10,
          location: 'Los Angeles, CA',
          format: 'Double Elimination',
          logo: 'LCS'
        },
        { 
          id: 2, 
          name: 'ESL Pro League Season 19', 
          game: 'CS:GO', 
          status: 'upcoming', 
          prize: '$850,000',
          startDate: '2024-02-01',
          endDate: '2024-03-15',
          teams: 24,
          location: 'Online',
          format: 'Group Stage + Playoffs',
          logo: 'ESL'
        },
        { 
          id: 3, 
          name: 'The International 2024', 
          game: 'Dota 2', 
          status: 'upcoming', 
          prize: '$40,000,000',
          startDate: '2024-08-15',
          endDate: '2024-09-01',
          teams: 18,
          location: 'Seattle, WA',
          format: 'Group Stage + Main Event',
          logo: 'TI'
        },
        { 
          id: 4, 
          name: 'VCT Masters Tokyo', 
          game: 'Valorant', 
          status: 'completed', 
          prize: '$1,000,000',
          startDate: '2023-06-15',
          endDate: '2023-06-25',
          teams: 12,
          location: 'Tokyo, Japan',
          format: 'Swiss System',
          logo: 'VCT'
        },
        { 
          id: 5, 
          name: 'Overwatch League 2024', 
          game: 'Overwatch 2', 
          status: 'active', 
          prize: '$4,000,000',
          startDate: '2024-01-20',
          endDate: '2024-10-15',
          teams: 20,
          location: 'Global',
          format: 'Regular Season + Playoffs',
          logo: 'OWL'
        },
      ]);
      setLoading(false);
    }, 1000);
  }, []);

  const filteredTournaments = selectedStatus === 'all' 
    ? tournaments 
    : tournaments.filter(tournament => tournament.status === selectedStatus);

  const renderStatusFilter = (filter) => (
    <TouchableOpacity
      key={filter.key}
      style={[
        styles.statusFilterButton,
        selectedStatus === filter.key && styles.statusFilterButtonActive
      ]}
      onPress={() => setSelectedStatus(filter.key)}
    >
      <Text style={styles.statusFilterIcon}>{filter.icon}</Text>
      <Text style={[
        styles.statusFilterLabel,
        selectedStatus === filter.key && styles.statusFilterLabelActive
      ]}>
        {filter.label}
      </Text>
    </TouchableOpacity>
  );

  const renderTournamentCard = (tournament) => (
    <View key={tournament.id} style={styles.tournamentCard}>
      <LinearGradient
        colors={[COLORS.surface, COLORS.surfaceLight]}
        style={styles.tournamentGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        {/* Tournament Header */}
        <View style={styles.tournamentHeader}>
          <View style={styles.tournamentLogo}>
            <Text style={styles.tournamentLogoText}>{tournament.logo}</Text>
          </View>
          <View style={styles.tournamentInfo}>
            <Text style={styles.tournamentName}>{tournament.name}</Text>
            <Text style={styles.tournamentGame}>{tournament.game}</Text>
          </View>
          <View style={[
            styles.statusBadge,
            { 
              backgroundColor: tournament.status === 'active' ? COLORS.success :
                              tournament.status === 'upcoming' ? COLORS.warning :
                              COLORS.textMuted
            }
          ]}>
            <Text style={styles.statusBadgeText}>
              {tournament.status === 'active' ? '🔴 ACTIVE' :
               tournament.status === 'upcoming' ? '⏰ UPCOMING' :
               '✅ COMPLETED'}
            </Text>
          </View>
        </View>

        {/* Tournament Details */}
        <View style={styles.tournamentDetails}>
          <View style={styles.detailRow}>
            <View style={styles.detailItem}>
              <Text style={styles.detailIcon}>💰</Text>
              <Text style={styles.detailLabel}>Prize Pool</Text>
              <Text style={styles.detailValue}>{tournament.prize}</Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailIcon}>👥</Text>
              <Text style={styles.detailLabel}>Teams</Text>
              <Text style={styles.detailValue}>{tournament.teams}</Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailIcon}>📍</Text>
              <Text style={styles.detailLabel}>Location</Text>
              <Text style={styles.detailValue}>{tournament.location}</Text>
            </View>
          </View>

          <View style={styles.detailRow}>
            <View style={styles.detailItem}>
              <Text style={styles.detailIcon}>📅</Text>
              <Text style={styles.detailLabel}>Start Date</Text>
              <Text style={styles.detailValue}>{tournament.startDate}</Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailIcon}>🏁</Text>
              <Text style={styles.detailLabel}>End Date</Text>
              <Text style={styles.detailValue}>{tournament.endDate}</Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailIcon}>⚙️</Text>
              <Text style={styles.detailLabel}>Format</Text>
              <Text style={styles.detailValue}>{tournament.format}</Text>
            </View>
          </View>
        </View>

        {/* Tournament Actions */}
        <View style={styles.tournamentActions}>
          <TouchableOpacity style={styles.actionButton}>
            <Text style={styles.actionButtonText}>View Details</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton}>
            <Text style={styles.actionButtonText}>Follow</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>
    </View>
  );

  return (
    <LinearGradient colors={[COLORS.background, COLORS.surface]} style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />
      
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.screenHeader}>
          <LinearGradient
            colors={[COLORS.warning, COLORS.warning + '80']}
            style={styles.headerGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.screenTitle}>Tournaments</Text>
            <Text style={styles.screenSubtitle}>Global esports competitions</Text>
          </LinearGradient>
        </View>

        {/* Status Filters */}
        <View style={styles.statusFilterSection}>
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.statusFilterContainer}
          >
            {statusFilters.map(renderStatusFilter)}
          </ScrollView>
        </View>

        {/* Tournaments Section */}
        <View style={styles.tournamentsSection}>
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={COLORS.primary} />
              <Text style={styles.loadingText}>Loading tournaments...</Text>
            </View>
          ) : (
            <>
              <View style={styles.tournamentsHeader}>
                <Text style={styles.tournamentsTitle}>
                  {filteredTournaments.length} Tournaments
                </Text>
                <Text style={styles.tournamentsSubtitle}>
                  {selectedStatus === 'all' ? 'All tournaments' : 
                   statusFilters.find(f => f.key === selectedStatus)?.label + ' tournaments'}
                </Text>
              </View>
              
              {filteredTournaments.map(renderTournamentCard)}
            </>
          )}
        </View>
      </ScrollView>
    </LinearGradient>
  );
}

// Enhanced Players Screen with Real Data
function PlayersScreen({ navigation }) {
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGame, setSelectedGame] = useState('All');

  const games = ['All', 'League of Legends', 'CS:GO', 'Dota 2', 'Valorant', 'Overwatch'];

  useEffect(() => {
    // Simulate fetching players data
    setTimeout(() => {
      setPlayers([
        { id: 1, name: 'Faker', realName: 'Lee Sang-hyeok', team: 'T1', game: 'League of Legends', role: 'Mid', country: 'South Korea', stats: { wins: 1250, losses: 450, winRate: '73.5%' } },
        { id: 2, name: 's1mple', realName: 'Oleksandr Kostyliev', team: 'NAVI', game: 'CS:GO', role: 'AWPer', country: 'Ukraine', stats: { wins: 890, losses: 320, winRate: '73.6%' } },
        { id: 3, name: 'Arteezy', realName: 'Artour Babaev', team: 'Evil Geniuses', game: 'Dota 2', role: 'Carry', country: 'Canada', stats: { wins: 1100, losses: 380, winRate: '74.3%' } },
        { id: 4, name: 'TenZ', realName: 'Tyson Ngo', team: 'Sentinels', game: 'Valorant', role: 'Duelist', country: 'Canada', stats: { wins: 680, losses: 220, winRate: '75.6%' } },
        { id: 5, name: 'Jjonak', realName: 'Sung-hyeon Bang', team: 'NYXL', game: 'Overwatch', role: 'Support', country: 'South Korea', stats: { wins: 420, losses: 180, winRate: '70.0%' } },
        { id: 6, name: 'Uzi', realName: 'Jian Zi-Hao', team: 'Royal Never Give Up', game: 'League of Legends', role: 'ADC', country: 'China', stats: { wins: 980, losses: 420, winRate: '70.0%' } },
      ]);
      setLoading(false);
    }, 1000);
  }, []);

  const filteredPlayers = players.filter(player => {
    const matchesSearch = player.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         player.realName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         player.team.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesGame = selectedGame === 'All' || player.game === selectedGame;
    return matchesSearch && matchesGame;
  });

  const renderPlayerCard = (player) => (
    <TouchableOpacity 
      key={player.id} 
      style={styles.playerCard}
      onPress={() => navigation.navigate('PlayerProfile', { playerId: player.id, player })}
    >
      <View style={styles.playerHeader}>
        <Text style={styles.playerName}>{player.name}</Text>
        <Text style={styles.playerRealName}>{player.realName}</Text>
      </View>
      
      <View style={styles.playerInfo}>
        <Text style={styles.playerTeam}>Team: {player.team}</Text>
        <Text style={styles.playerGame}>{player.game}</Text>
        <Text style={styles.playerRole}>Role: {player.role}</Text>
        <Text style={styles.playerCountry}>🇺🇳 {player.country}</Text>
      </View>
      
      <View style={styles.playerStats}>
        <Text style={styles.statsText}>Wins: {player.stats.wins}</Text>
        <Text style={styles.statsText}>Losses: {player.stats.losses}</Text>
        <Text style={styles.statsText}>Win Rate: {player.stats.winRate}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Professional Players</Text>
      <Text style={styles.subtitle}>Top esports athletes worldwide</Text>
      
      {/* Search and Filter Section */}
      <View style={styles.searchSection}>
        <View style={styles.searchContainer}>
          <Text style={styles.searchLabel}>🔍 Search Players:</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Name, team, or role..."
            placeholderTextColor="rgba(255,255,255,0.6)"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
        
        <View style={styles.filterContainer}>
          <Text style={styles.filterLabel}>🎮 Game Filter:</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.gameFilter}>
            {games.map((game) => (
              <TouchableOpacity
                key={game}
                style={[
                  styles.gameFilterButton,
                  selectedGame === game && styles.gameFilterButtonActive
                ]}
                onPress={() => setSelectedGame(game)}
              >
                <Text style={[
                  styles.gameFilterButtonText,
                  selectedGame === game && styles.gameFilterButtonTextActive
                ]}>
                  {game}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>
      
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6366F1" />
          <Text style={styles.loadingText}>Loading players...</Text>
        </View>
      ) : (
        <View style={styles.playersContainer}>
          <Text style={styles.resultsText}>
            Showing {filteredPlayers.length} of {players.length} players
          </Text>
          {filteredPlayers.map(renderPlayerCard)}
        </View>
      )}
    </ScrollView>
  );
}

// Enhanced Settings Screen with Real Configuration
function SettingsScreen() {
  const [settings, setSettings] = useState({
    notifications: true,
    darkMode: true,
    autoRefresh: false,
    dataUsage: 'medium',
    language: 'English',
    timezone: 'UTC',
    currency: 'USD'
  });
  const [loading, setLoading] = useState(false);
  const [userProfile, setUserProfile] = useState({
    name: 'Esports Fan',
    email: 'fan@gridpulse.pro',
    subscription: 'Premium',
    lastLogin: '2024-01-15'
  });

  const dataUsageOptions = [
    { key: 'low', label: 'Low (Save Data)', description: 'Basic updates only' },
    { key: 'medium', label: 'Medium (Balanced)', description: 'Standard updates' },
    { key: 'high', label: 'High (Real-time)', description: 'Live data streaming' }
  ];

  const languageOptions = ['English', 'Spanish', 'French', 'German', 'Chinese', 'Korean'];
  const timezoneOptions = ['UTC', 'EST', 'PST', 'GMT', 'CET', 'JST'];
  const currencyOptions = ['USD', 'EUR', 'GBP', 'JPY', 'KRW', 'CNY'];

  const handleSettingChange = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
    // In a real app, you would save this to backend/local storage
  };

  const handleProfileUpdate = () => {
    setLoading(true);
    // Simulate API call
    setTimeout(() => {
      setLoading(false);
      Alert.alert('Success', 'Profile updated successfully!');
    }, 1000);
  };

  const renderSettingItem = (title, value, type = 'toggle', options = null, onPress = null) => (
    <View style={styles.settingItem}>
      <View style={styles.settingHeader}>
        <Text style={styles.settingTitle}>{title}</Text>
        {type === 'toggle' && (
          <TouchableOpacity
            style={[styles.toggle, value && styles.toggleActive]}
            onPress={() => handleSettingChange(title.toLowerCase().replace(/\s+/g, ''), !value)}
          >
            <View style={[styles.toggleThumb, value && styles.toggleThumbActive]} />
          </TouchableOpacity>
        )}
        {type === 'select' && (
          <TouchableOpacity style={styles.selectButton} onPress={onPress}>
            <Text style={styles.selectButtonText}>{value}</Text>
            <Text style={styles.selectButtonArrow}>▼</Text>
          </TouchableOpacity>
        )}
      </View>
      {options && (
        <Text style={styles.settingDescription}>
          {options.find(opt => opt.key === value)?.description || ''}
        </Text>
      )}
    </View>
  );

  const renderProfileSection = () => (
    <View style={styles.profileSection}>
      <Text style={styles.sectionTitle}>👤 User Profile</Text>
      <View style={styles.profileCard}>
        <View style={styles.profileHeader}>
          <View style={styles.profileAvatar}>
            <Text style={styles.profileAvatarText}>
              {userProfile.name.charAt(0)}
            </Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{userProfile.name}</Text>
            <Text style={styles.profileEmail}>{userProfile.email}</Text>
            <Text style={styles.profileSubscription}>{userProfile.subscription}</Text>
          </View>
        </View>
        <Text style={styles.profileLastLogin}>
          Last login: {userProfile.lastLogin}
        </Text>
      </View>
    </View>
  );

  const renderNotificationSection = () => (
    <View style={styles.settingsSection}>
      <Text style={styles.sectionTitle}>🔔 Notifications</Text>
      {renderSettingItem('Match Alerts', settings.notifications, 'toggle')}
      {renderSettingItem('Tournament Updates', settings.notifications, 'toggle')}
      {renderSettingItem('Player News', settings.notifications, 'toggle')}
    </View>
  );

  const renderAppearanceSection = () => (
    <View style={styles.settingsSection}>
      <Text style={styles.sectionTitle}>🎨 Appearance</Text>
      {renderSettingItem('Dark Mode', settings.darkMode, 'toggle')}
      {renderSettingItem('Auto Refresh', settings.autoRefresh, 'toggle')}
    </View>
  );

  const renderDataSection = () => (
    <View style={styles.settingsSection}>
      <Text style={styles.sectionTitle}>📊 Data & Performance</Text>
      {renderSettingItem('Data Usage', settings.dataUsage, 'select', dataUsageOptions)}
      {renderSettingItem('Language', settings.language, 'select', null, () => {
        // Show language picker
        Alert.alert('Language', 'Select your preferred language', 
          languageOptions.map(lang => ({ text: lang, onPress: () => handleSettingChange('language', lang) }))
        );
      })}
      {renderSettingItem('Timezone', settings.timezone, 'select', null, () => {
        // Show timezone picker
        Alert.alert('Timezone', 'Select your timezone', 
          timezoneOptions.map(tz => ({ text: tz, onPress: () => handleSettingChange('timezone', tz) }))
        );
      })}
      {renderSettingItem('Currency', settings.currency, 'select', null, () => {
        // Show currency picker
        Alert.alert('Currency', 'Select your currency', 
          currencyOptions.map(curr => ({ text: curr, onPress: () => handleSettingChange('currency', curr) }))
        );
      })}
    </View>
  );

  const renderAboutSection = () => (
    <View style={styles.settingsSection}>
      <Text style={styles.sectionTitle}>ℹ️ About</Text>
      <View style={styles.aboutCard}>
        <Text style={styles.aboutTitle}>GridPulse Pro</Text>
        <Text style={styles.aboutVersion}>Version 1.0.0</Text>
        <Text style={styles.aboutDescription}>
          Professional esports analytics platform powered by GRID APIs
        </Text>
        <TouchableOpacity style={styles.aboutButton}>
          <Text style={styles.aboutButtonText}>📖 View Documentation</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.aboutButton}>
          <Text style={styles.aboutButtonText}>🐛 Report Bug</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.aboutButton}>
          <Text style={styles.aboutButtonText}>💬 Contact Support</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Settings</Text>
      <Text style={styles.subtitle}>App configuration and preferences</Text>
      
      {renderProfileSection()}
      {renderNotificationSection()}
      {renderAppearanceSection()}
      {renderDataSection()}
      {renderAboutSection()}

      {/* Save Button */}
      <View style={styles.saveSection}>
        <TouchableOpacity 
          style={[styles.saveButton, loading && styles.saveButtonDisabled]} 
          onPress={handleProfileUpdate}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator size="small" color="white" />
          ) : (
            <Text style={styles.saveButtonText}>💾 Save Changes</Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

// Enhanced Analytics Screen with Real Data
function AnalyticsScreen() {
  const [analyticsData, setAnalyticsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedMetric, setSelectedMetric] = useState('viewership');
  const [selectedTimeframe, setSelectedTimeframe] = useState('7d');

  const metrics = [
    { key: 'viewership', label: '📺 Viewership', color: '#EF4444' },
    { key: 'prize_pools', label: '💰 Prize Pools', color: '#10B981' },
    { key: 'tournaments', label: '🏆 Tournaments', color: '#3B82F6' },
    { key: 'players', label: '👥 Players', color: '#8B5CF6' }
  ];

  const timeframes = [
    { key: '24h', label: '24H' },
    { key: '7d', label: '7D' },
    { key: '30d', label: '30D' },
    { key: '1y', label: '1Y' }
  ];

  useEffect(() => {
    // Simulate fetching analytics data
    setTimeout(() => {
      setAnalyticsData({
        viewership: {
          '24h': [1200000, 1350000, 980000, 1100000, 1250000, 1400000, 1300000],
          '7d': [8500000, 9200000, 8800000, 9500000, 10200000, 9800000, 10500000],
          '30d': [28000000, 32000000, 35000000, 38000000, 42000000, 45000000, 48000000],
          '1y': [450000000, 520000000, 580000000, 650000000, 720000000, 800000000]
        },
        prize_pools: {
          '24h': [50000, 75000, 100000, 125000, 150000, 175000, 200000],
          '7d': [350000, 420000, 380000, 450000, 520000, 480000, 550000],
          '30d': [1200000, 1500000, 1800000, 2100000, 2400000, 2700000, 3000000],
          '1y': [25000000, 30000000, 35000000, 40000000, 45000000, 50000000]
        },
        tournaments: {
          '24h': [12, 15, 18, 22, 25, 28, 30],
          '7d': [85, 92, 88, 95, 102, 98, 105],
          '30d': [280, 320, 350, 380, 420, 450, 480],
          '1y': [4500, 5200, 5800, 6500, 7200, 8000]
        },
        players: {
          '24h': [1200, 1350, 980, 1100, 1250, 1400, 1300],
          '7d': [8500, 9200, 8800, 9500, 10200, 9800, 10500],
          '30d': [28000, 32000, 35000, 38000, 42000, 45000, 48000],
          '1y': [450000, 520000, 580000, 650000, 720000, 800000]
        }
      });
      setLoading(false);
    }, 1000);
  }, []);

  const getCurrentValue = () => {
    if (!analyticsData) return 0;
    const data = analyticsData[selectedMetric][selectedTimeframe];
    return data[data.length - 1];
  };

  const getChangePercentage = () => {
    if (!analyticsData) return 0;
    const data = analyticsData[selectedMetric][selectedTimeframe];
    if (data.length < 2) return 0;
    const current = data[data.length - 1];
    const previous = data[data.length - 2];
    return ((current - previous) / previous * 100).toFixed(1);
  };

  const formatNumber = (num) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };

  const renderMetricCard = (metric) => (
    <TouchableOpacity
      key={metric.key}
      style={[
        styles.metricCard,
        selectedMetric === metric.key && styles.metricCardActive
      ]}
      onPress={() => setSelectedMetric(metric.key)}
    >
      <Text style={styles.metricLabel}>{metric.label}</Text>
      <Text style={[styles.metricValue, { color: metric.color }]}>
        {formatNumber(getCurrentValue())}
      </Text>
      <Text style={[
        styles.metricChange,
        { color: getChangePercentage() >= 0 ? '#10B981' : '#EF4444' }
      ]}>
        {getChangePercentage() >= 0 ? '↗' : '↘'} {Math.abs(getChangePercentage())}%
      </Text>
    </TouchableOpacity>
  );

  const renderTimeframeButton = (timeframe) => (
    <TouchableOpacity
      key={timeframe.key}
      style={[
        styles.timeframeButton,
        selectedTimeframe === timeframe.key && styles.timeframeButtonActive
      ]}
      onPress={() => setSelectedTimeframe(timeframe.key)}
    >
      <Text style={[
        styles.timeframeButtonText,
        selectedTimeframe === timeframe.key && styles.timeframeButtonTextActive
      ]}>
        {timeframe.label}
      </Text>
    </TouchableOpacity>
  );

  const renderChart = () => {
    if (!analyticsData) return null;
    
    const data = analyticsData[selectedMetric][selectedTimeframe];
    const maxValue = Math.max(...data);
    const minValue = Math.min(...data);
    
    return (
      <View style={styles.chartContainer}>
        <Text style={styles.chartTitle}>{metrics.find(m => m.key === selectedMetric)?.label} Over Time</Text>
        <View style={styles.chart}>
          {data.map((value, index) => {
            const height = ((value - minValue) / (maxValue - minValue)) * 150;
            return (
              <View key={index} style={styles.chartBar}>
                <View 
                  style={[
                    styles.chartBarFill,
                    { 
                      height: Math.max(height, 5),
                      backgroundColor: metrics.find(m => m.key === selectedMetric)?.color || '#6366F1'
                    }
                  ]} 
                />
                <Text style={styles.chartBarLabel}>{formatNumber(value)}</Text>
              </View>
            );
          })}
        </View>
      </View>
    );
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Analytics Dashboard</Text>
      <Text style={styles.subtitle}>Advanced statistics and insights</Text>
      
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6366F1" />
          <Text style={styles.loadingText}>Loading analytics...</Text>
        </View>
      ) : (
        <>
          {/* Metrics Overview */}
          <View style={styles.metricsSection}>
            <Text style={styles.sectionTitle}>Key Metrics</Text>
            <View style={styles.metricsGrid}>
              {metrics.map(renderMetricCard)}
            </View>
          </View>

          {/* Timeframe Selection */}
          <View style={styles.timeframeSection}>
            <Text style={styles.sectionTitle}>Timeframe</Text>
            <View style={styles.timeframeContainer}>
              {timeframes.map(renderTimeframeButton)}
            </View>
          </View>

          {/* Chart Visualization */}
          {renderChart()}

          {/* Insights Section */}
          <View style={styles.insightsSection}>
            <Text style={styles.sectionTitle}>Insights</Text>
            <View style={styles.insightCard}>
              <Text style={styles.insightTitle}>📈 Trend Analysis</Text>
              <Text style={styles.insightText}>
                {selectedMetric === 'viewership' && 'Viewership is showing a strong upward trend with peak hours during evening matches.'}
                {selectedMetric === 'prize_pools' && 'Prize pools continue to grow, reflecting the increasing commercialization of esports.'}
                {selectedMetric === 'tournaments' && 'Tournament frequency remains high with consistent growth in regional competitions.'}
                {selectedMetric === 'players' && 'Player base is expanding rapidly, especially in emerging markets.'}
              </Text>
            </View>
            
            <View style={styles.insightCard}>
              <Text style={styles.insightTitle}>🎯 Recommendations</Text>
              <Text style={styles.insightText}>
                • Focus on peak viewing hours for maximum engagement{'\n'}
                • Invest in regional tournament development{'\n'}
                • Expand player recruitment programs{'\n'}
                • Optimize prize pool distribution
              </Text>
            </View>
          </View>
        </>
      )}
    </ScrollView>
  );
}

// Helper function for status colors
function getStatusColor(isActive) {
  return isActive ? '#10B981' : '#6B7280';
}

// Simple Placeholder Screens



const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollView: {
    flex: 1,
  },
  header: {
    padding: 20,
    paddingTop: 40,
    alignItems: 'center',
  },
  headerGradient: {
    padding: 20,
    borderRadius: 20,
    alignItems: 'center',
    width: '100%',
  },
  mainTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 10,
  },
  mainSubtitle: {
    fontSize: 18,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 15,
  },
  headerBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 15,
    paddingVertical: 5,
    borderRadius: 15,
  },
  badgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 10,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 18,
    color: 'white',
    marginBottom: 20,
    textAlign: 'center',
  },
  statusSection: {
    padding: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    margin: 20,
    borderRadius: 15,
  },
  statusCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 20,
    borderRadius: 15,
    marginBottom: 15,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  statusTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: 'white',
  },
  statusDetails: {
    marginTop: 10,
  },
  statusDetail: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
    marginBottom: 5,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 15,
    textAlign: 'center',
  },
  statusItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 10,
  },
  statusText: {
    color: 'white',
    fontSize: 16,
  },
  infoBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 15,
    borderRadius: 10,
    marginTop: 15,
  },
  infoTitle: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  infoText: {
    color: 'white',
    fontSize: 14,
    marginBottom: 5,
  },
  refreshButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    padding: 15,
    borderRadius: 25,
    marginTop: 15,
    alignItems: 'center',
  },
  refreshButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  refreshButtonDisabled: {
    opacity: 0.6,
  },
  quickStatsSection: {
    padding: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    margin: 20,
    borderRadius: 15,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statCard: {
    width: '48%',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 20,
    borderRadius: 15,
    marginBottom: 10,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 5,
  },
  statLabel: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
  },
  navigationSection: {
    padding: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    margin: 20,
    borderRadius: 15,
  },
  navigationGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  navigationCard: {
    width: '48%',
    marginBottom: 15,
    borderRadius: 15,
    overflow: 'hidden',
  },
  navigationCardPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.95 }],
  },
  navigationGradient: {
    padding: 20,
    alignItems: 'center',
    minHeight: 120,
  },
  navigationIcon: {
    fontSize: 32,
    marginBottom: 10,
  },
  navigationTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 5,
    textAlign: 'center',
  },
  navigationSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    marginBottom: 10,
  },
  navigationArrow: {
    position: 'absolute',
    top: 15,
    right: 15,
  },
  arrowText: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
  },
  button: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25,
    marginBottom: 15,
    alignItems: 'center',
  },
  buttonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  loadingText: {
    color: 'white',
    fontSize: 16,
    marginTop: 10,
  },
  matchesContainer: {
    padding: 20,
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
  gameName: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  status: {
    fontSize: 14,
    fontWeight: '600',
  },
  teamsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  teamName: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    flex: 1,
  },
  vs: {
    color: 'white',
    fontSize: 16,
    marginHorizontal: 20,
  },
  score: {
    color: 'white',
    fontSize: 16,
    textAlign: 'center',
  },
  tournamentsContainer: {
    padding: 20,
  },
  tournamentCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 20,
    borderRadius: 15,
    marginBottom: 15,
  },
  tournamentName: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  tournamentGame: {
    color: 'white',
    fontSize: 16,
    marginBottom: 10,
  },
  tournamentDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  prize: {
    color: 'white',
    fontSize: 14,
  },
  // New styles for PlayersScreen
  searchSection: {
    padding: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 15,
    marginBottom: 15,
  },
  searchContainer: {
    marginBottom: 15,
  },
  searchLabel: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 10,
  },
  searchInput: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 10,
    paddingHorizontal: 15,
    paddingVertical: 10,
    color: 'white',
    fontSize: 16,
  },
  filterContainer: {
    marginTop: 15,
  },
  filterLabel: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 10,
  },
  gameFilter: {
    flexDirection: 'row',
  },
  gameFilterButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    marginRight: 10,
  },
  gameFilterButtonActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  gameFilterButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  gameFilterButtonTextActive: {
    color: 'white',
  },
  playersContainer: {
    padding: 20,
  },
  resultsText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 15,
    textAlign: 'center',
  },
  playerCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 20,
    borderRadius: 15,
    marginBottom: 15,
  },
  playerHeader: {
    marginBottom: 10,
  },
  playerName: {
    color: 'white',
    fontSize: 22,
    fontWeight: 'bold',
  },
  playerRealName: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 16,
  },
  playerInfo: {
    marginBottom: 10,
  },
  playerTeam: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  playerGame: {
    color: 'white',
    fontSize: 14,
    marginBottom: 5,
  },
  playerRole: {
    color: 'white',
    fontSize: 14,
    marginBottom: 5,
  },
  playerCountry: {
    color: 'white',
    fontSize: 14,
  },
  playerStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 10,
  },
  statsText: {
    color: 'white',
    fontSize: 14,
  },
  // New styles for SettingsScreen
  settingItem: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 20,
    borderRadius: 15,
    marginBottom: 15,
  },
  settingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  settingTitle: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
  },
  toggle: {
    width: 50,
    height: 25,
    borderRadius: 12.5,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 5,
  },
  toggleActive: {
    backgroundColor: '#6366F1',
  },
  toggleThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'white',
  },
  toggleThumbActive: {
    left: 25,
  },
  selectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 10,
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  selectButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginRight: 5,
  },
  selectButtonArrow: {
    color: 'white',
    fontSize: 16,
  },
  settingDescription: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 14,
    marginTop: 5,
  },
  profileSection: {
    padding: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 15,
    marginBottom: 15,
  },
  profileCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 20,
    borderRadius: 15,
    marginTop: 15,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  profileAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#6366F1',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  profileAvatarText: {
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold',
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  profileEmail: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
    marginBottom: 5,
  },
  profileSubscription: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  profileLastLogin: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 14,
    textAlign: 'right',
  },
  settingsSection: {
    padding: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 15,
    marginBottom: 15,
  },
  aboutCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 20,
    borderRadius: 15,
    marginTop: 15,
  },
  aboutTitle: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  aboutVersion: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 14,
    marginBottom: 10,
  },
  aboutDescription: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
    marginBottom: 20,
  },
  aboutButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 10,
  },
  aboutButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  saveSection: {
    padding: 20,
    alignItems: 'center',
  },
  saveButton: {
    backgroundColor: '#6366F1',
    paddingHorizontal: 40,
    paddingVertical: 15,
    borderRadius: 25,
    width: '100%',
  },
  saveButtonDisabled: {
    backgroundColor: 'rgba(99, 102, 241, 0.5)',
  },
  saveButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
  },
  // New styles for AnalyticsScreen
  metricsSection: {
    padding: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 15,
    marginBottom: 15,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
  },
  metricCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    padding: 20,
    borderRadius: 15,
    margin: 10,
    alignItems: 'center',
    width: '45%',
  },
  metricCardActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderWidth: 2,
    borderColor: '#6366F1',
  },
  metricLabel: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 10,
  },
  metricValue: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  metricChange: {
    fontSize: 14,
    fontWeight: '600',
  },
  timeframeSection: {
    padding: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 15,
    marginBottom: 15,
  },
  timeframeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 10,
  },
  timeframeButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  timeframeButtonActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  timeframeButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  timeframeButtonTextActive: {
    color: 'white',
  },
  chartContainer: {
    padding: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 15,
    marginTop: 15,
  },
  chartTitle: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
  },
  chart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 200,
    justifyContent: 'space-around',
  },
  chartBar: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    width: 40,
  },
  chartBarFill: {
    width: '100%',
    borderRadius: 5,
    position: 'absolute',
    bottom: 0,
  },
  chartBarLabel: {
    color: 'white',
    fontSize: 12,
    marginTop: 5,
  },
  insightsSection: {
    padding: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 15,
    marginTop: 15,
  },
  insightCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 20,
    borderRadius: 15,
    marginBottom: 15,
  },
  insightTitle: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  insightText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
    lineHeight: 20,
  },
  // New styles for TournamentsScreen
  screenHeader: {
    padding: 20,
    paddingTop: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerGradient: {
    width: '100%',
    padding: 20,
    borderRadius: 15,
    alignItems: 'center',
  },
  screenTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 10,
  },
  screenSubtitle: {
    fontSize: 18,
    color: 'white',
    marginBottom: 20,
  },
  statusFilterSection: {
    paddingHorizontal: 20,
    marginBottom: 15,
  },
  statusFilterContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusFilterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    marginRight: 10,
  },
  statusFilterIcon: {
    fontSize: 20,
    marginRight: 10,
  },
  statusFilterLabel: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  statusFilterButtonActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  statusFilterLabelActive: {
    color: 'white',
  },
  tournamentsSection: {
    padding: 20,
  },
  tournamentsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  tournamentsTitle: {
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold',
  },
  tournamentsSubtitle: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 16,
  },
  tournamentGradient: {
    padding: 20,
    borderRadius: 15,
    marginBottom: 15,
  },
  tournamentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  tournamentLogo: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  tournamentLogoText: {
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold',
  },
  tournamentInfo: {
    flex: 1,
  },
  tournamentName: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  tournamentGame: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 16,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    alignSelf: 'flex-start',
  },
  statusBadgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  tournamentDetails: {
    marginTop: 10,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  detailItem: {
    alignItems: 'center',
  },
  detailIcon: {
    fontSize: 20,
    marginBottom: 5,
  },
  detailLabel: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
    marginBottom: 5,
  },
  detailValue: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  tournamentActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 15,
  },
  actionButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  actionButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  // LiveMatchesScreen styles
  filterSection: {
    paddingHorizontal: 20,
    marginBottom: 15,
  },
  filterContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 25,
    paddingVertical: 10,
    borderRadius: 25,
    marginRight: 10,
  },
  filterIcon: {
    fontSize: 24,
    marginRight: 10,
  },
  filterLabel: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  filterButtonActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  filterLabelActive: {
    color: 'white',
  },
  matchesSection: {
    padding: 20,
  },
  matchesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  matchesTitle: {
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold',
  },
  matchesSubtitle: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 16,
  },
  matchGradient: {
    padding: 20,
    borderRadius: 15,
  },
  gameInfo: {
    flex: 1,
  },
  matchTournamentName: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
  },
  teamsSection: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginBottom: 10,
  },
  teamContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  teamLogo: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#6366F1',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  teamInitial: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  teamName: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    flex: 1,
  },
  vsContainer: {
    alignItems: 'center',
    marginHorizontal: 10,
  },
  vsText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  matchTime: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
  },
  teamScore: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
  },
  matchFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  matchDetails: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mapText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
    marginRight: 10,
  },
  viewersText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
  },
  watchButton: {
    backgroundColor: '#6366F1',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  watchButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});
// Main App Component
export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen
          name="Home"
          component={HomeScreen}
          options={{ title: 'GridPulse Pro' }}
        />
        <Stack.Screen
          name="LiveMatches"
          component={LiveMatchesScreen}
          options={{ title: 'Live Matches' }}
        />
        <Stack.Screen
          name="Tournaments"
          component={TournamentsScreen}
          options={{ title: 'Tournaments' }}
        />
        <Stack.Screen
          name="Players"
          component={PlayersScreen}
          options={{ title: 'Players' }}
        />
        <Stack.Screen
          name="Analytics"
          component={AnalyticsScreen}
          options={{ title: 'Analytics' }}
        />
        <Stack.Screen
          name="Settings"
          component={SettingsScreen}
          options={{ title: 'Settings' }}
        />
        <Stack.Screen
          name="PlayerProfile"
          component={require('./src/screens/PlayerProfileScreen').default}
          options={{ title: 'Player Profile' }}
        />
        <Stack.Screen
          name="SeriesDetails"
          component={require('./src/screens/SeriesDetailsScreen').default}
          options={{ title: 'Series Details' }}
        />
        <Stack.Screen
          name="TournamentDetails"
          component={require('./src/screens/TournamentDetailsScreen').default}
          options={{ title: 'Tournament Details' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

