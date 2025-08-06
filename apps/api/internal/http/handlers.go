package http

import (
	"context"
	"net/http"
	"strconv"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/gridpulse/api/internal/core"
	"github.com/gridpulse/api/internal/telemetry"
	"github.com/rs/zerolog"
)

// Handlers contains all HTTP handlers
type Handlers struct {
	services *core.Services
	logger   zerolog.Logger
}

// NewHandlers creates new HTTP handlers
func NewHandlers(services *core.Services, logger zerolog.Logger) *Handlers {
	return &Handlers{
		services: services,
		logger:   logger,
	}
}

// RegisterRoutes registers all HTTP routes
func RegisterRoutes(app *fiber.App, services *core.Services, logger zerolog.Logger) {
	handlers := NewHandlers(services, logger)

	// API v1 routes
	v1 := app.Group("/v1")

	// Series routes
	series := v1.Group("/series")
	series.Get("/live", handlers.GetLiveSeries)
	series.Get("/:id", handlers.GetSeriesDetails)
	series.Get("/:id/enriched", handlers.GetEnrichedSeriesData)

	// Tournament routes
	tournaments := v1.Group("/tournaments")
	tournaments.Get("/:id", handlers.GetTournamentDetails)
	tournaments.Get("/:id/intelligence", handlers.GetTournamentIntelligence)

	// Player routes
	players := v1.Group("/players")
	players.Get("/:id/profile", handlers.GetPlayerProfile)

	// Analytics routes
	analytics := v1.Group("/analytics")
	analytics.Get("/health", handlers.GetHealthStatus)
	analytics.Get("/rate-limits", handlers.GetRateLimitInfo)

	// Post-game analysis routes
	analysis := v1.Group("/analysis")
	analysis.Post("/series/:id", handlers.AnalyzeSeries)
	analysis.Get("/series/:id/report", handlers.GetSeriesReport)
}

// GetLiveSeries handles GET /v1/series/live
func (h *Handlers) GetLiveSeries(c *fiber.Ctx) error {
	start := time.Now()
	ctx := c.Context()

	// Get query parameters
	limit := c.Query("limit", "20")
	limitInt, err := strconv.Atoi(limit)
	if err != nil || limitInt <= 0 || limitInt > 50 {
		limitInt = 20
	}

	// Get live series
	series, err := h.services.SeriesService().GetLiveSeries(ctx)
	if err != nil {
		h.logger.Error().Err(err).Msg("Failed to get live series")
		return c.Status(http.StatusInternalServerError).JSON(fiber.Map{
			"error": fiber.Map{
				"code":    "INTERNAL_ERROR",
				"message": "Failed to retrieve live series",
			},
		})
	}

	// Limit results
	if len(series.Series) > limitInt {
		series.Series = series.Series[:limitInt]
		series.HasMore = true
	}

	// Log request
	duration := time.Since(start)
	h.logger.Info().
		Str("method", "GET").
		Str("path", "/v1/series/live").
		Int("status_code", http.StatusOK).
		Dur("duration", duration).
		Int("series_count", len(series.Series)).
		Msg("Live series retrieved successfully")

	return c.JSON(fiber.Map{
		"data": series,
		"meta": fiber.Map{
			"timestamp": time.Now().UTC(),
			"count":     len(series.Series),
			"hasMore":   series.HasMore,
		},
	})
}

// GetSeriesDetails handles GET /v1/series/:id
func (h *Handlers) GetSeriesDetails(c *fiber.Ctx) error {
	start := time.Now()
	ctx := c.Context()
	seriesID := c.Params("id")

	if seriesID == "" {
		return c.Status(http.StatusBadRequest).JSON(fiber.Map{
			"error": fiber.Map{
				"code":    "INVALID_PARAMETER",
				"message": "Series ID is required",
			},
		})
	}

	// Get series details
	series, err := h.services.SeriesService().GetSeriesDetails(ctx, seriesID)
	if err != nil {
		h.logger.Error().Err(err).Str("series_id", seriesID).Msg("Failed to get series details")
		return c.Status(http.StatusInternalServerError).JSON(fiber.Map{
			"error": fiber.Map{
				"code":    "INTERNAL_ERROR",
				"message": "Failed to retrieve series details",
			},
		})
	}

	// Log request
	duration := time.Since(start)
	h.logger.Info().
		Str("method", "GET").
		Str("path", "/v1/series/"+seriesID).
		Int("status_code", http.StatusOK).
		Dur("duration", duration).
		Str("series_id", seriesID).
		Msg("Series details retrieved successfully")

	return c.JSON(fiber.Map{
		"data": series,
		"meta": fiber.Map{
			"timestamp": time.Now().UTC(),
			"seriesId":  seriesID,
		},
	})
}

// GetEnrichedSeriesData handles GET /v1/series/:id/enriched
func (h *Handlers) GetEnrichedSeriesData(c *fiber.Ctx) error {
	start := time.Now()
	ctx := c.Context()
	seriesID := c.Params("id")

	if seriesID == "" {
		return c.Status(http.StatusBadRequest).JSON(fiber.Map{
			"error": fiber.Map{
				"code":    "INVALID_PARAMETER",
				"message": "Series ID is required",
			},
		})
	}

	// Get enriched series data
	enrichedData, err := h.services.SeriesService().GetEnrichedSeriesData(ctx, seriesID)
	if err != nil {
		h.logger.Error().Err(err).Str("series_id", seriesID).Msg("Failed to get enriched series data")
		return c.Status(http.StatusInternalServerError).JSON(fiber.Map{
			"error": fiber.Map{
				"code":    "INTERNAL_ERROR",
				"message": "Failed to retrieve enriched series data",
			},
		})
	}

	// Log request
	duration := time.Since(start)
	h.logger.Info().
		Str("method", "GET").
		Str("path", "/v1/series/"+seriesID+"/enriched").
		Int("status_code", http.StatusOK).
		Dur("duration", duration).
		Str("series_id", seriesID).
		Msg("Enriched series data retrieved successfully")

	return c.JSON(fiber.Map{
		"data": enrichedData,
		"meta": fiber.Map{
			"timestamp": time.Now().UTC(),
			"seriesId":  seriesID,
		},
	})
}

// GetTournamentDetails handles GET /v1/tournaments/:id
func (h *Handlers) GetTournamentDetails(c *fiber.Ctx) error {
	start := time.Now()
	ctx := c.Context()
	tournamentID := c.Params("id")

	if tournamentID == "" {
		return c.Status(http.StatusBadRequest).JSON(fiber.Map{
			"error": fiber.Map{
				"code":    "INVALID_PARAMETER",
				"message": "Tournament ID is required",
			},
		})
	}

	// Get tournament details
	tournament, err := h.services.TournamentService().GetTournamentIntelligence(ctx, tournamentID)
	if err != nil {
		h.logger.Error().Err(err).Str("tournament_id", tournamentID).Msg("Failed to get tournament details")
		return c.Status(http.StatusInternalServerError).JSON(fiber.Map{
			"error": fiber.Map{
				"code":    "INTERNAL_ERROR",
				"message": "Failed to retrieve tournament details",
			},
		})
	}

	// Log request
	duration := time.Since(start)
	h.logger.Info().
		Str("method", "GET").
		Str("path", "/v1/tournaments/"+tournamentID).
		Int("status_code", http.StatusOK).
		Dur("duration", duration).
		Str("tournament_id", tournamentID).
		Msg("Tournament details retrieved successfully")

	return c.JSON(fiber.Map{
		"data": tournament,
		"meta": fiber.Map{
			"timestamp":    time.Now().UTC(),
			"tournamentId": tournamentID,
		},
	})
}

// GetTournamentIntelligence handles GET /v1/tournaments/:id/intelligence
func (h *Handlers) GetTournamentIntelligence(c *fiber.Ctx) error {
	start := time.Now()
	ctx := c.Context()
	tournamentID := c.Params("id")

	if tournamentID == "" {
		return c.Status(http.StatusBadRequest).JSON(fiber.Map{
			"error": fiber.Map{
				"code":    "INVALID_PARAMETER",
				"message": "Tournament ID is required",
			},
		})
	}

	// Get tournament intelligence
	intelligence, err := h.services.TournamentService().GetTournamentIntelligence(ctx, tournamentID)
	if err != nil {
		h.logger.Error().Err(err).Str("tournament_id", tournamentID).Msg("Failed to get tournament intelligence")
		return c.Status(http.StatusInternalServerError).JSON(fiber.Map{
			"error": fiber.Map{
				"code":    "INTERNAL_ERROR",
				"message": "Failed to retrieve tournament intelligence",
			},
		})
	}

	// Log request
	duration := time.Since(start)
	h.logger.Info().
		Str("method", "GET").
		Str("path", "/v1/tournaments/"+tournamentID+"/intelligence").
		Int("status_code", http.StatusOK).
		Dur("duration", duration).
		Str("tournament_id", tournamentID).
		Msg("Tournament intelligence retrieved successfully")

	return c.JSON(fiber.Map{
		"data": intelligence,
		"meta": fiber.Map{
			"timestamp":    time.Now().UTC(),
			"tournamentId": tournamentID,
		},
	})
}

// GetPlayerProfile handles GET /v1/players/:id/profile
func (h *Handlers) GetPlayerProfile(c *fiber.Ctx) error {
	start := time.Now()
	ctx := c.Context()
	playerID := c.Params("id")

	if playerID == "" {
		return c.Status(http.StatusBadRequest).JSON(fiber.Map{
			"error": fiber.Map{
				"code":    "INVALID_PARAMETER",
				"message": "Player ID is required",
			},
		})
	}

	// Get player profile
	profile, err := h.services.PlayerService().GetPlayerProfile(ctx, playerID)
	if err != nil {
		h.logger.Error().Err(err).Str("player_id", playerID).Msg("Failed to get player profile")
		return c.Status(http.StatusInternalServerError).JSON(fiber.Map{
			"error": fiber.Map{
				"code":    "INTERNAL_ERROR",
				"message": "Failed to retrieve player profile",
			},
		})
	}

	// Log request
	duration := time.Since(start)
	h.logger.Info().
		Str("method", "GET").
		Str("path", "/v1/players/"+playerID+"/profile").
		Int("status_code", http.StatusOK).
		Dur("duration", duration).
		Str("player_id", playerID).
		Msg("Player profile retrieved successfully")

	return c.JSON(fiber.Map{
		"data": profile,
		"meta": fiber.Map{
			"timestamp": time.Now().UTC(),
			"playerId":  playerID,
		},
	})
}

// GetHealthStatus handles GET /v1/analytics/health
func (h *Handlers) GetHealthStatus(c *fiber.Ctx) error {
	ctx := c.Context()

	// Perform health checks
	healthStatus := h.services.HealthCheck(ctx)

	// Determine overall health
	overallHealth := "healthy"
	if len(healthStatus) > 0 {
		overallHealth = "unhealthy"
	}

	// Log health check
	h.logger.Info().
		Str("method", "GET").
		Str("path", "/v1/analytics/health").
		Str("overall_health", overallHealth).
		Int("error_count", len(healthStatus)).
		Msg("Health check performed")

	return c.JSON(fiber.Map{
		"status": overallHealth,
		"timestamp": time.Now().UTC(),
		"checks": healthStatus,
	})
}

// GetRateLimitInfo handles GET /v1/analytics/rate-limits
func (h *Handlers) GetRateLimitInfo(c *fiber.Ctx) error {
	// Get rate limit information
	rateLimitInfo := h.services.GetRateLimitInfo()

	// Log request
	h.logger.Info().
		Str("method", "GET").
		Str("path", "/v1/analytics/rate-limits").
		Msg("Rate limit information retrieved")

	return c.JSON(fiber.Map{
		"data": rateLimitInfo,
		"meta": fiber.Map{
			"timestamp": time.Now().UTC(),
		},
	})
}

// AnalyzeSeries handles POST /v1/analysis/series/:id
func (h *Handlers) AnalyzeSeries(c *fiber.Ctx) error {
	start := time.Now()
	ctx := c.Context()
	seriesID := c.Params("id")

	if seriesID == "" {
		return c.Status(http.StatusBadRequest).JSON(fiber.Map{
			"error": fiber.Map{
				"code":    "INVALID_PARAMETER",
				"message": "Series ID is required",
			},
		})
	}

	// This is a placeholder for series analysis
	// In a real implementation, this would trigger post-game file analysis
	h.logger.Info().Str("series_id", seriesID).Msg("Series analysis requested")

	// Log request
	duration := time.Since(start)
	h.logger.Info().
		Str("method", "POST").
		Str("path", "/v1/analysis/series/"+seriesID).
		Int("status_code", http.StatusAccepted).
		Dur("duration", duration).
		Str("series_id", seriesID).
		Msg("Series analysis initiated")

	return c.Status(http.StatusAccepted).JSON(fiber.Map{
		"message": "Series analysis initiated",
		"meta": fiber.Map{
			"timestamp": time.Now().UTC(),
			"seriesId":  seriesID,
			"status":    "processing",
		},
	})
}

// GetSeriesReport handles GET /v1/analysis/series/:id/report
func (h *Handlers) GetSeriesReport(c *fiber.Ctx) error {
	start := time.Now()
	ctx := c.Context()
	seriesID := c.Params("id")

	if seriesID == "" {
		return c.Status(http.StatusBadRequest).JSON(fiber.Map{
			"error": fiber.Map{
				"code":    "INVALID_PARAMETER",
				"message": "Series ID is required",
			},
		})
	}

	// This is a placeholder for series report retrieval
	// In a real implementation, this would return the analysis report
	h.logger.Info().Str("series_id", seriesID).Msg("Series report requested")

	// Log request
	duration := time.Since(start)
	h.logger.Info().
		Str("method", "GET").
		Str("path", "/v1/analysis/series/"+seriesID+"/report").
		Int("status_code", http.StatusOK).
		Dur("duration", duration).
		Str("series_id", seriesID).
		Msg("Series report retrieved")

	return c.JSON(fiber.Map{
		"message": "Series report retrieved successfully",
		"meta": fiber.Map{
			"timestamp": time.Now().UTC(),
			"seriesId":  seriesID,
		},
	})
}
