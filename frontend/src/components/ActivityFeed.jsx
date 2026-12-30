import {
  AlertTriangle,
  CheckCircle2,
  MailWarning,
  PauseCircle,
  PlusCircle,
  ShieldAlert,
} from 'lucide-react';
import { formatRelativeTime } from '../lib/metrics';

function EventIcon({ type }) {
  switch (type) {
    case 'INCIDENT_CREATED':
    case 'ENDPOINT_UNHEALTHY':
      return <ShieldAlert className="h-4 w-4 text-rose-400" />;
    case 'HIGH_LATENCY':
      return <AlertTriangle className="h-4 w-4 text-amber-400" />;
    case 'NOTIFICATION_FAILED':
      return <MailWarning className="h-4 w-4 text-amber-400" />;
    case 'INCIDENT_RESOLVED':
      return <CheckCircle2 className="h-4 w-4 text-emerald-400" />;
    case 'ENDPOINT_PAUSED':
      return <PauseCircle className="h-4 w-4 text-slate-400" />;
    default:
      return <PlusCircle className="h-4 w-4 text-sky-400" />;
  }
}

export function ActivityFeed({ events }) {
  return (
    <section className="rounded-xl border border-[#1f242d] bg-[#0f131a]">
      <div className="border-b border-[#1d222c] px-4 py-3">
        <h2 className="text-sm font-semibold text-[#f0f6fc]">Recent Activity</h2>
        <p className="text-xs text-[#8b949e]">
          State transitions, incident lifecycle events, and alert delivery logs
        </p>
      </div>

      {events.length === 0 ? (
        <div className="p-6 text-center text-xs text-[#8b949e]">
          No recent activity recorded yet.
        </div>
      ) : (
        <div className="divide-y divide-[#1a1f28]">
          {events.map((ev) => (
            <div key={ev.id} className="flex items-start gap-3 px-4 py-3">
              <div className="mt-0.5 shrink-0">
                <EventIcon type={ev.type} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#e6edf3]">{ev.title}</span>
                  <span className="font-mono text-[11px] text-[#6e7681]">
                    {formatRelativeTime(ev.timestamp)}
                  </span>
                </div>
                <p className="mt-0.5 font-mono text-[11px] text-[#8b949e]">{ev.detail}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
