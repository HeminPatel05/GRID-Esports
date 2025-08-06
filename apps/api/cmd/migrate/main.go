package main

import (
	"log"

	"github.com/gridpulse/api/internal/conf"
	"github.com/gridpulse/api/internal/repo"
)

func main() {
	// Load configuration
	cfg, err := conf.Load()
	if err != nil {
		log.Fatalf("Failed to load configuration: %v", err)
	}

	// Run migrations
	if err := repo.RunMigrations(cfg.PGURL); err != nil {
		log.Fatalf("Failed to run migrations: %v", err)
	}

	log.Println("Database migrations completed successfully")
}
