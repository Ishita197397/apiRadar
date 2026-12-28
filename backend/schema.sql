CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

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
    last_enqueued_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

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

CREATE INDEX idx_history_endpoint_checked
ON monitoring_history (endpoint_id, checked_at DESC);

CREATE INDEX idx_history_checked_at
ON monitoring_history (checked_at DESC);