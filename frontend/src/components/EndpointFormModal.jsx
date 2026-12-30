import { useEffect, useState } from 'react';
import { X, Loader2, AlertCircle } from 'lucide-react';

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD'];

export function EndpointFormModal({ isOpen, editingEndpoint, onClose, onSubmit }) {
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [method, setMethod] = useState('GET');
  const [intervalSeconds, setIntervalSeconds] = useState(60);
  const [expectedStatusCode, setExpectedStatusCode] = useState(200);
  const [timeoutMs, setTimeoutMs] = useState(10000);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setError(null);
      if (editingEndpoint) {
        setName(editingEndpoint.name);
        setUrl(editingEndpoint.url);
        setMethod(editingEndpoint.method);
        setIntervalSeconds(editingEndpoint.interval_seconds);
        setExpectedStatusCode(editingEndpoint.expected_status_code);
        setTimeoutMs(editingEndpoint.timeout_ms);
      } else {
        setName('');
        setUrl('https://');
        setMethod('GET');
        setIntervalSeconds(60);
        setExpectedStatusCode(200);
        setTimeoutMs(10000);
      }
    }
  }, [isOpen, editingEndpoint]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Endpoint name is required.');
      return;
    }
    try {
      const parsed = new URL(url.trim());
      if (!['http:', 'https:'].includes(parsed.protocol)) {
        setError('Only http:// and https:// URLs are supported.');
        return;
      }
    } catch {
      setError('Enter a valid URL including http:// or https://.');
      return;
    }
    if (!Number.isInteger(intervalSeconds) || intervalSeconds < 60) {
      setError('Monitoring interval must be at least 60 seconds.');
      return;
    }
    if (!Number.isInteger(expectedStatusCode) || expectedStatusCode < 100 || expectedStatusCode > 599) {
      setError('Expected HTTP status code must be between 100 and 599.');
      return;
    }
    if (!Number.isInteger(timeoutMs) || timeoutMs < 1000 || timeoutMs > 30000) {
      setError('Timeout must be between 1000ms and 30000ms.');
      return;
    }

    setSaving(true);
    try {
      await onSubmit(
        {
          name: name.trim(),
          url: url.trim(),
          method,
          interval_seconds: intervalSeconds,
          expected_status_code: expectedStatusCode,
          timeout_ms: timeoutMs,
        },
        editingEndpoint?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save endpoint.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-lg rounded-xl border border-[#222834] bg-[#0f131a] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#1d222c] px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-[#f0f6fc]">
              {editingEndpoint ? 'Edit Monitored Endpoint' : 'Add Monitored Endpoint'}
            </h2>
            <p className="text-xs text-[#8b949e]">
              Configure HTTP target, expected status code, and check interval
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

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#b1bac4]">
              Endpoint Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Users Service API"
              className="w-full rounded-lg border border-[#252c38] bg-[#090b0f] px-3 py-2 text-sm text-[#e6edf3] placeholder-[#586069] focus:border-emerald-500/60 focus:outline-none"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <div className="sm:col-span-1">
              <label className="mb-1.5 block text-xs font-medium text-[#b1bac4]">Method</label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                className="w-full rounded-lg border border-[#252c38] bg-[#090b0f] px-2.5 py-2 font-mono text-xs text-[#e6edf3] focus:border-emerald-500/60 focus:outline-none"
              >
                {METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-3">
              <label className="mb-1.5 block text-xs font-medium text-[#b1bac4]">Target URL</label>
              <input
                type="url"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://api.example.com/users"
                className="w-full rounded-lg border border-[#252c38] bg-[#090b0f] px-3 py-2 font-mono text-xs text-[#e6edf3] placeholder-[#586069] focus:border-emerald-500/60 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#b1bac4]">
                Interval (sec)
              </label>
              <input
                type="number"
                min={60}
                step={10}
                required
                value={intervalSeconds}
                onChange={(e) => setIntervalSeconds(Number(e.target.value))}
                className="w-full rounded-lg border border-[#252c38] bg-[#090b0f] px-3 py-2 font-mono text-xs text-[#e6edf3] focus:border-emerald-500/60 focus:outline-none"
              />
              <span className="mt-1 block text-[10px] text-[#6e7681]">Min 60s</span>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#b1bac4]">
                Expected HTTP
              </label>
              <input
                type="number"
                min={100}
                max={599}
                required
                value={expectedStatusCode}
                onChange={(e) => setExpectedStatusCode(Number(e.target.value))}
                className="w-full rounded-lg border border-[#252c38] bg-[#090b0f] px-3 py-2 font-mono text-xs text-[#e6edf3] focus:border-emerald-500/60 focus:outline-none"
              />
              <span className="mt-1 block text-[10px] text-[#6e7681]">100–599</span>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#b1bac4]">
                Timeout (ms)
              </label>
              <input
                type="number"
                min={1000}
                max={30000}
                step={500}
                required
                value={timeoutMs}
                onChange={(e) => setTimeoutMs(Number(e.target.value))}
                className="w-full rounded-lg border border-[#252c38] bg-[#090b0f] px-3 py-2 font-mono text-xs text-[#e6edf3] focus:border-emerald-500/60 focus:outline-none"
              />
              <span className="mt-1 block text-[10px] text-[#6e7681]">1000–30000ms</span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-[#1d222c] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#252c38] bg-[#11151d] px-3.5 py-2 text-xs font-medium text-[#c9d1d9] hover:bg-[#171d28]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-[#04120b] hover:bg-emerald-400 disabled:opacity-60"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {editingEndpoint ? 'Save Changes' : 'Create Endpoint'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
