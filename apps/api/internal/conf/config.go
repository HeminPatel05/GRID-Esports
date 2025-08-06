package conf

import (
	"fmt"
	"os"
	"strconv"
	"strings"
	"time"

	"github.com/joho/godotenv"
)

// Config holds all application configuration
type Config struct {
	// Application
	AppEnv   string
	LogLevel string
	Timezone string

	// Database
	PGURL string

	// Redis
	RedisURL string

	// GRID API
	GridAPIKey      string
	GridPlatform    string
	GridCentralData string
	GridSeriesState string
	GridEventsWS    string
	GridStats       string
	GridFileBase    string

	// Backend
	APIPort        string
	WSMaxConnHours int

	// Security
	JWTSigningKey string
	AllowOrigins  []string

	// Rate Limiting
	RateLimitCentralData int
	RateLimitStatsFeed   int
	RateLimitSeriesState int

	// Cache TTLs
	CacheTTLTournament   time.Duration
	CacheTTLSeriesList   time.Duration
	CacheTTLSeriesState  time.Duration
	CacheTTLStats        time.Duration
	CacheTTLPlayerRecent time.Duration
	CacheTTLFilesList    time.Duration
	CacheTTLExportReport time.Duration
}

// Load loads configuration from environment variables
func Load() (*Config, error) {
	// Load .env file if it exists (try current directory and parent directory)
	if err := godotenv.Load(); err != nil {
		// Try parent directory (root of project)
		if err := godotenv.Load("../.env"); err != nil {
			// It's okay if .env doesn't exist, we'll use system environment variables
		}
	}

	cfg := &Config{}

	// Application
	cfg.AppEnv = getEnv("APP_ENV", "local")
	cfg.LogLevel = getEnv("LOG_LEVEL", "info")
	cfg.Timezone = getEnv("TZ", "UTC")

	// Database
	cfg.PGURL = getEnv("PG_URL", "postgres://postgres:postgres@localhost:5432/gridpulse?sslmode=disable")

	// Redis
	cfg.RedisURL = getEnv("REDIS_URL", "redis://localhost:6379/0")

	// GRID API
	cfg.GridAPIKey = getEnv("GRID_API_KEY", "")
	if cfg.GridAPIKey == "" {
		return nil, fmt.Errorf("GRID_API_KEY is required")
	}

	cfg.GridPlatform = getEnv("GRID_PLATFORM", "open")
	cfg.GridCentralData = getEnv("GRID_CENTRAL_DATA", "https://api-op.grid.gg/central-data/graphql")
	cfg.GridSeriesState = getEnv("GRID_SERIES_STATE", "https://api-op.grid.gg/live-data-feed/series-state/graphql")
	cfg.GridEventsWS = getEnv("GRID_EVENTS_WS", "wss://api.grid.gg/live-data-feed/series")
	cfg.GridStats = getEnv("GRID_STATS", "https://api-op.grid.gg/statistics-feed/graphql")
	cfg.GridFileBase = getEnv("GRID_FILE_BASE", "https://api.grid.gg/file-download")

	// Backend
	cfg.APIPort = getEnv("API_PORT", "8080")
	cfg.WSMaxConnHours = getEnvAsInt("WS_MAX_CONN_HOURS", 24)

	// Security
	cfg.JWTSigningKey = getEnv("JWT_SIGNING_KEY", "")
	allowOriginsStr := getEnv("ALLOW_ORIGINS", "https://*,http://localhost:*")
	cfg.AllowOrigins = strings.Split(allowOriginsStr, ",")

	// Rate Limiting
	cfg.RateLimitCentralData = getEnvAsInt("RATE_LIMIT_CENTRAL_DATA", 40)
	cfg.RateLimitStatsFeed = getEnvAsInt("RATE_LIMIT_STATS_FEED", 20)
	cfg.RateLimitSeriesState = getEnvAsInt("RATE_LIMIT_SERIES_STATE", 40)

	// Cache TTLs
	cfg.CacheTTLTournament = getEnvAsDuration("CACHE_TTL_TOURNAMENT", 6*time.Hour)
	cfg.CacheTTLSeriesList = getEnvAsDuration("CACHE_TTL_SERIES_LIST", 2*time.Minute)
	cfg.CacheTTLSeriesState = getEnvAsDuration("CACHE_TTL_SERIES_STATE", 5*time.Second)
	cfg.CacheTTLStats = getEnvAsDuration("CACHE_TTL_STATS", 1*time.Hour)
	cfg.CacheTTLPlayerRecent = getEnvAsDuration("CACHE_TTL_PLAYER_RECENT", 10*time.Minute)
	cfg.CacheTTLFilesList = getEnvAsDuration("CACHE_TTL_FILES_LIST", 30*time.Minute)
	cfg.CacheTTLExportReport = getEnvAsDuration("CACHE_TTL_EXPORT_REPORT", 24*time.Hour)

	return cfg, nil
}

// getEnv gets an environment variable or returns a default value
func getEnv(key, defaultValue string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return defaultValue
}

// getEnvAsInt gets an environment variable as an integer or returns a default value
func getEnvAsInt(key string, defaultValue int) int {
	if value := os.Getenv(key); value != "" {
		if intValue, err := strconv.Atoi(value); err == nil {
			return intValue
		}
	}
	return defaultValue
}

// getEnvAsDuration gets an environment variable as a duration or returns a default value
func getEnvAsDuration(key string, defaultValue time.Duration) time.Duration {
	if value := os.Getenv(key); value != "" {
		if duration, err := time.ParseDuration(value); err == nil {
			return duration
		}
	}
	return defaultValue
}

// IsProduction returns true if the app is running in production
func (c *Config) IsProduction() bool {
	return c.AppEnv == "prod"
}

// IsDevelopment returns true if the app is running in development
func (c *Config) IsDevelopment() bool {
	return c.AppEnv == "local" || c.AppEnv == "dev"
}

// IsStaging returns true if the app is running in staging
func (c *Config) IsStaging() bool {
	return c.AppEnv == "staging"
}
