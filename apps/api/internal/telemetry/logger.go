package telemetry

import (
	"os"
	"time"

	"github.com/gridpulse/api/internal/conf"
	"github.com/rs/zerolog"
	"github.com/rs/zerolog/log"
)

// NewLogger creates a new structured logger
func NewLogger(cfg *conf.Config) zerolog.Logger {
	// Set time format
	zerolog.TimeFieldFormat = time.RFC3339

	// Set log level
	level, err := zerolog.ParseLevel(cfg.LogLevel)
	if err != nil {
		level = zerolog.InfoLevel
	}
	zerolog.SetGlobalLevel(level)

	// Configure console writer for development
	if cfg.IsDevelopment() {
		log.Logger = log.Output(zerolog.ConsoleWriter{
			Out:        os.Stdout,
			TimeFormat: time.RFC3339,
		})
	}

	// Add global fields
	logger := log.With().
		Str("app", "gridpulse-pro").
		Str("env", cfg.AppEnv).
		Str("version", "1.0.0").
		Logger()

	return logger
}

// Logger returns the global logger instance
func Logger() zerolog.Logger {
	return log.Logger
}

// WithContext adds context fields to a logger
func WithContext(logger zerolog.Logger, fields map[string]interface{}) zerolog.Logger {
	return logger.With().Fields(fields).Logger()
}

// WithRequest adds HTTP request context to a logger
func WithRequest(logger zerolog.Logger, method, path, userAgent string, statusCode int, duration time.Duration) zerolog.Logger {
	return logger.With().
		Str("method", method).
		Str("path", path).
		Str("user_agent", userAgent).
		Int("status_code", statusCode).
		Dur("duration", duration).
		Logger()
}

// WithSeries adds series context to a logger
func WithSeries(logger zerolog.Logger, seriesID string) zerolog.Logger {
	return logger.With().Str("series_id", seriesID).Logger()
}

// WithTournament adds tournament context to a logger
func WithTournament(logger zerolog.Logger, tournamentID string) zerolog.Logger {
	return logger.With().Str("tournament_id", tournamentID).Logger()
}

// WithPlayer adds player context to a logger
func WithPlayer(logger zerolog.Logger, playerID string) zerolog.Logger {
	return logger.With().Str("player_id", playerID).Logger()
}

// WithTeam adds team context to a logger
func WithTeam(logger zerolog.Logger, teamID string) zerolog.Logger {
	return logger.With().Str("team_id", teamID).Logger()
}

// WithError adds error context to a logger
func WithError(logger zerolog.Logger, err error) zerolog.Logger {
	return logger.With().Err(err).Logger()
}

// WithTrace adds trace context to a logger
func WithTrace(logger zerolog.Logger, traceID string) zerolog.Logger {
	return logger.With().Str("trace_id", traceID).Logger()
}
