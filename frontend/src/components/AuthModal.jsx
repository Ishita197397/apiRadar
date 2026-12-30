import { useState } from 'react';
import { X, Loader2, AlertCircle, Radar } from 'lucide-react';
import { apiClient, ApiError } from '../lib/api';

export function AuthModal({
  isOpen,
  initialMode = 'login',
  onClose,
  onSuccess,
  onEnterDemo,
}) {
  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res =
        mode === 'signup'
          ? await apiClient.signup(email, password)
          : await apiClient.login(email, password);
      onSuccess(res.token, res.user);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Authentication failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-md rounded-xl border border-[#222834] bg-[#0f131a] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#1d222c] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-md border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
              <Radar className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#e6edf3]">
                {mode === 'login' ? 'Sign in to apiRadar' : 'Create apiRadar account'}
              </h2>
              <p className="text-xs text-[#8b949e]">Sign in to monitor your endpoints</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-1 text-[#8b949e] hover:bg-[#1a202c] hover:text-[#e6edf3]"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div className="grid grid-cols-2 rounded-lg border border-[#1d222c] bg-[#090b0f] p-1 text-xs font-medium">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`rounded-md py-1.5 transition ${
                mode === 'login'
                  ? 'bg-[#171c26] text-[#e6edf3]'
                  : 'text-[#8b949e] hover:text-[#e6edf3]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
              className={`rounded-md py-1.5 transition ${
                mode === 'signup'
                  ? 'bg-[#171c26] text-[#e6edf3]'
                  : 'text-[#8b949e] hover:text-[#e6edf3]'
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#b1bac4]">Email address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="dev@company.com"
              className="w-full rounded-lg border border-[#252c38] bg-[#090b0f] px-3 py-2 text-sm text-[#e6edf3] placeholder-[#586069] focus:border-emerald-500/60 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#b1bac4]">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full rounded-lg border border-[#252c38] bg-[#090b0f] px-3 py-2 text-sm text-[#e6edf3] placeholder-[#586069] focus:border-emerald-500/60 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-[#04120b] transition hover:bg-emerald-400 disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>

          <div className="border-t border-[#1d222c] pt-3 text-center">
            <button
              type="button"
              onClick={onEnterDemo}
              className="text-xs text-[#8b949e] underline-offset-4 hover:text-[#e6edf3] hover:underline"
            >
              Or explore the dashboard with sample demo data
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
