const RANGE_LABELS = {
  '24h': 'Last 24 hours',
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
};

export function OverviewStrip({
  timeRange,
  uptimePct,
  avgLatencyMs,
  totalEndpoints,
  healthyCount,
  degradedCount,
  downCount,
  pausedCount,
  activeIncidentsCount,
  totalChecks,
}) {
  const rangeLabel = RANGE_LABELS[timeRange];

  return (
    <section aria-label="System Overview" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <div className="rounded-xl border border-[#1f242d] bg-[#0f131a] p-4">
        <div className="flex items-center justify-between text-xs text-[#8b949e]">
          <span>Overall Uptime</span>
          <span className="font-mono text-[11px] text-[#6e7681]">{rangeLabel}</span>
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="font-mono text-2xl font-semibold text-[#f0f6fc]">
            {uptimePct !== null ? `${uptimePct.toFixed(2)}%` : '—'}
          </span>
        </div>
        <div className="mt-1.5 font-mono text-[11px] text-[#7d8590]">
          {totalChecks > 0 ? `${totalChecks.toLocaleString()} checks evaluated` : 'No checks recorded'}
        </div>
      </div>

      <div className="rounded-xl border border-[#1f242d] bg-[#0f131a] p-4">
        <div className="flex items-center justify-between text-xs text-[#8b949e]">
          <span>Avg Response Time</span>
          <span className="font-mono text-[11px] text-[#6e7681]">{rangeLabel}</span>
        </div>
        <div className="mt-2 flex items-baseline gap-1.5">
          <span className="font-mono text-2xl font-semibold text-[#f0f6fc]">
            {avgLatencyMs !== null ? `${avgLatencyMs.toLocaleString()}` : '—'}
          </span>
          {avgLatencyMs !== null && <span className="font-mono text-xs text-[#8b949e]">ms</span>}
        </div>
        <div className="mt-1.5 font-mono text-[11px] text-[#7d8590]">
          Mean across successful HTTP checks
        </div>
      </div>

      <div className="rounded-xl border border-[#1f242d] bg-[#0f131a] p-4">
        <div className="flex items-center justify-between text-xs text-[#8b949e]">
          <span>Monitored Endpoints</span>
          <span className="font-mono text-[11px] text-[#6e7681]">{totalEndpoints} total</span>
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="font-mono text-2xl font-semibold text-[#f0f6fc]">{totalEndpoints}</span>
          {pausedCount > 0 && (
            <span className="font-mono text-[11px] text-[#8b949e]">({pausedCount} paused)</span>
          )}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-3 font-mono text-[11px]">
          <span className="inline-flex items-center gap-1.5 text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            {healthyCount} healthy
          </span>
          <span className="inline-flex items-center gap-1.5 text-amber-300">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
            {degradedCount} degraded
          </span>
          <span className="inline-flex items-center gap-1.5 text-rose-300">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
            {downCount} down
          </span>
        </div>
      </div>

      <div className="rounded-xl border border-[#1f242d] bg-[#0f131a] p-4">
        <div className="flex items-center justify-between text-xs text-[#8b949e]">
          <span>Active Incidents</span>
          <span className="font-mono text-[11px] text-[#6e7681]">Live state</span>
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span
            className={`font-mono text-2xl font-semibold ${
              activeIncidentsCount > 0 ? 'text-rose-400' : 'text-emerald-400'
            }`}
          >
            {activeIncidentsCount}
          </span>
          <span className="text-xs text-[#8b949e]">
            {activeIncidentsCount === 1 ? 'ongoing incident' : 'ongoing incidents'}
          </span>
        </div>
        <div className="mt-1.5 font-mono text-[11px] text-[#7d8590]">
          {activeIncidentsCount > 0
            ? 'Requires attention in Incidents tab'
            : 'All active monitors within thresholds'}
        </div>
      </div>
    </section>
  );
}
