package files

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"

	"github.com/gridpulse/api/internal/rate"
	"github.com/rs/zerolog"
)

// Client represents the GRID File Download API client
type Client struct {
	httpClient  *http.Client
	baseURL     string
	apiKey      string
	rateLimiter *rate.RateLimiter
	logger      zerolog.Logger
}

// NewClient creates a new File Download API client
func NewClient(baseURL, apiKey string, rateLimiter *rate.RateLimiter, logger zerolog.Logger) (*Client, error) {
	httpClient := &http.Client{
		Timeout: 30 * time.Second,
	}

	return &Client{
		httpClient:  httpClient,
		baseURL:     baseURL,
		apiKey:      apiKey,
		rateLimiter: rateLimiter,
		logger:      logger,
	}, nil
}

// GetFileList retrieves the list of available files for a series
func (c *Client) GetFileList(ctx context.Context, seriesID string) (*FileListResponse, error) {
	// Wait for rate limit
	if err := c.rateLimiter.WaitWithTimeout(rate.LimiterTypeFileDownload, 30*time.Second); err != nil {
		return nil, fmt.Errorf("rate limit exceeded: %w", err)
	}

	url := fmt.Sprintf("%s/list/%s", c.baseURL, seriesID)

	req, err := http.NewRequestWithContext(ctx, "GET", url, nil)
	if err != nil {
		return nil, fmt.Errorf("failed to create request: %w", err)
	}

	req.Header.Set("x-api-key", c.apiKey)

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return nil, fmt.Errorf("failed to execute request: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		body, _ := io.ReadAll(resp.Body)
		return nil, fmt.Errorf("API returned status %d: %s", resp.StatusCode, string(body))
	}

	var fileList FileListResponse
	if err := json.NewDecoder(resp.Body).Decode(&fileList); err != nil {
		return nil, fmt.Errorf("failed to decode response: %w", err)
	}

	return &fileList, nil
}

// DownloadFile downloads a specific file from the File Download API
func (c *Client) DownloadFile(ctx context.Context, fileURL string) ([]byte, error) {
	// Wait for rate limit
	if err := c.rateLimiter.WaitWithTimeout(rate.LimiterTypeFileDownload, 30*time.Second); err != nil {
		return nil, fmt.Errorf("rate limit exceeded: %w", err)
	}

	req, err := http.NewRequestWithContext(ctx, "GET", fileURL, nil)
	if err != nil {
		return nil, fmt.Errorf("failed to create request: %w", err)
	}

	req.Header.Set("x-api-key", c.apiKey)

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return nil, fmt.Errorf("failed to execute request: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		body, _ := io.ReadAll(resp.Body)
		return nil, fmt.Errorf("download failed with status %d: %s", resp.StatusCode, string(body))
	}

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, fmt.Errorf("failed to read response body: %w", err)
	}

	return body, nil
}

// DownloadAndParseGridState downloads and parses a GRID state file
func (c *Client) DownloadAndParseGridState(ctx context.Context, fileURL string) (*GridStateFile, error) {
	data, err := c.DownloadFile(ctx, fileURL)
	if err != nil {
		return nil, fmt.Errorf("failed to download file: %w", err)
	}

	var gridState GridStateFile
	if err := json.Unmarshal(data, &gridState); err != nil {
		return nil, fmt.Errorf("failed to parse GRID state file: %w", err)
	}

	return &gridState, nil
}

// DownloadAndParseGridEvents downloads and parses a GRID events file
func (c *Client) DownloadAndParseGridEvents(ctx context.Context, fileURL string) ([]GridEvent, error) {
	data, err := c.DownloadFile(ctx, fileURL)
	if err != nil {
		return nil, fmt.Errorf("failed to download file: %w", err)
	}

	// Parse JSONL format (one JSON object per line)
	var events []GridEvent
	lines := strings.Split(string(data), "\n")

	for _, line := range lines {
		line = strings.TrimSpace(line)
		if line == "" {
			continue
		}

		var event GridEvent
		if err := json.Unmarshal([]byte(line), &event); err != nil {
			c.logger.Warn().Err(err).Str("line", line).Msg("Failed to parse event line")
			continue
		}
		events = append(events, event)
	}

	return events, nil
}

// DownloadAndParseRiotGAMH downloads and parses a Riot GAMH file
func (c *Client) DownloadAndParseRiotGAMH(ctx context.Context, fileURL string) (*RiotGAMHFile, error) {
	data, err := c.DownloadFile(ctx, fileURL)
	if err != nil {
		return nil, fmt.Errorf("failed to download file: %w", err)
	}

	var riotGAMH RiotGAMHFile
	if err := json.Unmarshal(data, &riotGAMH); err != nil {
		return nil, fmt.Errorf("failed to parse Riot GAMH file: %w", err)
	}

	return &riotGAMH, nil
}

// DownloadAndParseRiotLiveStats downloads and parses a Riot LiveStats file
func (c *Client) DownloadAndParseRiotLiveStats(ctx context.Context, fileURL string) (*RiotLiveStatsFile, error) {
	data, err := c.DownloadFile(ctx, fileURL)
	if err != nil {
		return nil, fmt.Errorf("failed to download file: %w", err)
	}

	var riotLiveStats RiotLiveStatsFile
	if err := json.Unmarshal(data, &riotLiveStats); err != nil {
		return nil, fmt.Errorf("failed to parse Riot LiveStats file: %w", err)
	}

	return &riotLiveStats, nil
}

// HealthCheck performs a health check on the File Download API
func (c *Client) HealthCheck(ctx context.Context) error {
	// Try to get file list for a test series ID
	// This will verify the API is accessible
	_, err := c.GetFileList(ctx, "test-series-id")
	if err != nil {
		// We expect an error for a test ID, but we want to ensure the API is reachable
		// Check if it's a 404 (expected) vs other errors (unexpected)
		if !strings.Contains(err.Error(), "404") && !strings.Contains(err.Error(), "not found") {
			return err
		}
	}
	return nil
}

// Data models
type FileListResponse struct {
	SeriesID string `json:"seriesId"`
	Files    []File `json:"files"`
}

type File struct {
	ID      string `json:"id"`
	Type    string `json:"type"`
	Status  string `json:"status"`
	Size    int64  `json:"size"`
	FullURL string `json:"fullUrl"`
	Created string `json:"created"`
}

// Grid State File structure
type GridStateFile struct {
	SeriesID    string                 `json:"seriesId"`
	Timestamp   string                 `json:"timestamp"`
	GameState   map[string]interface{} `json:"gameState"`
	PlayerState map[string]interface{} `json:"playerState"`
	TeamState   map[string]interface{} `json:"teamState"`
}

// Grid Event structure
type GridEvent struct {
	ID        string                 `json:"id"`
	Type      string                 `json:"type"`
	Timestamp string                 `json:"timestamp"`
	SeriesID  string                 `json:"seriesId"`
	GameID    string                 `json:"gameId"`
	RoundID   string                 `json:"roundId"`
	Data      map[string]interface{} `json:"data"`
}

// Riot GAMH (Game Agnostic Match History) structure
type RiotGAMHFile struct {
	MatchID      string            `json:"matchId"`
	GameCreation int64             `json:"gameCreation"`
	GameDuration int               `json:"gameDuration"`
	GameVersion  string            `json:"gameVersion"`
	Participants []RiotParticipant `json:"participants"`
	Teams        []RiotTeam        `json:"teams"`
	Timeline     RiotTimeline      `json:"timeline"`
}

type RiotParticipant struct {
	ParticipantID int                     `json:"participantId"`
	TeamID        int                     `json:"teamId"`
	ChampionID    int                     `json:"championId"`
	Spell1ID      int                     `json:"spell1Id"`
	Spell2ID      int                     `json:"spell2Id"`
	Stats         RiotParticipantStats    `json:"stats"`
	Timeline      RiotParticipantTimeline `json:"timeline"`
}

type RiotParticipantStats struct {
	Kills   int `json:"kills"`
	Deaths  int `json:"deaths"`
	Assists int `json:"assists"`
	Damage  int `json:"damage"`
	Gold    int `json:"gold"`
}

type RiotParticipantTimeline struct {
	Role   string `json:"role"`
	Lane   string `json:"lane"`
	CS     int    `json:"cs"`
	Gold   int    `json:"gold"`
	Damage int    `json:"damage"`
	XP     int    `json:"xp"`
}

type RiotTeam struct {
	TeamID          int  `json:"teamId"`
	Win             bool `json:"win"`
	FirstBlood      bool `json:"firstBlood"`
	FirstTower      bool `json:"firstTower"`
	FirstInhibitor  bool `json:"firstInhibitor"`
	FirstBaron      bool `json:"firstBaron"`
	FirstDragon     bool `json:"firstDragon"`
	FirstRiftHerald bool `json:"firstRiftHerald"`
	TowerKills      int  `json:"towerKills"`
	InhibitorKills  int  `json:"inhibitorKills"`
	BaronKills      int  `json:"baronKills"`
	DragonKills     int  `json:"dragonKills"`
	RiftHeraldKills int  `json:"riftHeraldKills"`
}

type RiotTimeline struct {
	FrameInterval int         `json:"frameInterval"`
	Frames        []RiotFrame `json:"frames"`
}

type RiotFrame struct {
	Timestamp         int                             `json:"timestamp"`
	Events            []RiotTimelineEvent             `json:"events"`
	ParticipantFrames map[string]RiotParticipantFrame `json:"participantFrames"`
}

type RiotTimelineEvent struct {
	Type      string                 `json:"type"`
	Timestamp int                    `json:"timestamp"`
	Position  *RiotPosition          `json:"position"`
	KillerID  int                    `json:"killerId"`
	VictimID  int                    `json:"victimId"`
	Data      map[string]interface{} `json:"data"`
}

type RiotPosition struct {
	X int `json:"x"`
	Y int `json:"y"`
}

type RiotParticipantFrame struct {
	TotalGold           int `json:"totalGold"`
	Level               int `json:"level"`
	XP                  int `json:"xp"`
	CurrentGold         int `json:"currentGold"`
	MinionsKilled       int `json:"minionsKilled"`
	JungleMinionsKilled int `json:"jungleMinionsKilled"`
}

// Riot LiveStats participant structure
type RiotLiveParticipant struct {
	ParticipantID int           `json:"participantId"`
	TeamID        int           `json:"teamId"`
	ChampionID    int           `json:"championId"`
	Level         int           `json:"level"`
	Kills         int           `json:"kills"`
	Deaths        int           `json:"deaths"`
	Assists       int           `json:"assists"`
	Gold          int           `json:"gold"`
	CS            int           `json:"cs"`
	Position      *RiotPosition `json:"position"`
}

// Riot LiveStats event structure
type RiotLiveEvent struct {
	Type      string                 `json:"type"`
	Timestamp int                    `json:"timestamp"`
	Position  *RiotPosition          `json:"position"`
	Data      map[string]interface{} `json:"data"`
}

// Riot LiveStats structure
type RiotLiveStatsFile struct {
	MatchID      string                `json:"matchId"`
	Timestamp    string                `json:"timestamp"`
	GameState    string                `json:"gameState"`
	GameTime     int                   `json:"gameTime"`
	Participants []RiotLiveParticipant `json:"participants"`
	Events       []RiotLiveEvent       `json:"events"`
}
