package core

import (
	"math"
	"sort"
	"time"

	"github.com/gridpulse/api/internal/grid"
)

// AnalyticsEngine provides analytical capabilities for esports data
type AnalyticsEngine struct{}

// NewAnalyticsEngine creates a new analytics engine
func NewAnalyticsEngine() *AnalyticsEngine {
	return &AnalyticsEngine{}
}

// GenerateInsights generates insights based on series state and historical data
func (ae *AnalyticsEngine) GenerateInsights(seriesState *grid.SeriesState, headToHead *grid.HeadToHeadStats) []Insight {
	var insights []Insight

	// Generate insights based on series state
	if seriesState != nil {
		insights = append(insights, ae.generateSeriesStateInsights(seriesState)...)
	}

	// Generate insights based on head-to-head data
	if headToHead != nil {
		insights = append(insights, ae.generateHeadToHeadInsights(headToHead)...)
	}

	// Sort insights by confidence
	sort.Slice(insights, func(i, j int) bool {
		return insights[i].Confidence > insights[j].Confidence
	})

	return insights
}

// generateSeriesStateInsights generates insights from current series state
func (ae *AnalyticsEngine) generateSeriesStateInsights(state *grid.SeriesState) []Insight {
	var insights []Insight

	// Analyze team performance
	if len(state.Teams) >= 2 {
		teamA := state.Teams[0]
		teamB := state.Teams[1]

		// Score analysis
		if teamA.Score > teamB.Score {
			insights = append(insights, Insight{
				Type:       "performance",
				Text:       teamA.Name + " is currently leading the series",
				Confidence: 0.9,
				Data: map[string]interface{}{
					"leadingTeam": teamA.Name,
					"score":       teamA.Score,
					"trailingTeam": teamB.Name,
					"trailingScore": teamB.Score,
				},
			})
		}

		// Game analysis
		if len(state.Games) > 0 {
			latestGame := state.Games[len(state.Games)-1]
			
			if latestGame.Status == "in_progress" {
				insights = append(insights, Insight{
					Type:       "game_state",
					Text:       "Currently playing " + latestGame.Map.Name,
					Confidence: 0.95,
					Data: map[string]interface{}{
						"map":     latestGame.Map.Name,
						"gameNumber": latestGame.Number,
					},
				})
			}
		}

		// Player performance analysis
		if len(state.Players) > 0 {
			// Find top performer
			var topPlayer *grid.Player
			var maxKills int
			
			for _, player := range state.Players {
				if player.Stats.Kills > maxKills {
					maxKills = player.Stats.Kills
					topPlayer = &player
				}
			}

			if topPlayer != nil {
				insights = append(insights, Insight{
					Type:       "player_performance",
					Text:       topPlayer.Name + " is leading with " + string(rune(maxKills)) + " kills",
					Confidence: 0.8,
					Data: map[string]interface{}{
						"playerName": topPlayer.Name,
						"kills":      maxKills,
						"team":       topPlayer.Team.Name,
					},
				})
			}
		}
	}

	return insights
}

// generateHeadToHeadInsights generates insights from head-to-head statistics
func (ae *AnalyticsEngine) generateHeadToHeadInsights(h2h *grid.HeadToHeadStats) []Insight {
	var insights []Insight

	// Overall record analysis
	if h2h.TotalMatches > 0 {
		teamAWinRate := float64(h2h.TeamAWins) / float64(h2h.TotalMatches) * 100
		teamBWinRate := float64(h2h.TeamBWins) / float64(h2h.TotalMatches) * 100

		if teamAWinRate > teamBWinRate {
			insights = append(insights, Insight{
				Type:       "historical",
				Text:       "Team A has a historical advantage in this matchup",
				Confidence: 0.85,
				Data: map[string]interface{}{
					"teamAWinRate": teamAWinRate,
					"teamBWinRate": teamBWinRate,
					"totalMatches": h2h.TotalMatches,
				},
			})
		} else if teamBWinRate > teamAWinRate {
			insights = append(insights, Insight{
				Type:       "historical",
				Text:       "Team B has a historical advantage in this matchup",
				Confidence: 0.85,
				Data: map[string]interface{}{
					"teamAWinRate": teamAWinRate,
					"teamBWinRate": teamBWinRate,
					"totalMatches": h2h.TotalMatches,
				},
			})
		}

		// Recent form analysis
		if len(h2h.RecentMatches) > 0 {
			recentTeamAWins := 0
			recentTeamBWins := 0
			recentMatches := 0

			// Look at last 5 matches
			for i := 0; i < len(h2h.RecentMatches) && i < 5; i++ {
				match := h2h.RecentMatches[i]
				if match.Winner.ID == h2h.PerformanceBreakdown[0].Map { // Assuming first team is Team A
					recentTeamAWins++
				} else {
					recentTeamBWins++
				}
				recentMatches++
			}

			if recentMatches > 0 {
				recentTeamAWinRate := float64(recentTeamAWins) / float64(recentMatches) * 100
				recentTeamBWinRate := float64(recentTeamBWins) / float64(recentMatches) * 100

				if recentTeamAWinRate > 60 {
					insights = append(insights, Insight{
						Type:       "recent_form",
						Text:       "Team A has been dominant in recent matchups",
						Confidence: 0.75,
						Data: map[string]interface{}{
							"recentTeamAWinRate": recentTeamAWinRate,
							"recentTeamBWinRate": recentTeamBWinRate,
							"recentMatches":      recentMatches,
						},
					})
				} else if recentTeamBWinRate > 60 {
					insights = append(insights, Insight{
						Type:       "recent_form",
						Text:       "Team B has been dominant in recent matchups",
						Confidence: 0.75,
						Data: map[string]interface{}{
							"recentTeamAWinRate": recentTeamAWinRate,
							"recentTeamBWinRate": recentTeamBWinRate,
							"recentMatches":      recentMatches,
						},
					})
				}
			}
		}
	}

	return insights
}

// CalculateTrends calculates trends from historical data
func (ae *AnalyticsEngine) CalculateTrends(historicalData interface{}) map[string]interface{} {
	// This is a placeholder for trend calculation logic
	// In a real implementation, this would analyze time series data
	// and calculate various trend metrics
	
	trends := make(map[string]interface{})
	
	// Example trend calculations
	trends["performance_trend"] = "stable"
	trends["improvement_rate"] = 0.05
	trends["volatility"] = 0.12
	
	return trends
}

// CalculatePerformanceMetrics calculates various performance metrics
func (ae *AnalyticsEngine) CalculatePerformanceMetrics(stats interface{}) map[string]interface{} {
	// This is a placeholder for performance metric calculations
	// In a real implementation, this would calculate K/D ratios,
	// efficiency metrics, etc.
	
	metrics := make(map[string]interface{})
	
	// Example metrics
	metrics["overall_rating"] = 1.25
	metrics["consistency_score"] = 0.78
	metrics["clutch_factor"] = 0.65
	
	return metrics
}

// GeneratePredictions generates predictions based on historical data and current state
func (ae *AnalyticsEngine) GeneratePredictions(seriesState *grid.SeriesState, historicalData interface{}) []Prediction {
	var predictions []Prediction

	// This is a placeholder for prediction logic
	// In a real implementation, this would use machine learning models
	// or statistical analysis to generate predictions
	
	if seriesState != nil && len(seriesState.Teams) >= 2 {
		// Example prediction based on current score
		teamA := seriesState.Teams[0]
		teamB := seriesState.Teams[1]
		
		if teamA.Score > teamB.Score {
			predictions = append(predictions, Prediction{
				Type:        "series_outcome",
				Description: teamA.Name + " is likely to win the series",
				Confidence:  0.75,
				Probability: 0.75,
				Factors:     []string{"current_lead", "momentum"},
			})
		}
	}

	return predictions
}

// Prediction represents a prediction about future events
type Prediction struct {
	Type        string   `json:"type"`
	Description string   `json:"description"`
	Confidence  float64  `json:"confidence"`
	Probability float64  `json:"probability"`
	Factors     []string `json:"factors"`
}

// CalculateWinProbability calculates the probability of a team winning
func (ae *AnalyticsEngine) CalculateWinProbability(teamStats, opponentStats interface{}) float64 {
	// This is a placeholder for win probability calculation
	// In a real implementation, this would use various factors like:
	// - Historical performance
	// - Current form
	// - Head-to-head record
	// - Map/character preferences
	
	// For now, return a random probability
	return 0.5
}

// AnalyzeMapPerformance analyzes performance on specific maps
func (ae *AnalyticsEngine) AnalyzeMapPerformance(mapStats *grid.MapStats) map[string]interface{} {
	analysis := make(map[string]interface{})
	
	if mapStats == nil {
		return analysis
	}
	
	// Calculate map-specific insights
	analysis["total_matches"] = mapStats.TotalMatches
	analysis["average_duration"] = mapStats.AverageDuration
	analysis["balance_score"] = ae.calculateMapBalance(mapStats)
	
	// Analyze popular characters
	if len(mapStats.PopularCharacters) > 0 {
		analysis["top_character"] = mapStats.PopularCharacters[0].Character.Name
		analysis["top_character_pick_rate"] = mapStats.PopularCharacters[0].PickRate
	}
	
	return analysis
}

// calculateMapBalance calculates how balanced a map is
func (ae *AnalyticsEngine) calculateMapBalance(mapStats *grid.MapStats) float64 {
	if mapStats == nil || mapStats.WinRates.TeamA == 0 || mapStats.WinRates.TeamB == 0 {
		return 0.5
	}
	
	// Calculate balance as how close the win rates are to 50%
	teamABalance := 1.0 - math.Abs(mapStats.WinRates.TeamA-50.0)/50.0
	teamBBalance := 1.0 - math.Abs(mapStats.WinRates.TeamB-50.0)/50.0
	
	return (teamABalance + teamBBalance) / 2.0
}

// GenerateMatchSummary generates a summary of a match
func (ae *AnalyticsEngine) GenerateMatchSummary(seriesState *grid.SeriesState) string {
	if seriesState == nil {
		return "No match data available"
	}
	
	summary := "Match Summary: "
	
	if len(seriesState.Teams) >= 2 {
		teamA := seriesState.Teams[0]
		teamB := seriesState.Teams[1]
		
		summary += teamA.Name + " vs " + teamB.Name + " - "
		summary += "Score: " + string(rune(teamA.Score)) + "-" + string(rune(teamB.Score))
		
		if seriesState.Status == "completed" {
			if teamA.Score > teamB.Score {
				summary += " - " + teamA.Name + " wins!"
			} else if teamB.Score > teamA.Score {
				summary += " - " + teamB.Name + " wins!"
			} else {
				summary += " - Draw"
			}
		} else {
			summary += " - " + seriesState.Status
		}
	}
	
	return summary
}
