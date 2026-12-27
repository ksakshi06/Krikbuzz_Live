import { Link } from 'react-router-dom';
import { Sparkles, ArrowRight } from 'lucide-react';

export default function PlaceholderPage({ title, description }) {
  return (
    <div className="mx-auto flex max-w-3xl flex-col items-center px-4 py-24 text-center sm:px-6">
      <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#2589ff]/30 bg-[#2589ff]/10 text-[#56a6ff]">
        <Sparkles className="h-7 w-7" />
      </div>
      <h1 className="text-3xl font-black tracking-tight text-white sm:text-4xl">{title}</h1>
      <p className="mt-3 max-w-lg text-sm text-slate-300 sm:text-base">{description}</p>
      <Link
        to="/match/demo"
        className="mt-8 inline-flex items-center gap-2 rounded-lg bg-[#2589ff] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#56a6ff]"
      >
        Go to Live Match
        <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}
