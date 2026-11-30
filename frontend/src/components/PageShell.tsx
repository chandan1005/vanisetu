import { Link, useLocation, useNavigate } from "react-router-dom";
import type { ReactNode } from "react";
import DemoBanner from "./DemoBanner";

const STEPS = ["Speak", "Doctor check", "Verify", "Summary"];

// Responsive frame.
//  Phone: app-style – top bar (Back · VANISETU · My Conversations) and a bottom navigation bar.
//  Tablet / laptop: website-style – wide header with Home · Consult · My Conversations links, wider content, no bottom bar.
export default function PageShell({
  title,
  back,
  step,
  children,
}: {
  title?: string;
  back?: string;
  backLabel?: string;
  step?: number;
  children: ReactNode;
}) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isConsult = pathname === "/consult" || pathname === "/teachback" || pathname === "/summary";
  const links: [string, string, string, boolean][] = [
    ["/", "⌂", "Home", pathname === "/"],
    ["/consult", "🎤", "Consult", isConsult],
    ["/history", "📂", "My Conversations", pathname.startsWith("/history")],
  ];
  return (
    <div className="min-h-screen bg-slate-50 md:bg-slate-100 flex justify-center md:py-6">
      <div className="relative flex min-h-screen w-full max-w-[430px] flex-col bg-white shadow-sm md:min-h-0 md:max-w-5xl md:overflow-hidden md:rounded-3xl md:shadow-lg">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-2 bg-gradient-to-r from-teal-700 to-emerald-600 px-3 py-2 text-white shadow md:px-8 md:py-4">
          {/* Phone: back button on the left */}
          <span className="w-24 md:hidden">
            {back && (
              <button onClick={() => navigate(back)} className="min-h-[40px] rounded-xl px-2 text-white font-semibold" aria-label="Back">← Back</button>
            )}
          </span>
          <Link to="/" className="flex items-center gap-2 text-lg font-bold tracking-wide text-white md:text-2xl">
            <img src="/icons/vanisetu.svg" alt="" width={32} height={32} className="rounded-lg ring-1 ring-white/40" />
            VANISETU
          </Link>
          {/* Phone: My Conversations shortcut */}
          <span className="min-w-24 text-right md:hidden">
            {pathname !== "/history" && (
              <Link to="/history" className="whitespace-nowrap rounded-xl bg-white/20 px-2 py-1 text-xs font-semibold text-white">📂 My Conversations</Link>
            )}
          </span>
          {/* Laptop: full navigation */}
          <nav className="hidden items-center gap-2 md:flex" aria-label="Main">
            {back && (
              <button onClick={() => navigate(back)} className="rounded-xl px-3 py-2 font-semibold text-white/90 hover:bg-white/15">← Back</button>
            )}
            {links.map(([to, , label, active]) => (
              <Link key={to} to={to} aria-current={active ? "page" : undefined}
                className={`rounded-xl px-4 py-2 font-semibold ${active ? "bg-white text-teal-800" : "text-white hover:bg-white/15"}`}>
                {label}
              </Link>
            ))}
          </nav>
        </header>

        <main className="flex flex-1 flex-col p-4 pb-24 md:px-10 md:py-8">
          <div className="mx-auto flex w-full flex-col gap-4 md:max-w-3xl">
            <DemoBanner />
            {step !== undefined && (
              <ol className="flex cursor-default gap-1" aria-label="Consultation progress (not buttons)" title="Progress only – steps open as the conversation goes on">
                {STEPS.map((name, i) => (
                  <li key={name} aria-current={i === step ? "step" : undefined}
                    className={`flex-1 rounded-lg px-1 py-1 text-center text-[11px] font-semibold md:text-sm ${i < step ? "bg-teal-100 text-teal-800" : i === step ? "bg-blue-700 text-white" : "bg-slate-100 text-slate-500"}`}>
                    {i < step ? "✓ " : ""}{name}
                  </li>
                ))}
              </ol>
            )}
            {step !== undefined && (
              <p className="-mt-2 text-[11px] leading-tight text-slate-500 md:text-xs">
                1 Speak = translate both ways · 2 Doctor check = doctor confirms doses · 3 Verify = user repeats back · 4 Summary = saved record
              </p>
            )}
            {title && <h1 className="text-2xl font-bold text-blue-900 md:text-3xl">{title}</h1>}
            {children}
          </div>
        </main>

        {/* Phone only: bottom navigation */}
        <nav className="fixed bottom-0 z-20 flex w-full max-w-[430px] border-t border-slate-200 bg-white md:hidden" aria-label="Main">
          {links.map(([to, icon, label, active]) => (
            <Link key={to} to={to} aria-current={active ? "page" : undefined}
              className={`flex flex-1 flex-col items-center justify-center py-2 text-xs font-semibold ${active ? "text-teal-700" : "text-slate-500"}`}>
              <span className="text-lg" aria-hidden="true">{icon}</span>
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
