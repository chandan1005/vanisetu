import { useEffect } from "react";
import { BrowserRouter, Navigate, Routes, Route, useLocation } from "react-router-dom";
import { stopSpeaking } from "./speech";
import Home from "./pages/Home";
import Consultation from "./pages/Consultation";
import TeachBack from "./pages/TeachBack";
import Summary from "./pages/Summary";
import History from "./pages/History";
import Details from "./pages/Details";

// Stops any voice when the page changes, so two pages never talk over each other.
function StopVoiceOnPageChange() {
  const { pathname } = useLocation();
  useEffect(() => { stopSpeaking(); }, [pathname]);
  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <StopVoiceOnPageChange />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/consult" element={<Consultation />} />
        <Route path="/teachback" element={<TeachBack />} />
        <Route path="/summary" element={<Summary />} />
        <Route path="/history" element={<History />} />
        <Route path="/history/:id" element={<Details />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
