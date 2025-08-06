package state

import (
	"context"
	"fmt"
	"time"

	"github.com/gridpulse/api/internal/rate"
	"github.com/machinebox/graphql"
	"github.com/rs/zerolog"
)

// Client represents the GRID Series State API client
type Client struct {
	client      *graphql.Client
	apiKey      string
	rateLimiter *rate.RateLimiter
	logger      zerolog.Logger
}

// NewClient creates a new Series State API client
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
	if err := c.rateLimiter.WaitWithTimeout(rate.LimiterTypeSeriesState, 30*time.Second); err != nil {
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

// GetSeriesState retrieves the current state of a series
func (c *Client) GetSeriesState(ctx context.Context, seriesID string) (*SeriesState, error) {
	query := `
	query GetSeriesState($id: ID!) {
		seriesState(id: $id) {
			id
			status
			startTime
			endTime
			title {
				name
				nameShortened
			}
			teams {
				id
				name
				nameShortened
				logoUrl
				colorPrimary
				colorSecondary
				score
				side
			}
			games {
				id
				number
				map {
					name
					imageUrl
				}
				status
				startTime
				endTime
				winner {
					id
					name
				}
				score {
					teamA
					teamB
				}
				rounds {
					id
					number
					status
					startTime
					endTime
					winner {
						id
						name
					}
					events {
						id
						type
						timestamp
						data
					}
				}
			}
			players {
				id
				name
				team {
					id
					name
				}
				character {
					id
					name
					imageUrl
				}
				stats {
					kills
					deaths
					assists
					damage
					healing
					objectives
				}
			}
		}
	}`

	variables := map[string]interface{}{
		"id": seriesID,
	}

	var response struct {
		SeriesState SeriesState `json:"seriesState"`
	}

	if err := c.Post(ctx, query, variables, &response); err != nil {
		return nil, err
	}

	return &response.SeriesState, nil
}

// GetMultipleSeriesStates retrieves states for multiple series
func (c *Client) GetMultipleSeriesStates(ctx context.Context, seriesIDs []string) ([]*SeriesState, error) {
	if len(seriesIDs) == 0 {
		return []*SeriesState{}, nil
	}

	// Build query for multiple series
	query := `
	query GetMultipleSeriesStates($ids: [ID!]!) {
		multipleSeriesStates(ids: $ids) {
			id
			status
			startTime
			endTime
			title {
				name
				nameShortened
			}
			teams {
				id
				name
				nameShortened
				logoUrl
				colorPrimary
				colorSecondary
				score
				side
			}
			games {
				id
				number
				map {
					name
					imageUrl
				}
				status
				startTime
				endTime
				winner {
					id
					name
				}
				score {
					teamA
					teamB
				}
			}
		}
	}`

	variables := map[string]interface{}{
		"ids": seriesIDs,
	}

	var response struct {
		MultipleSeriesStates []SeriesState `json:"multipleSeriesStates"`
	}

	if err := c.Post(ctx, query, variables, &response); err != nil {
		return nil, err
	}

	states := make([]*SeriesState, len(response.MultipleSeriesStates))
	for i := range response.MultipleSeriesStates {
		states[i] = &response.MultipleSeriesStates[i]
	}

	return states, nil
}

// HealthCheck performs a health check on the Series State API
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
type SeriesState struct {
	ID        string    `json:"id"`
	Status    string    `json:"status"`
	StartTime string    `json:"startTime"`
	EndTime   string    `json:"endTime"`
	Title     Title     `json:"title"`
	Teams     []Team    `json:"teams"`
	Games     []Game    `json:"games"`
	Players   []Player  `json:"players"`
}

type Title struct {
	Name          string `json:"name"`
	NameShortened string `json:"nameShortened"`
}

type Team struct {
	ID            string `json:"id"`
	Name          string `json:"name"`
	NameShortened string `json:"nameShortened"`
	LogoURL       string `json:"logoUrl"`
	ColorPrimary  string `json:"colorPrimary"`
	ColorSecondary string `json:"colorSecondary"`
	Score         int    `json:"score"`
	Side          string `json:"side"`
}

type Game struct {
	ID        string    `json:"id"`
	Number    int       `json:"number"`
	Map       Map       `json:"map"`
	Status    string    `json:"status"`
	StartTime string    `json:"startTime"`
	EndTime   string    `json:"endTime"`
	Winner    *Team     `json:"winner"`
	Score     GameScore `json:"score"`
	Rounds    []Round   `json:"rounds"`
}

type Map struct {
	Name     string `json:"name"`
	ImageURL string `json:"imageUrl"`
}

type GameScore struct {
	TeamA int `json:"teamA"`
	TeamB int `json:"teamB"`
}

type Round struct {
	ID        string   `json:"id"`
	Number    int      `json:"number"`
	Status    string   `json:"status"`
	StartTime string   `json:"startTime"`
	EndTime   string   `json:"endTime"`
	Winner    *Team    `json:"winner"`
	Events    []Event  `json:"events"`
}

type Event struct {
	ID        string                 `json:"id"`
	Type      string                 `json:"type"`
	Timestamp string                 `json:"timestamp"`
	Data      map[string]interface{} `json:"data"`
}

type Player struct {
	ID        string      `json:"id"`
	Name      string      `json:"name"`
	Team      Team        `json:"team"`
	Character Character   `json:"character"`
	Stats     PlayerStats `json:"stats"`
}

type Character struct {
	ID       string `json:"id"`
	Name     string `json:"name"`
	ImageURL string `json:"imageUrl"`
}

type PlayerStats struct {
	Kills      int `json:"kills"`
	Deaths     int `json:"deaths"`
	Assists    int `json:"assists"`
	Damage     int `json:"damage"`
	Healing    int `json:"healing"`
	Objectives int `json:"objectives"`
}
