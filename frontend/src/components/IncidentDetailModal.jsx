import { X, AlertOctagon, CheckCircle2, Clock } from 'lucide-react';
import { formatDuration, formatTimestamp } from '../lib/metrics';

export function IncidentDetailModal({ incident, endpoint, checks, onClose }) {
  if (!incident) return null;

  const isOngoing = incident.status === 'ONGOING';
  const severity = incident.incident_type === 'OUTAGE' ? 'CRITICAL' : 'WARNING';

  const startMs = new Date(incident.started_at).getTime();
  const endMs = incident.resolved_at ? new Date(incident.resolved_at).getTime() : Date.now();
  const relatedChecks = checks
    .filter((c) => {
      const t = new Date(c.checked_at).getTime();
      return t >= startMs - 5 * 60 * 1000 && t <= endMs + 5 * 60 * 1000;
    })
    .sort((a, b) => new Date(b.checked_at).getTime() - new Date(a.checked_at).getTime())
    .slice(0, 8);

  const timeline = [
    {
      time: incident.started_at,
      title: `${incident.incident_type} incident opened (#${incident.id})`,
      detail:
        incident.details ||
        `Consecutive threshold breached for ${endpoint?.name || `Endpoint #${incident.endpoint_id}`}.`,
      dot: 'bg-rose-400',
    },
    {
      time: incident.last_observed_at,
      title: isOngoing ? 'Latest failing/degraded observation' : 'Final observation before recovery',
      detail: `Endpoint ${endpoint?.url || ''} checked by monitoring worker.`,
      dot: 'bg-amber-400',
    },
    ...(incident.resolved_at
      ? [
          {
            time: incident.resolved_at,
            title: 'Incident resolved',
            detail: 'Endpoint returned expected healthy HTTP status within latency threshold.',
            dot: 'bg-emerald-400',
          },
        ]
      : []),
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-xl border border-[#222834] bg-[#0f131a] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#1d222c] px-5 py-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {isOngoing ? (
                <AlertOctagon className="h-4 w-4 text-rose-400" />
              ) : (
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              )}
              <h2 className="text-sm font-semibold text-[#f0f6fc]">
                Incident #{incident.id}:{' '}
                {incident.incident_type === 'OUTAGE' ? 'Service Outage' : 'High Latency'}
              </h2>
              <span
                className={`rounded border px-1.5 py-0.5 font-mono text-[10px] ${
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
            <p className="mt-1 font-mono text-xs text-[#8b949e]">
              {endpoint
                ? `${endpoint.name} (${endpoint.method} ${endpoint.url})`
                : `Endpoint #${incident.endpoint_id}`}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-1 text-[#8b949e] hover:bg-[#1a202c] hover:text-[#e6edf3]"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[75vh] space-y-5 overflow-y-auto p-5">
          <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#1f242d] bg-[#090b0f] p-3.5 font-mono text-xs sm:grid-cols-4">
            <div>
              <div className="text-[10px] text-[#6e7681]">Incident Type</div>
              <div className="mt-0.5 text-[#e6edf3]">{incident.incident_type}</div>
            </div>
            <div>
              <div className="text-[10px] text-[#6e7681]">Duration</div>
              <div className="mt-0.5 flex items-center gap-1 text-[#e6edf3]">
                <Clock className="h-3 w-3 text-[#8b949e]" />
                {formatDuration(incident.started_at, incident.resolved_at)}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#6e7681]">Started At</div>
              <div className="mt-0.5 text-[#e6edf3]">{formatTimestamp(incident.started_at)}</div>
            </div>
            <div>
              <div className="text-[10px] text-[#6e7681]">Resolved At</div>
              <div className="mt-0.5 text-[#e6edf3]">
                {incident.resolved_at ? formatTimestamp(incident.resolved_at) : 'Ongoing'}
              </div>
            </div>
          </div>

          <div>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#8b949e]">
              Incident Timeline
            </h3>
            <div className="space-y-3 border-l border-[#222834] pl-4">
              {timeline.map((item, idx) => (
                <div key={idx} className="relative">
                  <span
                    className={`absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-[#0f131a] ${item.dot}`}
                  />
                  <div className="font-mono text-[11px] text-[#6e7681]">
                    {formatTimestamp(item.time)}
                  </div>
                  <div className="text-xs font-semibold text-[#e6edf3]">{item.title}</div>
                  <p className="mt-0.5 font-mono text-[11px] text-[#8b949e]">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#8b949e]">
              Checks Around Incident Window
            </h3>
            {relatedChecks.length === 0 ? (
              <div className="rounded-lg border border-[#1f242d] bg-[#090b0f] p-3 text-xs text-[#8b949e]">
                No check records found in this time window.
              </div>
            ) : (
              <div className="overflow-hidden rounded-lg border border-[#1f242d] bg-[#090b0f]">
                <table className="w-full text-left font-mono text-[11px]">
                  <thead className="border-b border-[#1d222c] text-[#6e7681]">
                    <tr>
                      <th className="px-3 py-2 font-medium">Timestamp</th>
                      <th className="px-3 py-2 font-medium">Status</th>
                      <th className="px-3 py-2 font-medium">HTTP</th>
                      <th className="px-3 py-2 font-medium">Latency</th>
                      <th className="px-3 py-2 font-medium">Error</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#181d26]">
                    {relatedChecks.map((c) => (
                      <tr key={c.id}>
                        <td className="px-3 py-1.5 text-[#8b949e]">{formatTimestamp(c.checked_at)}</td>
                        <td className="px-3 py-1.5">
                          <span className={c.status === 'up' ? 'text-emerald-400' : 'text-rose-400'}>
                            {c.status.toUpperCase()}
                          </span>
                        </td>
                        <td className="px-3 py-1.5 text-[#c9d1d9]">{c.status_code ?? '—'}</td>
                        <td className="px-3 py-1.5 text-[#c9d1d9]">
                          {c.response_time_ms !== null ? `${c.response_time_ms}ms` : '—'}
                        </td>
                        <td className="max-w-[200px] truncate px-3 py-1.5 text-rose-300">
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
      </div>
    </div>
  );
}
