.PHONY: help dev test lint migrate seed build infra clean

help: ## Show this help message
	@echo 'Usage: make [target]'
	@echo ''
	@echo 'Targets:'
	@awk 'BEGIN {FS = ":.*?## "} /^[a-zA-Z_-]+:.*?## / {printf "  %-15s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

dev: ## Start backend with live reload
	@echo "Starting backend development server..."
	cd apps/api && go run cmd/api/main.go

test: ## Run all tests
	@echo "Running Go tests..."
	cd apps/api && go test ./...
	@echo "Running TypeScript tests..."
	cd apps/mobile && yarn test

lint: ## Lint Go and TypeScript code
	@echo "Linting Go code..."
	cd apps/api && golangci-lint run
	@echo "Linting TypeScript code..."
	cd apps/mobile && yarn lint

migrate: ## Apply database migrations
	@echo "Running database migrations..."
	cd apps/api && go run cmd/migrate/main.go

seed: ## Seed database with test data
	@echo "Seeding database..."
	cd apps/api && go run cmd/seed/main.go

build: ## Build all applications
	@echo "Building backend..."
	cd apps/api && go build -o bin/api cmd/api/main.go
	@echo "Building mobile app..."
	cd apps/mobile && yarn build

infra: ## Start infrastructure services (PostgreSQL, Redis)
	@echo "Starting infrastructure services..."
	docker-compose up -d db redis

infra-down: ## Stop infrastructure services
	@echo "Stopping infrastructure services..."
	docker-compose down

clean: ## Clean build artifacts
	@echo "Cleaning build artifacts..."
	rm -rf apps/api/bin
	rm -rf apps/mobile/build
	rm -rf node_modules

install: ## Install all dependencies
	@echo "Installing Go dependencies..."
	cd apps/api && go mod download
	@echo "Installing Node.js dependencies..."
	cd apps/mobile && yarn install

setup: ## Complete project setup
	@echo "Setting up GridPulse Pro project..."
	$(MAKE) install
	$(MAKE) infra
	@echo "Waiting for database to be ready..."
	@sleep 5
	$(MAKE) migrate
	@echo "Setup complete! Run 'make dev' to start development."
