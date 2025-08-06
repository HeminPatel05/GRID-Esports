-- Initial database schema for GridPulse Pro
-- Migration: 001_initial_schema.sql

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Series complete analysis table
CREATE TABLE series_complete_analysis (
    series_id VARCHAR(100) PRIMARY KEY,
    tournament_id VARCHAR(100),
    title_id VARCHAR(100),
    start_time_scheduled TIMESTAMP,
    start_time_actual TIMESTAMP,
    end_time TIMESTAMP,
    
    -- Team and result data
    team_a_id VARCHAR(100),
    team_b_id VARCHAR(100),
    winner_team_id VARCHAR(100),
    series_score VARCHAR(10), -- "2-1", "3-0", etc.
    
    -- File availability tracking
    grid_state_available BOOLEAN DEFAULT false,
    grid_events_available BOOLEAN DEFAULT false,
    riot_gamh_available BOOLEAN DEFAULT false,
    riot_livestats_available BOOLEAN DEFAULT false,
    riot_rofl_available BOOLEAN DEFAULT false,
    
    -- Analysis status
    basic_analysis_complete BOOLEAN DEFAULT false,
    advanced_analysis_complete BOOLEAN DEFAULT false,
    
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Post-game analysis cache
CREATE TABLE post_game_analysis (
    series_id VARCHAR(100) PRIMARY KEY,
    
    -- Statistical summaries
    team_a_stats JSONB,
    team_b_stats JSONB,
    player_stats JSONB,
    
    -- Advanced analytics
    economic_analysis JSONB,
    tactical_analysis JSONB,
    performance_highlights JSONB,
    
    -- Data verification
    data_quality_score DECIMAL(3,2),
    verification_report JSONB,
    
    -- Generated content
    match_summary TEXT,
    key_moments JSONB,
    statistical_insights JSONB,
    
    created_at TIMESTAMP DEFAULT NOW()
);

-- File download tracking
CREATE TABLE downloaded_files (
    series_id VARCHAR(100) NOT NULL,
    file_type VARCHAR(50) NOT NULL,
    file_size_bytes BIGINT,
    download_url TEXT,
    downloaded_at TIMESTAMP DEFAULT NOW(),
    analysis_status VARCHAR(20) DEFAULT 'pending',
    
    PRIMARY KEY (series_id, file_type)
);

-- User analytics and preferences
CREATE TABLE user_analytics_preferences (
    user_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Following preferences
    followed_teams JSONB,
    followed_players JSONB,
    followed_tournaments JSONB,
    
    -- Notification settings
    live_match_alerts BOOLEAN DEFAULT true,
    post_game_reports BOOLEAN DEFAULT true,
    player_milestone_alerts BOOLEAN DEFAULT false,
    tournament_bracket_updates BOOLEAN DEFAULT true,
    
    -- Analysis preferences
    preferred_statistics JSONB,
    chart_preferences JSONB,
    export_preferences JSONB,
    
    -- Usage analytics
    total_matches_viewed INTEGER DEFAULT 0,
    total_reports_generated INTEGER DEFAULT 0,
    favorite_analysis_type VARCHAR(50),
    
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Operational tables
CREATE TABLE job_runs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    job_name TEXT NOT NULL,
    status TEXT NOT NULL, -- success|failed|running
    started_at TIMESTAMP NOT NULL DEFAULT now(),
    finished_at TIMESTAMP
);

CREATE TABLE ws_cursors (
    series_id VARCHAR(100) PRIMARY KEY,
    last_event_id VARCHAR(100),
    last_offset BIGINT DEFAULT 0,
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE series_live_snapshots (
    id BIGSERIAL PRIMARY KEY,
    series_id VARCHAR(100) NOT NULL,
    snapshot JSONB NOT NULL,
    at TIMESTAMP NOT NULL DEFAULT now()
);

-- Indexes for performance
CREATE INDEX idx_series_tournament ON series_complete_analysis(tournament_id);
CREATE INDEX idx_series_times ON series_complete_analysis(start_time_scheduled, end_time);
CREATE INDEX idx_series_winner ON series_complete_analysis(winner_team_id);
CREATE INDEX idx_series_teams ON series_complete_analysis(team_a_id, team_b_id);

CREATE INDEX idx_pga_quality ON post_game_analysis(data_quality_score);
CREATE INDEX idx_pga_created ON post_game_analysis(created_at);

CREATE INDEX idx_df_series ON downloaded_files(series_id);
CREATE INDEX idx_df_status ON downloaded_files(analysis_status);

CREATE INDEX idx_user_prefs_updated_at ON user_analytics_preferences(updated_at);

CREATE INDEX idx_job_runs_status ON job_runs(status);
CREATE INDEX idx_job_runs_started ON job_runs(started_at);

CREATE INDEX idx_snapshots_series_time ON series_live_snapshots(series_id, at DESC);

-- Update trigger for updated_at columns
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_series_complete_analysis_updated_at 
    BEFORE UPDATE ON series_complete_analysis 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_analytics_preferences_updated_at 
    BEFORE UPDATE ON user_analytics_preferences 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
