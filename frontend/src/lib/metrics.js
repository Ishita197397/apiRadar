const RANGE_MS = {
  '24h': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
  '30d': 30 * 24 * 60 * 60 * 1000,
};

export function filterChecksByTimeRange(checks, range) {
  const cutoff = Date.now() - RANGE_MS[range];
  return checks.filter((c) => new Date(c.checked_at).getTime() >= cutoff);
}

export function getEndpointHealthState(endpoint, checks, incidents) {
  if (!endpoint.is_active) return 'paused';

  const ongoingOutage = incidents.some(
    (inc) => inc.endpoint_id === endpoint.id && inc.status === 'ONGOING' && inc.incident_type === 'OUTAGE'
  );
  if (ongoingOutage) return 'down';

  const ongoingLatency = incidents.some(
    (inc) =>
      inc.endpoint_id === endpoint.id && inc.status === 'ONGOING' && inc.incident_type === 'HIGH_LATENCY'
  );

  const sorted = [...checks].sort(
    (a, b) => new Date(b.checked_at).getTime() - new Date(a.checked_at).getTime()
  );
  const latest = sorted[0];

  if (!latest) return 'pending';
  if (latest.status === 'down') return 'down';
  if (
    ongoingLatency ||
    (latest.response_time_ms !== null && latest.response_time_ms > (endpoint.latency_threshold_ms || 1000))
  ) {
    return 'degraded';
  }
  return 'healthy';
}

export function computeChecksStats(checks) {
  if (checks.length === 0) {
    return {
      uptimePct: null,
      avgLatencyMs: null,
      minLatencyMs: null,
      maxLatencyMs: null,
      failureRatePct: null,
      totalChecks: 0,
    };
  }

  const upCount = checks.filter((c) => c.status === 'up').length;
  const uptimePct = Number(((upCount / checks.length) * 100).toFixed(2));
  const failureRatePct = Number((((checks.length - upCount) / checks.length) * 100).toFixed(2));

  const latencies = checks
    .filter((c) => c.status === 'up' && typeof c.response_time_ms === 'number')
    .map((c) => c.response_time_ms);

  if (latencies.length === 0) {
    return {
      uptimePct,
      avgLatencyMs: null,
      minLatencyMs: null,
      maxLatencyMs: null,
      failureRatePct,
      totalChecks: checks.length,
    };
  }

  const sum = latencies.reduce((acc, v) => acc + v, 0);
  return {
    uptimePct,
    avgLatencyMs: Math.round(sum / latencies.length),
    minLatencyMs: Math.min(...latencies),
    maxLatencyMs: Math.max(...latencies),
    failureRatePct,
    totalChecks: checks.length,
  };
}

export function buildTimeSeriesBuckets(allChecks, range) {
  const filtered = filterChecksByTimeRange(allChecks, range);
  if (filtered.length === 0) return [];

  const now = Date.now();
  const span = RANGE_MS[range];
  const bucketCount = range === '24h' ? 24 : range === '7d' ? 28 : 30;
  const bucketSize = span / bucketCount;
  const start = now - span;

  const buckets = Array.from({ length: bucketCount }, () => []);
  for (const check of filtered) {
    const t = new Date(check.checked_at).getTime();
    const idx = Math.min(bucketCount - 1, Math.max(0, Math.floor((t - start) / bucketSize)));
    buckets[idx].push(check);
  }

  const points = [];
  for (let i = 0; i < bucketCount; i++) {
    const bucketChecks = buckets[i];
    if (bucketChecks.length === 0) continue;

    const bucketTs = start + (i + 0.5) * bucketSize;
    const d = new Date(bucketTs);
    const label =
      range === '24h'
        ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
        : d.toLocaleDateString([], { month: 'short', day: 'numeric' });
    const fullLabel = d.toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });

    const stats = computeChecksStats(bucketChecks);
    points.push({
      timestamp: bucketTs,
      label,
      fullLabel,
      uptimePct: stats.uptimePct ?? 0,
      avgLatencyMs: stats.avgLatencyMs ?? 0,
      minLatencyMs: stats.minLatencyMs ?? 0,
      maxLatencyMs: stats.maxLatencyMs ?? 0,
      sampleCount: bucketChecks.length,
    });
  }

  return points;
}

export function formatRelativeTime(iso) {
  if (!iso) return 'Never';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

export function formatDuration(startIso, endIso) {
  const start = new Date(startIso).getTime();
  const end = endIso ? new Date(endIso).getTime() : Date.now();
  const sec = Math.max(0, Math.floor((end - start) / 1000));
  if (sec < 60) return `${sec}s`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ${sec % 60}s`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ${min % 60}m`;
  const days = Math.floor(hr / 24);
  return `${days}d ${hr % 24}h`;
}

export function formatTimestamp(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}
