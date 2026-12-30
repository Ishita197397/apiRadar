import { useState } from 'react';
import { Pause, Play, Pencil, Trash2, Plus, Search, ChevronRight, Radar } from 'lucide-react';
import {
  computeChecksStats,
  filterChecksByTimeRange,
  formatRelativeTime,
  getEndpointHealthState,
} from '../lib/metrics';
import { MethodBadge, StatusBadge } from './StatusBadge';

export function EndpointsTable({
  endpoints,
  historyByEndpoint,
  incidents,
  timeRange,
  searchQuery,
  onSearchChange,
  onAddClick,
  onEditClick,
  onToggleActive,
  onDeleteClick,
  onSelectEndpoint,
}) {
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const filtered = endpoints.filter((ep) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      ep.name.toLowerCase().includes(q) ||
      ep.url.toLowerCase().includes(q) ||
      ep.method.toLowerCase().includes(q)
    );
  });

  if (endpoints.length === 0) {
    return (
      <section className="rounded-xl border border-dashed border-[#262d3a] bg-[#0f131a] p-10 text-center">
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
          <Radar className="h-5 w-5" />
        </div>
        <h3 className="mt-4 text-sm font-semibold text-[#f0f6fc]">No endpoints monitored yet</h3>
        <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#8b949e]">
          Register your first HTTP or HTTPS endpoint to start tracking uptime, response time, and
          automated outage or high-latency incidents.
        </p>
        <button
          onClick={onAddClick}
          className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-[#04120b] hover:bg-emerald-400"
        >
          <Plus className="h-3.5 w-3.5" />
          Add First Endpoint
        </button>
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-[#1f242d] bg-[#0f131a]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1d222c] px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-[#f0f6fc]">Monitored Endpoints</h2>
          <p className="text-xs text-[#8b949e]">
            Click any endpoint row to inspect check history, latency bounds, and incidents
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6e7681]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search endpoints..."
              className="w-52 rounded-lg border border-[#252c38] bg-[#090b0f] py-1.5 pl-8 pr-3 text-xs text-[#e6edf3] placeholder-[#586069] focus:border-emerald-500/60 focus:outline-none"
            />
          </div>

          <button
            onClick={onAddClick}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-[#04120b] hover:bg-emerald-400"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Endpoint
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-8 text-center text-xs text-[#8b949e]">
          No endpoints match <span className="font-mono text-[#e6edf3]">"{searchQuery}"</span>.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#1d222c] bg-[#0c0f15] font-mono text-[11px] uppercase tracking-wider text-[#6e7681]">
              <tr>
                <th className="px-4 py-2.5 font-medium">Endpoint</th>
                <th className="px-4 py-2.5 font-medium">Method</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 font-medium">Uptime ({timeRange})</th>
                <th className="px-4 py-2.5 font-medium">Avg Latency</th>
                <th className="px-4 py-2.5 font-medium">Last Checked</th>
                <th className="px-4 py-2.5 font-medium">Interval</th>
                <th className="px-4 py-2.5 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1a1f28]">
              {filtered.map((ep) => {
                const allChecks = historyByEndpoint[ep.id] || [];
                const rangeChecks = filterChecksByTimeRange(allChecks, timeRange);
                const stats = computeChecksStats(rangeChecks);
                const state = getEndpointHealthState(ep, allChecks, incidents);
                const sorted = [...allChecks].sort(
                  (a, b) => new Date(b.checked_at).getTime() - new Date(a.checked_at).getTime()
                );
                const lastChecked = sorted[0]?.checked_at || ep.last_enqueued_at;

                return (
                  <tr
                    key={ep.id}
                    onClick={() => onSelectEndpoint(ep)}
                    className="cursor-pointer transition hover:bg-[#131822]"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5 font-medium text-[#e6edf3]">
                        <span>{ep.name}</span>
                        <ChevronRight className="h-3.5 w-3.5 text-[#586069]" />
                      </div>
                      <div className="font-mono text-[11px] text-[#7d8590]">{ep.url}</div>
                    </td>
                    <td className="px-4 py-3">
                      <MethodBadge method={ep.method} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge state={state} />
                    </td>
                    <td className="px-4 py-3 font-mono text-[#c9d1d9]">
                      {stats.uptimePct !== null ? `${stats.uptimePct.toFixed(2)}%` : '—'}
                    </td>
                    <td className="px-4 py-3 font-mono text-[#c9d1d9]">
                      {stats.avgLatencyMs !== null ? `${stats.avgLatencyMs} ms` : '—'}
                    </td>
                    <td className="px-4 py-3 font-mono text-[#8b949e]">
                      {formatRelativeTime(lastChecked)}
                    </td>
                    <td className="px-4 py-3 font-mono text-[#8b949e]">{ep.interval_seconds}s</td>
                    <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onToggleActive(ep)}
                          title={ep.is_active ? 'Pause monitoring' : 'Resume monitoring'}
                          className="rounded-md p-1.5 text-[#8b949e] hover:bg-[#1c2330] hover:text-[#e6edf3]"
                        >
                          {ep.is_active ? (
                            <Pause className="h-3.5 w-3.5" />
                          ) : (
                            <Play className="h-3.5 w-3.5 text-emerald-400" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditClick(ep)}
                          title="Edit endpoint"
                          className="rounded-md p-1.5 text-[#8b949e] hover:bg-[#1c2330] hover:text-[#e6edf3]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        {confirmDeleteId === ep.id ? (
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteClick(ep);
                              setConfirmDeleteId(null);
                            }}
                            className="rounded-md border border-rose-500/40 bg-rose-500/15 px-2 py-1 font-mono text-[11px] text-rose-300 hover:bg-rose-500/25"
                          >
                            Confirm
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(ep.id)}
                            title="Delete endpoint"
                            className="rounded-md p-1.5 text-[#8b949e] hover:bg-rose-500/10 hover:text-rose-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
