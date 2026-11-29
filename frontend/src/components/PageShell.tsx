import type { ReactNode } from "react";
import DemoBanner from "./DemoBanner";

const STEPS = ["Speak", "Safety check", "Teach-back", "Summary"];

// Shared page frame: demo notice, back link, optional step indicator, title, narrow mobile-first column.
export default function PageShell({
  title,
  step,
  children,
}: {
  title: string;
  step?: number;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto flex w-full max-w-[430px] flex-col gap-4 p-4 pb-8">
      <DemoBanner />
        {step !== undefined && (
          <ol className="flex gap-1" aria-label="Consultation steps">
            {STEPS.map((name, i) => (
              <li
                key={name}
                aria-current={i === step ? "step" : undefined}
                className={`flex-1 rounded-lg px-1 py-1 text-center text-[11px] font-semibold ${
                  i < step ? "bg-teal-100 text-teal-800" : i === step ? "bg-blue-700 text-white" : "bg-slate-100 text-slate-500"
                }`}
              >
                {i < step ? "✓ " : ""}{name}
              </li>
            ))}
          </ol>
        )}
        <h1 className="text-2xl font-bold text-blue-900">{title}</h1>
        {children}
    </div>
  );
}
