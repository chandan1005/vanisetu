// sampleScript.ts
// A realistic 2-minute consultation written in English. When played, each line is shown in the
// speaker's language and translated for the listener, using the languages chosen for the conversation.

export type ScriptLine =
  | { who: "patient" | "doctor"; en: string; facts?: string[]; teachBack?: boolean }
  | { who: "system"; en: string };

export const SAMPLE_SCRIPT: ScriptLine[] = [
  { who: "patient", en: "Hello doctor." },
  { who: "doctor", en: "Hello. Please sit down. What is the problem?" },
  { who: "patient", en: "I have had fever for three days." },
  { who: "doctor", en: "How high has your fever been?" },
  { who: "patient", en: "Around one hundred and one degrees, mostly at night." },
  { who: "doctor", en: "Do you have a cough, a sore throat or body pain?" },
  { who: "patient", en: "Body pain and a slight sore throat. No cough." },
  { who: "doctor", en: "Are you taking any other medicine?" },
  { who: "patient", en: "No, nothing." },
  {
    who: "doctor",
    en: "Take one tablet twice a day after food for five days.",
    facts: ["dose: 1 tablet", "frequency: 2 times a day", "food: after food", "duration: 5 days"],
  },
  { who: "system", en: "Doctor confirmed: 1 tablet, 2 times a day, after food, 5 days" },
  { who: "doctor", en: "Drink plenty of water and rest. Come back if the fever gets worse." },
  { who: "doctor", en: "Please tell me how you will take the medicine." },
  { who: "patient", en: "One tablet in the morning and one at night, after food, for five days.", teachBack: true },
  { who: "system", en: "✅ Understanding verified: dose, how often, food timing and duration" },
  { who: "doctor", en: "Correct. Get well soon." },
  { who: "patient", en: "Thank you, doctor." },
];
