const NOW = Date.now();
const MIN = 60 * 1000;
const HOUR = 60 * MIN;

function isoAgo(msAgo) {
  return new Date(NOW - msAgo).toISOString();
}

export const DEMO_ENDPOINTS = [
  {
    id: 101,
    name: 'Users Service API',
    url: 'https://api.example.com/users',
    interval_seconds: 60,
    method: 'GET',
    expected_status_code: 200,
    timeout_ms: 10000,
    is_active: true,
    failure_threshold: 3,
    latency_threshold_ms: 1000,
    latency_failure_threshold: 2,
    consecutive_failures: 0,
    consecutive_slow_checks: 0,
    last_enqueued_at: isoAgo(1 * MIN),
    created_at: isoAgo(32 * 24 * HOUR),
    updated_at: isoAgo(1 * MIN),
  },
  {
    id: 102,
    name: 'Auth Token Exchange',
    url: 'https://api.example.com/auth',
    interval_seconds: 60,
    method: 'POST',
    expected_status_code: 200,
    timeout_ms: 8000,
    is_active: true,
    failure_threshold: 3,
    latency_threshold_ms: 800,
    latency_failure_threshold: 2,
    consecutive_failures: 0,
    consecutive_slow_checks: 2,
    last_enqueued_at: isoAgo(1 * MIN),
    created_at: isoAgo(28 * 24 * HOUR),
    updated_at: isoAgo(1 * MIN),
  },
  {
    id: 103,
    name: 'Products Catalog',
    url: 'https://api.example.com/products',
    interval_seconds: 120,
    method: 'GET',
    expected_status_code: 200,
    timeout_ms: 10000,
    is_active: true,
    failure_threshold: 3,
    latency_threshold_ms: 1000,
    latency_failure_threshold: 2,
    consecutive_failures: 0,
    consecutive_slow_checks: 0,
    last_enqueued_at: isoAgo(2 * MIN),
    created_at: isoAgo(21 * 24 * HOUR),
    updated_at: isoAgo(2 * MIN),
  },
  {
    id: 104,
    name: 'Billing Webhooks',
    url: 'https://api.example.com/billing/webhooks',
    interval_seconds: 60,
    method: 'POST',
    expected_status_code: 202,
    timeout_ms: 10000,
    is_active: true,
    failure_threshold: 3,
    latency_threshold_ms: 1000,
    latency_failure_threshold: 2,
    consecutive_failures: 4,
    consecutive_slow_checks: 0,
    last_enqueued_at: isoAgo(1 * MIN),
    created_at: isoAgo(14 * 24 * HOUR),
    updated_at: isoAgo(1 * MIN),
  },
  {
    id: 105,
    name: 'Search Indexer',
    url: 'https://api.example.com/search',
    interval_seconds: 300,
    method: 'HEAD',
    expected_status_code: 200,
    timeout_ms: 12000,
    is_active: false,
    failure_threshold: 3,
    latency_threshold_ms: 1000,
    latency_failure_threshold: 2,
    consecutive_failures: 0,
    consecutive_slow_checks: 0,
    last_enqueued_at: isoAgo(3 * HOUR),
    created_at: isoAgo(10 * 24 * HOUR),
    updated_at: isoAgo(3 * HOUR),
  },
];

function buildDemoHistory() {
  const result = {};
  let nextId = 10000;

  const offsetsMinutes = [];
  for (let m = 0; m < 24 * 60; m += 30) {
    offsetsMinutes.push(m);
  }
  for (let m = 24 * 60 + 360; m <= 30 * 24 * 60; m += 360) {
    offsetsMinutes.push(m);
  }

  for (const ep of DEMO_ENDPOINTS) {
    const checks = [];
    for (let i = 0; i < offsetsMinutes.length; i++) {
      const m = offsetsMinutes[i];
      const wave = Math.sin(i * 0.45 + ep.id) * 18 + Math.cos(i * 0.19) * 10;

      let status = 'up';
      let statusCode = ep.expected_status_code;
      let latency = 140;
      let errorType = null;
      let error = null;

      if (ep.id === 101) {
        latency = Math.round(118 + wave);
      } else if (ep.id === 102) {
        if (m <= 90) {
          latency = Math.round(1120 + (i % 3) * 95);
          errorType = 'latency_threshold_exceeded';
        } else {
          latency = Math.round(165 + wave);
        }
      } else if (ep.id === 103) {
        if (m >= 4 * 24 * 60 && m <= 4 * 24 * 60 + 360) {
          status = 'down';
          statusCode = 502;
          latency = 420;
          errorType = 'unexpected_status_code';
          error = 'Expected HTTP 200, received HTTP 502 Bad Gateway';
        } else {
          latency = Math.round(195 + wave * 1.4);
        }
      } else if (ep.id === 104) {
        if (m <= 30) {
          status = 'down';
          statusCode = 503;
          latency = 10000;
          errorType = 'timeout_exceeded';
          error = 'Request timed out after 10000ms (upstream 503 Service Unavailable)';
        } else if (m >= 11 * 24 * 60 && m <= 11 * 24 * 60 + 360) {
          status = 'down';
          statusCode = 500;
          latency = 310;
          errorType = 'unexpected_status_code';
          error = 'Expected HTTP 202, received HTTP 500 Internal Server Error';
        } else {
          latency = Math.round(240 + wave * 1.3);
        }
      } else if (ep.id === 105) {
        if (m < 180) continue;
        latency = Math.round(92 + wave * 0.8);
      }

      checks.push({
        id: nextId++,
        endpoint_id: ep.id,
        status,
        status_code: statusCode,
        response_time_ms: latency,
        checked_at: isoAgo(m * MIN),
        error_type: errorType,
        error,
      });
    }
    result[ep.id] = checks;
  }

  return result;
}

export const DEMO_HISTORY = buildDemoHistory();

export const DEMO_INCIDENTS = [
  {
    id: 501,
    endpoint_id: 104,
    incident_type: 'OUTAGE',
    status: 'ONGOING',
    started_at: isoAgo(22 * MIN),
    resolved_at: null,
    last_observed_at: isoAgo(1 * MIN),
    details: 'Request timed out after 10000ms (4 consecutive failed checks; upstream returning HTTP 503)',
  },
  {
    id: 502,
    endpoint_id: 102,
    incident_type: 'HIGH_LATENCY',
    status: 'ONGOING',
    started_at: isoAgo(65 * MIN),
    resolved_at: null,
    last_observed_at: isoAgo(1 * MIN),
    details: 'Response time 1215ms exceeded configured 800ms threshold for 2+ consecutive checks',
  },
  {
    id: 498,
    endpoint_id: 103,
    incident_type: 'OUTAGE',
    status: 'RESOLVED',
    started_at: isoAgo(4 * 24 * HOUR + 30 * MIN),
    resolved_at: isoAgo(4 * 24 * HOUR),
    last_observed_at: isoAgo(4 * 24 * HOUR),
    details: 'Expected HTTP 200, received HTTP 502 Bad Gateway during upstream deployment',
  },
  {
    id: 491,
    endpoint_id: 104,
    incident_type: 'OUTAGE',
    status: 'RESOLVED',
    started_at: isoAgo(11 * 24 * HOUR + 45 * MIN),
    resolved_at: isoAgo(11 * 24 * HOUR),
    last_observed_at: isoAgo(11 * 24 * HOUR),
    details: 'Expected HTTP 202, received HTTP 500 Internal Server Error',
  },
];

export const DEMO_ACTIVITY = [
  {
    id: 'act-1',
    type: 'INCIDENT_CREATED',
    title: 'Incident #501 created (OUTAGE)',
    detail: 'Billing Webhooks failed 3 consecutive checks (timeout after 10000ms).',
    timestamp: isoAgo(22 * MIN),
    endpointId: 104,
    endpointName: 'Billing Webhooks',
    severity: 'critical',
  },
  {
    id: 'act-2',
    type: 'ENDPOINT_UNHEALTHY',
    title: 'Endpoint became unhealthy',
    detail: 'https://api.example.com/billing/webhooks returned HTTP 503 / timeout.',
    timestamp: isoAgo(25 * MIN),
    endpointId: 104,
    endpointName: 'Billing Webhooks',
    severity: 'critical',
  },
  {
    id: 'act-3',
    type: 'HIGH_LATENCY',
    title: 'High latency detected',
    detail: 'Auth Token Exchange averaged 1,215ms (threshold: 800ms). Incident #502 opened.',
    timestamp: isoAgo(65 * MIN),
    endpointId: 102,
    endpointName: 'Auth Token Exchange',
    severity: 'warning',
  },
  {
    id: 'act-4',
    type: 'NOTIFICATION_FAILED',
    title: 'Notification delivery failed',
    detail: 'SMTP relay returned 421 temporary rate limit for alert on Incident #502 (retrying via BullMQ).',
    timestamp: isoAgo(64 * MIN),
    endpointId: 102,
    endpointName: 'Auth Token Exchange',
    severity: 'warning',
  },
  {
    id: 'act-5',
    type: 'ENDPOINT_PAUSED',
    title: 'Monitoring paused',
    detail: 'Scheduled checks paused for Search Indexer (HEAD https://api.example.com/search).',
    timestamp: isoAgo(3 * HOUR),
    endpointId: 105,
    endpointName: 'Search Indexer',
    severity: 'info',
  },
  {
    id: 'act-6',
    type: 'INCIDENT_RESOLVED',
    title: 'Incident #498 resolved',
    detail: 'Products Catalog recovered to HTTP 200 (195ms) after 30m outage.',
    timestamp: isoAgo(4 * 24 * HOUR),
    endpointId: 103,
    endpointName: 'Products Catalog',
    severity: 'resolved',
  },
  {
    id: 'act-7',
    type: 'ENDPOINT_ADDED',
    title: 'Endpoint added',
    detail: 'Search Indexer registered with 300s interval and HEAD check.',
    timestamp: isoAgo(10 * 24 * HOUR),
    endpointId: 105,
    endpointName: 'Search Indexer',
    severity: 'info',
  },
];
