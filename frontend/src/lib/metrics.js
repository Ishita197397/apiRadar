const RANGES = {
  '24h': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
  '30d': 30 * 24 * 60 * 60 * 1000,
};

export function checksInRange(checks = [], range = '24h') {
  const cutoff = Date.now() - RANGES[range];
  return checks.filter((check) => new Date(check.checked_at).getTime() >= cutoff);
}

export function computeStats(checks = []) {
  if (!checks.length) {
    return { uptimePct: null, avgLatencyMs: null, minLatencyMs: null, maxLatencyMs: null, totalChecks: 0 };
  }
  const up = checks.filter((check) => check.status === 'up').length;
  const latencies = checks
    .filter((check) => check.status === 'up' && check.response_time_ms != null && Number.isFinite(Number(check.response_time_ms)))
    .map((check) => Number(check.response_time_ms));
  return {
    uptimePct: Number(((up / checks.length) * 100).toFixed(2)),
    avgLatencyMs: latencies.length ? Math.round(latencies.reduce((sum, value) => sum + value, 0) / latencies.length) : null,
    minLatencyMs: latencies.length ? Math.min(...latencies) : null,
    maxLatencyMs: latencies.length ? Math.max(...latencies) : null,
    totalChecks: checks.length,
  };
}

export function endpointState(endpoint, checks = [], incidents = []) {
  if (!endpoint.is_active) return 'paused';
  if (incidents.some((item) => item.endpoint_id === endpoint.id && item.status === 'ONGOING' && item.incident_type === 'OUTAGE')) return 'down';
  const latest = [...checks].sort((a, b) => new Date(b.checked_at) - new Date(a.checked_at))[0];
  if (!latest) return 'pending';
  if (latest.status === 'down') return 'down';
  const slowIncident = incidents.some((item) => item.endpoint_id === endpoint.id && item.status === 'ONGOING' && item.incident_type === 'HIGH_LATENCY');
  if (slowIncident || Number(latest.response_time_ms) > Number(endpoint.latency_threshold_ms || 1000)) return 'degraded';
  return 'healthy';
}

export function formatTime(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function relativeTime(value) {
  if (!value) return 'Never';
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}
