import { useCallback, useEffect, useMemo, useState } from 'react';
import { apiClient, ApiError } from '../lib/api.js';
import { DEMO_ACTIVITY, DEMO_ENDPOINTS, DEMO_HISTORY, DEMO_INCIDENTS } from '../lib/demoData.js';
import { checksInRange, computeStats, endpointState, formatTime, relativeTime } from '../lib/metrics.js';
import { LatencyChart, UptimeChart } from './MonitoringCharts.jsx';

const TABS = ['dashboard', 'endpoints', 'incidents', 'activity'];
const EMPTY_ENDPOINT = { name: '', url: 'https://', method: 'GET', interval_seconds: 60, expected_status_code: 200, timeout_ms: 10000 };

function Status({ state }) {
  const label = { healthy: 'Operational', degraded: 'Degraded', down: 'Down', paused: 'Paused', pending: 'Awaiting checks' }[state] || state;
  return <span className={`status status-${state}`}><i />{label}</span>;
}
function Modal({ title, children, onClose, wide = false }) {
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><section className={`dialog ${wide ? 'dialog-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}><div className="dialog-heading"><h2>{title}</h2><button className="dialog-close" onClick={onClose} aria-label="Close">×</button></div>{children}</section></div>;
}

function EndpointForm({ endpoint, onClose, onSave }) {
  const [form, setForm] = useState(endpoint ? { ...endpoint } : { ...EMPTY_ENDPOINT });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  async function submit(event) {
    event.preventDefault();
    setError('');
    const url = form.url.trim();
    try {
      const parsed = new URL(url);
      if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error();
    } catch {
      setError('Enter a valid HTTP or HTTPS URL.');
      return;
    }
    if (!form.name.trim()) return setError('Endpoint name is required.');
    if (!Number.isInteger(Number(form.interval_seconds)) || Number(form.interval_seconds) < 60) return setError('Check interval must be at least 60 seconds.');
    if (!Number.isInteger(Number(form.expected_status_code)) || Number(form.expected_status_code) < 100 || Number(form.expected_status_code) > 599) return setError('Expected status must be between 100 and 599.');
    if (!Number.isInteger(Number(form.timeout_ms)) || Number(form.timeout_ms) < 1000 || Number(form.timeout_ms) > 30000) return setError('Timeout must be between 1000 and 30000 milliseconds.');

    setSaving(true);
    try {
      await onSave({
        name: form.name.trim(), url, method: form.method,
        interval_seconds: Number(form.interval_seconds),
        expected_status_code: Number(form.expected_status_code),
        timeout_ms: Number(form.timeout_ms),
      }, endpoint?.id);
      onClose();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save endpoint.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={endpoint ? 'Edit endpoint' : 'Add endpoint'} onClose={onClose}>
      <form className="form-stack" onSubmit={submit}>
        <label>Endpoint name<input value={form.name} onChange={(event) => update('name', event.target.value)} required /></label>
        <label>URL<input type="url" value={form.url} onChange={(event) => update('url', event.target.value)} required /></label>
        <div className="form-grid">
          <label>Method<select value={form.method} onChange={(event) => update('method', event.target.value)}>{['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD'].map((method) => <option key={method}>{method}</option>)}</select></label>
          <label>Expected status<input type="number" min="100" max="599" value={form.expected_status_code} onChange={(event) => update('expected_status_code', Number(event.target.value))} /></label>
          <label>Interval (seconds)<input type="number" min="60" step="1" value={form.interval_seconds} onChange={(event) => update('interval_seconds', Number(event.target.value))} /></label>
          <label>Timeout (milliseconds)<input type="number" min="1000" max="30000" step="1000" value={form.timeout_ms} onChange={(event) => update('timeout_ms', Number(event.target.value))} /></label>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="dialog-actions"><button className="button button-outline" type="button" onClick={onClose}>Cancel</button><button className="button button-primary" type="submit" disabled={saving}>{saving ? 'Saving…' : endpoint ? 'Save changes' : 'Add monitor'}</button></div>
      </form>
    </Modal>
  );
}
function EndpointTable({ endpoints, historyByEndpoint, incidents, search, onSearch, onAdd, onEdit, onToggle, onDelete, onSelect, demo }) {
  const visible = endpoints.filter((endpoint) => `${endpoint.name} ${endpoint.url} ${endpoint.method}`.toLowerCase().includes(search.toLowerCase()));
  return (
    <section className="panel endpoint-panel">
      <div className="panel-heading"><div><p className="eyebrow">MONITORED APIS</p><h2>Endpoints <span className="count-chip">{endpoints.length}/5</span></h2></div><div className="panel-tools"><input className="search-input" placeholder="Search endpoints" value={search} onChange={(event) => onSearch(event.target.value)} /><button className="button button-primary button-small" onClick={onAdd} disabled={endpoints.length >= 5}>Add endpoint</button></div></div>
      <div className="endpoint-list">
        {visible.map((endpoint) => {
          const checks = historyByEndpoint[endpoint.id] || [];
          const uptime30d = computeStats(checksInRange(checks, '30d')).uptimePct;
          const latest = [...checks].sort((a, b) => new Date(b.checked_at) - new Date(a.checked_at))[0];
          const state = endpointState(endpoint, checks, incidents);
          return (
            <div className={`endpoint-row ${state === 'down' ? 'endpoint-row-down' : ''}`} key={endpoint.id}>
              <button className="endpoint-row-main" onClick={() => onSelect(endpoint)} aria-label={`View logs for ${endpoint.name}`}>
                <span className="endpoint-row-identity"><strong>{endpoint.name}<span className="endpoint-row-chevron" aria-hidden="true">›</span></strong><small>{endpoint.url}</small></span>
                <span className="method-badge">{endpoint.method}</span>
                <span className={`endpoint-status endpoint-status-${state}`}><i />{state === 'healthy' ? 'Up' : state === 'down' ? 'Down' : state === 'degraded' ? 'Degraded' : state === 'paused' ? 'Paused' : 'Pending'}</span>
                <span className="endpoint-row-metrics">
                  <span><small>UPTIME 30D</small><strong className="mono">{uptime30d === null ? '—' : `${uptime30d.toFixed(2)}%`}</strong></span>
                  <span><small>LATENCY</small><strong className="mono">{latest?.response_time_ms == null ? '—' : `${latest.response_time_ms} ms`}</strong></span>
                  <span><small>LAST CHECK</small><strong>{latest ? relativeTime(latest.checked_at) : '—'}</strong></span>
                </span>
              </button>
              <div className="endpoint-row-actions" aria-label={`${endpoint.name} actions`}>
                <button className="text-link" onClick={() => onEdit(endpoint)}>Edit</button>
                <button className="text-link" onClick={() => onToggle(endpoint)}>{endpoint.is_active ? 'Pause' : 'Resume'}</button>
                <button className="text-link danger-link" onClick={() => onDelete(endpoint)}>Delete</button>
              </div>
            </div>
          );
        })}
        {visible.length === 0 && <p className="empty-message">{endpoints.length ? 'No endpoints match this search.' : 'No monitors yet. Add an endpoint to begin.'}</p>}
      </div>
      {demo && <p className="panel-foot">Sample data · Changes in demo mode are temporary.</p>}
    </section>
  );
}

function IncidentRows({ incidents, endpoints, onSelect }) {
  if (!incidents.length) return <p className="empty-message">No incidents recorded.</p>;
  return <div className="incident-rows">{[...incidents].sort((a, b) => new Date(b.started_at) - new Date(a.started_at)).map((incident) => {
    const endpoint = endpoints.find((item) => item.id === incident.endpoint_id);
    const isOutage = incident.incident_type === 'OUTAGE';
    const isOngoing = incident.status === 'ONGOING';
    const title = `${isOutage ? 'Service Outage' : 'High Latency'} — ${endpoint?.name || `Endpoint ${incident.endpoint_id}`}`;
    const endTime = isOngoing ? Date.now() : incident.resolved_at;
    const duration = formatIncidentDuration(incident.started_at, endTime);
    const started = new Date(incident.started_at);
    const startedLabel = Number.isNaN(started.getTime())
      ? 'Started —'
      : `Started ${started.toLocaleDateString([], { day: '2-digit', month: 'short' })}, ${started.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}`;
    const state = isOngoing ? 'ongoing' : 'resolved';
    return (
      <button className="incident-row" key={incident.id} onClick={() => onSelect(incident)} aria-label={`${title}, ${state}`}>
        <span className={`incident-row-icon ${isOngoing ? 'incident-icon-open' : 'incident-icon-resolved'}`} aria-hidden="true">{isOngoing ? '!' : '✓'}</span>
        <span className="incident-row-content">
          <span className="incident-row-title">
            <strong>{title}</strong>
            <span className={`incident-badge ${isOutage ? 'incident-severity-critical' : 'incident-severity-warning'}`}>{isOutage ? 'CRITICAL' : 'WARNING'}</span>
            <span className={`incident-badge incident-state-${state}`}>{state}</span>
          </span>
          <span className="incident-row-meta">
            <span>{endpoint?.url || `Endpoint ${incident.endpoint_id}`}</span>
            <span>Type: {incident.incident_type}</span>
            {incident.details && <span>{incident.details}</span>}
          </span>
        </span>
        <span className="incident-row-time">
          <strong><span aria-hidden="true">◷</span> {duration}</strong>
          <small>{startedLabel}</small>
        </span>
        <span className="incident-row-chevron" aria-hidden="true">›</span>
      </button>
    );
  })}</div>;
}

function formatIncidentDuration(startValue, endValue) {
  if (!startValue || !endValue) return '—';
  const start = new Date(startValue).getTime();
  const end = new Date(endValue).getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end)) return '—';
  const seconds = Math.max(0, Math.floor((end - start) / 1000));
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = seconds % 60;
  if (days) return `${days}d ${hours}h`;
  if (hours) return `${hours}h ${minutes}m`;
  if (minutes) return `${minutes}m ${remainder}s`;
  return `${remainder}s`;
}

export default function Dashboard({ mode, token, user, onLogout, onBack, onRequestAuth, onSwitchDemo }) {
  const demo = mode === 'demo';
  const [tab, setTab] = useState(demo ? 'endpoints' : 'dashboard');
  const [range, setRange] = useState('24h');
  const [endpoints, setEndpoints] = useState([]);
  const [historyByEndpoint, setHistoryByEndpoint] = useState({});
  const [incidents, setIncidents] = useState([]);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(!demo);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(undefined);
  const [selectedEndpoint, setSelectedEndpoint] = useState(null);
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const tabs = demo ? TABS.filter((item) => item !== 'dashboard') : TABS;

  useEffect(() => {
    setTab(demo ? 'endpoints' : 'dashboard');
  }, [demo]);

  const loadLiveData = useCallback(async (background = false) => {
    if (!token || demo) return;
    if (!background) setLoading(true);
    setError('');
    try {
      const result = await apiClient.getEndpoints(token);
      const eps = result.endpoints || [];
      const details = await Promise.all(eps.map(async (endpoint) => {
        const [history, incidentsResponse] = await Promise.all([
          apiClient.getEndpointHistory(token, endpoint.id),
          apiClient.getEndpointIncidents(token, endpoint.id),
        ]);
        return { id: endpoint.id, history: history.history || [], incidents: incidentsResponse.incidents || [] };
      }));
      const nextHistory = {};
      const nextIncidents = [];
      details.forEach((detail) => { nextHistory[detail.id] = detail.history; nextIncidents.push(...detail.incidents); });
      setEndpoints(eps);
      setHistoryByEndpoint(nextHistory);
      setIncidents(nextIncidents);
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 401) {
        onLogout();
        return;
      }
      setError(requestError instanceof Error ? requestError.message : 'Unable to load monitoring data.');
    } finally {
      setLoading(false);
    }
  }, [demo, onLogout, token]);

  useEffect(() => {
    if (demo) {
      setError('');
      setEndpoints(DEMO_ENDPOINTS.map((item) => ({ ...item })));
      setHistoryByEndpoint(Object.fromEntries(Object.entries(DEMO_HISTORY).map(([id, checks]) => [id, [...checks]])));
      setIncidents(DEMO_INCIDENTS.map((item) => ({ ...item })));
      setActivity(DEMO_ACTIVITY.map((item) => ({ ...item })));
      setLoading(false);
    } else {
      setEndpoints([]);
      setHistoryByEndpoint({});
      setIncidents([]);
      setActivity([]);
      loadLiveData();
    }
  }, [demo, loadLiveData]);

  useEffect(() => {
    if (demo) return undefined;
    const id = window.setInterval(() => loadLiveData(true), 15_000);
    return () => window.clearInterval(id);
  }, [demo, loadLiveData]);

  const activeIncidents = incidents.filter((incident) => incident.status === 'ONGOING');
  const allChecks = useMemo(() => Object.values(historyByEndpoint).flat(), [historyByEndpoint]);
  const checks = useMemo(() => checksInRange(allChecks, range), [allChecks, range]);
  const stats = useMemo(() => computeStats(checks), [checks]);
  const healthCounts = endpoints.reduce((counts, endpoint) => {
    const state = endpointState(endpoint, historyByEndpoint[endpoint.id] || [], incidents);
    counts[state] = (counts[state] || 0) + 1;
    return counts;
  }, {});
  const recentEvents = useMemo(() => {
    const fromIncidents = incidents.map((incident) => ({
      id: `incident-${incident.id}`,
      title: `${incident.status === 'ONGOING' ? 'Incident opened' : 'Incident resolved'} · ${incident.incident_type}`,
      detail: incident.details || '',
      timestamp: incident.status === 'RESOLVED' && incident.resolved_at ? incident.resolved_at : incident.started_at,
      endpoint_id: incident.endpoint_id,
    }));
    return [...activity, ...fromIncidents].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  }, [activity, incidents]);

  function addActivity(title, detail, endpointId) {
    setActivity((current) => [{ id: `local-${Date.now()}`, title, detail, endpointId, timestamp: new Date().toISOString() }, ...current]);
  }

  async function saveEndpoint(payload, id) {
    if (demo) {
      if (id) setEndpoints((current) => current.map((item) => item.id === id ? { ...item, ...payload } : item));
      else {
        if (endpoints.length >= 5) throw new Error('Monitor limit reached: Maximum 5 endpoints allowed per user.');
        const newId = Math.max(200, ...endpoints.map((item) => Number(item.id))) + 1;
        const created = { ...payload, id: newId, is_active: true, latency_threshold_ms: 1000 };
        setEndpoints((current) => [created, ...current]);
        setHistoryByEndpoint((current) => ({ ...current, [newId]: [] }));
      }
      addActivity(`${id ? 'Endpoint updated' : 'Endpoint added'} · ${payload.name}`, `${payload.method} ${payload.url}`, id);
      return;
    }
    if (id) {
      const result = await apiClient.updateEndpoint(token, id, payload);
      setEndpoints((current) => current.map((item) => item.id === id ? result.endpoint : item));
      setSelectedEndpoint((current) => current?.id === id ? result.endpoint : current);
    } else {
      const result = await apiClient.createEndpoint(token, payload);
      setEndpoints((current) => [result.endpoint, ...current]);
      setHistoryByEndpoint((current) => ({ ...current, [result.endpoint.id]: [] }));
      addActivity(`Endpoint added · ${result.endpoint.name}`, `${result.endpoint.method} ${result.endpoint.url}`, result.endpoint.id);
    }
  }

  async function toggleEndpoint(endpoint) {
    const isActive = !endpoint.is_active;
    if (!demo) await apiClient.toggleEndpoint(token, endpoint.id, isActive);
    setEndpoints((current) => current.map((item) => item.id === endpoint.id ? { ...item, is_active: isActive } : item));
    addActivity(`Monitoring ${isActive ? 'resumed' : 'paused'} · ${endpoint.name}`, `${endpoint.method} ${endpoint.url}`, endpoint.id);
  }

  async function deleteEndpoint(endpoint) {
    if (!window.confirm(`Delete monitor "${endpoint.name}"? This also deletes its history and incidents.`)) return;
    try {
      if (!demo) await apiClient.deleteEndpoint(token, endpoint.id);
      setEndpoints((current) => current.filter((item) => item.id !== endpoint.id));
      setIncidents((current) => current.filter((item) => item.endpoint_id !== endpoint.id));
      setHistoryByEndpoint((current) => {
        const next = { ...current };
        delete next[endpoint.id];
        return next;
      });
      setSelectedEndpoint(null);
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Unable to delete endpoint.');
    }
  }

  return (
    <div className="dashboard">
      <header className="dashboard-nav">
        <div className="dashboard-nav-inner">
          <button className="wordmark" onClick={onBack}>apiRadar</button>
          <nav className="dashboard-tabs" aria-label="Dashboard sections">
            {tabs.map((item) => <button key={item} className={tab === item ? 'tab-active' : ''} onClick={() => setTab(item)}><span>{item}</span>{item === 'endpoints' && <span className="nav-count">{endpoints.length}</span>}{item === 'incidents' && <span className="nav-count nav-count-alert">{activeIncidents.length}</span>}</button>)}
          </nav>
          <div className="nav-actions">
            <button className="icon-button" onClick={() => setNotificationsOpen((value) => !value)} aria-label="Notifications">◎{activeIncidents.length > 0 && <i className="notification-dot" />}</button>
            <span className="account-divider" aria-hidden="true" />
            <div className="account-menu-wrap">
              <button className="account-pill" onClick={() => setAccountOpen((value) => !value)} aria-expanded={accountOpen} aria-haspopup="menu" aria-label={`Account menu for ${demo ? 'Demo User' : user?.email || 'user'}`}>
                <span className="account-avatar" aria-hidden="true">{(demo ? 'D' : user?.email?.charAt(0) || 'A').toUpperCase()}</span>
                <span className="account-name">{demo ? 'Demo User' : user?.email?.split('@')[0] || 'Account'}</span>
                <svg className="account-chevron" aria-hidden="true" viewBox="0 0 12 12"><path d="m3 4.5 3 3 3-3" /></svg>
              </button>
              {accountOpen && <div className="account-dropdown" role="menu"><span className="account-email">{demo ? 'Sample workspace' : user?.email}</span><button role="menuitem" onClick={() => { setAccountOpen(false); if (demo) onRequestAuth(); else onLogout(); }}>{demo ? 'Sign in to save your data' : 'Sign out'}</button></div>}
            </div>
          </div>
        </div>
        <div className="mobile-tabs">{tabs.map((item) => <button key={item} className={tab === item ? 'tab-active' : ''} onClick={() => setTab(item)}>{item}</button>)}</div>
      </header>

      <main className="dashboard-main">
        {demo && <div className="demo-notice" role="status"><span>DEMO DATA</span><p>Sample endpoints, checks, and incidents. Changes are temporary.</p><button className="text-link" onClick={onRequestAuth}>Create your workspace →</button></div>}
        {error && <div className="notice notice-error" role="alert"><span>{error}</span><div className="panel-tools"><button className="button button-outline button-small" onClick={() => loadLiveData()}>Retry</button><button className="button button-outline button-small" onClick={onSwitchDemo}>View demo data</button></div></div>}
        {notificationsOpen && <div className="notification-panel"><div className="panel-heading"><h3>Incident notifications</h3><button className="text-link" onClick={() => setNotificationsOpen(false)}>Close</button></div>{recentEvents.filter((item) => String(item.title).toLowerCase().includes('incident')).slice(0, 8).map((item) => <button key={item.id} className="notification-row" onClick={() => { setTab('incidents'); setNotificationsOpen(false); }}><strong>{item.title}</strong><small>{item.detail || formatTime(item.timestamp)}</small></button>)}{recentEvents.length === 0 && <p className="empty-message">No incident notifications.</p>}</div>}
        {loading ? <div className="loading-panel">Loading monitoring data…</div> : (
          <>
            {tab === 'incidents' ? (
              <div className="dashboard-title incident-page-heading">
                <div><h1>Incidents</h1><p>Automated outage and high-latency incidents. Click any row for timeline &amp; failure details.</p></div>
                <span className="incident-total">{activeIncidents.length} ongoing · {incidents.length - activeIncidents.length} resolved</span>
              </div>
            ) : tab === 'dashboard' ? (
              <div className="dashboard-title"><div><p className="eyebrow">LIVE WORKSPACE</p><h1>Dashboard</h1></div><div className="range-switch" aria-label="Select time range">{['24h', '7d', '30d'].map((value) => <button key={value} className={range === value ? 'range-active' : ''} onClick={() => setRange(value)}>{value}</button>)}</div></div>
            ) : (
              <div className="dashboard-title"><div><p className="eyebrow">{demo ? 'SAMPLE WORKSPACE' : user?.email || 'LIVE WORKSPACE'}</p><h1>{tab}</h1></div></div>
            )}
            {tab === 'dashboard' && <>
              <div className="overview-grid">
                <MetricCard label={`Uptime · ${range}`} value={stats.uptimePct === null ? '—' : `${stats.uptimePct.toFixed(2)}%`} note={`${stats.totalChecks} recorded checks`} />
                <MetricCard label="Average latency" value={stats.avgLatencyMs === null ? '—' : `${stats.avgLatencyMs} ms`} note="Successful checks in selected range" />
                <MetricCard label="Monitors" value={endpoints.length} note={`${healthCounts.healthy || 0} operational · ${healthCounts.degraded || 0} degraded · ${healthCounts.down || 0} down`} />
                <MetricCard label="Open incidents" value={activeIncidents.length} note="Across monitored endpoints" />
              </div>
              <div className="dashboard-charts">
                <UptimeChart checks={checks} range={range} />
                <LatencyChart checks={checks} range={range} />
              </div>
            </>}
            {tab === 'endpoints' && <EndpointTable endpoints={endpoints} historyByEndpoint={historyByEndpoint} incidents={incidents} search={search} onSearch={setSearch} onAdd={() => setEditing(null)} onEdit={setEditing} onToggle={(endpoint) => toggleEndpoint(endpoint).catch((actionError) => setError(actionError.message))} onDelete={deleteEndpoint} onSelect={setSelectedEndpoint} demo={demo} />}
            {tab === 'incidents' && <section className="panel incident-panel" aria-label="Incident history"><IncidentRows incidents={incidents} endpoints={endpoints} onSelect={setSelectedIncident} /></section>}
            {tab === 'activity' && <section className="panel"><div className="panel-heading"><div><p className="eyebrow">AUDIT TRAIL</p><h2>Activity</h2></div></div>{recentEvents.length ? <div className="activity-list">{recentEvents.map((event) => <div className="activity-row" key={event.id}><i /><span><strong>{event.title}</strong><small>{event.detail}</small></span><time>{relativeTime(event.timestamp)}</time></div>)}</div> : <p className="empty-message">No activity recorded yet.</p>}</section>}
          </>
        )}
      </main>

      <footer className="dashboard-footer"><span>apiRadar · API uptime monitoring</span><button className="button button-outline button-small" onClick={onBack}>← Back to landing page</button>{!demo && <span className="muted">{user?.email}</span>}</footer>

      {editing !== undefined && <EndpointForm endpoint={editing || null} onClose={() => setEditing(undefined)} onSave={saveEndpoint} />}
      {selectedEndpoint && (
        <Modal title={selectedEndpoint.name} onClose={() => setSelectedEndpoint(null)} wide>
          <p className="mono endpoint-url">{selectedEndpoint.method} {selectedEndpoint.url}</p>
          <div className="detail-meta">
            <span><small>STATUS</small><Status state={endpointState(selectedEndpoint, historyByEndpoint[selectedEndpoint.id] || [], incidents)} /></span>
            <span><small>CHECK INTERVAL</small><strong>{selectedEndpoint.interval_seconds}s</strong></span>
            <span><small>EXPECTED HTTP</small><strong>{selectedEndpoint.expected_status_code}</strong></span>
          </div>
          <h3 className="subheading">Recent checks</h3>
          <div className="table-scroll">
            <table className="status-table compact-table">
              <thead><tr><th>Checked</th><th>Result</th><th>HTTP</th><th>Latency</th><th>Error</th></tr></thead>
              <tbody>{[...(historyByEndpoint[selectedEndpoint.id] || [])].sort((a, b) => new Date(b.checked_at) - new Date(a.checked_at)).slice(0, 20).map((check) => <tr key={check.id}><td className="mono">{formatTime(check.checked_at)}</td><td><Status state={check.status === 'up' ? 'healthy' : 'down'} /></td><td className="mono">{check.status_code ?? '—'}</td><td className="mono">{check.response_time_ms == null ? '—' : `${check.response_time_ms} ms`}</td><td>{check.error || '—'}</td></tr>)}</tbody>
            </table>
            {!(historyByEndpoint[selectedEndpoint.id] || []).length && <p className="empty-message">No monitoring logs recorded yet.</p>}
          </div>
          <div className="dialog-actions">
            <button className="button button-outline" onClick={() => { setSelectedEndpoint(null); setEditing(selectedEndpoint); }}>Edit endpoint</button>
            <button className="button button-primary" onClick={async () => {
              try {
                await toggleEndpoint(selectedEndpoint);
                setSelectedEndpoint((current) => current ? { ...current, is_active: !current.is_active } : null);
              } catch (actionError) {
                setError(actionError instanceof Error ? actionError.message : 'Unable to update monitor.');
              }
            }}>{selectedEndpoint.is_active ? 'Pause monitoring' : 'Resume monitoring'}</button>
          </div>
        </Modal>
      )}
      {selectedIncident && <Modal title={selectedIncident.incident_type === 'OUTAGE' ? 'Outage incident' : 'High latency incident'} onClose={() => setSelectedIncident(null)}><div className="incident-detail"><Status state={selectedIncident.status === 'ONGOING' ? selectedIncident.incident_type === 'OUTAGE' ? 'down' : 'degraded' : 'healthy'} /><p>{selectedIncident.details || 'No additional incident details.'}</p><dl><dt>Started</dt><dd>{formatTime(selectedIncident.started_at)}</dd><dt>Last observed</dt><dd>{formatTime(selectedIncident.last_observed_at)}</dd><dt>Resolved</dt><dd>{formatTime(selectedIncident.resolved_at)}</dd></dl></div></Modal>}
    </div>
  );
}

function MetricCard({ label, value, note }) {
  return <article className="metric-card"><p>{label}</p><strong className="mono">{value}</strong><small>{note}</small></article>;
}
