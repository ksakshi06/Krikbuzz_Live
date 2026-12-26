import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex items-center justify-center gap-2 text-slate-300" role="status">
      <Loader2 className="h-5 w-5 animate-spin text-[#2589ff]" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}
