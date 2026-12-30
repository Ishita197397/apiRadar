import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  Bell,
  LogOut,
  Radar,
  RefreshCw,
  Server,
  Settings,
  ShieldAlert,
  Terminal,
} from 'lucide-react';
import { apiClient, ApiError, getApiBaseUrl, setApiBaseUrl } from '../lib/api';
import { DEMO_ACTIVITY, DEMO_ENDPOINTS, DEMO_HISTORY, DEMO_INCIDENTS } from '../lib/demoData';
import {
  buildTimeSeriesBuckets,
  computeChecksStats,
  filterChecksByTimeRange,
  formatRelativeTime,
  getEndpointHealthState,
} from '../lib/metrics';
import { ActivityFeed } from './ActivityFeed';
import { AnalyticsCharts } from './AnalyticsCharts';
import { EndpointDetailDrawer } from './EndpointDetailDrawer';
import { EndpointFormModal } from './EndpointFormModal';
import { EndpointsTable } from './EndpointsTable';
import { IncidentDetailModal } from './IncidentDetailModal';
import { IncidentsPanel } from './IncidentsPanel';
import { OverviewStrip } from './OverviewStrip';
import { SettingsModal } from './SettingsModal';

export function Dashboard({
  mode,
  token,
  user,
  onBackToLanding,
  onRequestAuth,
  onLogout,
  onSwitchToDemo,
}) {
  const [activeTab, setActiveTab] = useState('overview');
  const [timeRange, setTimeRange] = useState('24h');
  const [searchQuery, setSearchQuery] = useState('');

  const [endpoints, setEndpoints] = useState([]);
  const [historyByEndpoint, setHistoryByEndpoint] = useState({});
  const [incidents, setIncidents] = useState([]);
  const [localActivity, setLocalActivity] = useState([]);

  const [loading, setLoading] = useState(mode === 'live');
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingEndpoint, setEditingEndpoint] = useState(null);
  const [selectedEndpoint, setSelectedEndpoint] = useState(null);
  const [selectedIncident, setSelectedIncident] = useState(null);

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [unreadCleared, setUnreadCleared] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settings, setSettings] = useState(() => ({
    apiBaseUrl: getApiBaseUrl(),
    pollIntervalSeconds: 15,
    emailAlertsEnabled: true,
    alertEmail: user?.email || '',
    latencyWarningMs: 1000,
  }));

  const pushLocalActivity = useCallback((ev) => {
    setLocalActivity((prev) => [
      {
        ...ev,
        id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
      },
      ...prev,
    ]);
  }, []);

  const loadLiveData = useCallback(
    async (isBackgroundRefresh = false) => {
      if (!token) return;
      if (isBackgroundRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        const epRes = await apiClient.getEndpoints(token);
        const eps = epRes.endpoints || [];
        setEndpoints(eps);

        const histEntries = await Promise.all(
          eps.map(async (ep) => {
            const [hRes, iRes] = await Promise.all([
              apiClient.getEndpointHistory(token, ep.id),
              apiClient.getEndpointIncidents(token, ep.id),
            ]);
            return {
              id: ep.id,
              history: hRes.history || [],
              incidents: iRes.incidents || [],
            };
          })
        );

        const nextHistory = {};
        const allIncidents = [];
        for (const item of histEntries) {
          nextHistory[item.id] = item.history;
          allIncidents.push(...item.incidents);
        }

        setHistoryByEndpoint(nextHistory);
        setIncidents(allIncidents);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          onLogout();
          return;
        }
        setError(
          err instanceof Error
            ? err.message
            : 'Failed to load monitoring data from apiRadar backend.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token, onLogout]
  );

  useEffect(() => {
    if (mode === 'demo') {
      setEndpoints(DEMO_ENDPOINTS);
      setHistoryByEndpoint(DEMO_HISTORY);
      setIncidents(DEMO_INCIDENTS);
      setLocalActivity(DEMO_ACTIVITY);
      setLoading(false);
      setError(null);
    } else {
      setEndpoints([]);
      setHistoryByEndpoint({});
      setIncidents([]);
      setLocalActivity([]);
      loadLiveData(false);
    }
  }, [mode, loadLiveData]);

  useEffect(() => {
    if (mode !== 'live' || settings.pollIntervalSeconds <= 0) return;
    const id = window.setInterval(() => {
      loadLiveData(true);
    }, settings.pollIntervalSeconds * 1000);
    return () => window.clearInterval(id);
  }, [mode, settings.pollIntervalSeconds, loadLiveData]);

  const allChecks = useMemo(() => Object.values(historyByEndpoint).flat(), [historyByEndpoint]);
  const rangeChecks = useMemo(
    () => filterChecksByTimeRange(allChecks, timeRange),
    [allChecks, timeRange]
  );
  const overallStats = useMemo(() => computeChecksStats(rangeChecks), [rangeChecks]);
  const chartPoints = useMemo(
    () => buildTimeSeriesBuckets(allChecks, timeRange),
    [allChecks, timeRange]
  );

  const healthCounts = useMemo(() => {
    let healthy = 0;
    let degraded = 0;
    let down = 0;
    let paused = 0;
    for (const ep of endpoints) {
      const state = getEndpointHealthState(ep, historyByEndpoint[ep.id] || [], incidents);
      if (state === 'healthy') healthy += 1;
      else if (state === 'degraded') degraded += 1;
      else if (state === 'down') down += 1;
      else if (state === 'paused') paused += 1;
    }
    return { healthy, degraded, down, paused };
  }, [endpoints, historyByEndpoint, incidents]);

  const activeIncidentsCount = useMemo(
    () => incidents.filter((i) => i.status === 'ONGOING').length,
    [incidents]
  );

  const activityEvents = useMemo(() => {
    if (mode === 'demo') return localActivity;

    const epMap = new Map(endpoints.map((e) => [e.id, e]));
    const incidentEvents = incidents.map((inc) => {
      const ep = epMap.get(inc.endpoint_id);
      const isResolved = inc.status === 'RESOLVED';
      return {
        id: `inc-${inc.id}-${inc.status}`,
        type: isResolved
          ? 'INCIDENT_RESOLVED'
          : inc.incident_type === 'HIGH_LATENCY'
          ? 'HIGH_LATENCY'
          : 'INCIDENT_CREATED',
        title: isResolved
          ? `Incident #${inc.id} resolved (${inc.incident_type})`
          : `Incident #${inc.id} created (${inc.incident_type})`,
        detail:
          inc.details ||
          `${ep?.name || `Endpoint #${inc.endpoint_id}`} triggered ${inc.incident_type}.`,
        timestamp: isResolved && inc.resolved_at ? inc.resolved_at : inc.started_at,
        endpointId: inc.endpoint_id,
        endpointName: ep?.name,
        severity: isResolved ? 'resolved' : inc.incident_type === 'OUTAGE' ? 'critical' : 'warning',
      };
    });

    return [...localActivity, ...incidentEvents].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }, [mode, localActivity, incidents, endpoints]);

  const notificationItems = useMemo(
    () =>
      activityEvents.filter((e) =>
        ['INCIDENT_CREATED', 'INCIDENT_RESOLVED', 'HIGH_LATENCY', 'NOTIFICATION_FAILED'].includes(
          e.type
        )
      ),
    [activityEvents]
  );

  const handleSaveEndpoint = async (payload, existingId) => {
    if (mode === 'demo') {
      if (existingId) {
        setEndpoints((prev) =>
          prev.map((ep) =>
            ep.id === existingId ? { ...ep, ...payload, updated_at: new Date().toISOString() } : ep
          )
        );
        pushLocalActivity({
          type: 'ENDPOINT_ADDED',
          title: `Endpoint updated: ${payload.name}`,
          detail: `${payload.method} ${payload.url} (interval ${payload.interval_seconds}s)`,
          endpointId: existingId,
          endpointName: payload.name,
          severity: 'info',
        });
      } else {
        const newId = Math.max(200, ...endpoints.map((e) => e.id)) + 1;
        const nowIso = new Date().toISOString();
        const created = {
          id: newId,
          ...payload,
          is_active: true,
          failure_threshold: 3,
          latency_threshold_ms: 1000,
          latency_failure_threshold: 2,
          consecutive_failures: 0,
          consecutive_slow_checks: 0,
          last_enqueued_at: null,
          created_at: nowIso,
          updated_at: nowIso,
        };
        setEndpoints((prev) => [created, ...prev]);
        setHistoryByEndpoint((prev) => ({ ...prev, [newId]: [] }));
        pushLocalActivity({
          type: 'ENDPOINT_ADDED',
          title: `Endpoint added: ${payload.name}`,
          detail: `${payload.method} ${payload.url} registered (demo mode).`,
          endpointId: newId,
          endpointName: payload.name,
          severity: 'info',
        });
      }
      return;
    }

    if (!token) return;
    if (existingId) {
      const res = await apiClient.updateEndpoint(token, existingId, payload);
      setEndpoints((prev) => prev.map((ep) => (ep.id === existingId ? res.endpoint : ep)));
      if (selectedEndpoint?.id === existingId) setSelectedEndpoint(res.endpoint);
    } else {
      const res = await apiClient.createEndpoint(token, payload);
      setEndpoints((prev) => [res.endpoint, ...prev]);
      setHistoryByEndpoint((prev) => ({ ...prev, [res.endpoint.id]: [] }));
      pushLocalActivity({
        type: 'ENDPOINT_ADDED',
        title: `Endpoint added: ${res.endpoint.name}`,
        detail: `${res.endpoint.method} ${res.endpoint.url} (interval ${res.endpoint.interval_seconds}s)`,
        endpointId: res.endpoint.id,
        endpointName: res.endpoint.name,
        severity: 'info',
      });
    }
  };

  const handleToggleActive = async (ep) => {
    const nextActive = !ep.is_active;
    if (mode === 'live' && token) {
      await apiClient.toggleEndpoint(token, ep.id, nextActive);
    }
    setEndpoints((prev) =>
      prev.map((item) => (item.id === ep.id ? { ...item, is_active: nextActive } : item))
    );
    if (selectedEndpoint?.id === ep.id) {
      setSelectedEndpoint({ ...ep, is_active: nextActive });
    }
    pushLocalActivity({
      type: nextActive ? 'ENDPOINT_RESUMED' : 'ENDPOINT_PAUSED',
      title: nextActive ? `Monitoring resumed: ${ep.name}` : `Monitoring paused: ${ep.name}`,
      detail: `${ep.method} ${ep.url}`,
      endpointId: ep.id,
      endpointName: ep.name,
      severity: 'info',
    });
  };

  const handleDeleteEndpoint = async (ep) => {
    if (mode === 'live' && token) {
      await apiClient.deleteEndpoint(token, ep.id);
    }
    setEndpoints((prev) => prev.filter((item) => item.id !== ep.id));
    setIncidents((prev) => prev.filter((inc) => inc.endpoint_id !== ep.id));
    if (selectedEndpoint?.id === ep.id) setSelectedEndpoint(null);
  };

  const handleSaveSettings = (next) => {
    setSettings(next);
    setApiBaseUrl(next.apiBaseUrl);
    if (mode === 'live') {
      loadLiveData(true);
    }
  };

  return (
    <div className="min-h-screen bg-[#090b0f] text-[#e6edf3]">
      <header className="sticky top-0 z-30 border-b border-[#1b2029] bg-[#0c0f15]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-4">
            <button
              onClick={onBackToLanding}
              className="flex items-center gap-2 text-left hover:opacity-90"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-md border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
                <Radar className="h-4 w-4" />
              </div>
              <span className="font-mono text-sm font-semibold text-[#f0f6fc]">apiRadar</span>
            </button>

            {mode === 'demo' && (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[11px] font-medium text-amber-300">
                DEMO DATA
              </span>
            )}
          </div>

          <nav className="hidden items-center gap-1 rounded-lg border border-[#1d222c] bg-[#090b0f] p-0.5 text-xs md:flex">
            {[
              { id: 'overview', label: 'Overview', icon: Terminal },
              { id: 'endpoints', label: `Endpoints (${endpoints.length})`, icon: Server },
              {
                id: 'incidents',
                label: `Incidents (${activeIncidentsCount})`,
                icon: ShieldAlert,
              },
              { id: 'activity', label: 'Activity', icon: Activity },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition ${
                    activeTab === tab.id
                      ? 'bg-[#171c26] text-[#f0f6fc]'
                      : 'text-[#8b949e] hover:text-[#e6edf3]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {mode === 'live' && (
              <button
                onClick={() => loadLiveData(true)}
                disabled={refreshing}
                title="Refresh monitoring data"
                className="rounded-lg border border-[#222834] bg-[#11151d] p-2 text-[#8b949e] hover:text-[#e6edf3] disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              </button>
            )}

            <div className="relative">
              <button
                onClick={() => {
                  setNotificationsOpen((v) => !v);
                  setUnreadCleared(true);
                }}
                title="Notifications"
                className="relative rounded-lg border border-[#222834] bg-[#11151d] p-2 text-[#8b949e] hover:text-[#e6edf3]"
              >
                <Bell className="h-3.5 w-3.5" />
                {!unreadCleared && settings.emailAlertsEnabled && notificationItems.length > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-rose-400" />
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-[#222834] bg-[#0f131a] shadow-2xl">
                  <div className="flex items-center justify-between border-b border-[#1d222c] px-3.5 py-2.5">
                    <span className="text-xs font-semibold text-[#f0f6fc]">Notifications</span>
                    <span className="font-mono text-[10px] text-[#6e7681]">
                      {notificationItems.length} events
                    </span>
                  </div>
                  <div className="max-h-72 divide-y divide-[#1a1f28] overflow-y-auto">
                    {notificationItems.length === 0 ? (
                      <div className="p-4 text-center text-xs text-[#8b949e]">
                        No incident or alert notifications.
                      </div>
                    ) : (
                      notificationItems.slice(0, 8).map((n) => (
                        <button
                          key={n.id}
                          onClick={() => {
                            setNotificationsOpen(false);
                            setActiveTab('incidents');
                          }}
                          className="block w-full px-3.5 py-2.5 text-left hover:bg-[#141923]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-[#e6edf3]">{n.title}</span>
                            <span className="font-mono text-[10px] text-[#6e7681]">
                              {formatRelativeTime(n.timestamp)}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate font-mono text-[11px] text-[#8b949e]">
                            {n.detail}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={() => setSettingsOpen(true)}
              title="Settings"
              className="rounded-lg border border-[#222834] bg-[#11151d] p-2 text-[#8b949e] hover:text-[#e6edf3]"
            >
              <Settings className="h-3.5 w-3.5" />
            </button>

            {mode === 'demo' ? (
              <button
                onClick={onRequestAuth}
                className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-[#04120b] hover:bg-emerald-400"
              >
                Sign In
              </button>
            ) : (
              <div className="flex items-center gap-2 pl-1">
                <span className="hidden font-mono text-xs text-[#8b949e] lg:inline">
                  {user?.email}
                </span>
                <button
                  onClick={onLogout}
                  title="Sign out"
                  className="inline-flex items-center gap-1 rounded-lg border border-[#222834] bg-[#11151d] px-2.5 py-1.5 text-xs text-[#c9d1d9] hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="flex gap-1 overflow-x-auto border-t border-[#1b2029] px-4 py-2 text-xs md:hidden">
          {['overview', 'endpoints', 'incidents', 'activity'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`rounded-md px-3 py-1 capitalize ${
                activeTab === tab
                  ? 'bg-[#171c26] font-medium text-[#f0f6fc]'
                  : 'text-[#8b949e]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {error && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-200">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => loadLiveData(false)}
                className="rounded-md border border-rose-400/30 bg-rose-500/20 px-3 py-1 font-medium hover:bg-rose-500/30"
              >
                Retry
              </button>
              <button
                onClick={onSwitchToDemo}
                className="rounded-md border border-[#2d3544] bg-[#11151d] px-3 py-1 font-medium text-[#e6edf3] hover:bg-[#181e29]"
              >
                View Demo Data
              </button>
            </div>
          </div>
        )}

        {loading ? (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-28 animate-pulse rounded-xl border border-[#1f242d] bg-[#0f131a]"
                />
              ))}
            </div>
            <div className="h-64 animate-pulse rounded-xl border border-[#1f242d] bg-[#0f131a]" />
          </div>
        ) : (
          <>
            {activeTab === 'overview' && (
              <>
                <OverviewStrip
                  timeRange={timeRange}
                  uptimePct={overallStats.uptimePct}
                  avgLatencyMs={overallStats.avgLatencyMs}
                  totalEndpoints={endpoints.length}
                  healthyCount={healthCounts.healthy}
                  degradedCount={healthCounts.degraded}
                  downCount={healthCounts.down}
                  pausedCount={healthCounts.paused}
                  activeIncidentsCount={activeIncidentsCount}
                  totalChecks={overallStats.totalChecks}
                />

                <AnalyticsCharts
                  points={chartPoints}
                  stats={overallStats}
                  timeRange={timeRange}
                  onTimeRangeChange={setTimeRange}
                />

                <EndpointsTable
                  endpoints={endpoints}
                  historyByEndpoint={historyByEndpoint}
                  incidents={incidents}
                  timeRange={timeRange}
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  onAddClick={() => {
                    setEditingEndpoint(null);
                    setIsFormOpen(true);
                  }}
                  onEditClick={(ep) => {
                    setEditingEndpoint(ep);
                    setIsFormOpen(true);
                  }}
                  onToggleActive={handleToggleActive}
                  onDeleteClick={handleDeleteEndpoint}
                  onSelectEndpoint={setSelectedEndpoint}
                />

                <div className="grid gap-6 lg:grid-cols-2">
                  <IncidentsPanel
                    incidents={incidents}
                    endpoints={endpoints}
                    onSelectIncident={setSelectedIncident}
                  />
                  <ActivityFeed events={activityEvents.slice(0, 8)} />
                </div>
              </>
            )}

            {activeTab === 'endpoints' && (
              <EndpointsTable
                endpoints={endpoints}
                historyByEndpoint={historyByEndpoint}
                incidents={incidents}
                timeRange={timeRange}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                onAddClick={() => {
                  setEditingEndpoint(null);
                  setIsFormOpen(true);
                }}
                onEditClick={(ep) => {
                  setEditingEndpoint(ep);
                  setIsFormOpen(true);
                }}
                onToggleActive={handleToggleActive}
                onDeleteClick={handleDeleteEndpoint}
                onSelectEndpoint={setSelectedEndpoint}
              />
            )}

            {activeTab === 'incidents' && (
              <IncidentsPanel
                incidents={incidents}
                endpoints={endpoints}
                onSelectIncident={setSelectedIncident}
              />
            )}

            {activeTab === 'activity' && <ActivityFeed events={activityEvents} />}
          </>
        )}
      </main>

      <EndpointFormModal
        isOpen={isFormOpen}
        editingEndpoint={editingEndpoint}
        onClose={() => setIsFormOpen(false)}
        onSubmit={handleSaveEndpoint}
      />

      <EndpointDetailDrawer
        endpoint={selectedEndpoint}
        checks={selectedEndpoint ? historyByEndpoint[selectedEndpoint.id] || [] : []}
        incidents={incidents}
        timeRange={timeRange}
        onClose={() => setSelectedEndpoint(null)}
        onEdit={(ep) => {
          setEditingEndpoint(ep);
          setIsFormOpen(true);
        }}
        onToggleActive={handleToggleActive}
      />

      <IncidentDetailModal
        incident={selectedIncident}
        endpoint={
          selectedIncident
            ? endpoints.find((e) => e.id === selectedIncident.endpoint_id)
            : undefined
        }
        checks={selectedIncident ? historyByEndpoint[selectedIncident.endpoint_id] || [] : []}
        onClose={() => setSelectedIncident(null)}
      />

      <SettingsModal
        isOpen={settingsOpen}
        settings={settings}
        onClose={() => setSettingsOpen(false)}
        onSave={handleSaveSettings}
      />
    </div>
  );
}
