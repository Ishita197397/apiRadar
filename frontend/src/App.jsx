import { useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { Dashboard } from './components/Dashboard';
import { LandingPage } from './components/LandingPage';

export function App() {
  const [token, setToken] = useState(() => localStorage.getItem('apiradar_token'));
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem('apiradar_user');
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  });

  const [view, setView] = useState(() => (token ? 'live' : 'landing'));
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const handleAuthSuccess = (newToken, newUser) => {
    localStorage.setItem('apiradar_token', newToken);
    localStorage.setItem('apiradar_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
    setAuthModalOpen(false);
    setView('live');
  };

  const handleLogout = () => {
    localStorage.removeItem('apiradar_token');
    localStorage.removeItem('apiradar_user');
    setToken(null);
    setUser(null);
    setView('landing');
  };

  return (
    <>
      {view === 'landing' ? (
        <LandingPage
          onStartMonitoring={() => {
            if (token) setView('live');
            else setAuthModalOpen(true);
          }}
          onExploreDashboard={() => {
            if (token) setView('live');
            else setView('demo');
          }}
        />
      ) : (
        <Dashboard
          mode={view === 'live' ? 'live' : 'demo'}
          token={token}
          user={user}
          onBackToLanding={() => setView('landing')}
          onRequestAuth={() => setAuthModalOpen(true)}
          onLogout={handleLogout}
          onSwitchToDemo={() => setView('demo')}
        />
      )}

      <AuthModal
        isOpen={authModalOpen}
        initialMode="login"
        onClose={() => setAuthModalOpen(false)}
        onSuccess={handleAuthSuccess}
        onEnterDemo={() => {
          setAuthModalOpen(false);
          setView('demo');
        }}
      />
    </>
  );
}

export default App;
