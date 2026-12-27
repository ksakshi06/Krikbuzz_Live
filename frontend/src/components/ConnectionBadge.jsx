import { Wifi, WifiOff, RefreshCw } from 'lucide-react';

const STATUS_META = {
  connected: {
    label: 'Live WS Connected',
    className: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400',
    dot: 'bg-emerald-400 animate-pulse',
    Icon: Wifi,
  },
  connecting: {
    label: 'Connecting...',
    className: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300',
    dot: 'bg-cyan-400 animate-pulse',
    Icon: RefreshCw,
  },
  reconnecting: {
    label: 'Reconnecting...',
    className: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
    dot: 'bg-amber-400 animate-pulse',
    Icon: RefreshCw,
  },
  error: {
    label: 'Connection Error',
    className: 'border-red-500/30 bg-red-500/10 text-red-400',
    dot: 'bg-red-400',
    Icon: WifiOff,
  },
  disconnected: {
    label: 'Disconnected',
    className: 'border-white/15 bg-white/5 text-slate-400',
    dot: 'bg-slate-400',
    Icon: WifiOff,
  },
};

export default function ConnectionBadge({ status = 'disconnected' }) {
  const meta = STATUS_META[status] || STATUS_META.disconnected;
  const Icon = meta.Icon;

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${meta.className}`}
    >
      <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
      <Icon className="h-3.5 w-3.5" />
      <span>{meta.label}</span>
    </span>
  );
}
