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
    <div className="min-h-screen bg-slate-100 flex justify-center">
      <div className="relative flex min-h-screen w-full max-w-[430px] flex-col bg-white shadow-sm">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-3 py-2 backdrop-blur">
          <span className="w-24">
            {back && (
              <button onClick={() => navigate(back)} className="min-h-[40px] rounded-xl px-2 text-teal-700 font-semibold" aria-label="Back">← Back</button>
            )}
          </span>
          <Link to="/" className="text-lg font-bold text-blue-900">VANISETU</Link>
          <span className="w-24 text-right">
            {pathname !== "/history" && (
              <Link to="/history" className="rounded-xl bg-teal-50 px-2 py-1 text-xs font-semibold text-teal-800">My Conversations</Link>
            )}
          </span>
        </header>

        <main className="flex flex-1 flex-col gap-4 p-4 pb-24">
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
          {title && <h1 className="text-2xl font-bold text-blue-900">{title}</h1>}
          {children}
        </main>

        <nav className="fixed bottom-0 z-20 flex w-full max-w-[430px] border-t border-slate-200 bg-white" aria-label="Main">
          {tab("/", "⌂", "Home", pathname === "/")}
          {tab("/consult", "🎤", "Consult", pathname === "/consult" || pathname === "/teachback" || pathname === "/summary")}
          {tab("/history", "📂", "My Conversations", pathname.startsWith("/history"))}
        </nav>
      </div>
    </div>
  );
}
