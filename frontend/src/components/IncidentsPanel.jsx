import { AlertOctagon, CheckCircle2, Clock, ChevronRight } from 'lucide-react';
import { formatDuration, formatTimestamp } from '../lib/metrics';

export function IncidentsPanel({ incidents, endpoints, onSelectIncident }) {
  const endpointMap = new Map(endpoints.map((e) => [e.id, e]));
  const sorted = [...incidents].sort(
    (a, b) => new Date(b.started_at).getTime() - new Date(a.started_at).getTime()
  );

  return (
    <section className="rounded-xl border border-[#1f242d] bg-[#0f131a]">
      <div className="flex items-center justify-between border-b border-[#1d222c] px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-[#f0f6fc]">Incidents</h2>
          <p className="text-xs text-[#8b949e]">
            Automated outage and high-latency incidents. Click any row for timeline &amp; failure
            details.
          </p>
        </div>
        <div className="font-mono text-xs text-[#8b949e]">
          {sorted.filter((i) => i.status === 'ONGOING').length} ongoing ·{' '}
          {sorted.filter((i) => i.status === 'RESOLVED').length} resolved
        </div>
      </div>

      {sorted.length === 0 ? (
        <div className="p-8 text-center text-xs text-[#8b949e]">
          No incidents recorded. All monitored endpoints are operating within configured thresholds.
        </div>
      ) : (
        <div className="divide-y divide-[#1a1f28]">
          {sorted.map((inc) => {
            const ep = endpointMap.get(inc.endpoint_id);
            const isOngoing = inc.status === 'ONGOING';
            const severity = inc.incident_type === 'OUTAGE' ? 'CRITICAL' : 'WARNING';

            return (
              <button
                key={inc.id}
                type="button"
                onClick={() => onSelectIncident(inc)}
                className="flex w-full flex-col gap-2 px-4 py-3.5 text-left transition hover:bg-[#131822] sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {isOngoing ? (
                      <AlertOctagon className="h-4 w-4 shrink-0 text-rose-400" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    )}
                    <span className="text-xs font-semibold text-[#f0f6fc]">
                      {inc.incident_type === 'OUTAGE' ? 'Service Outage' : 'High Latency'} —{' '}
                      {ep ? ep.name : `Endpoint #${inc.endpoint_id}`}
                    </span>
                    <span
                      className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium ${
                        severity === 'CRITICAL'
                          ? 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                          : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                      }`}
                    >
                      {severity}
                    </span>
                    <span
                      className={`rounded border px-1.5 py-0.5 font-mono text-[10px] ${
                        isOngoing
                          ? 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                          : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                      }`}
                    >
                      {isOngoing ? 'ongoing' : 'resolved'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-[#8b949e]">
                    <span>{ep ? ep.url : `endpoint_id=${inc.endpoint_id}`}</span>
                    <span>Type: {inc.incident_type}</span>
                    {inc.details && <span className="truncate text-[#7d8590]">{inc.details}</span>}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-4 font-mono text-[11px] text-[#8b949e]">
                  <div className="text-left sm:text-right">
                    <div className="flex items-center gap-1 text-[#c9d1d9]">
                      <Clock className="h-3 w-3" />
                      <span>{formatDuration(inc.started_at, inc.resolved_at)}</span>
                    </div>
                    <div className="text-[10px] text-[#6e7681]">
                      Started {formatTimestamp(inc.started_at)}
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-[#586069]" />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
