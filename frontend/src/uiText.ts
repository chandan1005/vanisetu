// uiText.ts
// Short screen texts shown in English AND in the user's language, so people who read either can follow.
type Key = "speakIn" | "tellDoctor" | "listening" | "doctorReplying" | "translated" | "done" | "tapToSpeak" | "stopListening" | "noSpeech";

const T: Record<Key, Record<string, string>> = {
  speakIn: {
    en: "Speak in your language", hi: "हिंदी में बोलिए", kn: "ಕನ್ನಡದಲ್ಲಿ ಮಾತನಾಡಿ", te: "తెలుగులో మాట్లాడండి",
    ta: "தமிழில் பேசுங்கள்", mr: "मराठीत बोला", bn: "বাংলায় বলুন", ml: "മലയാളത്തിൽ സംസാരിക്കൂ",
    gu: "ગુજરાતીમાં બોલો", pa: "ਪੰਜਾਬੀ ਵਿੱਚ ਬੋਲੋ", or: "ଓଡ଼ିଆରେ କୁହନ୍ତୁ",
  },
  tellDoctor: {
    en: "Tell the doctor how you are feeling. I will translate.",
    hi: "डॉक्टर को बताइए आप कैसा महसूस कर रहे हैं। मैं अनुवाद करूँगा।",
    kn: "ನಿಮಗೆ ಹೇಗೆ ಅನಿಸುತ್ತಿದೆ ಎಂದು ಡಾಕ್ಟರ್‌ಗೆ ಹೇಳಿ. ನಾನು ಅನುವಾದಿಸುತ್ತೇನೆ.",
    te: "మీకు ఎలా అనిపిస్తుందో డాక్టర్‌కి చెప్పండి. నేను అనువదిస్తాను.",
    ta: "உங்களுக்கு எப்படி இருக்கிறது என்று டாக்டரிடம் சொல்லுங்கள். நான் மொழிபெயர்க்கிறேன்.",
    mr: "तुम्हाला कसे वाटते ते डॉक्टरांना सांगा. मी भाषांतर करेन.",
    bn: "আপনার কেমন লাগছে ডাক্তারকে বলুন। আমি অনুবাদ করব।",
  },
  listening: {
    en: "Listening… take your time", hi: "सुन रहा हूँ… आराम से बोलिए", kn: "ಕೇಳುತ್ತಿದ್ದೇನೆ… ನಿಧಾನವಾಗಿ ಹೇಳಿ",
    te: "వింటున్నాను… నెమ్మదిగా చెప్పండి", ta: "கேட்கிறேன்… நிதானமாகச் சொல்லுங்கள்", mr: "ऐकत आहे… सावकाश बोला", bn: "শুনছি… ধীরে বলুন",
  },
  doctorReplying: {
    en: "The doctor is replying. Please listen.", hi: "डॉक्टर जवाब दे रहे हैं। कृपया सुनिए।",
    kn: "ಡಾಕ್ಟರ್ ಉತ್ತರಿಸುತ್ತಿದ್ದಾರೆ. ದಯವಿಟ್ಟು ಕೇಳಿ.", te: "డాక్టర్ సమాధానం ఇస్తున్నారు. దయచేసి వినండి.",
    ta: "டாக்டர் பதில் சொல்கிறார். தயவுசெய்து கேளுங்கள்.", mr: "डॉक्टर उत्तर देत आहेत. कृपया ऐका.", bn: "ডাক্তার উত্তর দিচ্ছেন। দয়া করে শুনুন।",
  },
  translated: {
    en: "Translated", hi: "अनुवाद हो गया", kn: "ಅನುವಾದವಾಯಿತು", te: "అనువాదం అయింది", ta: "மொழிபெயர்க்கப்பட்டது", mr: "भाषांतर झाले", bn: "অনুবাদ হয়েছে",
  },
  done: {
    en: "Done – translate now", hi: "बोल लिया – अनुवाद करें", kn: "ಮುಗಿಯಿತು – ಅನುವಾದಿಸಿ", te: "అయింది – అనువదించు",
    ta: "முடிந்தது – மொழிபெயர்", mr: "झाले – भाषांतर करा", bn: "শেষ – অনুবাদ করুন",
  },
  tapToSpeak: {
    en: "Tap to speak", hi: "बोलने के लिए दबाइए", kn: "ಮಾತನಾಡಲು ಒತ್ತಿ", te: "మాట్లాడటానికి నొక్కండి",
    ta: "பேச அழுத்தவும்", mr: "बोलण्यासाठी दाबा", bn: "বলতে চাপুন",
  },
  stopListening: {
    en: "Stop listening", hi: "सुनना बंद करें", kn: "ಕೇಳುವುದನ್ನು ನಿಲ್ಲಿಸಿ", te: "వినడం ఆపు", ta: "கேட்பதை நிறுத்து", mr: "ऐकणे थांबवा", bn: "শোনা বন্ধ করুন",
  },
  noSpeech: {
    en: "I didn't hear anything. Tap the microphone and speak.", hi: "मुझे कुछ सुनाई नहीं दिया। माइक दबाकर बोलिए।",
    kn: "ನನಗೆ ಏನೂ ಕೇಳಿಸಲಿಲ್ಲ. ಮೈಕ್ ಒತ್ತಿ ಮಾತನಾಡಿ.", te: "నాకు ఏమీ వినిపించలేదు. మైక్ నొక్కి మాట్లాడండి.",
    ta: "எனக்கு எதுவும் கேட்கவில்லை. மைக்கை அழுத்திப் பேசுங்கள்.", mr: "मला काही ऐकू आले नाही. माइक दाबून बोला.", bn: "কিছু শুনতে পাইনি। মাইক চেপে বলুন।",
  },
};

// English text plus the same text in the user's language (empty if English or not written yet).
export function bi(key: Key, lang: string): { en: string; native: string } {
  const en = T[key].en;
  const native = lang !== "en" ? T[key][lang] ?? "" : "";
  return { en, native };
}
