import { Radio } from 'lucide-react';

export default function Layout({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#060d1f] text-white">
      <header className="sticky top-0 z-10 border-b border-white/10 bg-[#060d1f]/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#2589ff]/15 text-[#2589ff] ring-1 ring-[#2589ff]/30">
              <Radio className="h-5 w-5" />
            </span>
            <span className="text-lg font-extrabold tracking-wider text-white">
              KRIKBUZZ <span className="text-[#2589ff]">LIVE</span>
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Foundation Ready
          </span>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-white/10 bg-[#040914] py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-slate-400 sm:flex-row sm:px-6 lg:px-8">
          <p>&copy; {new Date().getFullYear()} Krikbuzz Live</p>
          <p>India AI Open Hackathon &bull; Step 1 Foundation</p>
        </div>
      </footer>
    </div>
  );
}
