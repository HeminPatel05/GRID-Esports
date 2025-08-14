# GridPulse Pro - Professional Esports Analytics Platform

## Project Overview

**GridPulse Pro** is a comprehensive esports analytics platform that leverages GRID's complete API ecosystem to deliver real-time analysis, historical insights, tournament intelligence, and post-game data visualization for serious esports fans and professionals.

## Architecture

- **Frontend**: React Native (iOS & Android)
- **Backend**: Go with Fiber framework
- **Database**: PostgreSQL
- **Cache**: Redis
- **Data Provider**: GRID Platform (5 APIs)
- **Real-time**: WebSocket bridge (GRID → Server → Mobile)

## GRID API Integration

1. **Central Data API** - Static data: teams, tournaments, schedules
2. **Series State API** - Current match states
3. **Series Events API** - Real-time WebSocket events
4. **Stats Feed API** - Historical aggregated statistics
5. **File Download API** - Post-game comprehensive data files

## Quick Start

### Prerequisites
- Go 1.21+
- Node.js 18+
- Docker & Docker Compose
- PostgreSQL 16
- Redis 7

### Local Development

1. **Clone and setup**
   ```bash
   git clone <repository>
   cd gridpulse
   cp .env.example .env.local
   # Edit .env.local with your GRID API key
   ```

2. **Start infrastructure**
   ```bash
   make infra
   ```

3. **Run migrations**
   ```bash
   make migrate
   ```

4. **Start backend**
   ```bash
   make dev
   ```

5. **Start mobile app**
   ```bash
   cd apps/mobile
   yarn install
   yarn start
   ```

### Environment Variables

```bash
# GRID API Configuration
GRID_API_KEY=your_api_key_here
GRID_PLATFORM=open  # or closed

# Database
PG_URL=postgres://postgres:postgres@localhost:5432/gridpulse

# Cache
REDIS_URL=redis://localhost:6379/0

# Backend
API_PORT=8080
LOG_LEVEL=debug
```

## Project Structure

```
gridpulse/
├── apps/
│   ├── mobile/                 # React Native app
│   └── api/                    # Go backend
├── packages/
│   ├── proto/                  # Shared types/schemas
│   └── ui/                     # Shared UI components
├── deploy/
│   ├── docker/                 # Dockerfiles
│   └── scripts/                # CI/CD scripts
└── docs/                       # Documentation
```

## Development Commands

```bash
make dev           # Run backend with live reload
make test          # Run all tests
make lint          # Lint Go and TypeScript
make migrate       # Apply database migrations
make seed          # Seed test data
make build         # Build all applications
```

## API Endpoints

### Live Data
- `GET /v1/series/live` - Live series list
- `GET /v1/series/{id}` - Series details
- `GET /v1/series/{id}/enriched` - Enhanced live data

### Analytics
- `GET /v1/tournaments/{id}/intelligence` - Tournament analysis
- `GET /v1/players/{id}/profile` - Player profiles
- `GET /v1/series/{id}/report` - Post-game reports

### Real-time
- `GET /v1/rt/connect` - WebSocket connection for live updates

## Features

- **Real-time Match Analysis** - Live statistics and insights
- **Tournament Intelligence** - Complete bracket and leaderboard tracking
- **Post-Game Analysis** - Comprehensive match breakdowns with data verification
- **Player Analytics** - Career statistics and trend analysis
- **Professional Exports** - PDF, CSV, Excel reports
- **Offline Support** - Cached data for mobile app

## Contributing

1. Follow Go and TypeScript coding standards
2. Write tests for new features
3. Update documentation for API changes
4. Use conventional commit messages

## License

Proprietary - All rights reserved
