package stats

import (
	"context"
	"fmt"
	"time"

	"github.com/gridpulse/api/internal/rate"
	"github.com/machinebox/graphql"
	"github.com/rs/zerolog"
)

// Client represents the GRID Stats Feed API client
type Client struct {
	client      *graphql.Client
	apiKey      string
	rateLimiter *rate.RateLimiter
	logger      zerolog.Logger
}

// NewClient creates a new Stats Feed API client
func NewClient(endpoint, apiKey string, rateLimiter *rate.RateLimiter, logger zerolog.Logger) (*Client, error) {
	client := graphql.NewClient(endpoint)

	return &Client{
		client:      client,
		apiKey:      apiKey,
		rateLimiter: rateLimiter,
		logger:      logger,
	}, nil
}

// Post executes a GraphQL query
func (c *Client) Post(ctx context.Context, query string, variables map[string]interface{}, out interface{}) error {
	// Wait for rate limit
	if err := c.rateLimiter.WaitWithTimeout(rate.LimiterTypeStatsFeed, 30*time.Second); err != nil {
		return fmt.Errorf("rate limit exceeded: %w", err)
	}

	req := graphql.NewRequest(query)
	
	// Set variables
	for key, value := range variables {
		req.Var(key, value)
	}

	// Set headers
	req.Header.Set("x-api-key", c.apiKey)
	req.Header.Set("Content-Type", "application/json")

	// Execute request
	if err := c.client.Run(ctx, req, out); err != nil {
		c.logger.Error().Err(err).Str("query", query).Msg("GraphQL query failed")
		return fmt.Errorf("graphql query failed: %w", err)
	}

	return nil
}

// GetTeamTournamentStats retrieves team statistics for a specific tournament
func (c *Client) GetTeamTournamentStats(ctx context.Context, teamID, tournamentID string) (*TeamTournamentStats, error) {
	query := `
	query GetTeamTournamentStats($teamId: ID!, $filter: TeamStatisticsFilter!) {
		teamStatistics(teamId: $teamId, filter: $filter) {
			aggregationSeriesIds
			series {
				count
				kills { sum avg max min ratePerMinute { avg } }
				deaths { sum avg max min ratePerMinute { avg } }
				killAssistsGiven { sum avg max min }
				won { 
					value 
					count 
					percentage 
					streak { min max current }
				}
				objectives {
					type
					completionCount { sum avg max min }
					completedFirst { value count percentage }
				}
				duration { sum avg max min }
			}
			game {
				count
				won { value count percentage streak { min max current } }
				netWorth { sum avg max min }
				money { sum avg max min }
				damageDealt { sum avg max min ratePerMinute { avg } }
				players {
					character {
						character { id name }
						count
						percentage
					}
				}
			}
			segment {
				type
				count
				won { value count percentage streak { min max current } }
				kills { sum avg max min }
				firstKill { value count percentage }
			}
		}
	}`

	variables := map[string]interface{}{
		"teamId": teamID,
		"filter": map[string]interface{}{
			"tournament": map[string]interface{}{
				"id": map[string]interface{}{
					"in": []string{tournamentID},
				},
				"includeChildren": true,
			},
		},
	}

	var response struct {
		TeamStatistics TeamTournamentStats `json:"teamStatistics"`
	}

	if err := c.Post(ctx, query, variables, &response); err != nil {
		return nil, err
	}

	return &response.TeamStatistics, nil
}

// GetHeadToHeadStats retrieves head-to-head statistics between two teams
func (c *Client) GetHeadToHeadStats(ctx context.Context, teamAID, teamBID string) (*HeadToHeadStats, error) {
	query := `
	query GetHeadToHeadStats($teamAId: ID!, $teamBId: ID!) {
		headToHeadStatistics(teamAId: $teamAId, teamBId: $teamBId) {
			totalMatches
			teamAWins
			teamBWins
			draws
			winPercentage {
				teamA
				teamB
			}
			recentMatches {
				id
				date
				winner {
					id
					name
				}
				score
				tournament {
					id
					name
				}
			}
			performanceBreakdown {
				map
				teamAWins
				teamBWins
				winPercentage {
					teamA
					teamB
				}
			}
		}
	}`

	variables := map[string]interface{}{
		"teamAId": teamAID,
		"teamBId": teamBID,
	}

	var response struct {
		HeadToHeadStatistics HeadToHeadStats `json:"headToHeadStatistics"`
	}

	if err := c.Post(ctx, query, variables, &response); err != nil {
		return nil, err
	}

	return &response.HeadToHeadStatistics, nil
}

// GetPlayerStats retrieves player statistics
func (c *Client) GetPlayerStats(ctx context.Context, playerID string, filter PlayerStatsFilter) (*PlayerStats, error) {
	query := `
	query GetPlayerStats($playerId: ID!, $filter: PlayerStatisticsFilter!) {
		playerStatistics(playerId: $playerId, filter: $filter) {
			aggregationSeriesIds
			series {
				count
				kills { sum avg max min ratePerMinute { avg } }
				deaths { sum avg max min ratePerMinute { avg } }
				assists { sum avg max min ratePerMinute { avg } }
				won { 
					value 
					count 
					percentage 
					streak { min max current }
				}
				damage { sum avg max min ratePerMinute { avg } }
				healing { sum avg max min ratePerMinute { avg } }
				objectives { sum avg max min }
			}
			game {
				count
				won { value count percentage streak { min max current } }
				netWorth { sum avg max min }
				money { sum avg max min }
				damageDealt { sum avg max min ratePerMinute { avg } }
				damageTaken { sum avg max min ratePerMinute { avg } }
				healing { sum avg max min ratePerMinute { avg } }
			}
			character {
				id
				name
				count
				percentage
				performance {
					kills { sum avg max min }
					deaths { sum avg max min }
					assists { sum avg max min }
					won { value count percentage }
				}
			}
		}
	}`

	variables := map[string]interface{}{
		"playerId": playerID,
		"filter":   filter,
	}

	var response struct {
		PlayerStatistics PlayerStats `json:"playerStatistics"`
	}

	if err := c.Post(ctx, query, variables, &response); err != nil {
		return nil, err
	}

	return &response.PlayerStatistics, nil
}

// GetMapStats retrieves map-specific statistics
func (c *Client) GetMapStats(ctx context.Context, mapName string, filter MapStatsFilter) (*MapStats, error) {
	query := `
	query GetMapStats($mapName: String!, $filter: MapStatisticsFilter!) {
		mapStatistics(mapName: $mapName, filter: $filter) {
			mapName
			totalMatches
			averageDuration
			winRates {
				teamA
				teamB
				draw
			}
			performanceMetrics {
				averageKills
				averageDeaths
				averageAssists
				averageDamage
				averageObjectives
			}
			popularCharacters {
				character {
					id
					name
				}
				pickRate
				winRate
				averagePerformance
			}
		}
	}`

	variables := map[string]interface{}{
		"mapName": mapName,
		"filter":  filter,
	}

	var response struct {
		MapStatistics MapStats `json:"mapStatistics"`
	}

	if err := c.Post(ctx, query, variables, &response); err != nil {
		return nil, err
	}

	return &response.MapStatistics, nil
}

// HealthCheck performs a health check on the Stats Feed API
func (c *Client) HealthCheck(ctx context.Context) error {
	query := `
	query HealthCheck {
		__schema {
			types {
				name
			}
		}
	}`

	var response struct {
		Schema struct {
			Types []struct {
				Name string `json:"name"`
			} `json:"types"`
		} `json:"__schema"`
	}

	return c.Post(ctx, query, nil, &response)
}

// Data models
type TeamTournamentStats struct {
	AggregationSeriesIDs []string `json:"aggregationSeriesIds"`
	Series               SeriesStats `json:"series"`
	Game                 GameStats   `json:"game"`
	Segment              []SegmentStats `json:"segment"`
}

type SeriesStats struct {
	Count            int           `json:"count"`
	Kills            StatMetrics   `json:"kills"`
	Deaths           StatMetrics   `json:"deaths"`
	KillAssistsGiven StatMetrics   `json:"killAssistsGiven"`
	Won              WinStats      `json:"won"`
	Objectives       []ObjectiveStats `json:"objectives"`
	Duration         StatMetrics   `json:"duration"`
}

type GameStats struct {
	Count       int           `json:"count"`
	Won         WinStats      `json:"won"`
	NetWorth    StatMetrics   `json:"netWorth"`
	Money       StatMetrics   `json:"money"`
	DamageDealt StatMetrics   `json:"damageDealt"`
	Players     []PlayerCharacterStats `json:"players"`
}

type SegmentStats struct {
	Type      string    `json:"type"`
	Count     int       `json:"count"`
	Won       WinStats  `json:"won"`
	Kills     StatMetrics `json:"kills"`
	FirstKill WinStats  `json:"firstKill"`
}

type StatMetrics struct {
	Sum            float64 `json:"sum"`
	Avg            float64 `json:"avg"`
	Max            float64 `json:"max"`
	Min            float64 `json:"min"`
	RatePerMinute  *RatePerMinute `json:"ratePerMinute"`
}

type RatePerMinute struct {
	Avg float64 `json:"avg"`
}

type WinStats struct {
	Value   bool      `json:"value"`
	Count   int       `json:"count"`
	Percentage float64 `json:"percentage"`
	Streak  *Streak   `json:"streak"`
}

type Streak struct {
	Min     int `json:"min"`
	Max     int `json:"max"`
	Current int `json:"current"`
}

type ObjectiveStats struct {
	Type             string      `json:"type"`
	CompletionCount  StatMetrics `json:"completionCount"`
	CompletedFirst   WinStats    `json:"completedFirst"`
}

type PlayerCharacterStats struct {
	Character CharacterStats `json:"character"`
	Count     int           `json:"count"`
	Percentage float64      `json:"percentage"`
}

type CharacterStats struct {
	Character Character `json:"character"`
	Count     int       `json:"count"`
	Percentage float64  `json:"percentage"`
}

type Character struct {
	ID   string `json:"id"`
	Name string `json:"name"`
}

type HeadToHeadStats struct {
	TotalMatches        int                `json:"totalMatches"`
	TeamAWins           int                `json:"teamAWins"`
	TeamBWins           int                `json:"teamBWins"`
	Draws               int                `json:"draws"`
	WinPercentage       WinPercentage     `json:"winPercentage"`
	RecentMatches       []RecentMatch     `json:"recentMatches"`
	PerformanceBreakdown []MapPerformance `json:"performanceBreakdown"`
}

type WinPercentage struct {
	TeamA float64 `json:"teamA"`
	TeamB float64 `json:"teamB"`
}

type RecentMatch struct {
	ID         string     `json:"id"`
	Date       string     `json:"date"`
	Winner     Team       `json:"winner"`
	Score      string     `json:"score"`
	Tournament Tournament `json:"tournament"`
}

type Team struct {
	ID   string `json:"id"`
	Name string `json:"name"`
}

type Tournament struct {
	ID   string `json:"id"`
	Name string `json:"name"`
}

type MapPerformance struct {
	Map           string         `json:"map"`
	TeamAWins     int            `json:"teamAWins"`
	TeamBWins     int            `json:"teamBWins"`
	WinPercentage WinPercentage  `json:"winPercentage"`
}

type PlayerStats struct {
	AggregationSeriesIDs []string        `json:"aggregationSeriesIds"`
	Series               SeriesStats     `json:"series"`
	Game                 GameStats       `json:"game"`
	Character            []CharacterStats `json:"character"`
}

type MapStats struct {
	MapName           string              `json:"mapName"`
	TotalMatches      int                 `json:"totalMatches"`
	AverageDuration   float64             `json:"averageDuration"`
	WinRates          WinRates            `json:"winRates"`
	PerformanceMetrics PerformanceMetrics `json:"performanceMetrics"`
	PopularCharacters  []PopularCharacter `json:"popularCharacters"`
}

type WinRates struct {
	TeamA float64 `json:"teamA"`
	TeamB float64 `json:"teamB"`
	Draw  float64 `json:"draw"`
}

type PerformanceMetrics struct {
	AverageKills      float64 `json:"averageKills"`
	AverageDeaths     float64 `json:"averageDeaths"`
	AverageAssists    float64 `json:"averageAssists"`
	AverageDamage     float64 `json:"averageDamage"`
	AverageObjectives float64 `json:"averageObjectives"`
}

type PopularCharacter struct {
	Character           Character `json:"character"`
	PickRate           float64   `json:"pickRate"`
	WinRate            float64   `json:"winRate"`
	AveragePerformance float64   `json:"averagePerformance"`
}

// Filter types
type PlayerStatsFilter struct {
	TimeRange *TimeRange `json:"timeRange,omitempty"`
	Tournament *TournamentFilter `json:"tournament,omitempty"`
	Team      *TeamFilter        `json:"team,omitempty"`
}

type MapStatsFilter struct {
	TimeRange *TimeRange `json:"timeRange,omitempty"`
	Tournament *TournamentFilter `json:"tournament,omitempty"`
}

type TimeRange struct {
	Start string `json:"start"`
	End   string `json:"end"`
}

type TournamentFilter struct {
	ID string `json:"id"`
}

type TeamFilter struct {
	ID string `json:"id"`
}
