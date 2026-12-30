const STATE_STYLES = {
  healthy: {
    label: 'Healthy',
    dot: 'bg-emerald-400',
    bg: 'bg-emerald-500/10',
    text: 'text-emerald-300',
    border: 'border-emerald-500/25',
  },
  degraded: {
    label: 'Degraded',
    dot: 'bg-amber-400',
    bg: 'bg-amber-500/10',
    text: 'text-amber-300',
    border: 'border-amber-500/25',
  },
  down: {
    label: 'Down',
    dot: 'bg-rose-400',
    bg: 'bg-rose-500/10',
    text: 'text-rose-300',
    border: 'border-rose-500/25',
  },
  paused: {
    label: 'Paused',
    dot: 'bg-slate-400',
    bg: 'bg-slate-500/10',
    text: 'text-slate-300',
    border: 'border-slate-500/25',
  },
  pending: {
    label: 'Pending',
    dot: 'bg-sky-400',
    bg: 'bg-sky-500/10',
    text: 'text-sky-300',
    border: 'border-sky-500/25',
  },
};

export function StatusBadge({ state }) {
  const s = STATE_STYLES[state] || STATE_STYLES.pending;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium ${s.bg} ${s.text} ${s.border}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}

const METHOD_STYLES = {
  GET: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/20',
  POST: 'text-sky-300 bg-sky-500/10 border-sky-500/20',
  PUT: 'text-amber-300 bg-amber-500/10 border-amber-500/20',
  PATCH: 'text-violet-300 bg-violet-500/10 border-violet-500/20',
  DELETE: 'text-rose-300 bg-rose-500/10 border-rose-500/20',
  HEAD: 'text-slate-300 bg-slate-500/10 border-slate-500/20',
};

export function MethodBadge({ method }) {
  return (
    <span
      className={`inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[11px] font-medium ${
        METHOD_STYLES[method] || METHOD_STYLES.GET
      }`}
    >
      {method}
    </span>
  );
}
