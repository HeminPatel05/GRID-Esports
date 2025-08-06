package central

import (
	"context"
	"fmt"
	"time"

	"github.com/gridpulse/api/internal/rate"
	"github.com/machinebox/graphql"
	"github.com/rs/zerolog"
)

// Client represents the GRID Central Data API client
type Client struct {
	client      *graphql.Client
	apiKey      string
	rateLimiter *rate.RateLimiter
	logger      zerolog.Logger
}

// NewClient creates a new Central Data API client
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
	if err := c.rateLimiter.WaitWithTimeout(rate.LimiterTypeCentralData, 30*time.Second); err != nil {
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

// GetLiveMatches retrieves live matches from the Central Data API
func (c *Client) GetLiveMatches(ctx context.Context) (*LiveMatchesResponse, error) {
	query := `
	query GetLiveMatches {
		allSeries(
			filter: {
				startTimeScheduled: {
					gte: "2025-01-27T00:00:00Z"
					lte: "2025-01-28T00:00:00Z"
				}
				type: ESPORTS
				productServiceLevels: {
					productName: "live-data-feed"
					serviceLevel: FULL
				}
			}
			orderBy: StartTimeScheduled
			first: 20
		) {
			edges {
				node {
					id
					startTimeScheduled
					format { name nameShortened }
					title { name nameShortened logoUrl }
					tournament { 
						name 
						nameShortened
						logoUrl 
						prizePool { amount }
						venueType
					}
					teams {
						baseInfo {
							id
							name
							nameShortened
							logoUrl
							colorPrimary
							colorSecondary
							rating
							organization { name }
						}
						scoreAdvantage
					}
					streams { url }
					productServiceLevels {
						productName
						serviceLevel
					}
				}
			}
			pageInfo {
				hasNextPage
				endCursor
			}
		}
	}`

	var response struct {
		AllSeries struct {
			Edges []struct {
				Node Series `json:"node"`
			} `json:"edges"`
			PageInfo PageInfo `json:"pageInfo"`
		} `json:"allSeries"`
	}

	if err := c.Post(ctx, query, nil, &response); err != nil {
		return nil, err
	}

	series := make([]Series, 0, len(response.AllSeries.Edges))
	for _, edge := range response.AllSeries.Edges {
		series = append(series, edge.Node)
	}

	return &LiveMatchesResponse{
		Series:  series,
		HasMore: response.AllSeries.PageInfo.HasNextPage,
		Cursor:  response.AllSeries.PageInfo.EndCursor,
	}, nil
}

// GetTournament retrieves tournament information
func (c *Client) GetTournament(ctx context.Context, tournamentID string) (*Tournament, error) {
	query := `
	query GetTournament($id: ID!) {
		tournament(id: $id) {
			id
			name
			nameShortened
			logoUrl
			prizePool { amount }
			venueType
			startDate
			endDate
			status
		}
	}`

	variables := map[string]interface{}{
		"id": tournamentID,
	}

	var response struct {
		Tournament Tournament `json:"tournament"`
	}

	if err := c.Post(ctx, query, variables, &response); err != nil {
		return nil, err
	}

	return &response.Tournament, nil
}

// GetSeries retrieves series information
func (c *Client) GetSeries(ctx context.Context, seriesID string) (*Series, error) {
	query := `
	query GetSeries($id: ID!) {
		series(id: $id) {
			id
			startTimeScheduled
			startTimeActual
			endTime
			format { name nameShortened }
			title { name nameShortened logoUrl }
			tournament { 
				id
				name 
				nameShortened
				logoUrl 
				prizePool { amount }
				venueType
			}
			teams {
				baseInfo {
					id
					name
					nameShortened
					logoUrl
					colorPrimary
					colorSecondary
					rating
					organization { name }
				}
				scoreAdvantage
			}
			streams { url }
			productServiceLevels {
				productName
				serviceLevel
			}
		}
	}`

	variables := map[string]interface{}{
		"id": seriesID,
	}

	var response struct {
		Series Series `json:"series"`
	}

	if err := c.Post(ctx, query, variables, &response); err != nil {
		return nil, err
	}

	return &response.Series, nil
}

// GetTeam retrieves team information
func (c *Client) GetTeam(ctx context.Context, teamID string) (*Team, error) {
	query := `
	query GetTeam($id: ID!) {
		team(id: $id) {
			id
			name
			nameShortened
			logoUrl
			colorPrimary
			colorSecondary
			rating
			organization { name }
		}
	}`

	variables := map[string]interface{}{
		"id": teamID,
	}

	var response struct {
		Team Team `json:"team"`
	}

	if err := c.Post(ctx, query, variables, &response); err != nil {
		return nil, err
	}

	return &response.Team, nil
}

// GetPlayer retrieves player information
func (c *Client) GetPlayer(ctx context.Context, playerID string) (*Player, error) {
	query := `
	query GetPlayer($id: ID!) {
		player(id: $id) {
			id
			name
			nameShortened
			logoUrl
			team {
				id
				name
				nameShortened
				logoUrl
			}
		}
	}`

	variables := map[string]interface{}{
		"id": playerID,
	}

	var response struct {
		Player Player `json:"player"`
	}

	if err := c.Post(ctx, query, variables, &response); err != nil {
		return nil, err
	}

	return &response.Player, nil
}

// HealthCheck performs a health check on the Central Data API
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
type Series struct {
	ID                 string                `json:"id"`
	StartTimeScheduled string                `json:"startTimeScheduled"`
	StartTimeActual    string                `json:"startTimeActual"`
	EndTime            string                `json:"endTime"`
	Format             Format                `json:"format"`
	Title              Title                 `json:"title"`
	Tournament         Tournament            `json:"tournament"`
	Teams              []TeamInSeries        `json:"teams"`
	Streams            []Stream              `json:"streams"`
	ProductServiceLevels []ProductServiceLevel `json:"productServiceLevels"`
}

type Format struct {
	Name            string `json:"name"`
	NameShortened   string `json:"nameShortened"`
}

type Title struct {
	Name      string `json:"name"`
	NameShortened string `json:"nameShortened"`
	LogoURL   string `json:"logoUrl"`
}

type Tournament struct {
	ID            string    `json:"id"`
	Name          string    `json:"name"`
	NameShortened string    `json:"nameShortened"`
	LogoURL       string    `json:"logoUrl"`
	PrizePool     PrizePool `json:"prizePool"`
	VenueType     string    `json:"venueType"`
	StartDate     string    `json:"startDate"`
	EndDate       string    `json:"endDate"`
	Status        string    `json:"status"`
}

type PrizePool struct {
	Amount int `json:"amount"`
}

type TeamInSeries struct {
	BaseInfo      Team   `json:"baseInfo"`
	ScoreAdvantage int   `json:"scoreAdvantage"`
}

type Team struct {
	ID             string       `json:"id"`
	Name           string       `json:"name"`
	NameShortened  string       `json:"nameShortened"`
	LogoURL        string       `json:"logoUrl"`
	ColorPrimary   string       `json:"colorPrimary"`
	ColorSecondary string       `json:"colorSecondary"`
	Rating         float64      `json:"rating"`
	Organization   Organization `json:"organization"`
}

type Organization struct {
	Name string `json:"name"`
}

type Stream struct {
	URL string `json:"url"`
}

type ProductServiceLevel struct {
	ProductName  string `json:"productName"`
	ServiceLevel string `json:"serviceLevel"`
}

type Player struct {
	ID            string `json:"id"`
	Name          string `json:"name"`
	NameShortened string `json:"nameShortened"`
	LogoURL       string `json:"logoUrl"`
	Team          Team   `json:"team"`
}

type PageInfo struct {
	HasNextPage bool   `json:"hasNextPage"`
	EndCursor  string `json:"endCursor"`
}

type LiveMatchesResponse struct {
	Series  []Series `json:"series"`
	HasMore bool     `json:"hasMore"`
	Cursor  string   `json:"cursor"`
}
