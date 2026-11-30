// prompts.ts
// Everything VANISETU says aloud, in each language, plus words it listens for.
// Languages without a written prompt are translated on the device, or fall back to English.
import { translateText } from "./translator";

export const GREETING: Record<string, string> = {
  en: "Hello", hi: "नमस्ते", kn: "ನಮಸ್ಕಾರ", ta: "வணக்கம்", te: "నమస్కారం", mr: "नमस्कार",
  bn: "নমস্কার", ml: "നമസ്കാരം", gu: "નમસ્તે", pa: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ", or: "ନମସ୍କାର",
};

type PromptKey = "sayAgainStart" | "whichLanguage" | "clarify" | "switched" | "welcome" | "name" | "saveAsk" | "saved" | "discarded" | "isDoctor" | "startOrPrevious" | "ready" | "translateOrMore" | "endAsk" | "ended" | "shareSoon" | "summarySaved";

const PROMPTS: Record<PromptKey, Record<string, string>> = {
  sayAgainStart: {
    en: "Please say start to begin, or say previous to see old conversations.",
    hi: "शुरू करने के लिए 'शुरू' कहिए, या पुरानी बातचीत के लिए 'पुरानी' कहिए।",
    kn: "ಪ್ರಾರಂಭಿಸಲು 'ಶುರು' ಎಂದು ಹೇಳಿ, ಅಥವಾ ಹಳೆಯ ಸಂಭಾಷಣೆಗಳಿಗೆ 'ಹಳೆಯ' ಎಂದು ಹೇಳಿ.",
    te: "ప్రారంభించడానికి 'మొదలు' అని చెప్పండి, లేదా పాత సంభాషణల కోసం 'పాత' అని చెప్పండి.",
    ta: "தொடங்க 'தொடங்கு' என்று சொல்லுங்கள், அல்லது பழைய உரையாடல்களுக்கு 'பழைய' என்று சொல்லுங்கள்.",
  },
  whichLanguage: {
    en: "Welcome. User, please say your language, for example Kannada, Tamil or Hindi.",
  },
  clarify: {
    en: "Sorry, I did not understand clearly. Please say it again. If you speak another language, say its name.",
    hi: "माफ़ कीजिए, मैं ठीक से समझ नहीं पाया। कृपया फिर से कहिए। अगर आप दूसरी भाषा बोलते हैं, तो उसका नाम बताइए।",
    kn: "ಕ್ಷಮಿಸಿ, ನನಗೆ ಸರಿಯಾಗಿ ಅರ್ಥವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೊಮ್ಮೆ ಹೇಳಿ. ಬೇರೆ ಭಾಷೆ ಮಾತನಾಡುತ್ತಿದ್ದರೆ, ಅದರ ಹೆಸರು ಹೇಳಿ.",
    te: "క్షమించండి, నాకు సరిగ్గా అర్థం కాలేదు. దయచేసి మళ్ళీ చెప్పండి. వేరే భాష మాట్లాడితే, దాని పేరు చెప్పండి.",
    ta: "மன்னிக்கவும், எனக்குச் சரியாகப் புரியவில்லை. தயவுசெய்து மீண்டும் சொல்லுங்கள். வேறு மொழி பேசினால், அதன் பெயரைச் சொல்லுங்கள்.",
  },
  switched: {
    en: "Okay. I will listen and reply in this language now.",
    hi: "ठीक है। अब मैं इसी भाषा में सुनूँगा और जवाब दूँगा।",
    kn: "ಸರಿ. ಈಗ ನಾನು ಇದೇ ಭಾಷೆಯಲ್ಲಿ ಕೇಳುತ್ತೇನೆ ಮತ್ತು ಉತ್ತರಿಸುತ್ತೇನೆ.",
    te: "సరే. ఇప్పుడు నేను ఇదే భాషలో విని సమాధానం ఇస్తాను.",
    ta: "சரி. இப்போது இதே மொழியில் கேட்டு பதில் சொல்கிறேன்.",
  },
  welcome: {
    en: "Hello! I am VANISETU. I can help people who speak different languages talk to each other.",
    hi: "नमस्ते! मैं वाणीसेतु हूँ। मैं अलग-अलग भाषा बोलने वाले लोगों की बात करने में मदद करता हूँ।",
  },
  name: {
    en: "What is your name? You can also continue without a name.",
    hi: "आपका नाम क्या है? आप बिना नाम के भी आगे बढ़ सकते हैं।",
    kn: "ನಿಮ್ಮ ಹೆಸರು ಏನು? ಹೆಸರು ಇಲ್ಲದೆಯೂ ಮುಂದುವರಿಯಬಹುದು.",
    ta: "உங்கள் பெயர் என்ன? பெயர் இல்லாமலும் தொடரலாம்.",
    te: "మీ పేరు ఏమిటి? పేరు లేకుండా కూడా కొనసాగవచ్చు.",
    mr: "तुमचे नाव काय आहे? नावाशिवायही पुढे जाऊ शकता.",
    bn: "আপনার নাম কী? নাম ছাড়াও এগোতে পারেন।",
  },
  saveAsk: {
    en: "Would you like to save this conversation? Say save, or don't save.",
    hi: "क्या आप यह बातचीत सेव करना चाहते हैं? 'सेव' या 'सेव मत करो' कहिए।",
    kn: "ಈ ಸಂಭಾಷಣೆಯನ್ನು ಉಳಿಸಬೇಕೇ? ಉಳಿಸಿ ಅಥವಾ ಬೇಡ ಎಂದು ಹೇಳಿ.",
    ta: "இந்த உரையாடலைச் சேமிக்க வேண்டுமா? சேமி அல்லது வேண்டாம் என்று சொல்லுங்கள்.",
    te: "ఈ సంభాషణను సేవ్ చేయాలా? సేవ్ లేదా వద్దు అని చెప్పండి.",
  },
  saved: { en: "Saved. You can find it in My Conversations.", hi: "सेव हो गया। आप इसे मेरी बातचीत में देख सकते हैं।" },
  discarded: { en: "Okay, this conversation was not saved.", hi: "ठीक है, यह बातचीत सेव नहीं की गई।" },
  isDoctor: {
    en: "Are you the doctor?", hi: "क्या आप डॉक्टर हैं?", kn: "ನೀವು ವೈದ್ಯರೇ?", ta: "நீங்கள் மருத்துவரா?",
    te: "మీరు డాక్టరా?", mr: "तुम्ही डॉक्टर आहात का?", bn: "আপনি কি ডাক্তার?",
  },
  startOrPrevious: {
    en: "Shall we start a consultation, or see your previous conversations?",
    hi: "क्या हम नई बातचीत शुरू करें, या आप पिछली बातचीत देखना चाहते हैं?",
    kn: "ಹೊಸ ಸಂಭಾಷಣೆ ಪ್ರಾರಂಭಿಸೋಣವೇ, ಅಥವಾ ಹಿಂದಿನ ಸಂಭಾಷಣೆಗಳನ್ನು ನೋಡಬೇಕೇ?",
    ta: "புதிய உரையாடலைத் தொடங்கலாமா, அல்லது முந்தைய உரையாடல்களைப் பார்க்க வேண்டுமா?",
    te: "కొత్త సంభాషణ ప్రారంభిద్దామా, లేదా పాత సంభాషణలు చూడాలా?",
    mr: "नवीन संभाषण सुरू करूया का, की आधीची संभाषणे पाहायची आहेत?",
    bn: "নতুন কথোপকথন শুরু করব, নাকি আগের কথোপকথন দেখবেন?",
  },
  ready: {
    en: "I am ready. Speak whenever you are ready, and I will translate.",
    hi: "मैं तैयार हूँ। जब आप तैयार हों, बोलिए, मैं अनुवाद करूँगा।",
  },
  translateOrMore: {
    en: "Shall I translate this? Or is there anything more you want to say?",
    hi: "क्या मैं इसका अनुवाद करूँ? या आप कुछ और कहना चाहते हैं?",
    kn: "ನಾನು ಇದನ್ನು ಅನುವಾದಿಸಲೇ? ಅಥವಾ ಇನ್ನೇನಾದರೂ ಹೇಳಬೇಕೇ?",
    ta: "நான் இதை மொழிபெயர்க்கவா? அல்லது இன்னும் ஏதாவது சொல்ல வேண்டுமா?",
    te: "నేను దీన్ని అనువదించనా? లేదా ఇంకేమైనా చెప్పాలా?",
    mr: "मी याचे भाषांतर करू का? की तुम्हाला अजून काही सांगायचे आहे?",
    bn: "আমি কি এটা অনুবাদ করব? নাকি আরও কিছু বলবেন?",
  },
  endAsk: {
    en: "Are you still talking? If the conversation is over, I will save it and close this session.",
    hi: "क्या आप अभी बात कर रहे हैं? अगर बातचीत खत्म हो गई है, तो मैं इसे सेव करके बंद कर दूँगा।",
  },
  ended: {
    en: "This conversation has been saved. Session ended.",
    hi: "यह बातचीत सेव हो गई है। सत्र समाप्त।",
  },
  shareSoon: {
    en: "Sharing is coming soon. Your conversation is saved.",
    hi: "शेयर करना जल्द आ रहा है। आपकी बातचीत सेव है।",
  },
  summarySaved: {
    en: "This summary has been saved. If you need the full conversation, ask me. Say stop to stop.",
    hi: "यह सारांश सेव हो गया है। पूरी बातचीत चाहिए तो मुझसे पूछिए। रोकने के लिए 'रुको' कहिए।",
  },
};

// Written prompts for more languages (merged into the table above).
const MORE_PROMPTS: Partial<Record<PromptKey, Record<string, string>>> = {
 "startOrPrevious": {
  "ml": "നമുക്ക് കൺസൾട്ടേഷൻ ആരംഭിക്കട്ടേ, അതോ പഴയ സംഭാഷണങ്ങൾ കാണണോ?",
  "gu": "શું આપણે પરામર્શ શરૂ કરીએ, કે તમે જૂની વાતચીત જોવા માંગો છો?",
  "pa": "ਕੀ ਅਸੀਂ ਸਲਾਹ-ਮਸ਼ਵਰਾ ਸ਼ੁਰੂ ਕਰੀਏ, ਜਾਂ ਤੁਸੀਂ ਪੁਰਾਣੀਆਂ ਗੱਲਬਾਤਾਂ ਦੇਖਣਾ ਚਾਹੁੰਦੇ ਹੋ?",
  "or": "ଆମେ ପରାମର୍ଶ ଆରମ୍ଭ କରିବା କି, ନା ଆପଣ ପୁରୁଣା କଥାବାର୍ତ୍ତା ଦେଖିବାକୁ ଚାହାଁନ୍ତି?"
 },
 "clarify": {
  "mr": "माफ करा, मला नीट समजले नाही. कृपया पुन्हा सांगा. तुम्ही दुसरी भाषा बोलत असाल तर तिचे नाव सांगा.",
  "bn": "দুঃখিত, আমি ঠিক বুঝতে পারিনি। দয়া করে আবার বলুন। অন্য ভাষায় বললে, তার নাম বলুন।",
  "ml": "ക്ഷമിക്കണം, എനിക്ക് വ്യക്തമായി മനസ്സിലായില്ല. ദയവായി വീണ്ടും പറയൂ. മറ്റൊരു ഭാഷയാണെങ്കിൽ, അതിന്റെ പേര് പറയൂ.",
  "gu": "માફ કરશો, મને બરાબર સમજાયું નહીં. કૃપા કરીને ફરી કહો. જો તમે બીજી ભાષા બોલો છો, તો તેનું નામ કહો.",
  "pa": "ਮਾਫ਼ ਕਰਨਾ, ਮੈਨੂੰ ਠੀਕ ਤਰ੍ਹਾਂ ਸਮਝ ਨਹੀਂ ਆਇਆ। ਕਿਰਪਾ ਕਰਕੇ ਦੁਬਾਰਾ ਕਹੋ। ਜੇ ਤੁਸੀਂ ਕੋਈ ਹੋਰ ਭਾਸ਼ਾ ਬੋਲਦੇ ਹੋ, ਤਾਂ ਉਸਦਾ ਨਾਮ ਦੱਸੋ।",
  "or": "କ୍ଷମା କରନ୍ତୁ, ମୁଁ ଠିକ୍ ବୁଝିପାରିଲି ନାହିଁ। ଦୟାକରି ପୁଣି କୁହନ୍ତୁ। ଯଦି ଆପଣ ଅନ୍ୟ ଭାଷା କୁହନ୍ତି, ତାହାର ନାମ କୁହନ୍ତୁ।"
 },
 "switched": {
  "mr": "ठीक आहे. आता मी याच भाषेत ऐकेन आणि उत्तर देईन.",
  "bn": "ঠিক আছে। এখন আমি এই ভাষাতেই শুনব ও উত্তর দেব।",
  "ml": "ശരി. ഇനി ഞാൻ ഈ ഭാഷയിൽ കേൾക്കുകയും മറുപടി പറയുകയും ചെയ്യും.",
  "gu": "ઠીક છે. હવે હું આ જ ભાષામાં સાંભળીશ અને જવાબ આપીશ.",
  "pa": "ਠੀਕ ਹੈ। ਹੁਣ ਮੈਂ ਇਸੇ ਭਾਸ਼ਾ ਵਿੱਚ ਸੁਣਾਂਗਾ ਅਤੇ ਜਵਾਬ ਦੇਵਾਂਗਾ।",
  "or": "ଠିକ୍ ଅଛି। ଏବେ ମୁଁ ଏହି ଭାଷାରେ ଶୁଣିବି ଏବଂ ଉତ୍ତର ଦେବି।"
 },
 "saveAsk": {
  "mr": "हे संभाषण जतन करायचे का? 'जतन करा' किंवा 'नको' म्हणा.",
  "bn": "এই কথোপকথনটি সংরক্ষণ করবেন? 'সংরক্ষণ' বা 'না' বলুন।",
  "ml": "ഈ സംഭാഷണം സേവ് ചെയ്യണോ? സേവ് അല്ലെങ്കിൽ വേണ്ട എന്ന് പറയൂ.",
  "gu": "શું તમે આ વાતચીત સાચવવા માંગો છો? 'સાચવો' અથવા 'ના' કહો.",
  "pa": "ਕੀ ਤੁਸੀਂ ਇਹ ਗੱਲਬਾਤ ਸੰਭਾਲਣਾ ਚਾਹੁੰਦੇ ਹੋ? 'ਸੰਭਾਲੋ' ਜਾਂ 'ਨਹੀਂ' ਕਹੋ।",
  "or": "ଆପଣ ଏହି କଥାବାର୍ତ୍ତା ସେଭ୍ କରିବାକୁ ଚାହାଁନ୍ତି କି? 'ସେଭ୍' ବା 'ନାହିଁ' କୁହନ୍ତୁ।"
 }
};
for (const [key, byLang] of Object.entries(MORE_PROMPTS)) Object.assign(PROMPTS[key as PromptKey], byLang);

// Returns the prompt in the language, translating on the device if needed (English if that fails).
export async function prompt(key: PromptKey, lang: string): Promise<{ text: string; lang: string; en: string }> {
  const en = PROMPTS[key].en;
  const written = PROMPTS[key][lang];
  if (written) return { text: written, lang, en };
  if (lang !== "en") {
    try {
      return { text: await translateText(PROMPTS[key].en, "en", lang), lang, en };
    } catch {
      /* fall back to English */
    }
  }
  return { text: en, lang: "en", en };
}

// Words people may say. Checked on the raw words (any language) and on the English translation.
// Language names people say ("Kannada", "कन्नड़", "ಕನ್ನಡ") – a Hindi/English listener understands these well.
export const LANGUAGE_NAMES: [RegExp, string][] = [
  // "Kannada" is often heard as "Canada" / "कनाडा" by a Hindi or English listener.
  [/kannada|kannad|kanada|canada|kanara|कन्नड|कनाडा|कन्नडा|ಕನ್ನಡ/i, "kn"],
  [/telugu|telgu|tellugu|तेलुगु|तेलुगू|तेलगू|తెలుగు/i, "te"],
  [/tamil|thamil|tamizh|तमिल|தமிழ்/i, "ta"],
  [/malayalam|malyalam|मलयालम|മലയാളം/i, "ml"],
  [/marathi|मराठी/i, "mr"],
  [/bengali|bangla|bangali|bengal|बंगाली|बांग्ला|बंगला|বাংলা/i, "bn"],
  [/gujarati|gujrati|गुजराती|ગુજરાતી/i, "gu"],
  [/punjabi|panjabi|punjab|पंजाबी|ਪੰਜਾਬੀ/i, "pa"],
  [/odia|oriya|odiya|odisha|orissa|उड़िया|ओड़िया|ओडिया|उड़ीसा|ओडिशा|ଓଡ଼ିଆ/i, "or"],
  [/hindi|हिंदी|हिन्दी/i, "hi"],
  [/english|इंग्लिश|अंग्रेज़ी|अंग्रेजी/i, "en"],
];
export function languageFromWords(text: string): string | null {
  const hit = LANGUAGE_NAMES.find(([re]) => re.test(text));
  return hit ? hit[1] : null;
}

export const SAYS = {
  save: /\b(save|keep|yes|haan|han|ok)\b|सेव|रखो|हाँ|हां|ಉಳಿಸಿ|ಹೌದು|சேமி|ஆமாம்|సేవ్|అవును|जतन|সংরক্ষণ|സേവ്|સાચવો|ਸੰਭਾਲੋ|ସେଭ୍/i,
  discard: /don'?t save|do not save|discard|delete|no|nahi|nahin|मत|नहीं|ಬೇಡ|வேண்டாம்|వద్దు|नको|না|വേണ്ട|ના|ਨਹੀਂ|ନାହିଁ/i,
  skip: /\b(skip|no name|without|continue|later)\b|छोड़|बिना नाम|नाम नहीं|ಬೇಡ|வேண்டாம்|వద్దు/i,
  yes: /\b(yes|yeah|ok|okay|haan|han|ha|ji|theek|thik|sure|correct|right)\b|हाँ|हां|जी|ठीक|ओके|ಹೌದು|ಸರಿ|ಆಯ್ತು|ಓಕೆ|ஆமாம்|சரி|ஓகே|అవును|సరే|ఓకే|होय|हो\b|হ্যাঁ|ঠিক|ഉവ്വ്|അതെ|ശരി|હા|ਹਾਂ|ਠੀਕ|ହଁ|ଠିକ/i,
  no: /\b(no|nahi|nahin|nope)\b|नहीं|नही|ಇಲ್ಲ|இல்லை|లేదు|नाही|না|ഇല്ല|ના|ਨਹੀਂ|ନା/i,
  start: /\b(start|begin|new|consult|consultation|conversation|shuru|chalo|go)\b|शुरू|प्रारंभ|स्टार्ट|चलो|ಪ್ರಾರಂಭ|ಶುರು|ಆರಂಭ|ಸ್ಟಾರ್ಟ್|ಮಾಡೋಣ|ಸಮಾಲೋಚನೆ|தொடங்க|ஆரம்ப|ஸ்டார்ட்|ప్రారంభ|మొదలు|మొదలుపెట్ట|స్టార్ట్|सुरू|चालू|শুরু|স্টার্ট|തുടങ്ങ|ആരംഭ|സ്റ്റാർട്ട്|શરૂ|સ્ટાર્ટ|ਸ਼ੁਰੂ|ਸਟਾਰਟ|ଆରମ୍ଭ|ଶୁରୁ|ଷ୍ଟାର୍ଟ/i,
  previous: /\b(previous|old|history|earlier|yesterday|past|purani|pichli|my conversations)\b|पुरानी|पुराना|पिछली|पिछला|कल|प्रीवियस|ಹಿಂದಿನ|ಹಳೆಯ|ನಿನ್ನೆ|ಪ್ರೀವಿಯಸ್|முந்தைய|பழைய|நேற்று|పాత|గత|నిన్న|आधीच|जुने|आगের|আগের|পুরানো|പഴയ|മുമ്പത്തെ|જૂની|અગાઉની|ਪੁਰਾਣੀ|ਪਿਛਲੀ|ପୁରୁଣା|ପୂର୍ବ/i,
  end: /\b(end|finish|finished|stop|close|bye|that'?s all|done)\b|बंद|खत्म|समाप्त|बस|रुको|ಮುಗಿ|ನಿಲ್ಲಿಸಿ|முடி|நிறுத்து|ముగి|ఆపు|संपल|থাম|শেষ/i,
  share: /\b(share|send|whatsapp)\b|शेयर|भेज|ಹಂಚ|பகிர்|షేర్|पाठव|শেয়ার/i,
  doctor: /\b(doctor|dr)\b|डॉक्टर|डाक्टर|ವೈದ್ಯ|மருத்துவ|డాక్టర్|ডাক্তার/i,
};

// Pulls the name out of "my name is Chandan", "mera naam Chandan hai", or just "Chandan".
export function cleanName(text: string): string {
  return text
    .replace(/^(my name is|i am|i'm|this is|name is|mera naam|mera nam|main|naam)\s+/i, "")
    .replace(/^(मेरा नाम|मैं)\s+/, "")
    .replace(/\s+(hai|hoon|hu|है|हूँ|हूं)\.?$/i, "")
    .replace(/[.!?।]+$/, "")
    .trim()
    .split(/\s+/)
    .slice(0, 3)
    .map((w) => (/^[a-z]/.test(w) ? w[0].toUpperCase() + w.slice(1) : w))
    .join(" ");
}

// "Start" in any form: the word list above, English words written in Indian scripts
// (ಸ್ಟಾರ್ಟ್ ಕಾನ್ವರ್ಸೇಷನ್, स्टार्ट करो…), and partial matches like "start conversation" or "stat".
const START_LOOSE = /(^|\s)(st?a+r?t|staat|stat)|conversa|consulta|ಸ್ಟಾರ|ಕಾನ್ವರ್ಸ|ಕನ್ಸಲ್ಟ|स्टार|कन्वर्स|कंसल्ट|స్టార|కన్వర్స|ஸ்டார|கான்வர்ச|സ്റ്റാർ|স্টার|સ્ટાર|ਸਟਾਰ|ଷ୍ଟାର/i;
export function saysStart(text: string): boolean {
  return SAYS.start.test(text) || START_LOOSE.test(text);
}
