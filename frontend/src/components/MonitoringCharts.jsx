import { computeStats } from '../lib/metrics.js';

const CHART_RANGE_MS = { '24h': 24 * 60 * 60 * 1000, '7d': 7 * 24 * 60 * 60 * 1000, '30d': 30 * 24 * 60 * 60 * 1000 };
const CHART_BUCKET_MS = { '24h': 60 * 60 * 1000, '7d': 6 * 60 * 60 * 1000, '30d': 24 * 60 * 60 * 1000 };

function createChartBuckets(checks, range) {
  const duration = CHART_RANGE_MS[range] || CHART_RANGE_MS['24h'];
  const bucketDuration = CHART_BUCKET_MS[range] || CHART_BUCKET_MS['24h'];
  const now = Date.now();
  const start = now - duration;
  const count = Math.ceil(duration / bucketDuration);
  const buckets = Array.from({ length: count }, (_, index) => ({
    time: start + index * bucketDuration,
    totalChecks: 0,
    successfulChecks: 0,
    latencyTotal: 0,
    latencyCount: 0,
  }));

  checks.forEach((check) => {
    const checkedAt = new Date(check.checked_at).getTime();
    const index = Math.floor((checkedAt - start) / bucketDuration);
    if (!Number.isFinite(checkedAt) || index < 0 || index >= buckets.length) return;
    const bucket = buckets[index];
    bucket.totalChecks += 1;
    if (check.status === 'up') bucket.successfulChecks += 1;
    if (check.response_time_ms != null && Number.isFinite(Number(check.response_time_ms))) {
      bucket.latencyTotal += Number(check.response_time_ms);
      bucket.latencyCount += 1;
    }
  });

  return buckets.map((bucket) => ({
    ...bucket,
    uptimePct: bucket.totalChecks ? bucket.successfulChecks / bucket.totalChecks * 100 : null,
    avgLatencyMs: bucket.latencyCount ? bucket.latencyTotal / bucket.latencyCount : null,
  }));
}

function chartTimeLabel(timestamp, range) {
  const options = range === '24h'
    ? { hour: 'numeric', minute: '2-digit' }
    : { month: 'short', day: 'numeric' };
  return new Date(timestamp).toLocaleString([], options);
}

function chartAxisLabels(buckets, range) {
  if (!buckets.length) return [];
  return [0, Math.floor((buckets.length - 1) / 3), Math.floor((buckets.length - 1) * 2 / 3), buckets.length - 1]
    .filter((index, position, indexes) => indexes.indexOf(index) === position)
    .map((index) => chartTimeLabel(buckets[index].time, range));
}

export function UptimeChart({ checks, range }) {
  const buckets = createChartBuckets(checks, range);
  const average = computeStats(checks).uptimePct;
  const hasData = buckets.some((bucket) => bucket.totalChecks > 0);
  return (
    <section className="panel dashboard-graph-panel">
      <div className="panel-heading graph-heading"><div><p className="eyebrow">AVAILABILITY</p><h2>Uptime history</h2></div><span className="graph-summary">Period avg <strong>{average === null ? '—' : `${average.toFixed(2)}%`}</strong></span></div>
      <div className="graph-layout">
        <div className="graph-y-axis" aria-hidden="true"><span>100%</span><span>50%</span><span>0%</span></div>
        <div>
          <div className="graph-plot uptime-plot" role="img" aria-label={`Uptime history for the last ${range}`}>
            <div className="graph-grid-lines" aria-hidden="true"><i /><i /><i /></div>
            {hasData ? <div className="uptime-bars">{buckets.map((bucket, index) => {
              if (!bucket.totalChecks) return <span className="uptime-bar-slot" key={index} />;
              const statusClass = bucket.uptimePct < 90 ? 'uptime-bar-down' : bucket.uptimePct < 100 ? 'uptime-bar-partial' : '';
              return <span className="uptime-bar-slot" key={index}><i className={`uptime-bar ${statusClass}`} style={{ height: `${Math.max(bucket.uptimePct, 1.5)}%` }} title={`${bucket.uptimePct.toFixed(1)}% uptime · ${bucket.totalChecks} checks · ${chartTimeLabel(bucket.time, range)}`} /></span>;
            })}</div> : <span className="graph-no-data">No checks in this time range</span>}
          </div>
          <div className="graph-x-axis">{chartAxisLabels(buckets, range).map((label, index) => <span key={`${label}-${index}`}>{label}</span>)}</div>
        </div>
      </div>
    </section>
  );
}

export function LatencyChart({ checks, range }) {
  const buckets = createChartBuckets(checks, range);
  const latencies = checks
    .filter((check) => check.response_time_ms != null && Number.isFinite(Number(check.response_time_ms)))
    .map((check) => Number(check.response_time_ms));
  const min = latencies.length ? Math.min(...latencies) : null;
  const max = latencies.length ? Math.max(...latencies) : null;
  const average = latencies.length ? Math.round(latencies.reduce((sum, value) => sum + value, 0) / latencies.length) : null;
  const chartMax = Math.max(max || 0, 1);
  const points = buckets.flatMap((bucket, index) => bucket.avgLatencyMs === null ? [] : [{
    x: buckets.length === 1 ? 500 : index / (buckets.length - 1) * 1000,
    y: 185 - bucket.avgLatencyMs / chartMax * 165,
    value: bucket.avgLatencyMs,
    time: bucket.time,
  }]);
  const path = points.map((point, index) => `${index ? 'L' : 'M'} ${point.x} ${point.y}`).join(' ');
  const axisLabels = chartAxisLabels(buckets, range);
  return (
    <section className="panel dashboard-graph-panel">
      <div className="panel-heading graph-heading"><div><p className="eyebrow">RESPONSE TIME</p><h2>Latency history</h2></div><div className="graph-stat-summary"><span>MIN <strong>{min === null ? '—' : `${min}ms`}</strong></span><span>AVG <strong>{average === null ? '—' : `${average}ms`}</strong></span><span>MAX <strong>{max === null ? '—' : `${max}ms`}</strong></span></div></div>
      <div className="graph-layout">
        <div className="graph-y-axis" aria-hidden="true"><span>{Math.round(chartMax)}ms</span><span>{Math.round(chartMax / 2)}ms</span><span>0ms</span></div>
        <div>
          <div className="graph-plot latency-plot" role="img" aria-label={`Average response latency for the last ${range}`}>
            <div className="graph-grid-lines" aria-hidden="true"><i /><i /><i /></div>
            {points.length ? <svg className="latency-line-chart" viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true">
              {points.length > 1 && <path d={path} />}
              {points.map((point, index) => <circle key={`${point.time}-${index}`} cx={point.x} cy={point.y} r="4"><title>{Math.round(point.value)}ms · {chartTimeLabel(point.time, range)}</title></circle>)}
            </svg> : <span className="graph-no-data">No latency data in this time range</span>}
          </div>
          <div className="graph-x-axis">{axisLabels.map((label, index) => <span key={`${label}-${index}`}>{label}</span>)}</div>
        </div>
      </div>
    </section>
  );
}
