import { useEffect } from "react";
import { BrowserRouter, Link, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import Home from "./pages/Home";
import Consultation from "./pages/Consultation";
import TeachBack from "./pages/TeachBack";
import Summary from "./pages/Summary";
import History from "./pages/History";
import Details from "./pages/Details";
import { stopSpeaking } from "./speech";

function AppFrame() {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    stopSpeaking();
  }, [location.pathname]);

  const path = location.pathname;
  const backTo = path.startsWith("/history/") ? "/history"
    : path === "/summary" ? "/teachback"
      : path === "/teachback" ? "/consult"
        : "/";

  return (
    <div className="min-h-screen bg-slate-100">
      <div className="mx-auto flex min-h-screen w-full max-w-[430px] flex-col border-x border-slate-200 bg-white shadow-xl">
        <header className="sticky top-0 z-20 flex min-h-[56px] items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-3 backdrop-blur">
          {path !== "/" ? (
            <button onClick={() => navigate(backTo)} className="min-h-[40px] rounded-xl px-2 text-sm font-semibold text-teal-800" aria-label="Back">
              ← Back
            </button>
          ) : <span className="w-[64px]" />}
          <Link to="/" className="text-lg font-bold text-blue-900">VaniSetu</Link>
          <Link to="/history" className="rounded-xl bg-teal-50 px-2 py-2 text-xs font-semibold text-teal-800">
            My Conversations
          </Link>
        </header>
        <main className="flex flex-1 flex-col">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/consult" element={<Consultation />} />
            <Route path="/teachback" element={<TeachBack />} />
            <Route path="/summary" element={<Summary />} />
            <Route path="/history" element={<History />} />
            <Route path="/history/:id" element={<Details />} />
          </Routes>
        </main>
        <nav className="sticky bottom-0 z-20 grid grid-cols-3 border-t border-slate-200 bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] pt-1 backdrop-blur" aria-label="Main navigation">
          <Link to="/" className={`flex min-h-[52px] flex-col items-center justify-center text-xs font-semibold ${path === "/" ? "text-teal-800" : "text-slate-600"}`}>
            <span>⌂</span>Home
          </Link>
          <Link to="/consult" className={`flex min-h-[52px] flex-col items-center justify-center text-xs font-semibold ${path === "/consult" ? "text-teal-800" : "text-slate-600"}`}>
            <span>🎙</span>Consult
          </Link>
          <Link to="/history" className={`flex min-h-[52px] flex-col items-center justify-center text-xs font-semibold ${path.startsWith("/history") ? "text-teal-800" : "text-slate-600"}`}>
            <span>▤</span>My Conversations
          </Link>
        </nav>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppFrame />
    </BrowserRouter>
  );
}
