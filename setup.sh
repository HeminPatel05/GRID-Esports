#!/bin/bash

echo "🚀 GridPulse Pro - Complete Application Setup"
echo "=============================================="

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker and try again."
    exit 1
fi

# Create environment file if it doesn't exist
if [ ! -f .env ]; then
    echo "📝 Creating .env file with development settings..."
    cat > .env << EOF
# Development Environment Configuration
APP_ENV=local
LOG_LEVEL=debug
TZ=UTC

# Database Configuration (using port 5433 to avoid conflicts)
PG_URL=postgres://postgres:postgres@localhost:5433/gridpulse?sslmode=disable

# Redis Configuration
REDIS_URL=redis://localhost:6379/0

# GRID API Configuration (demo key for development)
GRID_API_KEY=demo_key_for_development
GRID_PLATFORM=open
GRID_CENTRAL_DATA=https://api-op.grid.gg/central-data/graphql
GRID_SERIES_STATE=https://api-op.grid.gg/live-data-feed/series-state/graphql
GRID_EVENTS_WS=wss://api.grid.gg/live-data-feed/series
GRID_STATS=https://api-op.grid.gg/statistics-feed/graphql
GRID_FILE_BASE=https://api.grid.gg/file-download

# Backend Configuration
API_PORT=8080
WS_MAX_CONN_HOURS=24

# Security (demo key for development)
JWT_SIGNING_KEY=demo_jwt_key_for_development_base64_encoded
ALLOW_ORIGINS=https://*,http://localhost:*

# Rate Limiting
RATE_LIMIT_CENTRAL_DATA=40
RATE_LIMIT_STATS_FEED=20
RATE_LIMIT_SERIES_STATE=40

# Cache TTLs (in seconds)
CACHE_TTL_TOURNAMENT=21600    # 6 hours
CACHE_TTL_SERIES_LIST=120     # 2 minutes
CACHE_TTL_SERIES_STATE=5      # 5 seconds
CACHE_TTL_STATS=3600          # 1 hour
CACHE_TTL_PLAYER_RECENT=600   # 10 minutes
CACHE_TTL_FILES_LIST=1800     # 30 minutes
CACHE_TTL_EXPORT_REPORT=86400 # 24 hours
EOF
    echo "✅ .env file created"
else
    echo "✅ .env file already exists"
fi

# Start infrastructure services
echo "🐳 Starting infrastructure services..."
make infra

# Wait for services to be ready
echo "⏳ Waiting for services to be ready..."
sleep 10

# Run database migrations
echo "🗄️  Running database migrations..."
make migrate

if [ $? -eq 0 ]; then
    echo "✅ Database migrations completed"
else
    echo "❌ Database migrations failed. Please check the error above."
    exit 1
fi

echo ""
echo "🎉 Setup Complete! Your application is ready to run."
echo ""
echo "📱 To start the mobile app:"
echo "   cd apps/mobile && npm start"
echo ""
echo "🔧 To start the backend API:"
echo "   make dev"
echo ""
echo "🌐 To start the web version:"
echo "   cd apps/mobile && npm run web"
echo ""
echo "📊 Infrastructure status:"
echo "   - PostgreSQL: localhost:5433"
echo "   - Redis: localhost:6379"
echo "   - Backend API: localhost:8080"
echo ""
echo "🚀 Happy coding!"
