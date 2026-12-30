import { useState } from 'react';
import { X, Check, Info } from 'lucide-react';

export function SettingsModal({ isOpen, settings, onClose, onSave }) {
  const [apiBaseUrl, setApiBaseUrl] = useState(settings.apiBaseUrl);
  const [pollIntervalSeconds, setPollIntervalSeconds] = useState(settings.pollIntervalSeconds);
  const [emailAlertsEnabled, setEmailAlertsEnabled] = useState(settings.emailAlertsEnabled);
  const [latencyWarningMs, setLatencyWarningMs] = useState(settings.latencyWarningMs);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      apiBaseUrl: apiBaseUrl.trim().replace(/\/+$/, ''),
      pollIntervalSeconds,
      emailAlertsEnabled,
      alertEmail: settings.alertEmail,
      latencyWarningMs,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-xl border border-[#222834] bg-[#0f131a] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#1d222c] px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-[#f0f6fc]">Workspace Settings</h2>
            <p className="text-xs text-[#8b949e]">
              Configure dashboard connection, polling cadence, and alert display preferences
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-1 text-[#8b949e] hover:bg-[#1a202c] hover:text-[#e6edf3]"
            aria-label="Close settings"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#b1bac4]">
              apiRadar Backend Base URL
            </label>
            <input
              type="url"
              required
              value={apiBaseUrl}
              onChange={(e) => setApiBaseUrl(e.target.value)}
              className="w-full rounded-lg border border-[#252c38] bg-[#090b0f] px-3 py-2 font-mono text-xs text-[#e6edf3] focus:border-emerald-500/60 focus:outline-none"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#b1bac4]">
                Dashboard Auto-Refresh
              </label>
              <select
                value={pollIntervalSeconds}
                onChange={(e) => setPollIntervalSeconds(Number(e.target.value))}
                className="w-full rounded-lg border border-[#252c38] bg-[#090b0f] px-3 py-2 font-mono text-xs text-[#e6edf3] focus:border-emerald-500/60 focus:outline-none"
              >
                <option value={0}>Manual only</option>
                <option value={15}>Every 15s</option>
                <option value={30}>Every 30s</option>
                <option value={60}>Every 60s</option>
                <option value={120}>Every 120s</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#b1bac4]">
                UI Latency Warning (ms)
              </label>
              <input
                type="number"
                min={100}
                max={10000}
                step={50}
                value={latencyWarningMs}
                onChange={(e) => setLatencyWarningMs(Number(e.target.value))}
                className="w-full rounded-lg border border-[#252c38] bg-[#090b0f] px-3 py-2 font-mono text-xs text-[#e6edf3] focus:border-emerald-500/60 focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-lg border border-[#1f242d] bg-[#090b0f] p-3.5">
            <label className="flex cursor-pointer items-center justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-[#e6edf3]">In-app Incident Notifications</div>
                <div className="text-[11px] text-[#8b949e]">
                  Surface incident &amp; delivery alerts in the top notification tray
                </div>
              </div>
              <input
                type="checkbox"
                checked={emailAlertsEnabled}
                onChange={(e) => setEmailAlertsEnabled(e.target.checked)}
                className="h-4 w-4 accent-emerald-500"
              />
            </label>
          </div>

          <div className="flex items-start gap-2 rounded-lg border border-[#222834] bg-[#0c0f15] p-3 text-[11px] text-[#8b949e]">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-400" />
            <span>
              SMTP credentials and global worker thresholds (`failure_threshold`,
              `latency_threshold_ms`) are configured on the backend via `backend/.env` and
              PostgreSQL.
            </span>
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
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-[#04120b] hover:bg-emerald-400"
            >
              <Check className="h-3.5 w-3.5" />
              Save Settings
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
