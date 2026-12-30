import { X, Pause, Play, Pencil, Clock, ShieldAlert } from 'lucide-react';
import {
  computeChecksStats,
  filterChecksByTimeRange,
  formatDuration,
  formatTimestamp,
  getEndpointHealthState,
} from '../lib/metrics';
import { MethodBadge, StatusBadge } from './StatusBadge';

export function EndpointDetailDrawer({
  endpoint,
  checks,
  incidents,
  timeRange,
  onClose,
  onEdit,
  onToggleActive,
}) {
  if (!endpoint) return null;

  const state = getEndpointHealthState(endpoint, checks, incidents);
  const rangeChecks = filterChecksByTimeRange(checks, timeRange);
  const stats = computeChecksStats(rangeChecks);
  const recentChecks = [...checks]
    .sort((a, b) => new Date(b.checked_at).getTime() - new Date(a.checked_at).getTime())
    .slice(0, 25);

  const endpointIncidents = [...incidents]
    .filter((i) => i.endpoint_id === endpoint.id)
    .sort((a, b) => new Date(b.started_at).getTime() - new Date(a.started_at).getTime());

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/65" onClick={onClose}>
      <aside
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-2xl flex-col border-l border-[#222834] bg-[#0c0f15] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#1d222c] px-6 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <MethodBadge method={endpoint.method} />
              <h2 className="truncate text-base font-semibold text-[#f0f6fc]">{endpoint.name}</h2>
              <StatusBadge state={state} />
            </div>
            <p className="mt-1 truncate font-mono text-xs text-[#8b949e]">{endpoint.url}</p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              onClick={() => onToggleActive(endpoint)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#252c38] bg-[#11151d] px-2.5 py-1.5 text-xs font-medium text-[#c9d1d9] hover:bg-[#171d28]"
            >
              {endpoint.is_active ? (
                <>
                  <Pause className="h-3.5 w-3.5" /> Pause
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 text-emerald-400" /> Resume
                </>
              )}
            </button>
            <button
              onClick={() => onEdit(endpoint)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#252c38] bg-[#11151d] px-2.5 py-1.5 text-xs font-medium text-[#c9d1d9] hover:bg-[#171d28]"
            >
              <Pencil className="h-3.5 w-3.5" /> Edit
            </button>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-[#8b949e] hover:bg-[#171d28] hover:text-[#e6edf3]"
              aria-label="Close drawer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-[#1f242d] bg-[#0f131a] p-3">
              <div className="text-[11px] text-[#8b949e]">Uptime ({timeRange})</div>
              <div className="mt-1 font-mono text-base font-semibold text-[#f0f6fc]">
                {stats.uptimePct !== null ? `${stats.uptimePct.toFixed(2)}%` : '—'}
              </div>
            </div>
            <div className="rounded-lg border border-[#1f242d] bg-[#0f131a] p-3">
              <div className="text-[11px] text-[#8b949e]">Avg Latency</div>
              <div className="mt-1 font-mono text-base font-semibold text-sky-300">
                {stats.avgLatencyMs !== null ? `${stats.avgLatencyMs} ms` : '—'}
              </div>
            </div>
            <div className="rounded-lg border border-[#1f242d] bg-[#0f131a] p-3">
              <div className="text-[11px] text-[#8b949e]">Min / Max</div>
              <div className="mt-1 font-mono text-xs font-semibold text-[#e6edf3]">
                {stats.minLatencyMs !== null && stats.maxLatencyMs !== null
                  ? `${stats.minLatencyMs} / ${stats.maxLatencyMs} ms`
                  : '—'}
              </div>
            </div>
            <div className="rounded-lg border border-[#1f242d] bg-[#0f131a] p-3">
              <div className="text-[11px] text-[#8b949e]">Failure Rate</div>
              <div className="mt-1 font-mono text-base font-semibold text-[#f0f6fc]">
                {stats.failureRatePct !== null ? `${stats.failureRatePct.toFixed(2)}%` : '—'}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[#1f242d] bg-[#0f131a] p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8b949e]">
              Check Configuration
            </h3>
            <div className="mt-3 grid grid-cols-2 gap-y-2.5 font-mono text-xs sm:grid-cols-3">
              <div>
                <span className="text-[#6e7681]">Interval: </span>
                <span className="text-[#e6edf3]">{endpoint.interval_seconds}s</span>
              </div>
              <div>
                <span className="text-[#6e7681]">Expected HTTP: </span>
                <span className="text-[#e6edf3]">{endpoint.expected_status_code}</span>
              </div>
              <div>
                <span className="text-[#6e7681]">Timeout: </span>
                <span className="text-[#e6edf3]">{endpoint.timeout_ms}ms</span>
              </div>
              <div>
                <span className="text-[#6e7681]">Failure Threshold: </span>
                <span className="text-[#e6edf3]">{endpoint.failure_threshold} checks</span>
              </div>
              <div>
                <span className="text-[#6e7681]">Latency Threshold: </span>
                <span className="text-[#e6edf3]">{endpoint.latency_threshold_ms}ms</span>
              </div>
              <div>
                <span className="text-[#6e7681]">Slow Threshold: </span>
                <span className="text-[#e6edf3]">{endpoint.latency_failure_threshold} checks</span>
              </div>
            </div>
          </div>

          <div>
            <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#8b949e]">
              <ShieldAlert className="h-3.5 w-3.5" />
              Incidents ({endpointIncidents.length})
            </h3>
            {endpointIncidents.length === 0 ? (
              <div className="rounded-lg border border-[#1f242d] bg-[#0f131a] p-4 text-xs text-[#8b949e]">
                No incidents recorded for this endpoint.
              </div>
            ) : (
              <div className="space-y-2">
                {endpointIncidents.map((inc) => (
                  <div
                    key={inc.id}
                    className="rounded-lg border border-[#1f242d] bg-[#0f131a] p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-semibold text-[#e6edf3]">
                        #{inc.id} · {inc.incident_type}
                      </span>
                      <span
                        className={`rounded border px-1.5 py-0.5 font-mono text-[10px] ${
                          inc.status === 'ONGOING'
                            ? 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                            : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                        }`}
                      >
                        {inc.status} · {formatDuration(inc.started_at, inc.resolved_at)}
                      </span>
                    </div>
                    {inc.details && (
                      <p className="mt-1.5 font-mono text-[11px] text-[#8b949e]">{inc.details}</p>
                    )}
                    <div className="mt-1.5 font-mono text-[10px] text-[#6e7681]">
                      Started: {formatTimestamp(inc.started_at)}
                      {inc.resolved_at && ` · Resolved: ${formatTimestamp(inc.resolved_at)}`}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#8b949e]">
              <Clock className="h-3.5 w-3.5" />
              Recent Health Checks ({recentChecks.length})
            </h3>
            {recentChecks.length === 0 ? (
              <div className="rounded-lg border border-[#1f242d] bg-[#0f131a] p-4 text-xs text-[#8b949e]">
                No checks recorded yet. Active endpoints run on their configured interval.
              </div>
            ) : (
              <div className="overflow-hidden rounded-lg border border-[#1f242d] bg-[#0f131a]">
                <table className="w-full text-left font-mono text-[11px]">
                  <thead className="border-b border-[#1d222c] bg-[#090b0f] text-[#6e7681]">
                    <tr>
                      <th className="px-3 py-2 font-medium">Checked At</th>
                      <th className="px-3 py-2 font-medium">Result</th>
                      <th className="px-3 py-2 font-medium">HTTP</th>
                      <th className="px-3 py-2 font-medium">Latency</th>
                      <th className="px-3 py-2 font-medium">Error</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1a1f28]">
                    {recentChecks.map((c) => (
                      <tr key={c.id}>
                        <td className="px-3 py-2 text-[#8b949e]">{formatTimestamp(c.checked_at)}</td>
                        <td className="px-3 py-2">
                          <span className={c.status === 'up' ? 'text-emerald-400' : 'text-rose-400'}>
                            {c.status.toUpperCase()}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-[#c9d1d9]">{c.status_code ?? '—'}</td>
                        <td className="px-3 py-2 text-[#c9d1d9]">
                          {c.response_time_ms !== null ? `${c.response_time_ms}ms` : '—'}
                        </td>
                        <td className="max-w-[200px] truncate px-3 py-2 text-rose-300/90">
                          {c.error || c.error_type || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
