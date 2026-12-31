import { useEffect } from 'react';
import { DEMO_ENDPOINTS, DEMO_HISTORY, DEMO_INCIDENTS } from '../lib/demoData';
import { checksInRange, computeStats, endpointState, relativeTime } from '../lib/metrics';
import { LatencyChart } from './MonitoringCharts.jsx';

function useScrollReveal() {
  useEffect(() => {
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    document.documentElement.classList.add('motion-ready');
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll('[data-reveal]').forEach((element) => observer.observe(element));
    return () => {
      observer.disconnect();
      document.documentElement.classList.remove('motion-ready');
    };
  }, []);
}

function getLast(checks = []) {
  return [...checks].sort((a, b) => new Date(b.checked_at) - new Date(a.checked_at))[0];
}

export function LandingPage({ onStartMonitoring, onViewDemo }) {
  useScrollReveal();
  const insightChecks = checksInRange(Object.values(DEMO_HISTORY).flat(), '24h');

  return (
    <div className="landing">
      <header className="site-nav">
        <a className="wordmark" href="#top" aria-label="apiRadar home">apiRadar</a>
        <nav>
          <button className="text-link" onClick={onViewDemo}>View demo</button>
          <button className="button button-outline button-small" onClick={onStartMonitoring}>Start monitoring</button>
        </nav>
      </header>

      <main id="top">
        <section className="hero">
          <h1>Know when your APIs go down.<br /><span>Before your users do.</span></h1>
          <p className="hero-copy">Monitor uptime, latency, and incidents across every endpoint from one clear dashboard.</p>
        </section>

        <section id="status-preview" className="section-wrap reveal" data-reveal aria-label="Monitor overview">
          <div className="landing-monitor-window">
            <div className="landing-monitor-bar">
              <span className="landing-window-dots" aria-hidden="true"><i /><i /><i /></span>
            </div>
            <div className="landing-monitor-table-scroll">
              <div className="landing-monitor-table">
                {DEMO_ENDPOINTS.map((endpoint) => {
                  const checks = DEMO_HISTORY[endpoint.id] || [];
                  const latest = getLast(checks);
                  const uptime = computeStats(checksInRange(checks, '30d')).uptimePct;
                  const state = endpointState(endpoint, checks, DEMO_INCIDENTS);
                  const statusLabel = state === 'healthy' ? 'Up' : state === 'down' ? 'Down' : state === 'degraded' ? 'Degraded' : state === 'paused' ? 'Paused' : 'Pending';
                  return (
                    <button className="landing-monitor-grid landing-monitor-row" key={endpoint.id} onClick={onViewDemo} aria-label={`View ${endpoint.name} monitoring details`}>
                      <span className="landing-monitor-identity"><strong>{endpoint.name}</strong><small>{endpoint.url}</small></span>
                      <span className="method-badge">{endpoint.method}</span>
                      <span className={`endpoint-status endpoint-status-${state}`}><i />{statusLabel}</span>
                      <span className="landing-monitor-metric"><small>UPTIME 30D</small><strong>{uptime === null ? '—' : `${uptime.toFixed(2)}%`}</strong></span>
                      <span className="landing-monitor-metric"><small>LATENCY</small><strong>{latest?.response_time_ms == null ? '—' : `${latest.response_time_ms} ms`}</strong></span>
                      <span className="landing-monitor-metric"><small>LAST CHECK</small><strong>{latest ? relativeTime(latest.checked_at) : '—'}</strong></span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <section className="section-wrap insight-preview reveal" data-reveal>
          <div className="insight-heading">
            <div><h2>No Spike Goes <span>Unnoticed</span></h2><p className="insight-description">From the first latency spike to full recovery, get complete visibility into every performance incident.</p></div>
          </div>
          <LatencyChart checks={insightChecks} range="24h" />
        </section>

      </main>

      <p className="pre-footer-tagline">Keeping Engineers Informed,<br /><span>Not Overwhelmed</span></p>

      <footer className="site-footer">
        <div className="footer-cta footer-cta-button-only">
          <button className="button button-primary" onClick={onStartMonitoring}>Start monitoring</button>
          <button className="button button-outline" onClick={onViewDemo}>Dashboard demo</button>
        </div>
        <div className="footer-bottom">
          <a className="wordmark" href="#top">apiRadar</a>
          <nav className="footer-nav" aria-label="Footer navigation">
            <button className="footer-link" onClick={onViewDemo}>Dashboard demo</button>
            <a className="footer-link" href="#status-preview">Uptime checks</a>
            <button className="footer-link" onClick={onViewDemo}>Incident history</button>
          </nav>
          <span className="copyright">© {new Date().getFullYear()} apiRadar</span>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;
