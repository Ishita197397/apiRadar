import { useState } from 'react';
import LandingPage from './components/LandingPage.jsx';
import Dashboard from './components/Dashboard.jsx';
import { apiClient } from './lib/api.js';

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem('apiradar_token'));
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('apiradar_user') || 'null');
    } catch {
      return null;
    }
  });
  const [view, setView] = useState(() => (localStorage.getItem('apiradar_token') ? 'live' : 'landing'));
  const [authOpen, setAuthOpen] = useState(false);

  function signOut() {
    localStorage.removeItem('apiradar_token');
    localStorage.removeItem('apiradar_user');
    setToken(null);
    setUser(null);
    setView('landing');
  }

  function onAuthSuccess(result) {
    localStorage.setItem('apiradar_token', result.token);
    localStorage.setItem('apiradar_user', JSON.stringify(result.user));
    setToken(result.token);
    setUser(result.user);
    setAuthOpen(false);
    setView('live');
  }

  return (
    <>
      <div className="radar-backdrop" aria-hidden="true" />
      {view === 'landing' ? (
        <LandingPage
          onStartMonitoring={() => token ? setView('live') : setAuthOpen(true)}
          onViewDemo={() => setView('demo')}
        />
      ) : (
        <Dashboard
          mode={view}
          token={token}
          user={user}
          onLogout={signOut}
          onBack={() => setView('landing')}
          onRequestAuth={() => setAuthOpen(true)}
          onSwitchDemo={() => setView('demo')}
        />
      )}
      {authOpen && (
        <AuthDialog
          onClose={() => setAuthOpen(false)}
          onSuccess={onAuthSuccess}
          onEnterDemo={() => { setAuthOpen(false); setView('demo'); }}
        />
      )}
    </>
  );
}

function AuthDialog({ onClose, onSuccess, onEnterDemo }) {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const result = mode === 'signup'
        ? await apiClient.signup(email.trim(), password)
        : await apiClient.login(email.trim(), password);
      onSuccess(result);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to authenticate.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="dialog auth-dialog" role="dialog" aria-modal="true" aria-labelledby="auth-heading">
        <button className="dialog-close" onClick={onClose} aria-label="Close">×</button>
        <p className="eyebrow">APIRADAR ACCOUNT</p>
        <h2 id="auth-heading">{mode === 'signup' ? 'Create your account' : 'Welcome back'}</h2>
        <p className="muted">Sign in to manage your API monitors.</p>
        <form className="form-stack" onSubmit={submit}>
          <label>Email<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
          <label>Password<input type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} minLength={mode === 'signup' ? 6 : undefined} required /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-primary full-width" type="submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Sign in'}</button>
        </form>
        <div className="auth-switch"><span>{mode === 'signup' ? 'Already have an account?' : 'New to apiRadar?'}</span><button className="text-link" onClick={() => { setMode(mode === 'signup' ? 'login' : 'signup'); setError(''); }}>{mode === 'signup' ? 'Sign in' : 'Create account'}</button></div>
        <button className="text-link demo-entry" onClick={onEnterDemo}>Explore the interactive demo</button>
      </section>
    </div>
  );
}
