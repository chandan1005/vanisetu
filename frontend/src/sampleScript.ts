// sampleScript.ts
// A realistic ~2-minute fever consultation. English is the source; Hindi, Kannada, Telugu and Tamil are
// written in (so the sample works offline in those languages); other languages are translated on the device.
// Native-language lines are sample text: have a native speaker review them before a public demo.

type Tr = Partial<Record<"hi" | "kn" | "te" | "ta", string>>;
export type ScriptLine =
  | { who: "patient" | "doctor"; en: string; tr: Tr; facts?: string[]; teachBack?: boolean }
  | { who: "system"; en: string };

export const SAMPLE_SCRIPT: ScriptLine[] = [
  { who: "patient", en: "Hello doctor.", tr: { hi: "नमस्ते डॉक्टर।", kn: "ನಮಸ್ಕಾರ ಡಾಕ್ಟರ್.", te: "నమస్కారం డాక్టర్.", ta: "வணக்கம் டாக்டர்." } },
  { who: "doctor", en: "Hello. Please sit down. What is the problem?", tr: { hi: "नमस्ते। कृपया बैठिए। क्या तकलीफ़ है?", kn: "ನಮಸ್ಕಾರ. ದಯವಿಟ್ಟು ಕುಳಿತುಕೊಳ್ಳಿ. ಏನು ತೊಂದರೆ?", te: "నమస్కారం. దయచేసి కూర్చోండి. ఏమిటి సమస్య?", ta: "வணக்கம். தயவுசெய்து உட்காருங்கள். என்ன பிரச்சனை?" } },
  { who: "patient", en: "I have had fever for three days.", tr: { hi: "मुझे तीन दिन से बुखार है।", kn: "ನನಗೆ ಮೂರು ದಿನದಿಂದ ಜ್ವರ ಇದೆ.", te: "నాకు మూడు రోజులుగా జ్వరం ఉంది.", ta: "எனக்கு மூன்று நாட்களாக காய்ச்சல் இருக்கிறது." } },
  { who: "doctor", en: "How high has your fever been?", tr: { hi: "आपका बुखार कितना था?", kn: "ನಿಮ್ಮ ಜ್ವರ ಎಷ್ಟು ಇತ್ತು?", te: "మీ జ్వరం ఎంత ఉంది?", ta: "உங்கள் காய்ச்சல் எவ்வளவு இருந்தது?" } },
  { who: "patient", en: "Around one hundred and one degrees, mostly at night.", tr: { hi: "लगभग एक सौ एक डिग्री, ज़्यादातर रात में।", kn: "ಸುಮಾರು ನೂರ ಒಂದು ಡಿಗ್ರಿ, ಹೆಚ್ಚಾಗಿ ರಾತ್ರಿ.", te: "సుమారు నూట ఒక్క డిగ్రీలు, ఎక్కువగా రాత్రి.", ta: "சுமார் நூற்றொரு டிகிரி, பெரும்பாலும் இரவில்." } },
  { who: "doctor", en: "Do you have a cough, a sore throat or body pain?", tr: { hi: "क्या आपको खांसी, गले में खराश या बदन दर्द है?", kn: "ಕೆಮ್ಮು, ಗಂಟಲು ನೋವು ಅಥವಾ ಮೈಕೈ ನೋವು ಇದೆಯೇ?", te: "మీకు దగ్గు, గొంతు నొప్పి లేదా ఒళ్ళు నొప్పులు ఉన్నాయా?", ta: "இருமல், தொண்டை வலி அல்லது உடல் வலி இருக்கிறதா?" } },
  { who: "patient", en: "Body pain and a slight sore throat. No cough.", tr: { hi: "बदन दर्द और गले में थोड़ी खराश है। खांसी नहीं है।", kn: "ಮೈಕೈ ನೋವು ಮತ್ತು ಸ್ವಲ್ಪ ಗಂಟಲು ನೋವು ಇದೆ. ಕೆಮ್ಮು ಇಲ್ಲ.", te: "ఒళ్ళు నొప్పులు, కొంచెం గొంతు నొప్పి ఉంది. దగ్గు లేదు.", ta: "உடல் வலியும் கொஞ்சம் தொண்டை வலியும் இருக்கிறது. இருமல் இல்லை." } },
  { who: "doctor", en: "Are you taking any other medicine?", tr: { hi: "क्या आप कोई और दवा ले रहे हैं?", kn: "ಬೇರೆ ಯಾವುದಾದರೂ ಔಷಧಿ ತೆಗೆದುಕೊಳ್ಳುತ್ತಿದ್ದೀರಾ?", te: "మీరు వేరే ఏదైనా మందు వేసుకుంటున్నారా?", ta: "வேறு ஏதாவது மருந்து எடுத்துக்கொள்கிறீர்களா?" } },
  { who: "patient", en: "No, nothing.", tr: { hi: "नहीं, कुछ नहीं।", kn: "ಇಲ್ಲ, ಏನೂ ಇಲ್ಲ.", te: "లేదు, ఏమీ లేదు.", ta: "இல்லை, எதுவும் இல்லை." } },
  {
    who: "doctor",
    en: "Take one tablet twice a day after food for five days.",
    tr: { hi: "पाँच दिन तक खाने के बाद दिन में दो बार एक गोली लें।", kn: "ಊಟದ ನಂತರ ದಿನಕ್ಕೆ ಎರಡು ಬಾರಿ ಒಂದು ಮಾತ್ರೆ, ಐದು ದಿನ ತೆಗೆದುಕೊಳ್ಳಿ.", te: "భోజనం తర్వాత రోజుకు రెండుసార్లు ఒక మాత్ర, ఐదు రోజులు వేసుకోండి.", ta: "சாப்பிட்ட பிறகு ஒரு நாளைக்கு இரண்டு முறை ஒரு மாத்திரை, ஐந்து நாட்கள் எடுத்துக்கொள்ளுங்கள்." },
    facts: ["dose: 1 tablet", "frequency: 2 times a day", "food: after food", "duration: 5 days"],
  },
  { who: "system", en: "Doctor confirmed: 1 tablet, 2 times a day, after food, 5 days" },
  { who: "doctor", en: "Drink plenty of water and rest. Come back if the fever gets worse.", tr: { hi: "खूब पानी पिएँ और आराम करें। बुखार बढ़े तो फिर आइए।", kn: "ಸಾಕಷ್ಟು ನೀರು ಕುಡಿಯಿರಿ ಮತ್ತು ವಿಶ್ರಾಂತಿ ತೆಗೆದುಕೊಳ್ಳಿ. ಜ್ವರ ಹೆಚ್ಚಾದರೆ ಮತ್ತೆ ಬನ್ನಿ.", te: "నీళ్ళు ఎక్కువగా తాగండి, విశ్రాంతి తీసుకోండి. జ్వరం ఎక్కువైతే మళ్ళీ రండి.", ta: "நிறைய தண்ணீர் குடியுங்கள், ஓய்வு எடுங்கள். காய்ச்சல் அதிகமானால் மீண்டும் வாருங்கள்." } },
  { who: "doctor", en: "Please tell me how you will take the medicine.", tr: { hi: "कृपया बताइए आप दवा कैसे लेंगे।", kn: "ಔಷಧಿಯನ್ನು ಹೇಗೆ ತೆಗೆದುಕೊಳ್ಳುತ್ತೀರಿ ಎಂದು ದಯವಿಟ್ಟು ಹೇಳಿ.", te: "మందు ఎలా వేసుకుంటారో దయచేసి చెప్పండి.", ta: "மருந்தை எப்படி எடுத்துக்கொள்வீர்கள் என்று தயவுசெய்து சொல்லுங்கள்." } },
  { who: "patient", en: "One tablet in the morning and one at night, after food, for five days.", tr: { hi: "खाने के बाद सुबह एक और रात को एक गोली, पाँच दिन तक।", kn: "ಊಟದ ನಂತರ ಬೆಳಿಗ್ಗೆ ಒಂದು ಮತ್ತು ರಾತ್ರಿ ಒಂದು ಮಾತ್ರೆ, ಐದು ದಿನ.", te: "భోజనం తర్వాత ఉదయం ఒకటి, రాత్రి ఒకటి మాత్ర, ఐదు రోజులు.", ta: "சாப்பிட்ட பிறகு காலையில் ஒன்று, இரவில் ஒன்று மாத்திரை, ஐந்து நாட்கள்." }, teachBack: true },
  { who: "system", en: "✅ Understanding verified: dose, how often, food timing and duration" },
  { who: "doctor", en: "Correct. Get well soon.", tr: { hi: "सही है। जल्दी ठीक हो जाइए।", kn: "ಸರಿ. ಬೇಗ ಗುಣಮುಖರಾಗಿ.", te: "సరైనది. త్వరగా కోలుకోండి.", ta: "சரி. சீக்கிரம் குணமடையுங்கள்." } },
  { who: "patient", en: "Thank you, doctor.", tr: { hi: "धन्यवाद डॉक्टर।", kn: "ಧನ್ಯವಾದಗಳು ಡಾಕ್ಟರ್.", te: "ధన్యవాదాలు డాక్టర్.", ta: "நன்றி டாக்டர்." } },
];
