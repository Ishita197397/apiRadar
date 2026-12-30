import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bell,
  Clock,
  Radar,
  Server,
  ShieldAlert,
  Terminal,
} from 'lucide-react';
import { MethodBadge, StatusBadge } from './StatusBadge';

const PREVIEW_ROWS = [
  {
    name: 'Users Service API',
    url: 'https://api.example.com/users',
    method: 'GET',
    state: 'healthy',
    code: '200 OK',
    latency: '118 ms',
    uptime: '99.98%',
    interval: '60s',
  },
  {
    name: 'Auth Token Exchange',
    url: 'https://api.example.com/auth',
    method: 'POST',
    state: 'degraded',
    code: '200 OK',
    latency: '1,215 ms',
    uptime: '99.84%',
    interval: '60s',
  },
  {
    name: 'Products Catalog',
    url: 'https://api.example.com/products',
    method: 'GET',
    state: 'healthy',
    code: '200 OK',
    latency: '195 ms',
    uptime: '99.72%',
    interval: '120s',
  },
  {
    name: 'Billing Webhooks',
    url: 'https://api.example.com/billing/webhooks',
    method: 'POST',
    state: 'down',
    code: '503 ERR',
    latency: '10,000 ms',
    uptime: '98.40%',
    interval: '60s',
  },
];

export function LandingPage({ onStartMonitoring, onExploreDashboard }) {
  return (
    <div className="min-h-screen bg-[#090b0f] text-[#e6edf3]">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-[#1b2029] bg-[#090b0f]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
              <Radar className="h-4 w-4" />
            </div>
            <span className="font-mono text-sm font-semibold tracking-tight text-[#e6edf3]">
              apiRadar
            </span>
          </div>

          <nav className="hidden items-center gap-7 text-xs font-medium text-[#8b949e] md:flex">
            <a href="#showcase" className="hover:text-[#e6edf3]">
              Dashboard
            </a>
            <a href="#capabilities" className="hover:text-[#e6edf3]">
              Capabilities
            </a>
            <a href="#workflow" className="hover:text-[#e6edf3]">
              How it works
            </a>
            <a href="#performance" className="hover:text-[#e6edf3]">
              Telemetry
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <button
              onClick={onExploreDashboard}
              className="rounded-lg border border-[#242b38] bg-[#11151d] px-3.5 py-1.5 text-xs font-medium text-[#c9d1d9] transition hover:border-[#343e50] hover:text-white"
            >
              Explore Dashboard
            </button>
            <button
              onClick={onStartMonitoring}
              className="rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-[#04120b] transition hover:bg-emerald-400"
            >
              Start Monitoring
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-6 pb-14 pt-16 md:pt-20">
        <div className="max-w-3xl">
          <div className="mb-4 inline-flex items-center gap-2 rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 font-mono text-[11px] font-medium tracking-wider text-emerald-300">
            API OBSERVABILITY
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-[#f0f6fc] sm:text-5xl sm:leading-[1.12]">
            Know when your APIs go down. Before your users do.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#8b949e] sm:text-lg">
            Monitor uptime, track latency and detect incidents across your APIs — all from one
            dashboard.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              onClick={onStartMonitoring}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-[#04120b] transition hover:bg-emerald-400"
            >
              Start Monitoring
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              onClick={onExploreDashboard}
              className="inline-flex items-center gap-2 rounded-lg border border-[#252c38] bg-[#11151d] px-5 py-2.5 text-sm font-medium text-[#e6edf3] transition hover:border-[#364052] hover:bg-[#161b25]"
            >
              Explore Dashboard
            </button>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[#1b2029] pt-6 font-mono text-xs text-[#8b949e]">
            <span>HTTP/HTTPS checks (GET, POST, PUT, PATCH, DELETE, HEAD)</span>
            <span className="text-[#30363d]">•</span>
            <span>60s minimum interval</span>
            <span className="text-[#30363d]">•</span>
            <span>Automated OUTAGE &amp; HIGH_LATENCY incidents</span>
          </div>
        </div>
      </section>

      {/* Dashboard Showcase */}
      <section id="showcase" className="mx-auto max-w-6xl px-6 pb-20">
        <div className="overflow-hidden rounded-xl border border-[#222834] bg-[#0f131a]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1d222c] bg-[#0c0f15] px-4 py-2.5">
            <div className="flex items-center gap-2 font-mono text-xs text-[#8b949e]">
              <Terminal className="h-3.5 w-3.5 text-emerald-400" />
              <span>apiRadar Console — Sample Telemetry Preview</span>
            </div>
            <div className="flex items-center gap-4 font-mono text-[11px] text-[#8b949e]">
              <span>Window: 24h</span>
              <span className="text-emerald-400">2 Healthy</span>
              <span className="text-amber-400">1 Degraded</span>
              <span className="text-rose-400">1 Down</span>
            </div>
          </div>

          {/* Mini Overview Strip */}
          <div className="grid grid-cols-2 divide-y divide-[#1d222c] border-b border-[#1d222c] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            <div className="p-4">
              <div className="text-[11px] font-medium text-[#8b949e]">Overall Uptime (24h)</div>
              <div className="mt-1 font-mono text-xl font-semibold text-[#f0f6fc]">99.48%</div>
            </div>
            <div className="p-4">
              <div className="text-[11px] font-medium text-[#8b949e]">Avg Response Time (24h)</div>
              <div className="mt-1 font-mono text-xl font-semibold text-[#f0f6fc]">312 ms</div>
            </div>
            <div className="p-4">
              <div className="text-[11px] font-medium text-[#8b949e]">Monitored Endpoints</div>
              <div className="mt-1 font-mono text-xl font-semibold text-[#f0f6fc]">4 active</div>
            </div>
            <div className="p-4">
              <div className="text-[11px] font-medium text-[#8b949e]">Active Incidents</div>
              <div className="mt-1 font-mono text-xl font-semibold text-rose-400">2 ongoing</div>
            </div>
          </div>

          {/* Endpoint Rows Preview */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#1d222c] bg-[#0c0f15] font-mono text-[11px] uppercase tracking-wider text-[#6e7681]">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Endpoint</th>
                  <th className="px-4 py-2.5 font-medium">Method</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 font-medium">Last Response</th>
                  <th className="px-4 py-2.5 font-medium">Avg Latency</th>
                  <th className="px-4 py-2.5 font-medium">Uptime (24h)</th>
                  <th className="px-4 py-2.5 font-medium">Interval</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1a1f28]">
                {PREVIEW_ROWS.map((row) => (
                  <tr key={row.url} className="hover:bg-[#131822]">
                    <td className="px-4 py-3">
                      <div className="font-medium text-[#e6edf3]">{row.name}</div>
                      <div className="font-mono text-[11px] text-[#7d8590]">{row.url}</div>
                    </td>
                    <td className="px-4 py-3">
                      <MethodBadge method={row.method} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge state={row.state} />
                    </td>
                    <td className="px-4 py-3 font-mono text-[#c9d1d9]">{row.code}</td>
                    <td className="px-4 py-3 font-mono text-[#c9d1d9]">{row.latency}</td>
                    <td className="px-4 py-3 font-mono text-[#c9d1d9]">{row.uptime}</td>
                    <td className="px-4 py-3 font-mono text-[#8b949e]">{row.interval}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section id="capabilities" className="border-t border-[#1b2029] bg-[#0c0f15]">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <div className="mb-10 max-w-2xl">
            <h2 className="text-xl font-semibold tracking-tight text-[#f0f6fc]">
              Built around availability, latency, and incident root cause
            </h2>
            <p className="mt-2 text-sm text-[#8b949e]">
              Every module maps directly to what backend and DevOps teams inspect during an outage or
              latency regression.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div className="rounded-xl border border-[#1f242d] bg-[#0f131a] p-5">
              <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg border border-[#262d3a] bg-[#151a23] text-emerald-400">
                <Server className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-semibold text-[#e6edf3]">
                Scheduled HTTP health checks
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#8b949e]">
                Configure method (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `HEAD`), expected HTTP
                status code, request timeout (`1000ms–30000ms`), and check interval (`&gt;= 60s`). Pause
                or resume any monitor without losing historical checks.
              </p>
            </div>

            <div className="rounded-xl border border-[#1f242d] bg-[#0f131a] p-5">
              <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg border border-[#262d3a] bg-[#151a23] text-sky-400">
                <Activity className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-semibold text-[#e6edf3]">
                Response time &amp; availability trends
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#8b949e]">
                Inspect uptime percentages and response time distributions across 24 hours, 7 days,
                and 30 days. Track average, minimum, and maximum latency in milliseconds to spot
                degradation before timeouts occur.
              </p>
            </div>

            <div className="rounded-xl border border-[#1f242d] bg-[#0f131a] p-5">
              <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg border border-[#262d3a] bg-[#151a23] text-rose-400">
                <ShieldAlert className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-semibold text-[#e6edf3]">
                Consecutive-failure incident engine
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#8b949e]">
                Avoid noisy single-check alerts. apiRadar opens `OUTAGE` incidents after consecutive
                failed checks and `HIGH_LATENCY` incidents when response times exceed thresholds, then
                automatically resolves them on recovery.
              </p>
            </div>

            <div className="rounded-xl border border-[#1f242d] bg-[#0f131a] p-5">
              <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg border border-[#262d3a] bg-[#151a23] text-amber-400">
                <Bell className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-semibold text-[#e6edf3]">
                Queue-backed alert delivery
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#8b949e]">
                Incident creation and resolution events dispatch to the notification queue with
                delivery state tracking, surfacing both delivered alerts and delivery failures in the
                activity feed.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="workflow" className="border-t border-[#1b2029]">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <div className="mb-10 max-w-2xl">
            <h2 className="text-xl font-semibold tracking-tight text-[#f0f6fc]">
              How the monitoring pipeline works
            </h2>
            <p className="mt-2 text-sm text-[#8b949e]">
              From endpoint registration to incident resolution, backed by PostgreSQL and BullMQ
              workers.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-4">
            {[
              {
                step: '01',
                title: 'Register endpoint',
                desc: 'Define target URL, HTTP method, expected status code (e.g. 200), timeout, and check interval.',
              },
              {
                step: '02',
                title: 'Dispatch health checks',
                desc: 'The scheduler enqueues active monitors into BullMQ; monitoring workers execute timed HTTP requests.',
              },
              {
                step: '03',
                title: 'Evaluate thresholds',
                desc: 'Each check records status, HTTP code, and latency in ms, updating consecutive failure and slow counters.',
              },
              {
                step: '04',
                title: 'Track & resolve incidents',
                desc: 'Breaching thresholds creates an ONGOING incident and queues alerts; healthy checks mark it RESOLVED.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-xl border border-[#1f242d] bg-[#0f131a] p-4"
              >
                <div className="font-mono text-xs font-semibold text-emerald-400">{item.step}</div>
                <h3 className="mt-2 text-sm font-semibold text-[#e6edf3]">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#8b949e]">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Performance / Telemetry Highlights */}
      <section id="performance" className="border-t border-[#1b2029] bg-[#0c0f15]">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <div className="grid items-center gap-8 lg:grid-cols-2">
            <div>
              <h2 className="text-xl font-semibold tracking-tight text-[#f0f6fc]">
                Diagnose latency spikes and status regressions in seconds
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#8b949e]">
                When an API slows down or returns 5xx responses, you need exact timestamps, status
                codes, and failure reasons — not vague percentages.
              </p>
              <ul className="mt-5 space-y-2.5 text-xs text-[#c9d1d9]">
                <li className="flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Per-check response time logged in milliseconds (`response_time_ms`)</span>
                </li>
                <li className="flex items-center gap-2">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
                  <span>Distinct `OUTAGE` vs `HIGH_LATENCY` incident classification</span>
                </li>
                <li className="flex items-center gap-2">
                  <Terminal className="h-3.5 w-3.5 text-sky-400" />
                  <span>Raw error types (`timeout_exceeded`, `unexpected_status_code`) preserved</span>
                </li>
              </ul>
            </div>

            <div className="rounded-xl border border-[#222834] bg-[#0f131a] p-5 font-mono text-xs">
              <div className="mb-3 flex items-center justify-between border-b border-[#1d222c] pb-2.5 text-[#8b949e]">
                <span>Incident #501 — Timeline Sample</span>
                <span className="rounded border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[11px] text-rose-300">
                  ONGOING · OUTAGE
                </span>
              </div>
              <div className="space-y-3 text-[11px]">
                <div className="flex justify-between gap-4">
                  <span className="text-[#8b949e]">Target</span>
                  <span className="text-[#e6edf3]">POST https://api.example.com/billing/webhooks</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#8b949e]">Expected / Received</span>
                  <span className="text-rose-300">HTTP 202 / HTTP 503 (10,000ms timeout)</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#8b949e]">Failure Threshold</span>
                  <span className="text-[#e6edf3]">3 consecutive failed checks</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#8b949e]">Duration</span>
                  <span className="text-[#e6edf3]">22m (ongoing)</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="border-t border-[#1b2029]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-6 py-14 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-semibold text-[#f0f6fc]">
              Start monitoring your endpoints
            </h2>
            <p className="mt-1 text-sm text-[#8b949e]">
              Connect to the apiRadar backend or explore the interactive demo console right now.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={onExploreDashboard}
              className="rounded-lg border border-[#252c38] bg-[#11151d] px-4 py-2 text-xs font-medium text-[#e6edf3] hover:bg-[#161b25]"
            >
              Explore Dashboard
            </button>
            <button
              onClick={onStartMonitoring}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-[#04120b] hover:bg-emerald-400"
            >
              Start Monitoring
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
