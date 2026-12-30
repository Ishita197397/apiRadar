CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    is_verified BOOLEAN DEFAULT FALSE NOT NULL,
    verification_token VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE users ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT FALSE NOT NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS verification_token VARCHAR(255);

CREATE TABLE IF NOT EXISTS endpoints (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    url TEXT NOT NULL,
    interval_seconds INTEGER DEFAULT 60 NOT NULL,
    method VARCHAR(10) DEFAULT 'GET' NOT NULL,
    expected_status_code INTEGER DEFAULT 200 NOT NULL,
    timeout_ms INTEGER DEFAULT 10000 NOT NULL,
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    failure_threshold INTEGER DEFAULT 3 NOT NULL,
    latency_threshold_ms INTEGER DEFAULT 1000 NOT NULL,
    latency_failure_threshold INTEGER DEFAULT 2 NOT NULL,
    consecutive_failures INTEGER DEFAULT 0 NOT NULL,
    consecutive_slow_checks INTEGER DEFAULT 0 NOT NULL,
    last_enqueued_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Ensure columns exist if table was already created previously
ALTER TABLE endpoints ADD COLUMN IF NOT EXISTS failure_threshold INTEGER DEFAULT 3 NOT NULL;
ALTER TABLE endpoints ADD COLUMN IF NOT EXISTS latency_threshold_ms INTEGER DEFAULT 1000 NOT NULL;
ALTER TABLE endpoints ADD COLUMN IF NOT EXISTS latency_failure_threshold INTEGER DEFAULT 2 NOT NULL;
ALTER TABLE endpoints ADD COLUMN IF NOT EXISTS consecutive_failures INTEGER DEFAULT 0 NOT NULL;
ALTER TABLE endpoints ADD COLUMN IF NOT EXISTS consecutive_slow_checks INTEGER DEFAULT 0 NOT NULL;

-- Partial index for active endpoints to optimize scheduler queries
CREATE INDEX IF NOT EXISTS idx_endpoints_active ON endpoints(id) WHERE is_active = TRUE;

CREATE TABLE IF NOT EXISTS monitoring_history (
    id BIGSERIAL PRIMARY KEY,

    endpoint_id INTEGER NOT NULL
        REFERENCES endpoints(id)
        ON DELETE CASCADE,

    status VARCHAR(10) NOT NULL
        CHECK (status IN ('up', 'down')),

    status_code INTEGER,

    response_time_ms INTEGER,

    checked_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    error_type VARCHAR(50),

    error TEXT
);

CREATE INDEX IF NOT EXISTS idx_history_endpoint_checked
ON monitoring_history (endpoint_id, checked_at DESC);

CREATE INDEX IF NOT EXISTS idx_history_checked_at
ON monitoring_history (checked_at DESC);

CREATE TABLE IF NOT EXISTS incidents (
    id SERIAL PRIMARY KEY,
    endpoint_id INTEGER NOT NULL REFERENCES endpoints(id) ON DELETE CASCADE,
    incident_type VARCHAR(30) NOT NULL CHECK (incident_type IN ('OUTAGE', 'HIGH_LATENCY')),
    status VARCHAR(20) NOT NULL CHECK (status IN ('ONGOING', 'RESOLVED')),
    started_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    resolved_at TIMESTAMP WITH TIME ZONE,
    last_observed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    details TEXT
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_ongoing_incident 
ON incidents (endpoint_id, incident_type) 
WHERE status = 'ONGOING';