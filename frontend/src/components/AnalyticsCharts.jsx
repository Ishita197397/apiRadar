import { useState } from 'react';

const TIME_RANGES = [
  { value: '24h', label: '24 hours' },
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
];

export function AnalyticsCharts({ points, stats, timeRange, onTimeRangeChange }) {
  const [hoverUptimeIdx, setHoverUptimeIdx] = useState(null);
  const [hoverLatencyIdx, setHoverLatencyIdx] = useState(null);

  const width = 560;
  const height = 190;
  const pad = { top: 16, right: 14, bottom: 28, left: 46 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const minUptimeVal = points.length > 0 ? Math.min(...points.map((p) => p.uptimePct)) : 100;
  const uptimeMinY = minUptimeVal >= 95 ? 95 : minUptimeVal >= 80 ? 80 : 0;
  const uptimeMaxY = 100;
  const uptimeSpanY = Math.max(1, uptimeMaxY - uptimeMinY);

  const maxLatencyVal =
    points.length > 0 ? Math.max(...points.map((p) => p.maxLatencyMs), 100) : 500;
  const latencyMaxY = Math.ceil((maxLatencyVal * 1.15) / 50) * 50;

  const xForIdx = (idx, total) =>
    total <= 1 ? pad.left + plotW / 2 : pad.left + (idx / (total - 1)) * plotW;

  const yForUptime = (val) =>
    pad.top + plotH - ((val - uptimeMinY) / uptimeSpanY) * plotH;

  const yForLatency = (val) =>
    pad.top + plotH - (Math.min(val, latencyMaxY) / latencyMaxY) * plotH;

  const uptimeLinePath =
    points.length > 1
      ? points
          .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xForIdx(i, points.length)} ${yForUptime(p.uptimePct)}`)
          .join(' ')
      : '';

  const latencyAvgPath =
    points.length > 1
      ? points
          .map(
            (p, i) =>
              `${i === 0 ? 'M' : 'L'} ${xForIdx(i, points.length)} ${yForLatency(p.avgLatencyMs)}`
          )
          .join(' ')
      : '';

  const latencyBandPath =
    points.length > 1
      ? [
          ...points.map(
            (p, i) =>
              `${i === 0 ? 'M' : 'L'} ${xForIdx(i, points.length)} ${yForLatency(p.maxLatencyMs)}`
          ),
          ...points
            .slice()
            .reverse()
            .map(
              (p, i) =>
                `L ${xForIdx(points.length - 1 - i, points.length)} ${yForLatency(p.minLatencyMs)}`
            ),
          'Z',
        ].join(' ')
      : '';

  const xLabelIndices =
    points.length <= 4
      ? points.map((_, i) => i)
      : [0, Math.floor(points.length / 3), Math.floor((2 * points.length) / 3), points.length - 1];

  return (
    <section aria-label="Analytics" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-[#f0f6fc]">
            Performance &amp; Availability Trends
          </h2>
          <p className="text-xs text-[#8b949e]">
            Historical uptime (%) and response time (ms) across monitored endpoints
          </p>
        </div>

        <div
          role="group"
          aria-label="Time range filter"
          className="inline-flex rounded-lg border border-[#222834] bg-[#0f131a] p-0.5 text-xs"
        >
          {TIME_RANGES.map((r) => (
            <button
              key={r.value}
              onClick={() => onTimeRangeChange(r.value)}
              className={`rounded-md px-3 py-1 font-medium transition ${
                timeRange === r.value
                  ? 'bg-[#1b2230] text-[#f0f6fc]'
                  : 'text-[#8b949e] hover:text-[#e6edf3]'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[#1f242d] bg-[#0f131a] p-4">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-xs font-semibold text-[#e6edf3]">Uptime History (%)</h3>
              <p className="text-[11px] text-[#7d8590]">
                Percentage of successful HTTP checks per bucket ({timeRange})
              </p>
            </div>
            <div className="text-right font-mono text-xs">
              <span className="text-[#8b949e]">Period avg: </span>
              <span className="font-semibold text-emerald-300">
                {stats.uptimePct !== null ? `${stats.uptimePct.toFixed(2)}%` : '—'}
              </span>
            </div>
          </div>

          {points.length === 0 ? (
            <div className="flex h-[190px] items-center justify-center rounded-lg border border-dashed border-[#222834] text-xs text-[#6e7681]">
              No monitoring checks recorded in the selected {timeRange} window.
            </div>
          ) : (
            <div className="relative">
              <svg
                viewBox={`0 0 ${width} ${height}`}
                className="h-[190px] w-full overflow-visible"
                onMouseLeave={() => setHoverUptimeIdx(null)}
              >
                {[uptimeMinY, uptimeMinY + uptimeSpanY / 2, uptimeMaxY].map((val) => {
                  const y = yForUptime(val);
                  return (
                    <g key={val}>
                      <line
                        x1={pad.left}
                        x2={width - pad.right}
                        y1={y}
                        y2={y}
                        stroke="#1c222d"
                        strokeDasharray="3 3"
                      />
                      <text
                        x={pad.left - 8}
                        y={y + 3}
                        textAnchor="end"
                        className="fill-[#6e7681] font-mono text-[10px]"
                      >
                        {val.toFixed(0)}%
                      </text>
                    </g>
                  );
                })}

                {xLabelIndices.map((idx) => (
                  <text
                    key={idx}
                    x={xForIdx(idx, points.length)}
                    y={height - 6}
                    textAnchor="middle"
                    className="fill-[#6e7681] font-mono text-[10px]"
                  >
                    {points[idx]?.label}
                  </text>
                ))}

                {uptimeLinePath && (
                  <path
                    d={uptimeLinePath}
                    fill="none"
                    stroke="#34d399"
                    strokeWidth={2}
                    strokeLinejoin="round"
                  />
                )}

                {points.map((p, i) => {
                  const cx = xForIdx(i, points.length);
                  const cy = yForUptime(p.uptimePct);
                  const isHovered = hoverUptimeIdx === i;
                  return (
                    <g key={p.timestamp}>
                      <rect
                        x={cx - plotW / Math.max(points.length, 1) / 2}
                        y={pad.top}
                        width={plotW / Math.max(points.length, 1)}
                        height={plotH}
                        fill="transparent"
                        onMouseEnter={() => setHoverUptimeIdx(i)}
                      />
                      <circle
                        cx={cx}
                        cy={cy}
                        r={isHovered ? 4.5 : points.length <= 1 ? 4 : 2}
                        className={p.uptimePct < 100 ? 'fill-amber-400' : 'fill-emerald-400'}
                      />
                    </g>
                  );
                })}
              </svg>

              {hoverUptimeIdx !== null && points[hoverUptimeIdx] && (
                <div className="mt-1 flex items-center justify-between rounded-md border border-[#222834] bg-[#0b0e14] px-2.5 py-1.5 font-mono text-[11px] text-[#c9d1d9]">
                  <span>{points[hoverUptimeIdx].fullLabel}</span>
                  <span>
                    Uptime:{' '}
                    <strong className="text-emerald-300">
                      {points[hoverUptimeIdx].uptimePct.toFixed(2)}%
                    </strong>{' '}
                    ({points[hoverUptimeIdx].sampleCount} checks)
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#1f242d] bg-[#0f131a] p-4">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-xs font-semibold text-[#e6edf3]">
                Response Time / Latency (ms)
              </h3>
              <p className="text-[11px] text-[#7d8590]">
                Average response time with min–max range ({timeRange})
              </p>
            </div>
            <div className="flex items-center gap-3 font-mono text-[11px]">
              <span className="text-[#8b949e]">
                Min:{' '}
                <strong className="text-[#e6edf3]">
                  {stats.minLatencyMs !== null ? `${stats.minLatencyMs}ms` : '—'}
                </strong>
              </span>
              <span className="text-[#8b949e]">
                Avg:{' '}
                <strong className="text-sky-300">
                  {stats.avgLatencyMs !== null ? `${stats.avgLatencyMs}ms` : '—'}
                </strong>
              </span>
              <span className="text-[#8b949e]">
                Max:{' '}
                <strong className="text-amber-300">
                  {stats.maxLatencyMs !== null ? `${stats.maxLatencyMs}ms` : '—'}
                </strong>
              </span>
            </div>
          </div>

          {points.length === 0 ? (
            <div className="flex h-[190px] items-center justify-center rounded-lg border border-dashed border-[#222834] text-xs text-[#6e7681]">
              No latency samples recorded in the selected {timeRange} window.
            </div>
          ) : (
            <div className="relative">
              <svg
                viewBox={`0 0 ${width} ${height}`}
                className="h-[190px] w-full overflow-visible"
                onMouseLeave={() => setHoverLatencyIdx(null)}
              >
                {[0, Math.round(latencyMaxY / 2), latencyMaxY].map((val) => {
                  const y = yForLatency(val);
                  return (
                    <g key={val}>
                      <line
                        x1={pad.left}
                        x2={width - pad.right}
                        y1={y}
                        y2={y}
                        stroke="#1c222d"
                        strokeDasharray="3 3"
                      />
                      <text
                        x={pad.left - 8}
                        y={y + 3}
                        textAnchor="end"
                        className="fill-[#6e7681] font-mono text-[10px]"
                      >
                        {val}ms
                      </text>
                    </g>
                  );
                })}

                {xLabelIndices.map((idx) => (
                  <text
                    key={idx}
                    x={xForIdx(idx, points.length)}
                    y={height - 6}
                    textAnchor="middle"
                    className="fill-[#6e7681] font-mono text-[10px]"
                  >
                    {points[idx]?.label}
                  </text>
                ))}

                {latencyBandPath && (
                  <path d={latencyBandPath} fill="rgba(56, 189, 248, 0.12)" />
                )}

                {latencyAvgPath && (
                  <path
                    d={latencyAvgPath}
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth={2}
                    strokeLinejoin="round"
                  />
                )}

                {points.map((p, i) => {
                  const cx = xForIdx(i, points.length);
                  const cy = yForLatency(p.avgLatencyMs);
                  const isHovered = hoverLatencyIdx === i;
                  return (
                    <g key={p.timestamp}>
                      <rect
                        x={cx - plotW / Math.max(points.length, 1) / 2}
                        y={pad.top}
                        width={plotW / Math.max(points.length, 1)}
                        height={plotH}
                        fill="transparent"
                        onMouseEnter={() => setHoverLatencyIdx(i)}
                      />
                      <circle
                        cx={cx}
                        cy={cy}
                        r={isHovered ? 4.5 : points.length <= 1 ? 4 : 2}
                        className="fill-sky-400"
                      />
                    </g>
                  );
                })}
              </svg>

              {hoverLatencyIdx !== null && points[hoverLatencyIdx] && (
                <div className="mt-1 flex items-center justify-between rounded-md border border-[#222834] bg-[#0b0e14] px-2.5 py-1.5 font-mono text-[11px] text-[#c9d1d9]">
                  <span>{points[hoverLatencyIdx].fullLabel}</span>
                  <span>
                    Min {points[hoverLatencyIdx].minLatencyMs}ms ·{' '}
                    <strong className="text-sky-300">
                      Avg {points[hoverLatencyIdx].avgLatencyMs}ms
                    </strong>{' '}
                    · Max {points[hoverLatencyIdx].maxLatencyMs}ms
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
