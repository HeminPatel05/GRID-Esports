-- PostgreSQL initialization script for GridPulse Pro
-- This script runs when the PostgreSQL container starts

-- Create database if it doesn't exist
SELECT 'CREATE DATABASE gridpulse'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'gridpulse')\gexec

-- Connect to the gridpulse database
\c gridpulse;

-- Create extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_stat_statements";

-- Create a user for the application (optional, for production use)
-- CREATE USER gridpulse_user WITH PASSWORD 'gridpulse_password';
-- GRANT ALL PRIVILEGES ON DATABASE gridpulse TO gridpulse_user;

-- Set timezone
SET timezone = 'UTC';

-- Log initialization
SELECT 'GridPulse Pro database initialized successfully' as status;
