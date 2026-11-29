// Shared shapes used by every screen.

export type Turn = {
  speaker: "patient" | "doctor" | "system";
  original: string;
  translation: string;
  sourceLanguage?: string;
  patientTranslation?: string;
  confirmed?: boolean;
  live?: boolean;
  confirmedAs?: string;
  time: string;
};

export type TeachBackAttempt = { answer: string; status: "Understood" | "Mismatch"; missed: string[] };

export type TeachBackResult = {
  expected: string;
  patient: string;
  status: "Understood" | "Mismatch" | "Not checked";
  attempts: number;
  missed?: string[];
  totalDetails?: number;
  history?: TeachBackAttempt[];
};

export type Consultation = {
  id: string;
  facility: string;
  doctor: string;
  date: string;
  time: string;
  patientLanguage: string;
  doctorLanguage: string;
  patientLang?: string;
  patientAuto?: boolean;
  patientName?: string;
  doctorName?: string;
  patientGender?: "female" | "male" | "unknown";
  doctorGender?: "female" | "male" | "unknown";
  savedId?: string;
  title?: string;
  draft?: boolean;
  ownerIsDoctor?: boolean;
  doctorLang?: string;
  liveFacts?: string[];
  urgent?: string[];
  symptoms: string[];
  instructions: string[];
  expectedUnderstanding: string;
  teachBack: TeachBackResult;
  status: "Verified" | "Mismatch" | "Not checked";
  turns: Turn[];
};
