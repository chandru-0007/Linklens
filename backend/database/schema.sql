-- Database schema for LinkLens

-- Drop tables if they exist
DROP TABLE IF EXISTS clicks;
DROP TABLE IF EXISTS urls;

-- Table to store shortened URLs
CREATE TABLE urls (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    short_code TEXT UNIQUE NOT NULL,
    original_url TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    total_clicks INTEGER DEFAULT 0,
    expires_at DATETIME,
    password TEXT -- hashed password if protected
);

-- Table to store detailed analytics for each click
CREATE TABLE clicks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    short_code TEXT NOT NULL REFERENCES urls(short_code) ON DELETE CASCADE,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    ip_address TEXT,
    user_agent TEXT,
    browser TEXT,
    operating_system TEXT,
    country TEXT,
    referer TEXT
);

-- Indexes for performance optimization
CREATE INDEX idx_urls_short_code ON urls(short_code);
CREATE INDEX idx_clicks_short_code ON clicks(short_code);
CREATE INDEX idx_clicks_timestamp ON clicks(timestamp);
