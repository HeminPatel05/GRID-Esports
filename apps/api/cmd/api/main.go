package main

import (
	"log"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/cors"
	"github.com/gofiber/fiber/v2/middleware/logger"
	"github.com/gridpulse/api/internal/conf"
)

func main() {
	// Load configuration
	cfg, err := conf.Load()
	if err != nil {
		log.Fatalf("Failed to load configuration: %v", err)
	}

	// Create Fiber app
	app := fiber.New(fiber.Config{
		AppName: "GridPulse Pro API",
	})

	// Add middleware
	app.Use(logger.New())
	app.Use(cors.New(cors.Config{
		AllowOrigins: cfg.AllowOrigins[0], // Use first origin for now
		AllowHeaders: "Origin, Content-Type, Accept, Authorization",
		AllowMethods: "GET, POST, PUT, DELETE, OPTIONS",
	}))

	// Health check endpoint
	app.Get("/healthz", func(c *fiber.Ctx) error {
		return c.JSON(fiber.Map{
			"status":  "healthy",
			"service": "GridPulse Pro API",
			"version": "1.0.0",
		})
	})

	// Basic API endpoints
	app.Get("/api/v1/status", func(c *fiber.Ctx) error {
		return c.JSON(fiber.Map{
			"message":   "GridPulse Pro API is running",
			"timestamp": time.Now(),
		})
	})

	// Start server
	log.Printf("Starting GridPulse Pro API on port %s", cfg.APIPort)
	if err := app.Listen(":" + cfg.APIPort); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}
