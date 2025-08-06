package rate

import (
	"context"
	"fmt"
	"sync"
	"time"

	"github.com/gridpulse/api/internal/conf"
	"github.com/rs/zerolog"
)

// LimiterType represents the type of rate limiter
type LimiterType string

const (
	LimiterTypeCentralData  LimiterType = "central_data"
	LimiterTypeSeriesState  LimiterType = "series_state"
	LimiterTypeStatsFeed    LimiterType = "stats_feed"
	LimiterTypeFileDownload LimiterType = "file_download"
)

// RateLimiter manages rate limiting for different GRID API endpoints
type RateLimiter struct {
	limiters map[LimiterType]*TokenBucket
	mu       sync.RWMutex
	logger   zerolog.Logger
}

// TokenBucket implements a token bucket rate limiter
type TokenBucket struct {
	rate       float64 // tokens per second
	capacity   int     // maximum tokens
	tokens     float64 // current tokens
	lastRefill time.Time
	mu         sync.Mutex
}

// New creates a new rate limiter
func New(cfg *conf.Config) *RateLimiter {
	limiter := &RateLimiter{
		limiters: make(map[LimiterType]*TokenBucket),
	}

	// Initialize limiters for each API type
	limiter.limiters[LimiterTypeCentralData] = newTokenBucket(cfg.RateLimitCentralData, 5)
	limiter.limiters[LimiterTypeSeriesState] = newTokenBucket(cfg.RateLimitSeriesState, 5)
	limiter.limiters[LimiterTypeStatsFeed] = newTokenBucket(cfg.RateLimitStatsFeed, 5)
	limiter.limiters[LimiterTypeFileDownload] = newTokenBucket(10, 2) // 10 req/min, burst 2

	return limiter
}

// newTokenBucket creates a new token bucket with the specified rate and burst capacity
func newTokenBucket(ratePerMinute int, burst int) *TokenBucket {
	return &TokenBucket{
		rate:       float64(ratePerMinute) / 60.0, // Convert per minute to per second
		capacity:   burst,
		tokens:     float64(burst), // Start with full bucket
		lastRefill: time.Now(),
	}
}

// Allow checks if a request is allowed and consumes a token if so
func (r *RateLimiter) Allow(limiterType LimiterType) (bool, error) {
	r.mu.RLock()
	limiter, exists := r.limiters[limiterType]
	r.mu.RUnlock()

	if !exists {
		return false, fmt.Errorf("unknown limiter type: %s", limiterType)
	}

	return limiter.allow(), nil
}

// Wait blocks until a request is allowed
func (r *RateLimiter) Wait(ctx context.Context, limiterType LimiterType) error {
	for {
		select {
		case <-ctx.Done():
			return ctx.Err()
		default:
			allowed, err := r.Allow(limiterType)
			if err != nil {
				return err
			}
			if allowed {
				return nil
			}
			// Wait a bit before retrying
			time.Sleep(100 * time.Millisecond)
		}
	}
}

// WaitWithTimeout waits for a request to be allowed with a timeout
func (r *RateLimiter) WaitWithTimeout(limiterType LimiterType, timeout time.Duration) error {
	ctx, cancel := context.WithTimeout(context.Background(), timeout)
	defer cancel()
	return r.Wait(ctx, limiterType)
}

// allow checks if a token is available and consumes it if so
func (tb *TokenBucket) allow() bool {
	tb.mu.Lock()
	defer tb.mu.Unlock()

	now := time.Now()
	elapsed := now.Sub(tb.lastRefill).Seconds()
	tb.lastRefill = now

	// Refill tokens based on elapsed time
	tb.tokens = min(float64(tb.capacity), tb.tokens+elapsed*tb.rate)

	// Check if we have a token available
	if tb.tokens >= 1 {
		tb.tokens--
		return true
	}

	return false
}

// GetRemainingTokens returns the number of remaining tokens
func (r *RateLimiter) GetRemainingTokens(limiterType LimiterType) (int, error) {
	r.mu.RLock()
	limiter, exists := r.limiters[limiterType]
	r.mu.RUnlock()

	if !exists {
		return 0, fmt.Errorf("unknown limiter type: %s", limiterType)
	}

	limiter.mu.Lock()
	defer limiter.mu.Unlock()

	now := time.Now()
	elapsed := now.Sub(limiter.lastRefill).Seconds()
	refilled := elapsed * limiter.rate
	currentTokens := min(float64(limiter.capacity), limiter.tokens+refilled)

	return int(currentTokens), nil
}

// GetRateLimitInfo returns rate limit information for a specific limiter
func (r *RateLimiter) GetRateLimitInfo(limiterType LimiterType) (*RateLimitInfo, error) {
	r.mu.RLock()
	limiter, exists := r.limiters[limiterType]
	r.mu.RUnlock()

	if !exists {
		return nil, fmt.Errorf("unknown limiter type: %s", limiterType)
	}

	limiter.mu.Lock()
	defer limiter.mu.Unlock()

	now := time.Now()
	elapsed := now.Sub(limiter.lastRefill).Seconds()
	refilled := elapsed * limiter.rate
	currentTokens := min(float64(limiter.capacity), limiter.tokens+refilled)

	return &RateLimitInfo{
		Type:            limiterType,
		RatePerMinute:   int(limiter.rate * 60),
		BurstCapacity:   limiter.capacity,
		RemainingTokens: int(currentTokens),
		NextRefill:      now.Add(time.Duration((1.0 / limiter.rate) * float64(time.Second))),
	}, nil
}

// RateLimitInfo contains information about rate limiting
type RateLimitInfo struct {
	Type            LimiterType `json:"type"`
	RatePerMinute   int         `json:"rate_per_minute"`
	BurstCapacity   int         `json:"burst_capacity"`
	RemainingTokens int         `json:"remaining_tokens"`
	NextRefill      time.Time   `json:"next_refill"`
}

// min returns the minimum of two float64 values
func min(a, b float64) float64 {
	if a < b {
		return a
	}
	return b
}

// SetLogger sets the logger for the rate limiter
func (r *RateLimiter) SetLogger(logger zerolog.Logger) {
	r.logger = logger
}

// LogRateLimitInfo logs rate limit information for debugging
func (r *RateLimiter) LogRateLimitInfo() {
	for limiterType := range r.limiters {
		if info, err := r.GetRateLimitInfo(limiterType); err == nil {
			r.logger.Debug().
				Str("limiter_type", string(info.Type)).
				Int("rate_per_minute", info.RatePerMinute).
				Int("remaining_tokens", info.RemainingTokens).
				Time("next_refill", info.NextRefill).
				Msg("Rate limit info")
		}
	}
}
