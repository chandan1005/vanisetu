import { Link, useLocation, useNavigate } from "react-router-dom";
import type { ReactNode } from "react";
import DemoBanner from "./DemoBanner";

const STEPS = ["Speak", "Doctor check", "Verify", "Summary"];

// Mobile-app frame: top bar (Back · VANISETU · My Conversations), PROTOTYPE notice, optional step bar,
// page content, and a bottom navigation bar (Home · Consult · My Conversations).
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
  const tab = (to: string, icon: string, label: string, active: boolean) => (
    <Link to={to} className={`flex flex-1 flex-col items-center justify-center py-2 text-xs font-semibold ${active ? "text-teal-700" : "text-slate-500"}`} aria-current={active ? "page" : undefined}>
      <span className="text-lg" aria-hidden="true">{icon}</span>
      {label}
    </Link>
  );
  return (
    <div className="flex min-h-screen justify-center bg-slate-100 md:px-6 md:py-6">
      <div className="relative flex min-h-screen w-full max-w-[430px] flex-col bg-white shadow-sm md:min-h-[calc(100vh-3rem)] md:max-w-7xl md:rounded-2xl md:shadow-xl">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-2 bg-gradient-to-r from-teal-700 to-emerald-600 px-3 py-2 text-white shadow md:rounded-t-2xl md:px-6 md:py-3">
          <span className="w-24">
            {back && (
              <button onClick={() => navigate(back)} className="min-h-[40px] rounded-xl px-2 text-white font-semibold" aria-label="Back">← Back</button>
            )}
          </span>
          <Link to="/" className="text-lg font-bold tracking-wide text-white">VANISETU</Link>
          <span className="min-w-24 text-right">
            {pathname !== "/history" && (
              <Link to="/history" className="whitespace-nowrap rounded-xl bg-white/20 px-2 py-1 text-xs font-semibold text-white md:hidden">📂 My Conversations</Link>
            )}
            <nav className="hidden items-center gap-2 md:flex" aria-label="Main">
              <Link to="/" aria-current={pathname === "/" ? "page" : undefined} className={`rounded-xl px-3 py-2 text-sm font-semibold ${pathname === "/" ? "bg-white text-teal-800" : "text-white hover:bg-white/15"}`}>Home</Link>
              <Link to="/consult" aria-current={pathname === "/consult" || pathname === "/teachback" || pathname === "/summary" ? "page" : undefined} className={`rounded-xl px-3 py-2 text-sm font-semibold ${pathname === "/consult" || pathname === "/teachback" || pathname === "/summary" ? "bg-white text-teal-800" : "text-white hover:bg-white/15"}`}>Consult</Link>
              <Link to="/history" aria-current={pathname.startsWith("/history") ? "page" : undefined} className={`whitespace-nowrap rounded-xl px-3 py-2 text-sm font-semibold ${pathname.startsWith("/history") ? "bg-white text-teal-800" : "text-white hover:bg-white/15"}`}>My Conversations</Link>
            </nav>
          </span>
        </header>

        <main className="mx-auto flex w-full flex-1 flex-col gap-4 p-4 pb-24 md:max-w-6xl md:px-8 md:py-8 md:pb-8">
          <DemoBanner />
          {step !== undefined && (
            <ol className="flex cursor-default gap-1" aria-label="Consultation progress (not buttons)" title="Progress only – steps open as the conversation goes on">
              {STEPS.map((name, i) => (
                <li key={name} aria-current={i === step ? "step" : undefined}
                  className={`flex-1 rounded-lg px-1 py-1 text-center text-[11px] font-semibold ${i < step ? "bg-teal-100 text-teal-800" : i === step ? "bg-blue-700 text-white" : "bg-slate-100 text-slate-500"}`}>
                  {i < step ? "✓ " : ""}{name}
                </li>
              ))}
            </ol>
          )}
          {step !== undefined && (
            <p className="-mt-2 text-[11px] leading-tight text-slate-500">
              1 Speak = translate both ways · 2 Doctor check = doctor confirms doses · 3 Verify = user repeats back · 4 Summary = saved record
            </p>
          )}
          {title && <h1 className="text-2xl font-bold text-blue-900">{title}</h1>}
          {children}
        </main>

        <nav className="fixed bottom-0 left-1/2 z-20 flex w-full max-w-[430px] -translate-x-1/2 border-t border-slate-200 bg-white md:hidden" aria-label="Main">
          {tab("/", "⌂", "Home", pathname === "/")}
          {tab("/consult", "🎤", "Consult", pathname === "/consult" || pathname === "/teachback" || pathname === "/summary")}
          {tab("/history", "📂", "My Conversations", pathname.startsWith("/history"))}
        </nav>
      </div>
    </div>
  );
}
